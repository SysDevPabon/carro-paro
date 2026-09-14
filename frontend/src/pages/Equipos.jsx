import React, { useState, useEffect } from 'react';
import {
  getEquipos, getServicios, getSedes, getUbicaciones,
  createEquipo, updateEquipo, cambiarEstadoEquipo
} from '../services/api';
import { useAuth } from '../context/AuthContext';

const TIPOS = ['carro_paro', 'kit_codigo_rojo', 'carro_intubacion'];

const tipoLabel = (tipo) => ({
  carro_paro: 'Carro de paro',
  kit_codigo_rojo: 'Kit código rojo',
  carro_intubacion: 'Carro intubación'
}[tipo] || tipo);

const formVacio = {
  servicio_id: '', sede_id: '', nombre: '', ubicacion_id: '',
  ubicacion: '', tipo: 'carro_paro', num_candado: ''
};

export default function Equipos() {
  const { usuario } = useAuth();
  const esBiomedico = usuario?.rol === 'biomedico';

  const [equipos, setEquipos] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [sedes, setSedes] = useState([]);
  const [ubicaciones, setUbicaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(formVacio);
  const [error, setError] = useState('');

  const [cerrandoEquipo, setCerrandoEquipo] = useState(null);
  const [nuevoCandado, setNuevoCandado] = useState('');

  const cargarTodo = async () => {
    try {
      const [eqRes, svRes, sdRes, ubRes] = await Promise.all([
        getEquipos(), getServicios(), getSedes(), getUbicaciones()
      ]);
      setEquipos(eqRes.data);
      setServicios(svRes.data);
      setSedes(sdRes.data);
      setUbicaciones(ubRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargarTodo(); }, []);

  const serviciosDeLaSede = form.sede_id
    ? servicios.filter(s => s.sede_id === form.sede_id)
    : [];

  const abrirNuevo = () => {
    setEditando(null);
    setForm(formVacio);
    setShowForm(true);
    setError('');
  };

  const abrirEditar = (equipo) => {
    const servicio = servicios.find(s => s.id === equipo.servicio_id);
    setEditando(equipo);
    setForm({
      servicio_id: equipo.servicio_id || '',
      sede_id: servicio?.sede_id || '',
      nombre: equipo.nombre,
      ubicacion_id: equipo.ubicacion_id || '',
      ubicacion: equipo.ubicacion || '',
      tipo: equipo.tipo,
      num_candado: equipo.num_candado || ''
    });
    setShowForm(true);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.sede_id) return setError('Debe seleccionar una sede');
    if (!form.servicio_id) return setError('Debe seleccionar un servicio');
    if (!form.nombre.trim()) return setError('El nombre es obligatorio');

    try {
      const { sede_id, ...datos } = form;
      if (editando) {
        await updateEquipo(editando.id, { ...datos, estado: editando.estado, activo: true });
      } else {
        await createEquipo(datos);
      }
      setShowForm(false);
      cargarTodo();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar el equipo');
    }
  };

  // Abrir es inmediato; cerrar primero pide el número de candado nuevo (nuevo sello físico)
  const iniciarCambioEstado = (equipo) => {
    setError('');
    if (equipo.estado === 'cerrado') {
      ejecutarCambioEstado(equipo, 'abierto', equipo.num_candado);
    } else {
      setCerrandoEquipo(equipo);
      setNuevoCandado('');
    }
  };

  const ejecutarCambioEstado = async (equipo, nuevoEstado, num_candado) => {
    setError('');
    try {
      await cambiarEstadoEquipo(equipo.id, { estado: nuevoEstado, num_candado });
      setCerrandoEquipo(null);
      setNuevoCandado('');
      cargarTodo();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo cambiar el estado del equipo');
    }
  };

  const confirmarCierre = (e) => {
    e.preventDefault();
    if (!nuevoCandado.trim()) return setError('Debe indicar el número de candado nuevo');
    ejecutarCambioEstado(cerrandoEquipo, 'cerrado', nuevoCandado.trim());
  };

  const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500";

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Equipos de emergencia</h2>
        {!esBiomedico && (
          <button onClick={abrirNuevo} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
            + Nuevo equipo
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">{editando ? 'Editar equipo' : 'Nuevo equipo'}</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Sede *</label>
              <select value={form.sede_id}
                onChange={(e) => setForm({ ...form, sede_id: e.target.value, servicio_id: '' })}
                className={inputClass}>
                <option value="">-- Seleccionar sede --</option>
                {sedes.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Servicio *</label>
              <select value={form.servicio_id} disabled={!form.sede_id}
                onChange={(e) => setForm({ ...form, servicio_id: e.target.value })}
                className={`${inputClass} disabled:bg-gray-100`}>
                <option value="">
                  {form.sede_id ? '-- Seleccionar servicio --' : '-- Elija una sede primero --'}
                </option>
                {serviciosDeLaSede.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Nombre *</label>
              <input type="text" value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Tipo</label>
              <select value={form.tipo}
                onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                className={inputClass}>
                {TIPOS.map(t => <option key={t} value={t}>{tipoLabel(t)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Ubicación</label>
              <select value={form.ubicacion_id}
                onChange={(e) => setForm({ ...form, ubicacion_id: e.target.value })}
                className={inputClass}>
                <option value="">-- Seleccionar ubicación --</option>
                {ubicaciones.map(u => <option key={u.id} value={u.id}>{u.nombre}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Detalle</label>
              <input type="text" value={form.ubicacion}
                placeholder="Ej: cerca de la estación de enfermería"
                onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Número de candado</label>
              <input type="text" value={form.num_candado}
                onChange={(e) => setForm({ ...form, num_candado: e.target.value })}
                className={inputClass} />
            </div>
            <div className="col-span-2 flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                {editando ? 'Guardar cambios' : 'Crear equipo'}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-200">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="divide-y divide-gray-100">
          {equipos.map(equipo => {
            const puedeCerrar = equipo.abierto_por === usuario?.id || usuario?.rol === 'admin';
            return (
              <React.Fragment key={equipo.id}>
                <div className="px-4 py-3 flex justify-between items-center">
                  <div>
                    <p className="font-medium text-gray-800 text-sm">{equipo.nombre}</p>
                    <p className="text-xs text-gray-500">
                      {equipo.sede_nombre} · {equipo.servicio_nombre} · {tipoLabel(equipo.tipo)} · Candado: {equipo.num_candado}
                    </p>
                    <p className="text-xs text-gray-400">
                      {equipo.ubicacion_nombre || 'Sin ubicación'}{equipo.ubicacion ? ` · ${equipo.ubicacion}` : ''}
                    </p>
                    {equipo.estado === 'abierto' && equipo.abierto_por_nombre && (
                      <p className="text-xs text-yellow-700 mt-1">Abierto por: {equipo.abierto_por_nombre}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium
                      ${equipo.estado === 'cerrado' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                      {equipo.estado}
                    </span>
                    <button
                      onClick={() => iniciarCambioEstado(equipo)}
                      disabled={equipo.estado === 'abierto' && !puedeCerrar}
                      title={equipo.estado === 'abierto' && !puedeCerrar ? 'Solo quien abrió este equipo (o un admin) puede cerrarlo' : ''}
                      className="text-xs bg-gray-100 px-2 py-1 rounded hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {equipo.estado === 'cerrado' ? 'Abrir' : 'Cerrar'}
                    </button>
                    {!esBiomedico && (
                      <button onClick={() => abrirEditar(equipo)} className="text-sm text-blue-600 hover:underline">
                        Editar
                      </button>
                    )}
                  </div>
                </div>

                {cerrandoEquipo?.id === equipo.id && (
                  <form onSubmit={confirmarCierre} className="px-4 py-3 bg-yellow-50 border-t border-yellow-200 flex gap-2 items-end">
                    <div className="flex-1">
                      <label className="block text-xs text-gray-600 mb-1">
                        Número de candado nuevo (sello al cerrar) *
                      </label>
                      <input type="text" value={nuevoCandado} autoFocus
                        onChange={(e) => setNuevoCandado(e.target.value)}
                        className={inputClass} />
                    </div>
                    <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                      Confirmar cierre
                    </button>
                    <button type="button" onClick={() => { setCerrandoEquipo(null); setError(''); }}
                      className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-200">
                      Cancelar
                    </button>
                  </form>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}