import React, { useState, useEffect } from 'react';
import {
  getEquipos, getVerificaciones, createVerificacion, getUsuariosSelector
} from '../services/api';
import { useAuth } from '../context/AuthContext';

const formVacio = (usuarioId) => ({
  equipo_id: '',
  usuario_entrega: usuarioId || '',
  usuario_recepcion: '',
  tipo: 'diaria',
  estado_carro: 'cerrado',
  num_candado: '',
  observaciones: '',
  items_pendientes: false,
  justificacion: '',
  responsable_farmacia: '',
  responsable_servicio: '',
  jefe_servicio: ''
});

export default function Verificaciones() {
  const { usuario } = useAuth();
  const puedeRegistrar = ['admin', 'enfermeria'].includes(usuario?.rol);

  const [verificaciones, setVerificaciones] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detalle, setDetalle] = useState(null);
  const [form, setForm] = useState(formVacio(usuario?.id));

  const fetchData = async () => {
    try {
      const [vfRes, eqRes, usRes] = await Promise.all([
        getVerificaciones(), getEquipos(), getUsuariosSelector()
      ]);
      setVerificaciones(vfRes.data);
      setEquipos(eqRes.data);
      setUsuarios(usRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Al elegir equipo, precarga su número de candado actual
  const seleccionarEquipo = (equipo_id) => {
    const eq = equipos.find(e => e.id === equipo_id);
    setForm(f => ({
      ...f,
      equipo_id,
      num_candado: eq?.num_candado || '',
      estado_carro: eq?.estado || 'cerrado'
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.equipo_id) return setError('Debe seleccionar un equipo');
    if (!form.num_candado) return setError('El número de candado es obligatorio');
    if (!form.observaciones) return setError('Las observaciones son obligatorias');
    if (!form.usuario_entrega) return setError('Debe indicar quién entrega el turno');
    if (!form.usuario_recepcion) return setError('Debe indicar quién recibe el turno');
    if (!form.responsable_farmacia) return setError('Debe indicar el responsable de servicio farmacéutico');
    if (!form.responsable_servicio) return setError('Debe indicar el responsable del servicio');
    if (!form.jefe_servicio) return setError('Debe indicar el jefe del servicio que confirma el inventario');
    if (form.items_pendientes) {
      const just = form.justificacion.trim();
      const triviales = ['ninguna', 'ninguno', 'na', 'n/a', 'nada', 'no', 'sin novedad', 'ok', '-', '.'];
      if (!just) {
        return setError('Debe justificar la novedad cuando hay items pendientes de reposición');
      }
      if (triviales.includes(just.toLowerCase())) {
        return setError('La justificación debe describir la novedad y las acciones tomadas, no puede ser un texto genérico');
      }
      if (just.length < 20) {
        return setError(`La justificación debe tener al menos 20 caracteres (lleva ${just.length})`);
      }
    }

    try {
      await createVerificacion(form);
      setForm(formVacio(usuario?.id));
      setShowForm(false);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al registrar la verificación');
    }
  };

  const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500";

const SelectorUsuario = ({ label, campo, filtroRol }) => {
    const base = usuarios.filter(u => u.rol !== 'admin');
    const lista = filtroRol ? base.filter(u => filtroRol.includes(u.rol)) : base;
    return (
      <div>
        <label className="block text-sm text-gray-600 mb-1">{label} *</label>
        <select value={form[campo]}
          onChange={(e) => setForm({ ...form, [campo]: e.target.value })}
          className={inputClass}>
          <option value="">-- Seleccionar --</option>
          {lista.map(u => (
            <option key={u.id} value={u.id}>{u.nombre} ({u.rol})</option>
          ))}
        </select>
      </div>
    );
  };

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Verificaciones</h2>
        {puedeRegistrar && (
          <button
            onClick={() => { setShowForm(!showForm); setError(''); setForm(formVacio(usuario?.id)); }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
          >
            + Nueva verificación
          </button>
        )}
      </div>

      {/* Formulario */}
      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">Registrar verificación</h3>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Equipo *</label>
              <select value={form.equipo_id}
                onChange={(e) => seleccionarEquipo(e.target.value)}
                className={inputClass}>
                <option value="">-- Seleccionar equipo --</option>
                {equipos.map(e => (
                  <option key={e.id} value={e.id}>{e.nombre} · {e.servicio_nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Tipo de verificación *</label>
              <select value={form.tipo}
                onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                className={inputClass}>
                <option value="diaria">Diaria</option>
                <option value="mensual">Mensual</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Estado del equipo *</label>
              <select value={form.estado_carro}
                onChange={(e) => setForm({ ...form, estado_carro: e.target.value })}
                className={inputClass}>
                <option value="cerrado">Cerrado</option>
                <option value="abierto">Abierto</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Número de candado *</label>
              <input type="text" value={form.num_candado} required
                onChange={(e) => setForm({ ...form, num_candado: e.target.value })}
                className={inputClass} />
            </div>

            {/* Entrega y recepción de turno */}
            <div className="col-span-2 border-t border-gray-200 pt-3 mt-1">
              <p className="text-sm font-medium text-gray-700 mb-2">Entrega y recepción de turno</p>
              <div className="grid grid-cols-2 gap-3">
                <SelectorUsuario label="Entrega" campo="usuario_entrega" />
                <SelectorUsuario label="Recibe" campo="usuario_recepcion" />
              </div>
            </div>

            {/* Firmas del formato */}
            <div className="col-span-2 border-t border-gray-200 pt-3 mt-1">
              <p className="text-sm font-medium text-gray-700 mb-2">Firmas del formato</p>
              <div className="grid grid-cols-3 gap-3">
                <SelectorUsuario
                  label="Responsable servicio farmacéutico"
                  campo="responsable_farmacia"
                  filtroRol={['regente']} />
                <SelectorUsuario
                  label="Responsable del servicio"
                  campo="responsable_servicio"
                  filtroRol={['enfermeria']} />
                <SelectorUsuario
                  label="Jefe del servicio (confirma)"
                  campo="jefe_servicio"
                  filtroRol={['enfermeria']} />
              </div>
            </div>

            <div className="col-span-2">
              <label className="block text-sm text-gray-600 mb-1">Observaciones *</label>
              <textarea value={form.observaciones} rows={3} required
                onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
                className={inputClass} />
            </div>

            {/* Items pendientes */}
            <div className="col-span-2">
              <div className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <input type="checkbox" id="items_pendientes"
                  checked={form.items_pendientes}
                  onChange={(e) => setForm({ ...form, items_pendientes: e.target.checked, justificacion: '' })}
                  className="w-4 h-4" />
                <label htmlFor="items_pendientes" className="text-sm font-medium text-yellow-800">
                  Hay items pendientes de reposición
                </label>
              </div>
            </div>

            {form.items_pendientes && (
              <div className="col-span-2">
                <label className="block text-sm text-gray-600 mb-1">Justificación *</label>
                <textarea value={form.justificacion} rows={3} required
                  placeholder="Describa la novedad y las acciones tomadas..."
                  onChange={(e) => setForm({ ...form, justificacion: e.target.value })}
                  className="w-full border border-red-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-red-500" />
                <p className={`text-xs mt-1 ${form.justificacion.trim().length >= 20 ? 'text-green-600' : 'text-gray-500'}`}>
                  {form.justificacion.trim().length} / 20 caracteres mínimos
                </p>
              </div>
            )}

            <div className="col-span-2 flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                Registrar verificación
              </button>
              <button type="button" onClick={() => { setShowForm(false); setError(''); }}
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-200">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Detalle */}
      {detalle && (
        <div className="bg-white rounded-lg border border-blue-200 p-4">
          <div className="flex justify-between items-start mb-3">
            <h3 className="font-semibold text-gray-800">
              Detalle · {detalle.equipo_nombre} · {new Date(detalle.fecha_hora).toLocaleString('es-CO')}
            </h3>
            <button onClick={() => setDetalle(null)} className="text-sm text-gray-500 hover:text-gray-800">
              Cerrar
            </button>
          </div>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-gray-500 text-xs">Responsable farmacia</p>
              <p className="text-gray-800">{detalle.responsable_farmacia_nombre || '—'}</p>
            </div>
            <div>
              <p className="text-gray-500 text-xs">Responsable del servicio</p>
              <p className="text-gray-800">{detalle.responsable_servicio_nombre || '—'}</p>
            </div>
            <div>
              <p className="text-gray-500 text-xs">Jefe del servicio</p>
              <p className="text-gray-800">{detalle.jefe_servicio_nombre || '—'}</p>
            </div>
            <div className="col-span-3">
              <p className="text-gray-500 text-xs">Observaciones</p>
              <p className="text-gray-800">{detalle.observaciones}</p>
            </div>
            {detalle.items_pendientes && (
              <div className="col-span-3 bg-red-50 border border-red-200 rounded p-2">
                <p className="text-red-700 text-xs font-medium">Justificación de pendientes</p>
                <p className="text-red-800">{detalle.justificacion}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Lista */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
        {verificaciones.length === 0 ? (
          <div className="text-center py-6 text-gray-400">No hay verificaciones registradas</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-gray-600">Fecha y hora</th>
                <th className="px-4 py-3 text-left text-gray-600">Equipo</th>
                <th className="px-4 py-3 text-left text-gray-600">Tipo</th>
                <th className="px-4 py-3 text-left text-gray-600">Estado</th>
                <th className="px-4 py-3 text-left text-gray-600">Candado</th>
                <th className="px-4 py-3 text-left text-gray-600">Pendientes</th>
                <th className="px-4 py-3 text-left text-gray-600">Entrega</th>
                <th className="px-4 py-3 text-left text-gray-600">Recibe</th>
                <th className="px-4 py-3 text-left text-gray-600"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {verificaciones.map(v => (
                <tr key={v.id} className={v.items_pendientes ? 'bg-yellow-50' : 'hover:bg-gray-50'}>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    {new Date(v.fecha_hora).toLocaleString('es-CO')}
                  </td>
                  <td className="px-4 py-3 text-gray-800">{v.equipo_nombre}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium
                      ${v.tipo === 'diaria' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                      {v.tipo}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium
                      ${v.estado_carro === 'cerrado' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                      {v.estado_carro}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{v.num_candado}</td>
                  <td className="px-4 py-3">
                    {v.items_pendientes
                      ? <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">Sí</span>
                      : <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">No</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{v.usuario_entrega_nombre}</td>
                  <td className="px-4 py-3 text-gray-600">{v.usuario_recepcion_nombre}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => setDetalle(v)}
                      className="text-blue-600 hover:underline text-xs">Ver detalle</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}