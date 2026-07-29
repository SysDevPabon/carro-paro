import { useState, useEffect } from 'react';
import { getEquipos, getItemsByEquipo, createItem, updateItem, deleteItem } from '../services/api';
import { useAuth } from '../context/AuthContext';

const hoy = new Date();
const en4Meses = new Date();
en4Meses.setMonth(en4Meses.getMonth() + 4);

const getEstadoVencimiento = (fecha) => {
  if (!fecha) return null;
  const f = new Date(fecha);
  if (f <= hoy) return 'vencido';
  if (f <= en4Meses) return 'proximo';
  return 'ok';
};

export default function Items() {
  const { usuario } = useAuth();
  const puedeEditar = ['admin', 'regente'].includes(usuario?.rol);

  const [equipos, setEquipos] = useState([]);
  const [items, setItems] = useState([]);
  const [equipoSeleccionado, setEquipoSeleccionado] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({
    equipo_id: '', codigo: '', nombre: '', cantidad: 0,
    tipo: 'medicamento', alto_riesgo: false, clase_lassa: '',
    tipo_riesgo: '', laboratorio: '', reg_sanitario: '',
    num_lote: '', fecha_vencimiento: '', stock_minimo: 1
  });

  useEffect(() => {
    getEquipos().then(res => setEquipos(res.data));
  }, []);

  useEffect(() => {
    if (equipoSeleccionado) {
      setLoading(true);
      getItemsByEquipo(equipoSeleccionado)
        .then(res => setItems(res.data))
        .finally(() => setLoading(false));
    }
  }, [equipoSeleccionado]);

  const fetchItems = () => {
    if (equipoSeleccionado) {
      getItemsByEquipo(equipoSeleccionado).then(res => setItems(res.data));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editando) {
        await updateItem(editando.id, form);
      } else {
        await createItem({ ...form, equipo_id: equipoSeleccionado });
      }
      setShowForm(false);
      setEditando(null);
      setForm({
        equipo_id: '', codigo: '', nombre: '', cantidad: 0,
        tipo: 'medicamento', alto_riesgo: false, clase_lassa: '',
        tipo_riesgo: '', laboratorio: '', reg_sanitario: '',
        num_lote: '', fecha_vencimiento: '', stock_minimo: 1
      });
      fetchItems();
    } catch (error) {
      console.error(error);
    }
  };

  const handleEditar = (item) => {
    setEditando(item);
    setForm({
      equipo_id: item.equipo_id,
      codigo: item.codigo || '',
      nombre: item.nombre,
      cantidad: item.cantidad,
      tipo: item.tipo,
      alto_riesgo: item.alto_riesgo,
      clase_lassa: item.clase_lassa || '',
      tipo_riesgo: item.tipo_riesgo || '',
      laboratorio: item.laboratorio || '',
      reg_sanitario: item.reg_sanitario || '',
      num_lote: item.num_lote || '',
      fecha_vencimiento: item.fecha_vencimiento ? item.fecha_vencimiento.split('T')[0] : '',
      stock_minimo: item.stock_minimo || 1
    });
    setShowForm(true);
  };

  const handleEliminar = async (id) => {
    if (confirm('¿Eliminar este item?')) {
      await deleteItem(id);
      fetchItems();
    }
  };

  const getRowClass = (item) => {
    const estado = getEstadoVencimiento(item.fecha_vencimiento);
    if (estado === 'vencido') return 'bg-red-50';
    if (estado === 'proximo') return 'bg-black text-white';
    if (item.cantidad <= item.stock_minimo) return 'bg-orange-50';
    return '';
  };

  const getTextClass = (item) => {
    const estado = getEstadoVencimiento(item.fecha_vencimiento);
    if (estado === 'proximo') return 'text-white';
    return '';
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Inventario</h2>
        {equipoSeleccionado && puedeEditar && (
          <button
            onClick={() => { setShowForm(!showForm); setEditando(null); }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
          >
            + Nuevo item
          </button>
        )}
      </div>

      {/* Leyenda */}
      <div className="flex gap-4 text-xs">
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-black inline-block"></span> Vence en menos de 4 meses</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-200 inline-block"></span> Vencido</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-orange-200 inline-block"></span> Bajo stock mínimo</span>
      </div>

      {/* Selector de equipo */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <label className="block text-sm text-gray-600 mb-1">Seleccionar equipo</label>
        <select
          value={equipoSeleccionado}
          onChange={(e) => setEquipoSeleccionado(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
        >
          <option value="">-- Seleccionar equipo --</option>
          {equipos.map(e => (
            <option key={e.id} value={e.id}>{e.nombre} · {e.servicio_nombre}</option>
          ))}
        </select>
      </div>

      {/* Formulario */}
      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">{editando ? 'Editar item' : 'Nuevo item'}</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Código</label>
              <input type="text" value={form.codigo}
                onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm text-gray-600 mb-1">Nombre *</label>
              <input type="text" value={form.nombre} required
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Cantidad *</label>
              <input type="number" value={form.cantidad} min={0} required
                onChange={(e) => setForm({ ...form, cantidad: parseInt(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Stock mínimo *</label>
              <input type="number" value={form.stock_minimo} min={1} required
                onChange={(e) => setForm({ ...form, stock_minimo: parseInt(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Tipo *</label>
              <select value={form.tipo} required
                onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                <option value="medicamento">Medicamento</option>
                <option value="dispositivo">Dispositivo médico</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Clase LASSA</label>
              <input type="text" value={form.clase_lassa}
                onChange={(e) => setForm({ ...form, clase_lassa: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Tipo de riesgo</label>
              <input type="text" value={form.tipo_riesgo}
                onChange={(e) => setForm({ ...form, tipo_riesgo: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Laboratorio *</label>
              <input type="text" value={form.laboratorio} required
                onChange={(e) => setForm({ ...form, laboratorio: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Registro sanitario *</label>
              <input type="text" value={form.reg_sanitario} required
                onChange={(e) => setForm({ ...form, reg_sanitario: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Número de lote *</label>
              <input type="text" value={form.num_lote} required
                onChange={(e) => setForm({ ...form, num_lote: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Fecha vencimiento</label>
              <input type="date" value={form.fecha_vencimiento}
                onChange={(e) => setForm({ ...form, fecha_vencimiento: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div className="flex items-center gap-2 mt-4">
              <input type="checkbox" id="alto_riesgo" checked={form.alto_riesgo}
                onChange={(e) => setForm({ ...form, alto_riesgo: e.target.checked })}
                className="w-4 h-4" />
              <label htmlFor="alto_riesgo" className="text-sm text-gray-600">Alto riesgo</label>
            </div>
            <div className="col-span-3 flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                {editando ? 'Guardar cambios' : 'Crear item'}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditando(null); }}
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-200">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lista de items */}
      {equipoSeleccionado && (
        <div className="bg-white rounded-lg border border-gray-200">
          {loading ? (
            <div className="text-center py-6 text-gray-500">Cargando...</div>
          ) : items.length === 0 ? (
            <div className="text-center py-6 text-gray-400">No hay items registrados</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-gray-600">Código</th>
                  <th className="px-4 py-3 text-left text-gray-600">Nombre</th>
                  <th className="px-4 py-3 text-left text-gray-600">Tipo</th>
                  <th className="px-4 py-3 text-left text-gray-600">Cantidad</th>
                  <th className="px-4 py-3 text-left text-gray-600">Stock mín.</th>
                  <th className="px-4 py-3 text-left text-gray-600">Vencimiento</th>
                  <th className="px-4 py-3 text-left text-gray-600">Alto riesgo</th>
                  {puedeEditar && <th className="px-4 py-3 text-left text-gray-600">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map(item => (
                  <tr key={item.id} className={getRowClass(item)}>
                    <td className={`px-4 py-3 ${getTextClass(item)} text-gray-600`}>{item.codigo}</td>
                    <td className={`px-4 py-3 font-medium ${getTextClass(item) || 'text-gray-800'}`}>{item.nombre}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full
                        ${item.tipo === 'medicamento' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                        {item.tipo}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-semibold ${item.cantidad <= item.stock_minimo ? 'text-red-600' : getTextClass(item) || 'text-gray-800'}`}>
                        {item.cantidad}
                      </span>
                    </td>
                    <td className={`px-4 py-3 ${getTextClass(item) || 'text-gray-600'}`}>{item.stock_minimo}</td>
                    <td className={`px-4 py-3 ${getTextClass(item) || 'text-gray-600'}`}>
                      {item.fecha_vencimiento
                        ? new Date(item.fecha_vencimiento).toLocaleDateString('es-CO')
                        : 'N/A'}
                    </td>
                    <td className="px-4 py-3">
                      {item.alto_riesgo
                        ? <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">Sí</span>
                        : <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full">No</span>}
                    </td>
                    {puedeEditar && (
                      <td className="px-4 py-3 flex gap-2">
                        <button onClick={() => handleEditar(item)} className="text-blue-600 hover:underline">Editar</button>
                        <button onClick={() => handleEliminar(item.id)} className="text-red-500 hover:underline">Eliminar</button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}