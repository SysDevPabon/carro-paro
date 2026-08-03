import React, { useState, useEffect } from 'react';
import {
  getEquipos, getItemsByEquipo, getMovimientosPendientes,
  getReposiciones, createReposicion
} from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Reposiciones() {
  const { usuario } = useAuth();
  const puedeRegistrar = ['admin', 'regente'].includes(usuario?.rol);

  const [reposiciones, setReposiciones] = useState([]);
  const [pendientes, setPendientes] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [equivalente, setEquivalente] = useState(false);

  const formVacio = {
    movimiento_id: '', item_id: '', item_repuesto_id: '',
    usuario_id: usuario?.id || '',
    cantidad: 1, laboratorio: '', reg_sanitario: '',
    num_lote: '', fecha_vencimiento: '',
    presentacion_repuesto: '', observaciones: ''
  };
  const [form, setForm] = useState(formVacio);
  const [equipoActual, setEquipoActual] = useState('');

const fetchData = async () => {
    const [rpRes, pdRes, eqRes] = await Promise.allSettled([
      getReposiciones(), getMovimientosPendientes(), getEquipos()
    ]);
    if (rpRes.status === 'fulfilled') setReposiciones(rpRes.value.data);
    if (pdRes.status === 'fulfilled') setPendientes(pdRes.value.data);
    if (eqRes.status === 'fulfilled') setEquipos(eqRes.value.data);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    if (equipoActual) {
      getItemsByEquipo(equipoActual).then(res => setItems(res.data));
    } else {
      setItems([]);
    }
  }, [equipoActual]);

  // Al elegir un movimiento pendiente, precarga sus datos
  const seleccionarMovimiento = (movimiento_id) => {
    const mov = pendientes.find(m => m.id === movimiento_id);
    if (!mov) {
      setForm({ ...form, movimiento_id: '' });
      return;
    }
    setEquipoActual(mov.equipo_id);
    setForm({
      ...form,
      movimiento_id,
      item_id: mov.item_id,
      item_repuesto_id: '',
      cantidad: mov.cantidad_usada
    });
    setEquivalente(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.item_id) return setError('Debe indicar qué producto se repone');
    if (!form.num_lote.trim()) return setError('El número de lote es obligatorio');
    if (equivalente && !form.item_repuesto_id) {
      return setError('Debe seleccionar el producto equivalente que se repuso');
    }

    try {
      const datos = { ...form };
      if (!equivalente) datos.item_repuesto_id = '';
      await createReposicion(datos);
      setForm(formVacio);
      setEquipoActual('');
      setEquivalente(false);
      setShowForm(false);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al registrar la reposición');
    }
  };

  const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500";

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Reposiciones</h2>
        {puedeRegistrar && (
          <button onClick={() => { setShowForm(!showForm); setError(''); setForm(formVacio); setEquivalente(false); }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
            + Nueva reposición
          </button>
        )}
      </div>

      {/* Aviso de pendientes */}
      {pendientes.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg px-4 py-3 text-sm text-orange-800">
          Hay <strong>{pendientes.length}</strong> {pendientes.length === 1 ? 'movimiento' : 'movimientos'} sin reposición registrada.
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">Registrar reposición</h3>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-sm text-gray-600 mb-1">Movimiento a reponer</label>
              <select value={form.movimiento_id}
                onChange={(e) => seleccionarMovimiento(e.target.value)}
                className={inputClass}>
                <option value="">-- Reposición sin movimiento previo --</option>
               {pendientes.map(m => (
                  <option key={m.id} value={m.id}>
                    MOV-{String(m.folio).padStart(4, '0')} · {new Date(m.fecha_hora).toLocaleDateString('es-CO')} · {m.item_nombre} ({m.cantidad_usada}) · {m.equipo_nombre}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-400 mt-1">
                Déjalo vacío si es una reposición directa, por ejemplo al retirar un lote vencido
              </p>
            </div>

            {!form.movimiento_id && (
              <>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Equipo *</label>
                  <select value={equipoActual} required
                    onChange={(e) => { setEquipoActual(e.target.value); setForm({ ...form, item_id: '' }); }}
                    className={inputClass}>
                    <option value="">-- Seleccionar equipo --</option>
                    {equipos.map(e => (
                      <option key={e.id} value={e.id}>{e.nombre} · {e.servicio_nombre}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Producto a reponer *</label>
                  <select value={form.item_id} required
                    onChange={(e) => setForm({ ...form, item_id: e.target.value })}
                    className={inputClass}>
                    <option value="">-- Seleccionar producto --</option>
                    {items.map(i => (
                      <option key={i.id} value={i.id}>{i.nombre}</option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {/* Producto equivalente */}
            <div className="col-span-2">
              <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <input type="checkbox" id="equivalente" checked={equivalente}
                  onChange={(e) => { setEquivalente(e.target.checked); setForm({ ...form, item_repuesto_id: '' }); }}
                  className="w-4 h-4" />
                <label htmlFor="equivalente" className="text-sm font-medium text-blue-800">
                  Se repuso un producto equivalente de otra marca o presentación
                </label>
              </div>
            </div>

            {equivalente && (
              <div className="col-span-2">
                <label className="block text-sm text-gray-600 mb-1">Producto equivalente repuesto *</label>
                <select value={form.item_repuesto_id} required
                  onChange={(e) => setForm({ ...form, item_repuesto_id: e.target.value })}
                  className={inputClass}>
                  <option value="">-- Seleccionar producto --</option>
                  {items.map(i => (
                    <option key={i.id} value={i.id}>{i.nombre}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-400 mt-1">
                  El stock ingresará al producto que selecciones aquí
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm text-gray-600 mb-1">Cantidad repuesta *</label>
              <input type="number" value={form.cantidad} min={1} required
                onChange={(e) => setForm({ ...form, cantidad: parseInt(e.target.value) || 1 })}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Número de lote *</label>
              <input type="text" value={form.num_lote} required
                onChange={(e) => setForm({ ...form, num_lote: e.target.value })}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Fecha de vencimiento</label>
              <input type="date" value={form.fecha_vencimiento}
                onChange={(e) => setForm({ ...form, fecha_vencimiento: e.target.value })}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Registro sanitario (INVIMA)</label>
              <input type="text" value={form.reg_sanitario}
                onChange={(e) => setForm({ ...form, reg_sanitario: e.target.value })}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Laboratorio</label>
              <input type="text" value={form.laboratorio}
                onChange={(e) => setForm({ ...form, laboratorio: e.target.value })}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Presentación</label>
              <input type="text" value={form.presentacion_repuesto}
                placeholder="Ej: Ampolla x 1 mL sol. iny"
                onChange={(e) => setForm({ ...form, presentacion_repuesto: e.target.value })}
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
                Registrar reposición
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
        {reposiciones.length === 0 ? (
          <div className="text-center py-6 text-gray-400">No hay reposiciones registradas</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-gray-600">Movimiento</th>
                <th className="px-4 py-3 text-left text-gray-600">Fecha y hora</th>
                <th className="px-4 py-3 text-left text-gray-600">Producto repuesto</th>
                <th className="px-4 py-3 text-left text-gray-600">Cantidad</th>
                <th className="px-4 py-3 text-left text-gray-600">Lote</th>
                <th className="px-4 py-3 text-left text-gray-600">INVIMA</th>
                <th className="px-4 py-3 text-left text-gray-600">Vencimiento</th>
                <th className="px-4 py-3 text-left text-gray-600">Responsable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {reposiciones.map(r => {
                const esEquivalente = r.item_repuesto_id && r.item_repuesto_id !== r.item_id;
                return (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-gray-500 text-xs">
                      {r.movimiento_folio ? `MOV-${String(r.movimiento_folio).padStart(4, '0')}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {new Date(r.fecha_hora).toLocaleString('es-CO')}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-gray-800">{r.item_repuesto_nombre}</span>
                      {esEquivalente && (
                        <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                          equivalente
                        </span>
                      )}
                      {esEquivalente && (
                        <p className="text-xs text-gray-400">en lugar de {r.item_nombre}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-green-600 font-semibold">+{r.cantidad}</td>
                    <td className="px-4 py-3 text-gray-600">{r.num_lote}</td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{r.reg_sanitario || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {r.fecha_vencimiento
                        ? new Date(r.fecha_vencimiento).toLocaleDateString('es-CO')
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{r.usuario_nombre}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}