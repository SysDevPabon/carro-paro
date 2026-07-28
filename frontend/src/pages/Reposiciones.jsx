import { useState, useEffect } from 'react';
import { getEquipos, getMovimientosByEquipo, getReposiciones, createReposicion } from '../services/api';

export default function Reposiciones() {
  const [reposiciones, setReposiciones] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    movimiento_id: '', item_id: '',
    usuario_id: 'cd4de3aa-fca3-4396-8f78-0a36d8923a02',
    cantidad: 1, laboratorio: '', reg_sanitario: '',
    num_lote: '', fecha_vencimiento: ''
  });
  const [equipoSeleccionado, setEquipoSeleccionado] = useState('');

  const fetchData = async () => {
    try {
      const [rpRes, eqRes] = await Promise.all([getReposiciones(), getEquipos()]);
      setReposiciones(rpRes.data);
      setEquipos(eqRes.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    if (equipoSeleccionado) {
      getMovimientosByEquipo(equipoSeleccionado).then(res => setMovimientos(res.data));
    }
  }, [equipoSeleccionado]);

  const handleMovimientoChange = (movimiento_id) => {
    const mov = movimientos.find(m => m.id === movimiento_id);
    setForm({
      ...form,
      movimiento_id,
      item_id: mov ? mov.item_id : '',
      cantidad: mov ? mov.cantidad_usada : 1
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createReposicion(form);
      setForm({
        movimiento_id: '', item_id: '',
        usuario_id: 'cd4de3aa-fca3-4396-8f78-0a36d8923a02',
        cantidad: 1, laboratorio: '', reg_sanitario: '',
        num_lote: '', fecha_vencimiento: ''
      });
      setShowForm(false);
      setEquipoSeleccionado('');
      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Reposiciones</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
        >
          + Nueva reposición
        </button>
      </div>

      {/* Formulario */}
      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">Registrar reposición</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Equipo</label>
              <select value={equipoSeleccionado}
                onChange={(e) => setEquipoSeleccionado(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                <option value="">-- Seleccionar equipo --</option>
                {equipos.map(e => (
                  <option key={e.id} value={e.id}>{e.nombre} · {e.servicio_nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Movimiento a reponer</label>
              <select value={form.movimiento_id} required
                onChange={(e) => handleMovimientoChange(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                <option value="">-- Seleccionar movimiento --</option>
                {movimientos.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.item_nombre} · {new Date(m.fecha_hora).toLocaleDateString('es-CO')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Cantidad a reponer</label>
              <input type="number" value={form.cantidad} min={1} required
                onChange={(e) => setForm({ ...form, cantidad: parseInt(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Laboratorio</label>
              <input type="text" value={form.laboratorio}
                onChange={(e) => setForm({ ...form, laboratorio: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Registro sanitario</label>
              <input type="text" value={form.reg_sanitario}
                onChange={(e) => setForm({ ...form, reg_sanitario: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Número de lote</label>
              <input type="text" value={form.num_lote}
                onChange={(e) => setForm({ ...form, num_lote: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Fecha vencimiento</label>
              <input type="date" value={form.fecha_vencimiento}
                onChange={(e) => setForm({ ...form, fecha_vencimiento: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div className="col-span-2 flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                Registrar reposición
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
        {reposiciones.length === 0 ? (
          <div className="text-center py-6 text-gray-400">No hay reposiciones registradas</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-gray-600">Fecha y hora</th>
                <th className="px-4 py-3 text-left text-gray-600">Equipo</th>
                <th className="px-4 py-3 text-left text-gray-600">Item</th>
                <th className="px-4 py-3 text-left text-gray-600">Cantidad</th>
                <th className="px-4 py-3 text-left text-gray-600">Lote</th>
                <th className="px-4 py-3 text-left text-gray-600">Vencimiento</th>
                <th className="px-4 py-3 text-left text-gray-600">Usuario</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {reposiciones.map(r => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(r.fecha_hora).toLocaleString('es-CO')}
                  </td>
                  <td className="px-4 py-3 text-gray-800">{r.equipo_nombre}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">{r.item_nombre}</td>
                  <td className="px-4 py-3 text-green-600 font-semibold">+{r.cantidad}</td>
                  <td className="px-4 py-3 text-gray-600">{r.num_lote}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {r.fecha_vencimiento
                      ? new Date(r.fecha_vencimiento).toLocaleDateString('es-CO')
                      : 'N/A'}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{r.usuario_nombre}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}