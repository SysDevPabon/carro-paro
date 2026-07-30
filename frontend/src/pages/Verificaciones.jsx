import { useState, useEffect } from 'react';
import { getEquipos, getVerificaciones, createVerificacion } from '../services/api';

export default function Verificaciones() {
  const [verificaciones, setVerificaciones] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    equipo_id: '',
    usuario_entrega: 'cd4de3aa-fca3-4396-8f78-0a36d8923a02',
    usuario_recepcion: 'cd4de3aa-fca3-4396-8f78-0a36d8923a02',
    tipo: 'diaria',
    estado_carro: 'cerrado',
    num_candado: '',
    observaciones: '',
    items_pendientes: false,
    justificacion: ''
  });

  const fetchData = async () => {
    try {
      const [vfRes, eqRes] = await Promise.all([getVerificaciones(), getEquipos()]);
      setVerificaciones(vfRes.data);
      setEquipos(eqRes.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validar campos obligatorios
    if (!form.equipo_id) return setError('Debe seleccionar un equipo');
    if (!form.num_candado) return setError('El número de candado es obligatorio');
    if (!form.observaciones) return setError('Las observaciones son obligatorias');
    if (!form.usuario_entrega) return setError('El usuario que entrega es obligatorio');
    if (!form.usuario_recepcion) return setError('El usuario que recibe es obligatorio');
    if (form.items_pendientes && !form.justificacion) {
      return setError('Debe ingresar una justificación cuando hay items pendientes de reposición');
    }

    try {
      await createVerificacion(form);
      setForm({
        equipo_id: '',
        usuario_entrega: 'cd4de3aa-fca3-4396-8f78-0a36d8923a02',
        usuario_recepcion: 'cd4de3aa-fca3-4396-8f78-0a36d8923a02',
        tipo: 'diaria',
        estado_carro: 'cerrado',
        num_candado: '',
        observaciones: '',
        items_pendientes: false,
        justificacion: ''
      });
      setShowForm(false);
      fetchData();
    } catch (error) {
      setError(error.response?.data?.error || 'Error al registrar verificación');
    }
  };

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Verificaciones</h2>
        <button
          onClick={() => { setShowForm(!showForm); setError(''); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
        >
          + Nueva verificación
        </button>
      </div>

      {/* Formulario */}
      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">Registrar verificación</h3>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Equipo *</label>
              <select value={form.equipo_id}
                onChange={(e) => setForm({ ...form, equipo_id: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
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
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                <option value="diaria">Diaria</option>
                <option value="mensual">Mensual</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Estado del equipo *</label>
              <select value={form.estado_carro}
                onChange={(e) => setForm({ ...form, estado_carro: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                <option value="cerrado">Cerrado</option>
                <option value="abierto">Abierto</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Número de candado *</label>
              <input type="text" value={form.num_candado} required
                onChange={(e) => setForm({ ...form, num_candado: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm text-gray-600 mb-1">Observaciones *</label>
              <textarea value={form.observaciones} rows={3} required
                onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>

            {/* Items pendientes */}
            <div className="col-span-2">
              <div className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <input type="checkbox" id="items_pendientes"
                  checked={form.items_pendientes}
                  onChange={(e) => setForm({ ...form, items_pendientes: e.target.checked, justificacion: '' })}
                  className="w-4 h-4" />
                <label htmlFor="items_pendientes" className="text-sm font-medium text-yellow-800">
                  ⚠️ Hay items pendientes de reposición
                </label>
              </div>
            </div>

            {/* Justificación — solo si hay pendientes */}
            {form.items_pendientes && (
              <div className="col-span-2">
                <label className="block text-sm text-gray-600 mb-1">Justificación *</label>
                <textarea value={form.justificacion} rows={3} required
                  placeholder="Describa la novedad y las acciones tomadas..."
                  onChange={(e) => setForm({ ...form, justificacion: e.target.value })}
                  className="w-full border border-red-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-red-500" />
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

      {/* Lista */}
      <div className="bg-white rounded-lg border border-gray-200">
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
                <th className="px-4 py-3 text-left text-gray-600">Recepción</th>
                <th className="px-4 py-3 text-left text-gray-600">Observaciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {verificaciones.map(v => (
                <tr key={v.id} className={`hover:bg-gray-50 ${v.items_pendientes ? 'bg-yellow-50' : ''}`}>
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
                      ? <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">⚠️ Sí</span>
                      : <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">✓ No</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{v.usuario_entrega_nombre}</td>
                  <td className="px-4 py-3 text-gray-600">{v.usuario_recepcion_nombre}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{v.observaciones}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}