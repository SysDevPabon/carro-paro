import { useEffect, useState } from 'react';
import { ShieldCheck, Loader2, Check, Save, RotateCcw, CheckCircle2 } from 'lucide-react';
import { getMatrizPermisos, actualizarPermiso } from '../services/api';

// Nombres bonitos para mostrar los roles en el encabezado de la tabla
const NOMBRES_ROLES = {
  enfermeria: 'Enfermería',
  regente: 'Regente',
  supervisor: 'Supervisor',
  biomedico: 'Biomédico',
};

const nombreRol = (rol) => NOMBRES_ROLES[rol] || rol;

function Permisos() {
  const [modulos, setModulos] = useState([]);   // [{ key, label }]
  const [roles, setRoles] = useState([]);       // ['enfermeria', ...]
  const [original, setOriginal] = useState({}); // lo guardado en la BD: { "modulo|rol": boolean }
  const [edicion, setEdicion] = useState({});   // lo que el admin está editando
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  useEffect(() => {
    cargarMatriz();
  }, []);

  const cargarMatriz = async () => {
    try {
      setCargando(true);
      setError('');
      const res = await getMatrizPermisos();
      const datos = res.data || {};

      // Convierte la respuesta agrupada en un mapa plano "modulo|rol" -> boolean
      const matriz = {};
      (datos.matriz || []).forEach((fila) => {
        Object.entries(fila.permisos || {}).forEach(([rol, permitido]) => {
          matriz[`${fila.modulo}|${rol}`] = !!permitido;
        });
      });

      setModulos(datos.modulos || []);
      setRoles(datos.roles || []);
      setOriginal(matriz);
      setEdicion(matriz);
    } catch (err) {
      console.error(err);
      setError('No se pudo cargar la matriz de permisos.');
    } finally {
      setCargando(false);
    }
  };

  // Casillas cuyo valor en edición difiere de lo guardado
  const cambiosPendientes = Array.from(
    new Set([...Object.keys(edicion), ...Object.keys(original)])
  ).filter((clave) => !!edicion[clave] !== !!original[clave]);

  const hayCambios = cambiosPendientes.length > 0;

  const toggle = (modulo, rol) => {
    if (guardando) return;
    const clave = `${modulo}|${rol}`;
    setExito('');
    setEdicion((prev) => ({ ...prev, [clave]: !prev[clave] }));
  };

  const descartar = () => {
    setEdicion(original);
    setError('');
    setExito('');
  };

  const guardar = async () => {
    if (!hayCambios) return;
    setGuardando(true);
    setError('');
    setExito('');

    const nuevoOriginal = { ...original };
    const fallidos = [];

    // Se guardan uno por uno para poder reportar exactamente cuál falla
    for (const clave of cambiosPendientes) {
      const [modulo, rol] = clave.split('|');
      const permitido = !!edicion[clave];
      try {
        await actualizarPermiso({ modulo, rol, permitido });
        nuevoOriginal[clave] = permitido;
      } catch (err) {
        console.error(err);
        const nombreModulo = modulos.find((m) => m.key === modulo)?.label || modulo;
        fallidos.push(`${nombreModulo} (${nombreRol(rol)})`);
      }
    }

    setOriginal(nuevoOriginal);
    setGuardando(false);

    if (fallidos.length > 0) {
      setError(`No se pudieron guardar: ${fallidos.join(', ')}. Quedan pendientes, intenta de nuevo.`);
    } else {
      setExito('Permisos guardados correctamente.');
    }
  };

  if (cargando) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center gap-3 mb-6">
        <ShieldCheck className="w-7 h-7 text-blue-600" />
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Gestión de Permisos</h1>
          <p className="text-sm text-gray-500">
            Marca o desmarca los accesos y presiona <strong>Guardar cambios</strong> para aplicarlos.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {exito && (
        <div className="mb-4 px-4 py-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {exito}
        </div>
      )}

      {/* Barra de acciones */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          {hayCambios ? (
            <span className="text-amber-700 font-medium">
              {cambiosPendientes.length} cambio{cambiosPendientes.length !== 1 ? 's' : ''} sin guardar
            </span>
          ) : (
            <span className="text-gray-400">Sin cambios pendientes</span>
          )}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={descartar}
            disabled={!hayCambios || guardando}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 text-sm text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-4 h-4" />
            Descartar
          </button>
          <button
            type="button"
            onClick={guardar}
            disabled={!hayCambios || guardando}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {guardando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {guardando ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="text-left px-4 py-3 font-semibold text-gray-700">Módulo</th>
              {roles.map((rol) => (
                <th key={rol} className="text-center px-4 py-3 font-semibold text-gray-700">
                  {nombreRol(rol)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {modulos.map((modulo, idx) => (
              <tr key={modulo.key} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                <td className="px-4 py-3 text-gray-800 font-medium">{modulo.label}</td>
                {roles.map((rol) => {
                  const clave = `${modulo.key}|${rol}`;
                  const activo = !!edicion[clave];
                  const modificado = activo !== !!original[clave];
                  return (
                    <td key={rol} className="text-center px-4 py-3">
                      <button
                        type="button"
                        disabled={guardando}
                        onClick={() => toggle(modulo.key, rol)}
                        title={modificado ? 'Cambio sin guardar' : ''}
                        className={`w-6 h-6 rounded border flex items-center justify-center mx-auto transition-colors ${
                          activo
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-white border-gray-300 text-transparent hover:border-gray-400'
                        } ${modificado ? 'ring-2 ring-amber-400 ring-offset-1' : ''} ${
                          guardando ? 'opacity-50 cursor-wait' : 'cursor-pointer'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-xs text-gray-400">
        El rol <strong>admin</strong> siempre tiene acceso completo y no aparece en esta tabla.
        Las casillas con borde amarillo tienen cambios sin guardar. Una vez guardados, los cambios
        pueden tardar hasta 30 segundos en reflejarse para usuarios con sesión abierta.
      </p>
    </div>
  );
}

export default Permisos;