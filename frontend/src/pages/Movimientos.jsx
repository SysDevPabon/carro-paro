import { useState, useEffect } from 'react';
import { getEquipos, getItemsByEquipo, getMovimientos, createMovimiento } from '../services/api';

export default function Movimientos() {
  const [movimientos, setMovimientos] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    equipo_id: '', item_id: '', usuario_id: 'cd4de3aa-fca3-4396-8f78-0a36d8923a02',
    cantidad_usada: 1, descripcion: ''
  });

  const fetchData = async () => {
    try {
      const [mvRes, eqRes] = await Promise.all([getMovimientos(), getEquipos()]);
      setMovimientos(mvRes.data);
      setEquipos(eqRes.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    if (form.equipo_id) {
      getItemsByEquipo(form.equipo_id).then(res => setItems(res.data));
    }
  }, [form.equipo_id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createMovimiento(form);
      setForm({
        equipo_id: '', item_id: '', usuario_id: 'cd4de3aa-fca3-4396-8f78-0a36d8923a02',
        cantidad_usada: 1, descripcion: ''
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
        <h2 className="text-xl font-bold text-gray-800">Movimientos</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
        >
          + Registrar uso
        </button>
      </div>

      {/* Formulario */}
      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">Registrar uso de item</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Equipo</label>
              <select value={form.equipo_id} required
                onChange={(e) => setForm({ ...form, equipo_id: e.target.value, item_id: '' })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                <option value="">-- Seleccionar equipo --</option>
                {equipos.map(e => (
                  <option key={e.id} value={e.id}>{e.nombre} · {e.servicio_nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Item</label>
              <select value={form.item_id} required
                onChange={(e) => setForm({ ...form, item_id: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                <option value="">-- Seleccionar item --</option>
                {items.map(i => (
                  <option key={i.id} value={i.id}>{i.nombre} (disponible: {i.cantidad})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Cantidad usada</label>
              <input type="number" value={form.cantidad_usada} min={1} required
                onChange={(e) => setForm({ ...form, cantidad_usada: parseInt(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Descripción</label>
              <input type="text" value={form.descripcion} required
                placeholder="Ej: Atención paciente sala 4"
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div className="col-span-2 flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                Registrar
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
        {movimientos.length === 0 ? (
          <div className="text-center py-6 text-gray-400">No hay movimientos registrados</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-gray-600">Fecha y hora</th>
                <th className="px-4 py-3 text-left text-gray-600">Equipo</th>
                <th className="px-4 py-3 text-left text-gray-600">Item</th>
                <th className="px-4 py-3 text-left text-gray-600">Cantidad</th>
                <th className="px-4 py-3 text-left text-gray-600">Descripción</th>
                <th className="px-4 py-3 text-left text-gray-600">Usuario</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {movimientos.map(m => (
                <tr key={m.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(m.fecha_hora).toLocaleString('es-CO')}
                  </td>
                  <td className="px-4 py-3 text-gray-800">{m.equipo_nombre}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">{m.item_nombre}</td>
                  <td className="px-4 py-3 text-red-600 font-semibold">-{m.cantidad_usada}</td>
                  <td className="px-4 py-3 text-gray-600">{m.descripcion}</td>
                  <td className="px-4 py-3 text-gray-600">{m.usuario_nombre}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}