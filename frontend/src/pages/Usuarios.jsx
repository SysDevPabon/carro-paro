import { useState, useEffect } from 'react';
import { getUsuarios, createUsuario, updateUsuario, cambiarPassword, toggleActivo, getEmpresas } from '../services/api';

const ROLES = ['admin', 'enfermeria', 'regente', 'supervisor', 'biomedico'];

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [empresas, setEmpresas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({
    nombre: '', cedula: '', email: '', password: '', rol: 'enfermeria', empresa_id: ''
  });
  const [error, setError] = useState('');
  const [passwordForm, setPasswordForm] = useState({ id: '', password: '' });
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  const fetchTodo = async () => {
    try {
      const [uRes, eRes] = await Promise.all([getUsuarios(), getEmpresas()]);
      setUsuarios(uRes.data);
      setEmpresas(eRes.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTodo(); }, []);

  const formVacio = { nombre: '', cedula: '', email: '', password: '', rol: 'enfermeria', empresa_id: '' };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.rol === 'enfermeria' && !form.empresa_id) {
      return setError('El personal de enfermería debe tener una empresa asignada');
    }
    try {
      if (editando) {
        await updateUsuario(editando.id, {
          nombre: form.nombre,
          cedula: form.cedula,
          email: form.email,
          rol: form.rol,
          empresa_id: form.rol === 'enfermeria' ? form.empresa_id : null,
          activo: editando.activo
        });
      } else {
        await createUsuario({ ...form, empresa_id: form.rol === 'enfermeria' ? form.empresa_id : null });
      }
      setForm(formVacio);
      setShowForm(false);
      setEditando(null);
      fetchTodo();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar el usuario');
    }
  };

  const handleEditar = (usuario) => {
    setEditando(usuario);
    setForm({
      nombre: usuario.nombre,
      cedula: usuario.cedula,
      email: usuario.email || '',
      password: '',
      rol: usuario.rol,
      empresa_id: usuario.empresa_id || ''
    });
    setShowForm(true);
    setShowPasswordForm(false);
    setError('');
  };

  const handleCambiarPassword = async (e) => {
    e.preventDefault();
    try {
      await cambiarPassword(passwordForm.id, { password: passwordForm.password });
      setShowPasswordForm(false);
      setPasswordForm({ id: '', password: '' });
      alert('Contraseña actualizada correctamente');
    } catch (error) {
      console.error(error);
    }
  };

  const handleToggle = async (id) => {
    try {
      await toggleActivo(id);
      fetchTodo();
    } catch (error) {
      console.error(error);
    }
  };

  const rolColor = (rol) => ({
    admin: 'bg-red-100 text-red-700',
    enfermeria: 'bg-blue-100 text-blue-700',
    regente: 'bg-green-100 text-green-700',
    supervisor: 'bg-purple-100 text-purple-700',
    biomedico: 'bg-cyan-100 text-cyan-700'
  }[rol] || 'bg-gray-100 text-gray-700');

  const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500";

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Usuarios</h2>
        <button
          onClick={() => { setShowForm(!showForm); setEditando(null); setForm(formVacio); setShowPasswordForm(false); setError(''); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
        >
          + Nuevo usuario
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">{editando ? 'Editar usuario' : 'Nuevo usuario'}</h3>
          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded px-2 py-1.5 mb-3">{error}</p>
          )}
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3" autoComplete="off">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Nombre completo</label>
              <input type="text" value={form.nombre} required
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Cédula</label>
              <input type="text" value={form.cedula} required
                onChange={(e) => setForm({ ...form, cedula: e.target.value })}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Email (opcional)</label>
              <input type="email" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputClass} />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Rol</label>
              <select value={form.rol}
                onChange={(e) => setForm({ ...form, rol: e.target.value, empresa_id: '' })}
                className={inputClass}>
                {ROLES.map(r => (
                  <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
                ))}
              </select>
            </div>
            {form.rol === 'enfermeria' && (
              <div>
                <label className="block text-sm text-gray-600 mb-1">Empresa *</label>
                <select value={form.empresa_id} required
                  onChange={(e) => setForm({ ...form, empresa_id: e.target.value })}
                  className={inputClass}>
                  <option value="">-- Seleccionar empresa --</option>
                  {empresas.map(em => <option key={em.id} value={em.id}>{em.nombre}</option>)}
                </select>
              </div>
            )}
            {!editando && (
              <div>
                <label className="block text-sm text-gray-600 mb-1">Contraseña</label>
                <input type="password" value={form.password} required={!editando}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className={inputClass} />
              </div>
            )}
            <div className="col-span-2 flex gap-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">
                {editando ? 'Guardar cambios' : 'Crear usuario'}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditando(null); }}
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-200">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {showPasswordForm && (
        <div className="bg-white rounded-lg border border-yellow-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">Cambiar contraseña</h3>
          <form onSubmit={handleCambiarPassword} className="flex gap-3 items-end">
            <div className="flex-1">
              <label className="block text-sm text-gray-600 mb-1">Nueva contraseña</label>
              <input type="password" value={passwordForm.password} required
                onChange={(e) => setPasswordForm({ ...passwordForm, password: e.target.value })}
                className={inputClass} />
            </div>
            <button type="submit" className="bg-yellow-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-yellow-600">
              Actualizar
            </button>
            <button type="button" onClick={() => setShowPasswordForm(false)}
              className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-200">
              Cancelar
            </button>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-gray-600">Nombre</th>
              <th className="px-4 py-3 text-left text-gray-600">Cédula</th>
              <th className="px-4 py-3 text-left text-gray-600">Email</th>
              <th className="px-4 py-3 text-left text-gray-600">Rol</th>
              <th className="px-4 py-3 text-left text-gray-600">Empresa</th>
              <th className="px-4 py-3 text-left text-gray-600">Estado</th>
              <th className="px-4 py-3 text-left text-gray-600">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {usuarios.map(u => (
              <tr key={u.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-800">{u.nombre}</td>
                <td className="px-4 py-3 text-gray-600">{u.cedula}</td>
                <td className="px-4 py-3 text-gray-600">{u.email || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${rolColor(u.rol)}`}>
                    {u.rol}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-600 text-xs">{u.empresa_nombre || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium
                    ${u.activo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {u.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-4 py-3 flex gap-2">
                  <button onClick={() => handleEditar(u)}
                    className="text-blue-600 hover:underline text-xs">Editar</button>
                  <button onClick={() => { setShowPasswordForm(true); setPasswordForm({ id: u.id, password: '' }); setShowForm(false); }}
                    className="text-yellow-600 hover:underline text-xs">Contraseña</button>
                  <button onClick={() => handleToggle(u.id)}
                    className={`text-xs hover:underline ${u.activo ? 'text-red-500' : 'text-green-600'}`}>
                    {u.activo ? 'Desactivar' : 'Activar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}