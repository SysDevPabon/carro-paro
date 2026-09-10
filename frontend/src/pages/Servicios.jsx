import React, { useState, useEffect } from 'react';
import {
  getServicios, createServicio, updateServicio,
  getSedes, createSede, updateSede,
  getUbicaciones, createUbicacion, updateUbicacion,
  getEmpresas, createEmpresa, updateEmpresa
} from '../services/api';
import { useAuth } from '../context/AuthContext';

const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500";

// ---------- Sección genérica: Sedes, Ubicaciones y Empresas (solo nombre) ----------
function SeccionSimple({ titulo, items, onCrear, onEditar }) {
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState(null);
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState('');

  const abrirNuevo = () => {
    setEditando(null);
    setNombre('');
    setShowForm(true);
    setError('');
  };

  const abrirEditar = (item) => {
    setEditando(item);
    setNombre(item.nombre);
    setShowForm(true);
    setError('');
  };

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    if (!nombre.trim()) return setError('El nombre es obligatorio');
    try {
      if (editando) {
        await onEditar(editando.id, { nombre, activo: editando.activo });
      } else {
        await onCrear({ nombre });
      }
      setShowForm(false);
      setNombre('');
      setEditando(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar');
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200">
      <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center">
        <h3 className="font-semibold text-gray-800 text-sm">{titulo}</h3>
        <button onClick={abrirNuevo} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-blue-700">
          + Nueva
        </button>
      </div>

      {showForm && (
        <form onSubmit={guardar} className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex gap-2 items-end">
          <div className="flex-1">
            <label className="block text-xs text-gray-600 mb-1">Nombre</label>
            <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} className={inputClass} autoFocus />
          </div>
          <button type="submit" className="bg-blue-600 text-white px-3 py-2 rounded-lg text-xs hover:bg-blue-700">
            {editando ? 'Guardar' : 'Crear'}
          </button>
          <button type="button" onClick={() => setShowForm(false)} className="bg-gray-100 text-gray-700 px-3 py-2 rounded-lg text-xs hover:bg-gray-200">
            Cancelar
          </button>
        </form>
      )}
      {error && <p className="px-4 py-2 text-xs text-red-600 bg-red-50 border-b border-red-100">{error}</p>}

      <div className="divide-y divide-gray-100 max-h-64 overflow-y-auto">
        {items.length === 0 ? (
          <p className="px-4 py-4 text-sm text-gray-400 text-center">Sin registros</p>
        ) : items.map(item => (
          <div key={item.id} className="px-4 py-2.5 flex justify-between items-center">
            <span className="text-sm text-gray-800">{item.nombre}</span>
            <button onClick={() => abrirEditar(item)} className="text-xs text-blue-600 hover:underline">Editar</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Servicios() {
  const { usuario } = useAuth();
  const esAdmin = usuario?.rol === 'admin';

  const [servicios, setServicios] = useState([]);
  const [sedes, setSedes] = useState([]);
  const [ubicaciones, setUbicaciones] = useState([]);
  const [empresas, setEmpresas] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showFormServicio, setShowFormServicio] = useState(false);
  const [editandoServicio, setEditandoServicio] = useState(null);
  const [formServicio, setFormServicio] = useState({ nombre: '', descripcion: '', sede_id: '', empresa_id: '' });
  const [errorServicio, setErrorServicio] = useState('');

  const cargarTodo = async () => {
    try {
      const [svRes, sdRes, ubRes, emRes] = await Promise.all([getServicios(), getSedes(), getUbicaciones(), getEmpresas()]);
      setServicios(svRes.data);
      setSedes(sdRes.data);
      setUbicaciones(ubRes.data);
      setEmpresas(emRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargarTodo(); }, []);

  const abrirNuevoServicio = () => {
    setEditandoServicio(null);
    setFormServicio({ nombre: '', descripcion: '', sede_id: '', empresa_id: '' });
    setShowFormServicio(true);
    setErrorServicio('');
  };

  const abrirEditarServicio = (s) => {
    setEditandoServicio(s);
    setFormServicio({ nombre: s.nombre, descripcion: s.descripcion || '', sede_id: s.sede_id || '', empresa_id: s.empresa_id || '' });
    setShowFormServicio(true);
    setErrorServicio('');
  };

  const guardarServicio = async (e) => {
    e.preventDefault();
    setErrorServicio('');
    if (!formServicio.nombre.trim()) return setErrorServicio('El nombre es obligatorio');
    if (!formServicio.sede_id) return setErrorServicio('Debe seleccionar una sede');
    if (!formServicio.empresa_id) return setErrorServicio('Debe seleccionar una empresa');
    try {
      if (editandoServicio) {
        await updateServicio(editandoServicio.id, { ...formServicio, activo: editandoServicio.activo });
      } else {
        await createServicio(formServicio);
      }
      setShowFormServicio(false);
      cargarTodo();
    } catch (err) {
      setErrorServicio(err.response?.data?.error || 'Error al guardar el servicio');
    }
  };

  if (!esAdmin) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6 text-center text-gray-500">
        Este módulo es exclusivo para administradores.
      </div>
    );
  }

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-800">Servicios</h2>
        <p className="text-sm text-gray-500 mt-1">Administra empresas, sedes, ubicaciones y servicios de la clínica.</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <SeccionSimple
          titulo="Empresas"
          items={empresas}
          onCrear={async (data) => { await createEmpresa(data); cargarTodo(); }}
          onEditar={async (id, data) => { await updateEmpresa(id, data); cargarTodo(); }}
        />
        <SeccionSimple
          titulo="Sedes"
          items={sedes}
          onCrear={async (data) => { await createSede(data); cargarTodo(); }}
          onEditar={async (id, data) => { await updateSede(id, data); cargarTodo(); }}
        />
        <SeccionSimple
          titulo="Ubicaciones"
          items={ubicaciones}
          onCrear={async (data) => { await createUbicacion(data); cargarTodo(); }}
          onEditar={async (id, data) => { await updateUbicacion(id, data); cargarTodo(); }}
        />
      </div>

      {/* Servicios */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center">
          <h3 className="font-semibold text-gray-800 text-sm">Servicios</h3>
          <button onClick={abrirNuevoServicio} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-blue-700">
            + Nuevo servicio
          </button>
        </div>

        {showFormServicio && (
          <form onSubmit={guardarServicio} className="px-4 py-3 border-b border-gray-100 bg-gray-50 space-y-3">
            {errorServicio && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded px-2 py-1.5">{errorServicio}</p>
            )}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Nombre *</label>
                <input type="text" value={formServicio.nombre}
                  onChange={(e) => setFormServicio({ ...formServicio, nombre: e.target.value })}
                  className={inputClass} autoFocus />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Sede *</label>
                <select value={formServicio.sede_id}
                  onChange={(e) => setFormServicio({ ...formServicio, sede_id: e.target.value })}
                  className={inputClass}>
                  <option value="">-- Seleccionar sede --</option>
                  {sedes.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Empresa *</label>
                <select value={formServicio.empresa_id}
                  onChange={(e) => setFormServicio({ ...formServicio, empresa_id: e.target.value })}
                  className={inputClass}>
                  <option value="">-- Seleccionar empresa --</option>
                  {empresas.map(em => <option key={em.id} value={em.id}>{em.nombre}</option>)}
                </select>
              </div>
              <div className="col-span-3">
                <label className="block text-xs text-gray-600 mb-1">Descripción</label>
                <input type="text" value={formServicio.descripcion}
                  onChange={(e) => setFormServicio({ ...formServicio, descripcion: e.target.value })}
                  className={inputClass} />
              </div>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-3 py-2 rounded-lg text-xs hover:bg-blue-700">
                {editandoServicio ? 'Guardar cambios' : 'Crear servicio'}
              </button>
              <button type="button" onClick={() => setShowFormServicio(false)} className="bg-gray-100 text-gray-700 px-3 py-2 rounded-lg text-xs hover:bg-gray-200">
                Cancelar
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-gray-100">
          {servicios.length === 0 ? (
            <p className="px-4 py-4 text-sm text-gray-400 text-center">Sin servicios registrados</p>
          ) : servicios.map(s => (
            <div key={s.id} className="px-4 py-3 flex justify-between items-center">
              <div>
                <p className="font-medium text-gray-800 text-sm">{s.nombre}</p>
                <p className="text-xs text-gray-500">
                  {sedes.find(sd => sd.id === s.sede_id)?.nombre || 'Sin sede'} · {empresas.find(em => em.id === s.empresa_id)?.nombre || 'Sin empresa asignada'}
                  {s.descripcion ? ` · ${s.descripcion}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${s.activo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {s.activo ? 'Activo' : 'Inactivo'}
                </span>
                <button onClick={() => abrirEditarServicio(s)} className="text-xs text-blue-600 hover:underline">Editar</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}