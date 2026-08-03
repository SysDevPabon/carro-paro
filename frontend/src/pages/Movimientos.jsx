import React, { useState, useEffect } from 'react';
import {
  getEquipos, getItemsByEquipo, getMovimientos, createMovimiento
} from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Movimientos() {
  const { usuario } = useAuth();
  const puedeRegistrar = ['admin', 'enfermeria'].includes(usuario?.rol);

  const [movimientos, setMovimientos] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const formVacio = {
    equipo_id: '', item_id: '', lote_id: '',
    usuario_id: usuario?.id || '',
    cantidad_usada: 1, descripcion: '',
    nombre_paciente: '', observaciones: ''
  };
  const [form, setForm] = useState(formVacio);

  const fetchData = async () => {
    try {
      const [mvRes, eqRes] = await Promise.all([getMovimientos(), getEquipos()]);
      setMovimientos(mvRes.data);
      setEquipos(eqRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Al cambiar de equipo, cargar sus productos
  useEffect(() => {
    if (form.equipo_id) {
      getItemsByEquipo(form.equipo_id).then(res => setItems(res.data));
    } else {
      setItems([]);
    }
  }, [form.equipo_id]);

  const itemSeleccionado = items.find(i => i.id === form.item_id);
  const lotesDisponibles = (itemSeleccionado?.lotes || []).filter(l => l.cantidad > 0);
  const loteSeleccionado = lotesDisponibles.find(l => l.id === form.lote_id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.lote_id) return setError('Debe seleccionar el lote del que se usó el producto');
    if (!form.descripcion.trim()) return setError('Debe describir el motivo del uso');
    if (loteSeleccionado && form.cantidad_usada > loteSeleccionado.cantidad) {
      return setError(`El lote seleccionado solo tiene ${loteSeleccionado.cantidad} disponibles`);
    }

    try {
      const { item_id, ...datos } = form;
      await createMovimiento(datos);
      setForm(formVacio);
      setShowForm(false);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al registrar el movimiento');
    }
  };

  const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500";

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Movimientos</h2>
        {puedeRegistrar && (
          <button onClick={() => { setShowForm(!showForm); setError(''); setForm(formVacio); }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
            + Registrar uso
          </button>
        )}
      </div>

      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">Registrar uso de producto</h3>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Equipo *</label>
              <select value={form.equipo_id} required
                onChange={(e) => setForm({ ...form, equipo_id: e.target.value, item_id: '', lote_id: '' })}
                className={inputClass}>
                <option value="">-- Seleccionar equipo --</option>
                {equipos.map(e => (
                  <option key={e.id} value={e.id}>{e.nombre} · {e.servicio_nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Producto *</label>
              <select value={form.item_id} required
                onChange={(e) => setForm({ ...form, item_id: e.target.value, lote_id: '' })}
                className={inputClass}>
                <option value="">-- Seleccionar producto --</option>
                {items.map(i => (
                  <option key={i.id} value={i.id}>
                    {i.nombre} ({i.cantidad_total} {i.unidad_medida})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Lote *</label>
              <select value={form.lote_id} required disabled={!form.item_id}
                onChange={(e) => setForm({ ...form, lote_id: e.target.value })}
                className={`${inputClass} disabled:bg-gray-100`}>
                <option value="">
                  {!form.item_id ? '-- Seleccione un producto primero --'
                    : lotesDisponibles.length === 0 ? '-- Sin lotes disponibles --'
                    : '-- Seleccionar lote --'}
                </option>
                {lotesDisponibles.map(l => (
                  <option key={l.id} value={l.id}>
                    {l.num_lote} · {l.cantidad} disp.
                    {l.fecha_vencimiento ? ` · vence ${new Date(l.fecha_vencimiento).toLocaleDateString('es-CO')}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Cantidad usada *</label>
              <input type="number" value={form.cantidad_usada} min={1} required
                max={loteSeleccionado?.cantidad || undefined}
                onChange={(e) => setForm({ ...form, cantidad_usada: parseInt(e.target.value) || 1 })}
                className={inputClass} />
              {loteSeleccionado && (
                <p className="text-xs text-gray-500 mt-1">
                  Disponible en el lote: {loteSeleccionado.cantidad}
                </p>
              )}
            </div>
            <div className="col-span-2">
              <label className="block text-sm text-gray-600 mb-1">Nombre del paciente</label>
              <input type="text" value={form.nombre_paciente}
                placeholder="Nombre completo del paciente atendido"
                onChange={(e) => setForm({ ...form, nombre_paciente: e.target.value })}
                className={inputClass} />
            </div>
            <div className="col-span-2">
              <label className="block text-sm text-gray-600 mb-1">Motivo del uso *</label>
              <input type="text" value={form.descripcion} required
                placeholder="Ej: Atención código azul, sala 4"
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                className={inputClass} />
            </div>
            <div className="col-span-2">
              <label className="block text-sm text-gray-600 mb-1">Observaciones</label>
              <textarea value={form.observaciones} rows={2}
                onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
                className={inputClass} />
            </div>

            <div className="col-span-2 flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                Registrar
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
      <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
        {movimientos.length === 0 ? (
          <div className="text-center py-6 text-gray-400">No hay movimientos registrados</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-gray-600">N°</th>
                <th className="px-4 py-3 text-left text-gray-600">Fecha y hora</th>
                <th className="px-4 py-3 text-left text-gray-600">Equipo</th>
                <th className="px-4 py-3 text-left text-gray-600">Producto</th>
                <th className="px-4 py-3 text-left text-gray-600">Lote</th>
                <th className="px-4 py-3 text-left text-gray-600">Cantidad</th>
                <th className="px-4 py-3 text-left text-gray-600">Motivo</th>
                <th className="px-4 py-3 text-left text-gray-600">Responsable</th>
                <th className="px-4 py-3 text-left text-gray-600">Reposición</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {movimientos.map(m => (
                <tr key={m.id} className="hover:bg-gray-50">
                   <td className="px-4 py-3 font-mono text-gray-500 text-xs">
                    MOV-{String(m.folio).padStart(4, '0')}
                  </td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    {new Date(m.fecha_hora).toLocaleString('es-CO')}
                  </td>
                  <td className="px-4 py-3 text-gray-800">{m.equipo_nombre}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">{m.item_nombre}</td>
                  <td className="px-4 py-3 text-gray-600">{m.num_lote || '—'}</td>
                  <td className="px-4 py-3 text-red-600 font-semibold">-{m.cantidad_usada}</td>
                  <td className="px-4 py-3 text-gray-600">{m.descripcion}</td>
                  <td className="px-4 py-3 text-gray-600">{m.usuario_nombre}</td>
                  <td className="px-4 py-3">
                    {m.tiene_reposicion > 0
                      ? <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">Repuesto</span>
                      : <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded-full">Pendiente</span>}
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