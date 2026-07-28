import { useState, useEffect } from 'react';
import { getEquipos, getVerificaciones, createVerificacion } from '../services/api';

export default function Verificaciones() {
  const [verificaciones, setVerificaciones] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    equipo_id: '',
    usuario_entrega: 'cd4de3aa-fca3-4396-8f78-0a36d8923a02',
    usuario_recepcion: 'cd4de3aa-fca3-4396-8f78-0a36d8923a02',
    tipo: 'diaria',
    estado_carro: 'cerrado',
    num_candado: '',
    observaciones: ''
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
    try {
      await createVerificacion(form);
      setForm({
        equipo_id: '',
        usuario_entrega: 'cd4de3aa-fca3-4396-8f78-0a36d8923a02',
        usuario_recepcion: 'cd4de3aa-fca3-4396-8f78-0a36d8923a02',
        tipo: 'diaria',
        estado_carro: 'cerrado',
        num_candado: '',
        observaciones: ''
      });
      setShowForm(false);
      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Verificaciones</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
        >
          + Nueva verificación
        </button>
      </div>

      {/* Formulario */}
      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">Registrar verificación</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Equipo</label>
              <select value={form.equipo_id} required
                onChange={(e) => setForm({ ...form, equipo_id: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                <option value="">-- Seleccionar equipo --</option>
                {equipos.map(e => (
                  <option key={e.id} value={e.id}>{e.nombre} · {e.servicio_nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Tipo de verificación</label>
              <select value={form.tipo}
                onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                <option value="diaria">Diaria</option>
                <option value="mensual">Mensual</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Estado del equipo</label>
              <select value={form.estado_carro}
                onChange={(e) => setForm({ ...form, estado_carro: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                <option value="cerrado">Cerrado</option>
                <option value="abierto">Abierto</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Número de candado</label>
              <input type="text" value={form.num_candado}
                onChange={(e) => setForm({ ...form, num_candado: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm text-gray-600 mb-1">Observaciones</label>
              <textarea value={form.observaciones} rows={3}
                onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div className="col-span-2 flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                Registrar verificación
              </button>
              <button type="button" onClick={() => setShowForm(false)}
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
                <th className="px-4 py-3 text-left text-gray-600">Entrega</th>
                <th className="px-4 py-3 text-left text-gray-600">Recepción</th>
                <th className="px-4 py-3 text-left text-gray-600">Observaciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {verificaciones.map(v => (
                <tr key={v.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-600">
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