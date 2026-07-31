import React, { useState, useEffect } from 'react';
import {
  getEquipos, getItemsByEquipo, createItem, updateItem, deleteItem,
  createLote, updateLote, deleteLote
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ChevronDown, ChevronRight, Plus, Pencil, Trash2 } from 'lucide-react';

const CATEGORIAS = [
  { valor: 'medicamentos', label: 'Medicamentos' },
  { valor: 'medicamentos_control', label: 'Medicamentos de control' },
  { valor: 'liquidos', label: 'Líquidos' },
  { valor: 'insumos', label: 'Insumos' },
  { valor: 'insumos_via_aerea', label: 'Insumos vía aérea' },
  { valor: 'insumos_adicionales', label: 'Insumos adicionales' },
];

const UNIDADES = ['ampolla', 'unidad', 'par', 'frasco', 'bolsa'];

const hoy = new Date();
const en4Meses = new Date(); en4Meses.setMonth(en4Meses.getMonth() + 4);

const estadoLote = (fecha) => {
  if (!fecha) return 'ok';
  const f = new Date(fecha);
  if (f <= hoy) return 'vencido';
  if (f <= en4Meses) return 'proximo';
  return 'ok';
};

const formItemVacio = {
  codigo: '', nombre: '', tipo: 'medicamento', categoria: 'medicamentos',
  orden: 0, unidad_medida: 'ampolla', stock_minimo: 1, alto_riesgo: false,
  clase_lassa: '', tipo_riesgo: '', laboratorio: '', reg_sanitario: '',
  num_lote: '', cantidad: 0, fecha_vencimiento: ''
};

const formLoteVacio = { num_lote: '', cantidad: 1, fecha_vencimiento: '' };

export default function Items() {
  const { usuario } = useAuth();
  const puedeEditar = ['admin', 'regente'].includes(usuario?.rol);

  const [equipos, setEquipos] = useState([]);
  const [items, setItems] = useState([]);
  const [equipoSeleccionado, setEquipoSeleccionado] = useState('');
  const [loading, setLoading] = useState(false);
  const [expandidos, setExpandidos] = useState({});

  const [showFormItem, setShowFormItem] = useState(false);
  const [editandoItem, setEditandoItem] = useState(null);
  const [formItem, setFormItem] = useState(formItemVacio);

  const [formLoteAbierto, setFormLoteAbierto] = useState(null);
  const [editandoLote, setEditandoLote] = useState(null);
  const [formLote, setFormLote] = useState(formLoteVacio);

  const [error, setError] = useState('');

  useEffect(() => {
    getEquipos().then(res => setEquipos(res.data));
  }, []);

  const fetchItems = () => {
    if (!equipoSeleccionado) return;
    setLoading(true);
    getItemsByEquipo(equipoSeleccionado)
      .then(res => setItems(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchItems(); }, [equipoSeleccionado]);

  const toggle = (id) => setExpandidos(prev => ({ ...prev, [id]: !prev[id] }));

  // ---- Producto ----
  const guardarItem = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editandoItem) {
        await updateItem(editandoItem.id, formItem);
      } else {
        await createItem({ ...formItem, equipo_id: equipoSeleccionado });
      }
      setShowFormItem(false);
      setEditandoItem(null);
      setFormItem(formItemVacio);
      fetchItems();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar el producto');
    }
  };

  const editarItem = (item) => {
    setEditandoItem(item);
    setFormItem({
      codigo: item.codigo || '', nombre: item.nombre, tipo: item.tipo || 'medicamento',
      categoria: item.categoria || 'medicamentos', orden: item.orden || 0,
      unidad_medida: item.unidad_medida || 'unidad', stock_minimo: item.stock_minimo || 1,
      alto_riesgo: item.alto_riesgo, clase_lassa: item.clase_lassa || '',
      tipo_riesgo: item.tipo_riesgo || '', laboratorio: item.laboratorio || '',
      reg_sanitario: item.reg_sanitario || '',
      num_lote: '', cantidad: 0, fecha_vencimiento: ''
    });
    setShowFormItem(true);
    setFormLoteAbierto(null);
  };

  const eliminarItem = async (id) => {
    if (!confirm('¿Eliminar este producto y todos sus lotes?')) return;
    try {
      await deleteItem(id);
      fetchItems();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al eliminar');
    }
  };

  // ---- Lotes ----
  const guardarLote = async (e, item_id) => {
    e.preventDefault();
    setError('');
    try {
      if (editandoLote) {
        await updateLote(editandoLote.id, formLote);
      } else {
        await createLote({ ...formLote, item_id });
      }
      setFormLoteAbierto(null);
      setEditandoLote(null);
      setFormLote(formLoteVacio);
      fetchItems();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar el lote');
    }
  };

  const editarLote = (lote, item_id) => {
    setEditandoLote(lote);
    setFormLote({
      num_lote: lote.num_lote || '',
      cantidad: lote.cantidad,
      fecha_vencimiento: lote.fecha_vencimiento ? lote.fecha_vencimiento.split('T')[0] : ''
    });
    setFormLoteAbierto(item_id);
    setShowFormItem(false);
  };

  const eliminarLote = async (id) => {
    if (!confirm('¿Eliminar este lote?')) return;
    try {
      await deleteLote(id);
      fetchItems();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al eliminar el lote');
    }
  };

  const porCategoria = CATEGORIAS
    .map(cat => ({ ...cat, items: items.filter(i => i.categoria === cat.valor) }))
    .filter(cat => cat.items.length > 0);

  const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500";

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Inventario</h2>
        {equipoSeleccionado && puedeEditar && (
          <button
            onClick={() => { setShowFormItem(!showFormItem); setEditandoItem(null); setFormItem(formItemVacio); setFormLoteAbierto(null); }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
          >
            + Nuevo producto
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="flex gap-4 text-xs text-gray-600 flex-wrap">
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-gray-900 inline-block"></span> Vence en 4 meses o menos</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-300 inline-block"></span> Vencido</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-orange-300 inline-block"></span> Bajo stock mínimo</span>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <label className="block text-sm text-gray-600 mb-1">Seleccionar equipo</label>
        <select value={equipoSeleccionado}
          onChange={(e) => { setEquipoSeleccionado(e.target.value); setExpandidos({}); }}
          className={inputClass}>
          <option value="">-- Seleccionar equipo --</option>
          {equipos.map(e => (
            <option key={e.id} value={e.id}>{e.nombre} · {e.servicio_nombre}</option>
          ))}
        </select>
      </div>

      {showFormItem && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">
            {editandoItem ? 'Editar producto' : 'Nuevo producto'}
          </h3>
          <form onSubmit={guardarItem} className="grid grid-cols-4 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">N° orden</label>
              <input type="number" value={formItem.orden} min={0}
                onChange={(e) => setFormItem({ ...formItem, orden: parseInt(e.target.value) || 0 })}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Código</label>
              <input type="text" value={formItem.codigo}
                onChange={(e) => setFormItem({ ...formItem, codigo: e.target.value })}
                className={inputClass} />
            </div>
            <div className="col-span-2">
              <label className="block text-sm text-gray-600 mb-1">Nombre y concentración *</label>
              <input type="text" value={formItem.nombre} required
                placeholder="Ej: Adrenalina equivalente a epinefrina 1 mg x 1 ml sol. iny"
                onChange={(e) => setFormItem({ ...formItem, nombre: e.target.value })}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Categoría *</label>
              <select value={formItem.categoria} required
                onChange={(e) => setFormItem({ ...formItem, categoria: e.target.value })}
                className={inputClass}>
                {CATEGORIAS.map(c => <option key={c.valor} value={c.valor}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Tipo *</label>
              <select value={formItem.tipo} required
                onChange={(e) => setFormItem({ ...formItem, tipo: e.target.value })}
                className={inputClass}>
                <option value="medicamento">Medicamento</option>
                <option value="dispositivo">Dispositivo médico</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Unidad de medida *</label>
              <select value={formItem.unidad_medida} required
                onChange={(e) => setFormItem({ ...formItem, unidad_medida: e.target.value })}
                className={inputClass}>
                {UNIDADES.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Stock mínimo *</label>
              <input type="number" value={formItem.stock_minimo} min={0} required
                onChange={(e) => setFormItem({ ...formItem, stock_minimo: parseInt(e.target.value) || 0 })}
                className={inputClass} />
            </div>
            <div className="col-span-2">
              <label className="block text-sm text-gray-600 mb-1">Laboratorio</label>
              <input type="text" value={formItem.laboratorio}
                onChange={(e) => setFormItem({ ...formItem, laboratorio: e.target.value })}
                className={inputClass} />
            </div>
            <div className="col-span-2">
              <label className="block text-sm text-gray-600 mb-1">Registro sanitario</label>
              <input type="text" value={formItem.reg_sanitario}
                onChange={(e) => setFormItem({ ...formItem, reg_sanitario: e.target.value })}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Clase LASSA</label>
              <input type="text" value={formItem.clase_lassa}
                onChange={(e) => setFormItem({ ...formItem, clase_lassa: e.target.value })}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Tipo de riesgo</label>
              <input type="text" value={formItem.tipo_riesgo}
                onChange={(e) => setFormItem({ ...formItem, tipo_riesgo: e.target.value })}
                className={inputClass} />
            </div>
            <div className="flex items-center gap-2 mt-6">
              <input type="checkbox" id="alto_riesgo" checked={formItem.alto_riesgo}
                onChange={(e) => setFormItem({ ...formItem, alto_riesgo: e.target.checked })}
                className="w-4 h-4" />
              <label htmlFor="alto_riesgo" className="text-sm text-gray-600">Alto riesgo</label>
            </div>

            {!editandoItem && (
              <div className="col-span-4 border-t border-gray-200 pt-3 mt-1">
                <p className="text-sm font-medium text-gray-700 mb-2">Lote inicial (opcional)</p>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Número de lote</label>
                    <input type="text" value={formItem.num_lote}
                      onChange={(e) => setFormItem({ ...formItem, num_lote: e.target.value })}
                      className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Cantidad</label>
                    <input type="number" value={formItem.cantidad} min={0}
                      onChange={(e) => setFormItem({ ...formItem, cantidad: parseInt(e.target.value) || 0 })}
                      className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Fecha vencimiento</label>
                    <input type="date" value={formItem.fecha_vencimiento}
                      onChange={(e) => setFormItem({ ...formItem, fecha_vencimiento: e.target.value })}
                      className={inputClass} />
                  </div>
                </div>
              </div>
            )}

            <div className="col-span-4 flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                {editandoItem ? 'Guardar cambios' : 'Crear producto'}
              </button>
              <button type="button" onClick={() => { setShowFormItem(false); setEditandoItem(null); }}
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-200">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {equipoSeleccionado && (
        loading ? (
          <div className="bg-white rounded-lg border border-gray-200 text-center py-6 text-gray-500">Cargando...</div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 text-center py-6 text-gray-400">
            No hay productos registrados en este equipo
          </div>
        ) : (
          porCategoria.map(cat => (
            <div key={cat.valor} className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="px-4 py-2 bg-gray-100 border-b border-gray-200">
                <h3 className="font-semibold text-gray-700 text-sm uppercase tracking-wide">{cat.label}</h3>
              </div>

              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-3 py-2 text-left text-gray-600 w-10"></th>
                    <th className="px-3 py-2 text-left text-gray-600 w-12">N°</th>
                    <th className="px-3 py-2 text-left text-gray-600">Producto</th>
                    <th className="px-3 py-2 text-left text-gray-600">Total</th>
                    <th className="px-3 py-2 text-left text-gray-600">Stock mín.</th>
                    <th className="px-3 py-2 text-left text-gray-600">Lotes</th>
                    <th className="px-3 py-2 text-left text-gray-600">Próximo vence</th>
                    {puedeEditar && <th className="px-3 py-2 text-left text-gray-600">Acciones</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {cat.items.map(item => {
                    const bajoStock = item.cantidad_total <= item.stock_minimo;
                    const estado = estadoLote(item.proximo_vencimiento);
                    return (
                      <React.Fragment key={item.id}>
                        <tr className={bajoStock ? 'bg-orange-50' : ''}>
                          <td className="px-3 py-2">
                            <button onClick={() => toggle(item.id)} className="text-gray-500 hover:text-gray-800">
                              {expandidos[item.id] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            </button>
                          </td>
                          <td className="px-3 py-2 text-gray-500">{item.orden || '—'}</td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-800">{item.nombre}</span>
                              {item.alto_riesgo && (
                                <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Alto riesgo</span>
                              )}
                            </div>
                            {item.codigo && <span className="text-xs text-gray-400">{item.codigo}</span>}
                          </td>
                          <td className="px-3 py-2">
                            <span className={`font-semibold ${bajoStock ? 'text-red-600' : 'text-gray-800'}`}>
                              {item.cantidad_total}
                            </span>
                            <span className="text-gray-500 text-xs"> {item.unidad_medida}</span>
                          </td>
                          <td className="px-3 py-2 text-gray-600">{item.stock_minimo}</td>
                          <td className="px-3 py-2 text-gray-600">
                            {item.lotes_con_stock}
                            {item.num_lotes > item.lotes_con_stock && (
                              <span className="text-gray-400 text-xs"> de {item.num_lotes}</span>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            {item.proximo_vencimiento ? (
                              <span className={`text-xs px-2 py-1 rounded font-medium
                                ${estado === 'vencido' ? 'bg-red-200 text-red-800'
                                  : estado === 'proximo' ? 'bg-gray-900 text-white'
                                  : 'text-gray-600'}`}>
                                {new Date(item.proximo_vencimiento).toLocaleDateString('es-CO')}
                              </span>
                            ) : item.cantidad_total === 0 ? (
                              <span className="text-xs text-red-600 font-medium">Sin existencias</span>
                            ) : (
                              <span className="text-gray-400 text-xs">Sin fecha</span>
                            )}
                          </td>
                          {puedeEditar && (
                            <td className="px-3 py-2">
                              <div className="flex gap-2">
                                <button onClick={() => { setFormLoteAbierto(item.id); setEditandoLote(null); setFormLote(formLoteVacio); setExpandidos(p => ({ ...p, [item.id]: true })); }}
                                  className="text-green-600 hover:text-green-800" title="Agregar lote">
                                  <Plus size={16} />
                                </button>
                                <button onClick={() => editarItem(item)}
                                  className="text-blue-600 hover:text-blue-800" title="Editar producto">
                                  <Pencil size={16} />
                                </button>
                                <button onClick={() => eliminarItem(item.id)}
                                  className="text-red-500 hover:text-red-700" title="Eliminar producto">
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>

                        {expandidos[item.id] && (
                          <tr>
                            <td colSpan={puedeEditar ? 8 : 7} className="px-3 py-3 bg-gray-50">
                              {formLoteAbierto === item.id && (
                                <form onSubmit={(e) => guardarLote(e, item.id)}
                                  className="flex gap-2 items-end mb-3 p-3 bg-white border border-blue-200 rounded-lg">
                                  <div className="flex-1">
                                    <label className="block text-xs text-gray-600 mb-1">Número de lote *</label>
                                    <input type="text" value={formLote.num_lote} required
                                      onChange={(e) => setFormLote({ ...formLote, num_lote: e.target.value })}
                                      className="w-full border border-gray-300 rounded px-2 py-1 text-sm" />
                                  </div>
                                  <div className="w-28">
                                    <label className="block text-xs text-gray-600 mb-1">Cantidad *</label>
                                    <input type="number" value={formLote.cantidad} min={0} required
                                      onChange={(e) => setFormLote({ ...formLote, cantidad: parseInt(e.target.value) || 0 })}
                                      className="w-full border border-gray-300 rounded px-2 py-1 text-sm" />
                                  </div>
                                  <div className="w-40">
                                    <label className="block text-xs text-gray-600 mb-1">Vencimiento</label>
                                    <input type="date" value={formLote.fecha_vencimiento}
                                      onChange={(e) => setFormLote({ ...formLote, fecha_vencimiento: e.target.value })}
                                      className="w-full border border-gray-300 rounded px-2 py-1 text-sm" />
                                  </div>
                                  <button type="submit" className="bg-blue-600 text-white px-3 py-1.5 rounded text-sm hover:bg-blue-700">
                                    {editandoLote ? 'Guardar' : 'Agregar'}
                                  </button>
                                  <button type="button" onClick={() => { setFormLoteAbierto(null); setEditandoLote(null); }}
                                    className="bg-gray-100 text-gray-700 px-3 py-1.5 rounded text-sm hover:bg-gray-200">
                                    Cancelar
                                  </button>
                                </form>
                              )}

                              {(!item.lotes || item.lotes.length === 0) ? (
                                <p className="text-xs text-gray-400 py-2">Este producto no tiene lotes registrados</p>
                              ) : (
                                <table className="w-full text-xs">
                                  <thead>
                                    <tr className="text-gray-500 border-b border-gray-200">
                                      <th className="px-2 py-1 text-left">Lote</th>
                                      <th className="px-2 py-1 text-left">Cantidad</th>
                                      <th className="px-2 py-1 text-left">Vencimiento</th>
                                      <th className="px-2 py-1 text-left">Estado</th>
                                      {puedeEditar && <th className="px-2 py-1 text-left">Acciones</th>}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {item.lotes.map(lote => {
                                      const est = estadoLote(lote.fecha_vencimiento);
                                      const agotado = lote.cantidad === 0;
                                      return (
                                        <tr key={lote.id}
                                          className={agotado ? 'text-gray-400'
                                            : est === 'vencido' ? 'bg-red-100'
                                            : est === 'proximo' ? 'bg-gray-900 text-white' : ''}>
                                          <td className="px-2 py-1.5 font-medium">{lote.num_lote}</td>
                                          <td className="px-2 py-1.5">{lote.cantidad} {item.unidad_medida}</td>
                                          <td className="px-2 py-1.5">
                                            {lote.fecha_vencimiento
                                              ? new Date(lote.fecha_vencimiento).toLocaleDateString('es-CO')
                                              : 'N/A'}
                                          </td>
                                          <td className="px-2 py-1.5">
                                            {agotado ? 'Agotado'
                                              : est === 'vencido' ? 'Vencido'
                                              : est === 'proximo' ? 'Próximo a vencer'
                                              : 'Vigente'}
                                          </td>
                                          {puedeEditar && (
                                            <td className="px-2 py-1.5">
                                              <div className="flex gap-2">
                                                <button onClick={() => editarLote(lote, item.id)}
                                                  className={!agotado && est === 'proximo' ? 'text-blue-300 hover:text-white' : 'text-blue-600 hover:underline'}>
                                                  Editar
                                                </button>
                                                <button onClick={() => eliminarLote(lote.id)}
                                                  className={!agotado && est === 'proximo' ? 'text-red-300 hover:text-white' : 'text-red-500 hover:underline'}>
                                                  Eliminar
                                                </button>
                                              </div>
                                            </td>
                                          )}
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))
        )
      )}
    </div>
  );
}