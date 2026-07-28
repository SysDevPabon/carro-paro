import { useState, useEffect } from 'react';
import { getServicios, createServicio, updateServicio } from '../services/api';

export default function Servicios() {
  const [servicios, setServicios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({ nombre: '', descripcion: '' });

  const fetchServicios = async () => {
    try {
      const res = await getServicios();
      setServicios(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchServicios(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editando) {
        await updateServicio(editando.id, { ...form, activo: true });
      } else {
        await createServicio(form);
      }
      setForm({ nombre: '', descripcion: '' });
      setShowForm(false);
      setEditando(null);
      fetchServicios();
    } catch (error) {
      console.error(error);
    }
  };

  const handleEditar = (servicio) => {
    setEditando(servicio);
    setForm({ nombre: servicio.nombre, descripcion: servicio.descripcion });
    setShowForm(true);
  };

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Servicios</h2>
        <button
          onClick={() => { setShowForm(!showForm); setEditando(null); setForm({ nombre: '', descripcion: '' }); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
        >
          + Nuevo servicio
        </button>
      </div>

      {/* Formulario */}
      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">
            {editando ? 'Editar servicio' : 'Nuevo servicio'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-3">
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
              <label className="block text-sm text-gray-600 mb-1">Descripción</label>
              <textarea
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                rows={3}
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                {editando ? 'Guardar cambios' : 'Crear servicio'}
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
          {servicios.map(servicio => (
            <div key={servicio.id} className="px-4 py-3 flex justify-between items-center">
              <div>
                <p className="font-medium text-gray-800">{servicio.nombre}</p>
                <p className="text-sm text-gray-500">{servicio.descripcion}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-1 rounded-full font-medium
                  ${servicio.activo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {servicio.activo ? 'Activo' : 'Inactivo'}
                </span>
                <button
                  onClick={() => handleEditar(servicio)}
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