import { useState, useEffect } from 'react';
import { getAuditoria, getAuditoriaByUsuario, getAuditoriaByModulo } from '../services/api';
import { getUsuarios } from '../services/api';

const MODULOS = ['todos', 'auth', 'equipos', 'items', 'movimientos', 'reposiciones', 'verificaciones', 'usuarios'];

const accionColor = (accion) => ({
  LOGIN: 'bg-blue-100 text-blue-700',
  CREAR: 'bg-green-100 text-green-700',
  EDITAR: 'bg-yellow-100 text-yellow-700',
  ELIMINAR: 'bg-red-100 text-red-700',
  ESTADO: 'bg-purple-100 text-purple-700',
}[accion] || 'bg-gray-100 text-gray-700');

export default function Auditoria() {
  const [registros, setRegistros] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroModulo, setFiltroModulo] = useState('todos');
  const [filtroUsuario, setFiltroUsuario] = useState('todos');

  useEffect(() => {
    getUsuarios().then(res => setUsuarios(res.data));
    fetchAuditoria();
  }, []);

  const fetchAuditoria = async () => {
    setLoading(true);
    try {
      const res = await getAuditoria();
      setRegistros(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleFiltroModulo = async (modulo) => {
    setFiltroModulo(modulo);
    setFiltroUsuario('todos');
    setLoading(true);
    try {
      const res = modulo === 'todos' ? await getAuditoria() : await getAuditoriaByModulo(modulo);
      setRegistros(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleFiltroUsuario = async (usuario_id) => {
    setFiltroUsuario(usuario_id);
    setFiltroModulo('todos');
    setLoading(true);
    try {
      const res = usuario_id === 'todos' ? await getAuditoria() : await getAuditoriaByUsuario(usuario_id);
      setRegistros(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Auditoría del sistema</h2>
        <span className="text-sm text-gray-500">{registros.length} registros</span>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 flex gap-4">
        <div className="flex-1">
          <label className="block text-sm text-gray-600 mb-1">Filtrar por módulo</label>
          <select value={filtroModulo}
            onChange={(e) => handleFiltroModulo(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
            {MODULOS.map(m => (
              <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>
            ))}
          </select>
        </div>
        <div className="flex-1">
          <label className="block text-sm text-gray-600 mb-1">Filtrar por usuario</label>
          <select value={filtroUsuario}
            onChange={(e) => handleFiltroUsuario(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
            <option value="todos">Todos</option>
            {usuarios.map(u => (
              <option key={u.id} value={u.id}>{u.nombre}</option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button onClick={fetchAuditoria}
            className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-200">
            Actualizar
          </button>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-lg border border-gray-200">
        {loading ? (
          <div className="text-center py-6 text-gray-500">Cargando...</div>
        ) : registros.length === 0 ? (
          <div className="text-center py-6 text-gray-400">No hay registros</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-gray-600">Fecha y hora</th>
                <th className="px-4 py-3 text-left text-gray-600">Usuario</th>
                <th className="px-4 py-3 text-left text-gray-600">Cédula</th>
                <th className="px-4 py-3 text-left text-gray-600">Acción</th>
                <th className="px-4 py-3 text-left text-gray-600">Módulo</th>
                <th className="px-4 py-3 text-left text-gray-600">Descripción</th>
                <th className="px-4 py-3 text-left text-gray-600">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {registros.map(r => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    {new Date(r.fecha_hora).toLocaleString('es-CO')}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-800">{r.usuario_nombre}</td>
                  <td className="px-4 py-3 text-gray-600">{r.usuario_cedula}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${accionColor(r.accion)}`}>
                      {r.accion}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600 capitalize">{r.modulo}</td>
                  <td className="px-4 py-3 text-gray-600">{r.descripcion}</td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{r.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}