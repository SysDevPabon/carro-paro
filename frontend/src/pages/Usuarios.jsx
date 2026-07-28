import { useState, useEffect } from 'react';
import { getUsuarios, createUsuario, updateUsuario, cambiarPassword, toggleActivo } from '../services/api';

const ROLES = ['admin', 'enfermeria', 'regente', 'supervisor'];

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({
    nombre: '', cedula: '', email: '', password: '', rol: 'enfermeria'
  });
  const [passwordForm, setPasswordForm] = useState({ id: '', password: '' });
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  const fetchUsuarios = async () => {
    try {
      const res = await getUsuarios();
      setUsuarios(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsuarios(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editando) {
        await updateUsuario(editando.id, {
          nombre: form.nombre,
          cedula: form.cedula,
          email: form.email,
          rol: form.rol,
          activo: editando.activo
        });
      } else {
        await createUsuario(form);
      }
      setForm({ nombre: '', cedula: '', email: '', password: '', rol: 'enfermeria' });
      setShowForm(false);
      setEditando(null);
      fetchUsuarios();
    } catch (error) {
      console.error(error);
    }
  };

  const handleEditar = (usuario) => {
    setEditando(usuario);
    setForm({
      nombre: usuario.nombre,
      cedula: usuario.cedula,
      email: usuario.email || '',
      password: '',
      rol: usuario.rol
    });
    setShowForm(true);
    setShowPasswordForm(false);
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
      fetchUsuarios();
    } catch (error) {
      console.error(error);
    }
  };

  const rolColor = (rol) => ({
    admin: 'bg-red-100 text-red-700',
    enfermeria: 'bg-blue-100 text-blue-700',
    regente: 'bg-green-100 text-green-700',
    supervisor: 'bg-purple-100 text-purple-700'
  }[rol] || 'bg-gray-100 text-gray-700');

  if (loading) return <div className="text-center py-10 text-gray-500">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Usuarios</h2>
        <button
          onClick={() => { setShowForm(!showForm); setEditando(null); setForm({ nombre: '', cedula: '', email: '', password: '', rol: 'enfermeria' }); setShowPasswordForm(false); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
        >
          + Nuevo usuario
        </button>
      </div>

      {/* Formulario crear/editar */}
      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">{editando ? 'Editar usuario' : 'Nuevo usuario'}</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3" autoComplete="off">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Nombre completo</label>
              <input type="text" value={form.nombre} required
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Cédula</label>
              <input type="text" value={form.cedula} required
                onChange={(e) => setForm({ ...form, cedula: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Email (opcional)</label>
              <input type="email" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Rol</label>
              <select value={form.rol}
                onChange={(e) => setForm({ ...form, rol: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                {ROLES.map(r => (
                  <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
                ))}
              </select>
            </div>
            {!editando && (
              <div>
                <label className="block text-sm text-gray-600 mb-1">Contraseña</label>
                <input type="password" value={form.password} required={!editando}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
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

      {/* Formulario cambiar contraseña */}
      {showPasswordForm && (
        <div className="bg-white rounded-lg border border-yellow-200 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">Cambiar contraseña</h3>
          <form onSubmit={handleCambiarPassword} className="flex gap-3 items-end">
            <div className="flex-1">
              <label className="block text-sm text-gray-600 mb-1">Nueva contraseña</label>
              <input type="password" value={passwordForm.password} required
                onChange={(e) => setPasswordForm({ ...passwordForm, password: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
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

      {/* Lista */}
      <div className="bg-white rounded-lg border border-gray-200">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-gray-600">Nombre</th>
              <th className="px-4 py-3 text-left text-gray-600">Cédula</th>
              <th className="px-4 py-3 text-left text-gray-600">Email</th>
              <th className="px-4 py-3 text-left text-gray-600">Rol</th>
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