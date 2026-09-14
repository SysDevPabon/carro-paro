import React, { useState, useEffect } from 'react';
import {
  getEquiposBiomedicos, createEquipoBiomedico, updateEquipoBiomedico,
  getMovimientosBiomedico, getMantenimientosByEquipo, createMantenimiento,
  getEquipos
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ChevronDown, ChevronRight, Wrench } from 'lucide-react';

const formEBVacio = {
  nombre: '', marca: '', modelo: '', serial: '', numero_activo_fijo: '', equipo_id: '', observaciones: ''
};
const formMantVacio = { fecha_mantenimiento: '', tipo: 'Preventivo', descripcion: '', proxima_fecha: '' };

export default function EquiposBiomedicos() {
  const { usuario } = useAuth();
  const puedeGestionar = ['admin', 'regente', 'biomedico'].includes(usuario?.rol);

  const [lista, setLista] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState(null);
  const [formEB, setFormEB] = useState(formEBVacio);

  const [expandido, setExpandido] = useState({});
  const [movimientos, setMovimientos] = useState({});
  const [mantenimientos, setMantenimientos] = useState({});

  const [formMantAbierto, setFormMantAbierto] = useState(null);
  const [formMant, setFormMant] = useState(formMantVacio);

  const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500";

  const cargarTodo = async () => {
    try {
      const [ebRes, eqRes] = await Promise.all([getEquiposBiomedicos(), getEquipos()]);
      setLista(ebRes.data);
      setEquipos(eqRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargarTodo(); }, []);

  const toggle = async (id) => {
    const abrir = !expandido[id];
    setExpandido(prev => ({ ...prev, [id]: abrir }));
    if (abrir && !movimientos[id]) {
      const [movRes, mantRes] = await Promise.all([getMovimientosBiomedico(id), getMantenimientosByEquipo(id)]);
      setMovimientos(prev => ({ ...prev, [id]: movRes.data }));
      setMantenimientos(prev => ({ ...prev, [id]: mantRes.data }));
    }
  };

  const recargarHistorial = async (id) => {
    const [movRes, mantRes] = await Promise.all([getMovimientosBiomedico(id), getMantenimientosByEquipo(id)]);
    setMovimientos(prev => ({ ...prev, [id]: movRes.data }));
    setMantenimientos(prev => ({ ...prev, [id]: mantRes.data }));
  };

  const abrirNuevo = () => {
    setEditando(null);
    setFormEB(formEBVacio);
    setShowForm(true);
    setError('');
  };

  const abrirEditar = (eb) => {
    setEditando(eb);
    setFormEB({
      nombre: eb.nombre, marca: eb.marca || '', modelo: eb.modelo || '',
      serial: eb.serial, numero_activo_fijo: eb.numero_activo_fijo || '',
      equipo_id: eb.equipo_id || '', observaciones: ''
    });
    setShowForm(true);
    setError('');
  };

  const guardarEB = async (e) => {
    e.preventDefault();
    setError('');
    if (!formEB.nombre.trim()) return setError('El nombre es obligatorio');
    if (!formEB.serial.trim()) return setError('El número de serie es obligatorio');
    try {
      if (editando) {
        await updateEquipoBiomedico(editando.id, { ...formEB, activo: true });
      } else {
        await createEquipoBiomedico(formEB);
      }
      setShowForm(false);
      cargarTodo();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar el equipo biomédico');
    }
  };

  const guardarMantenimiento = async (e, equipo_biomedico_id) => {
    e.preventDefault();
    setError('');
    if (!formMant.fecha_mantenimiento) return setError('La fecha de mantenimiento es obligatoria');
    try {
      await createMantenimiento({ ...formMant, equipo_biomedico_id });
      setFormMantAbierto(null);
      setFormMant(formMantVacio);
      recargarHistorial(equipo_biomedico_id);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al registrar el mantenimiento');
    }
  };

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Equipos biomédicos</h2>
          <p className="text-sm text-gray-500 mt-1">Desfibriladores, laringoscopios y demás equipos asignables a un carro de paro.</p>
        </div>
        {puedeGestionar && (
          <button onClick={abrirNuevo} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
            + Nuevo equipo biomédico
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>
      )}

      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">{editando ? 'Editar equipo biomédico' : 'Nuevo equipo biomédico'}</h3>
          <form onSubmit={guardarEB} className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Nombre *</label>
              <input type="text" value={formEB.nombre} placeholder="Ej: Desfibrilador"
                onChange={(e) => setFormEB({ ...formEB, nombre: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Número de serie *</label>
              <input type="text" value={formEB.serial}
                onChange={(e) => setFormEB({ ...formEB, serial: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Marca</label>
              <input type="text" value={formEB.marca}
                onChange={(e) => setFormEB({ ...formEB, marca: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Modelo</label>
              <input type="text" value={formEB.modelo}
                onChange={(e) => setFormEB({ ...formEB, modelo: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Número de activo fijo</label>
              <input type="text" value={formEB.numero_activo_fijo} placeholder="Ej: AF-2026-0134"
                onChange={(e) => setFormEB({ ...formEB, numero_activo_fijo: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Asignar a equipo de emergencia</label>
              <select value={formEB.equipo_id}
                onChange={(e) => setFormEB({ ...formEB, equipo_id: e.target.value })} className={inputClass}>
                <option value="">-- Sin asignar (bodega / mantenimiento) --</option>
                {equipos.map(eq => <option key={eq.id} value={eq.id}>{eq.nombre} · {eq.servicio_nombre}</option>)}
              </select>
            </div>
            <div className="col-span-2 flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                {editando ? 'Guardar cambios' : 'Crear equipo biomédico'}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-200">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
        {lista.length === 0 ? (
          <div className="text-center py-6 text-gray-400">No hay equipos biomédicos registrados</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-3 py-2 text-left text-gray-600 w-8"></th>
                <th className="px-3 py-2 text-left text-gray-600">Nombre</th>
                <th className="px-3 py-2 text-left text-gray-600">Marca / Modelo</th>
                <th className="px-3 py-2 text-left text-gray-600">Serial</th>
                <th className="px-3 py-2 text-left text-gray-600">Activo fijo</th>
                <th className="px-3 py-2 text-left text-gray-600">Asignado a</th>
                {puedeGestionar && <th className="px-3 py-2 text-left text-gray-600">Acciones</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {lista.map(eb => (
                <React.Fragment key={eb.id}>
                  <tr>
                    <td className="px-3 py-2">
                      <button onClick={() => toggle(eb.id)} className="text-gray-500 hover:text-gray-800">
                        {expandido[eb.id] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </button>
                    </td>
                    <td className="px-3 py-2 font-medium text-gray-800">{eb.nombre}</td>
                    <td className="px-3 py-2 text-gray-600">{[eb.marca, eb.modelo].filter(Boolean).join(' · ') || '—'}</td>
                    <td className="px-3 py-2 text-gray-600 font-mono text-xs">{eb.serial}</td>
                    <td className="px-3 py-2 text-gray-600 font-mono text-xs">{eb.numero_activo_fijo || '—'}</td>
                    <td className="px-3 py-2">
                      {eb.equipo_id ? (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                          {eb.equipo_nombre} · {eb.servicio_nombre}
                        </span>
                      ) : (
                        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full">Sin asignar</span>
                      )}
                    </td>
                    {puedeGestionar && (
                      <td className="px-3 py-2">
                        <button onClick={() => abrirEditar(eb)} className="text-xs text-blue-600 hover:underline">
                          Editar / Reasignar
                        </button>
                      </td>
                    )}
                  </tr>

                  {expandido[eb.id] && (
                    <tr>
                      <td colSpan={puedeGestionar ? 7 : 6} className="px-3 py-3 bg-gray-50">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-xs font-semibold text-gray-700 mb-2">Historial de movimientos</p>
                            {!movimientos[eb.id] || movimientos[eb.id].length === 0 ? (
                              <p className="text-xs text-gray-400">Sin movimientos registrados</p>
                            ) : (
                              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                                {movimientos[eb.id].map(m => (
                                  <div key={m.id} className="text-xs bg-white border border-gray-200 rounded px-2 py-1.5">
                                    <p className="text-gray-800">
                                      {m.equipo_nombre ? `Asignado a ${m.equipo_nombre}` : 'Desasignado (bodega/mantenimiento)'}
                                    </p>
                                    <p className="text-gray-400">
                                      {new Date(m.fecha_hora).toLocaleString('es-CO')} · {m.usuario_nombre}
                                    </p>
                                    {m.observaciones && <p className="text-gray-500 italic">{m.observaciones}</p>}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div>
                            <div className="flex justify-between items-center mb-2">
                              <p className="text-xs font-semibold text-gray-700">Historial de mantenimientos</p>
                              {puedeGestionar && (
                                <button
                                  onClick={() => { setFormMantAbierto(eb.id); setFormMant(formMantVacio); }}
                                  className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                                  <Wrench size={12} /> Registrar
                                </button>
                              )}
                            </div>

                            {formMantAbierto === eb.id && (
                              <form onSubmit={(e) => guardarMantenimiento(e, eb.id)}
                                className="bg-white border border-blue-200 rounded-lg p-2 mb-2 space-y-1.5">
                                <div className="grid grid-cols-2 gap-1.5">
                                  <input type="date" required value={formMant.fecha_mantenimiento}
                                    onChange={(e) => setFormMant({ ...formMant, fecha_mantenimiento: e.target.value })}
                                    className="border border-gray-300 rounded px-2 py-1 text-xs" />
                                  <select value={formMant.tipo}
                                    onChange={(e) => setFormMant({ ...formMant, tipo: e.target.value })}
                                    className="border border-gray-300 rounded px-2 py-1 text-xs">
                                    <option value="Preventivo">Preventivo</option>
                                    <option value="Correctivo">Correctivo</option>
                                    <option value="Calibración">Calibración</option>
                                  </select>
                                </div>
                                <input type="text" value={formMant.descripcion} placeholder="Descripción"
                                  onChange={(e) => setFormMant({ ...formMant, descripcion: e.target.value })}
                                  className="w-full border border-gray-300 rounded px-2 py-1 text-xs" />
                                <div>
                                  <label className="text-[10px] text-gray-500">Próximo mantenimiento (opcional)</label>
                                  <input type="date" value={formMant.proxima_fecha}
                                    onChange={(e) => setFormMant({ ...formMant, proxima_fecha: e.target.value })}
                                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs" />
                                </div>
                                <div className="flex gap-1.5">
                                  <button type="submit" className="bg-blue-600 text-white px-2 py-1 rounded text-xs">Guardar</button>
                                  <button type="button" onClick={() => setFormMantAbierto(null)}
                                    className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs">Cancelar</button>
                                </div>
                              </form>
                            )}

                            {!mantenimientos[eb.id] || mantenimientos[eb.id].length === 0 ? (
                              <p className="text-xs text-gray-400">Sin mantenimientos registrados</p>
                            ) : (
                              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                                {mantenimientos[eb.id].map(m => (
                                  <div key={m.id} className="text-xs bg-white border border-gray-200 rounded px-2 py-1.5">
                                    <p className="text-gray-800 font-medium">
                                      {m.tipo || 'Mantenimiento'} · {new Date(m.fecha_mantenimiento).toLocaleDateString('es-CO')}
                                    </p>
                                    {m.descripcion && <p className="text-gray-600">{m.descripcion}</p>}
                                    {m.proxima_fecha && (
                                      <p className="text-orange-600">
                                        Próximo: {new Date(m.proxima_fecha).toLocaleDateString('es-CO')}
                                      </p>
                                    )}
                                    <p className="text-gray-400">{m.usuario_nombre}</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}