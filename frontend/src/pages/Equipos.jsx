import { useState, useEffect } from 'react';
import { getEquipos, getServicios, createEquipo, updateEquipo, cambiarEstadoEquipo } from '../services/api';

const TIPOS = ['carro_paro', 'kit_codigo_rojo', 'carro_intubacion'];

export default function Equipos() {
  const [equipos, setEquipos] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({
    servicio_id: '', nombre: '', ubicacion: '', tipo: 'carro_paro', num_candado: ''
  });

  const fetchData = async () => {
    try {
      const [eqRes, svRes] = await Promise.all([getEquipos(), getServicios()]);
      setEquipos(eqRes.data);
      setServicios(svRes.data);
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
      if (editando) {
        await updateEquipo(editando.id, { ...form, estado: editando.estado, activo: true });
      } else {
        await createEquipo(form);
      }
      setForm({ servicio_id: '', nombre: '', ubicacion: '', tipo: 'carro_paro', num_candado: '' });
      setShowForm(false);
      setEditando(null);
      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  const handleEditar = (equipo) => {
    setEditando(equipo);
    setForm({
      servicio_id: equipo.servicio_id,
      nombre: equipo.nombre,
      ubicacion: equipo.ubicacion,
      tipo: equipo.tipo,
      num_candado: equipo.num_candado
    });
    setShowForm(true);
  };

  const handleCambiarEstado = async (equipo) => {
    const nuevoEstado = equipo.estado === 'cerrado' ? 'abierto' : 'cerrado';
    try {
      await cambiarEstadoEquipo(equipo.id, { estado: nuevoEstado, num_candado: equipo.num_candado });
      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  const tipoLabel = (tipo) => ({
    carro_paro: 'Carro de paro',
    kit_codigo_rojo: 'Kit código rojo',
    carro_intubacion: 'Carro intubación'
  }[tipo] || tipo);

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Equipos de emergencia</h2>
        <button
          onClick={() => { setShowForm(!showForm); setEditando(null); setForm({ servicio_id: '', nombre: '', ubicacion: '', tipo: 'carro_paro', num_candado: '' }); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
        >
          + Nuevo equipo
        </button>
      </div>

      {/* Formulario */}
      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">{editando ? 'Editar equipo' : 'Nuevo equipo'}</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Nombre</label>
              <input
                type="text"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Servicio</label>
              <select
                value={form.servicio_id}
                onChange={(e) => setForm({ ...form, servicio_id: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                required
              >
                <option value="">Seleccionar servicio</option>
                {servicios.map(s => (
                  <option key={s.id} value={s.id}>{s.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Tipo</label>
              <select
                value={form.tipo}
                onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
              >
                {TIPOS.map(t => (
                  <option key={t} value={t}>{tipoLabel(t)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Ubicación</label>
              <input
                type="text"
                value={form.ubicacion}
                onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Número de candado</label>
              <input
                type="text"
                value={form.num_candado}
                onChange={(e) => setForm({ ...form, num_candado: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="col-span-2 flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                {editando ? 'Guardar cambios' : 'Crear equipo'}
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); setEditando(null); }}
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-200"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lista */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="divide-y divide-gray-100">
          {equipos.map(equipo => (
            <div key={equipo.id} className="px-4 py-3 flex justify-between items-center">
              <div>
                <p className="font-medium text-gray-800">{equipo.nombre}</p>
                <p className="text-sm text-gray-500">
                  {equipo.servicio_nombre} · {tipoLabel(equipo.tipo)} · Candado: {equipo.num_candado}
                </p>
                <p className="text-xs text-gray-400">{equipo.ubicacion}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-1 rounded-full font-medium
                  ${equipo.estado === 'cerrado' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                  {equipo.estado}
                </span>
                <button
                  onClick={() => handleCambiarEstado(equipo)}
                  className="text-xs bg-gray-100 px-2 py-1 rounded hover:bg-gray-200"
                >
                  {equipo.estado === 'cerrado' ? 'Abrir' : 'Cerrar'}
                </button>
                <button
                  onClick={() => handleEditar(equipo)}
                  className="text-sm text-blue-600 hover:underline"
                >
                  Editar
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}