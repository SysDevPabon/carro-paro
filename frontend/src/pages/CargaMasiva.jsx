import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getEquipos, validarCargaMasiva, confirmarCargaMasiva, reabrirCargaMasiva
} from '../services/api';
import { Upload, CheckCircle2, XCircle, Lock, Unlock } from 'lucide-react';

export default function CargaMasiva() {
  const { usuario } = useAuth();
  const esAdmin = usuario?.rol === 'admin';
  const puedeUsar = ['admin', 'regente', 'enfermeria'].includes(usuario?.rol);

  const [equipos, setEquipos] = useState([]);
  const [equipoId, setEquipoId] = useState('');
  const [archivo, setArchivo] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [loading, setLoading] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState(null);
  const fileInputRef = useRef(null);

  const fetchEquipos = () => {
    getEquipos().then(res => setEquipos(res.data)).catch(() => {});
  };

  useEffect(() => { fetchEquipos(); }, []);

  const equipoSeleccionado = equipos.find(e => e.id === equipoId);

  const reiniciar = () => {
    setArchivo(null);
    setResultado(null);
    setError('');
    setExito(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const cambiarEquipo = (id) => {
    setEquipoId(id);
    reiniciar();
  };

  const subirYValidar = async () => {
    if (!archivo) return setError('Selecciona primero el archivo Excel');
    setError('');
    setExito(null);
    setResultado(null);
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('archivo', archivo);
      const res = await validarCargaMasiva(equipoId, formData);
      setResultado(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo procesar el archivo');
    } finally {
      setLoading(false);
    }
  };

  const confirmar = async () => {
    setConfirmando(true);
    setError('');
    try {
      const res = await confirmarCargaMasiva(equipoId, resultado.validas);
      setExito(res.data);
      setResultado(null);
      setArchivo(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      fetchEquipos();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar la carga');
    } finally {
      setConfirmando(false);
    }
  };

  const reabrir = async () => {
    if (!confirm(`¿Reabrir la carga masiva de ${equipoSeleccionado.nombre}? Esto permitirá volver a subir un archivo para este equipo.`)) return;
    try {
      await reabrirCargaMasiva(equipoId);
      fetchEquipos();
      reiniciar();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo reabrir la carga');
    }
  };

  const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500";

  if (!puedeUsar) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6 text-center text-gray-500">
        No tienes permisos para usar la carga masiva de inventario.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-800">Carga masiva de inventario</h2>
        <p className="text-sm text-gray-500 mt-1">
          Sube el Excel diligenciado por farmacia para poblar el inventario inicial de un equipo.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {exito && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-4 rounded-lg text-sm">
          <p className="font-medium">{exito.mensaje}</p>
          <p className="mt-1">
            {exito.productos_creados} productos creados · {exito.lotes_creados} lotes registrados
          </p>
        </div>
      )}

      {/* Selección de equipo */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <label className="block text-sm text-gray-600 mb-1">Equipo destino</label>
        <select value={equipoId} onChange={(e) => cambiarEquipo(e.target.value)} className={inputClass}>
          <option value="">-- Seleccionar equipo --</option>
          {equipos.map(e => (
            <option key={e.id} value={e.id}>
              {e.nombre} · {e.servicio_nombre} {e.carga_masiva_completada ? '(carga ya realizada)' : ''}
            </option>
          ))}
        </select>
      </div>

      {equipoSeleccionado && (
        equipoSeleccionado.carga_masiva_completada ? (
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-center gap-2 text-orange-800">
              <Lock size={18} />
              <p className="font-medium text-sm">
                {equipoSeleccionado.nombre} ya tiene una carga masiva registrada
              </p>
            </div>
            <p className="text-xs text-orange-700 mt-1">
              Realizada el {new Date(equipoSeleccionado.carga_masiva_fecha).toLocaleString('es-CO')}.
              Para agregar más productos o lotes usa el módulo de Inventario.
            </p>
            {esAdmin && (
              <button onClick={reabrir}
                className="mt-3 flex items-center gap-2 bg-orange-600 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-orange-700">
                <Unlock size={14} /> Reabrir carga (solo admin)
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Subida de archivo */}
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <label className="block text-sm text-gray-600 mb-2">Archivo Excel diligenciado</label>
              <div className="flex gap-2">
                <input type="file" ref={fileInputRef} accept=".xlsx,.xls"
                  onChange={(e) => { setArchivo(e.target.files[0]); setResultado(null); }}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                <button onClick={subirYValidar} disabled={loading || !archivo}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2">
                  <Upload size={16} /> {loading ? 'Procesando...' : 'Subir y validar'}
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-2">
                Este paso solo revisa el archivo — no guarda nada hasta que confirmes.
              </p>
            </div>

            {/* Resultado de la validación */}
            {resultado && (
              <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-800 text-sm">
                    Resultado de la validación · {resultado.total_filas} filas leídas
                  </h3>
                  {resultado.puede_confirmar ? (
                    <span className="flex items-center gap-1 text-green-700 text-xs bg-green-100 px-2 py-1 rounded-full">
                      <CheckCircle2 size={14} /> Listo para confirmar
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-red-700 text-xs bg-red-100 px-2 py-1 rounded-full">
                      <XCircle size={14} /> Corrige los errores
                    </span>
                  )}
                </div>

                {resultado.errores.length > 0 && (
                  <div className="border border-red-200 rounded-lg overflow-hidden">
                    <div className="bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                      {resultado.errores.length} filas con errores
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-red-100">
                      {resultado.errores.map(e => (
                        <div key={e.fila} className="px-3 py-2 text-xs">
                          <p className="font-medium text-gray-800">Fila {e.fila} · {e.nombre}</p>
                          <ul className="list-disc list-inside text-red-600 mt-0.5">
                            {e.problemas.map((p, i) => <li key={i}>{p}</li>)}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {resultado.validas.length > 0 && (
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="bg-gray-50 px-3 py-2 text-xs font-medium text-gray-700">
                      {resultado.validas.length} filas correctas
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
                          <tr>
                            <th className="px-2 py-1 text-left">Fila</th>
                            <th className="px-2 py-1 text-left">Producto</th>
                            <th className="px-2 py-1 text-left">Categoría</th>
                            <th className="px-2 py-1 text-left">Lote</th>
                            <th className="px-2 py-1 text-left">Cantidad</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {resultado.validas.map(v => (
                            <tr key={v.fila}>
                              <td className="px-2 py-1">{v.fila}</td>
                              <td className="px-2 py-1">{v.nombre}</td>
                              <td className="px-2 py-1">{v.categoria}</td>
                              <td className="px-2 py-1">{v.num_lote}</td>
                              <td className="px-2 py-1">{v.cantidad}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {resultado.puede_confirmar && (
                  <div className="flex gap-2 pt-2">
                    <button onClick={confirmar} disabled={confirmando}
                      className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700 disabled:opacity-50">
                      {confirmando ? 'Guardando...' : `Confirmar y guardar ${resultado.validas.length} productos`}
                    </button>
                    <button onClick={reiniciar}
                      className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-200">
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )
      )}
    </div>
  );
}