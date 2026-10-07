import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getEmpresas, getMisModulos } from '../services/api';
import {
  LayoutDashboard, HeartPulse, ClipboardList, ArrowUpDown,
  RefreshCw, CheckSquare, Building2, Users, ChevronLeft,
  ChevronRight, LogOut, Shield, FileBarChart, Settings, Upload, Stethoscope, Lock
} from 'lucide-react';

// Los 9 módulos operativos controlan su visibilidad con moduloKey (permisos dinámicos).
// Los 5 marcados soloAdmin quedan fuera del sistema nuevo — siempre exclusivos de admin.
const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, moduloKey: 'dashboard' },
  { path: '/equipos', label: 'Equipos de Emergencia', icon: HeartPulse, moduloKey: 'equipos' },
  { path: '/items', label: 'Inventario', icon: ClipboardList, moduloKey: 'inventario' },
  { path: '/equipos-biomedicos', label: 'Equipos biomédicos', icon: Stethoscope, moduloKey: 'equipos_biomedicos' },
  { path: '/movimientos', label: 'Movimientos', icon: ArrowUpDown, moduloKey: 'movimientos' },
  { path: '/reposiciones', label: 'Reposiciones', icon: RefreshCw, moduloKey: 'reposiciones' },
  { path: '/verificaciones', label: 'Verificaciones', icon: CheckSquare, moduloKey: 'verificaciones' },
  { path: '/reportes', label: 'Reportes', icon: FileBarChart, moduloKey: 'reportes' },
  { path: '/carga-masiva', label: 'Carga masiva', icon: Upload, moduloKey: 'carga_masiva' },
  { path: '/servicios', label: 'Servicios', icon: Building2, soloAdmin: true },
  { path: '/usuarios', label: 'Usuarios', icon: Users, soloAdmin: true },
  { path: '/auditoria', label: 'Auditoría', icon: Shield, soloAdmin: true },
  { path: '/configuracion', label: 'Configuración', icon: Settings, soloAdmin: true },
  { path: '/permisos', label: 'Permisos', icon: Lock, soloAdmin: true },
];

export default function MainLayout({ children }) {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { usuario, logout, empresaSeleccionada, cambiarEmpresa } = useAuth();
  const navigate = useNavigate();

  const [empresas, setEmpresas] = useState([]);
  const [misModulos, setMisModulos] = useState([]);
  const esFarmacia = usuario?.rol === 'regente';

  useEffect(() => {
    if (esFarmacia) {
      getEmpresas().then(res => setEmpresas(res.data)).catch(() => {});
    }
  }, [esFarmacia]);

  useEffect(() => {
    getMisModulos().then(res => setMisModulos(res.data)).catch(() => {});
  }, [usuario?.rol]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const itemsFiltrados = navItems.filter((item) => {
    if (usuario?.rol === 'admin') return true;
    if (item.soloAdmin) return false;
    return misModulos.includes(item.moduloKey);
  });

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-60' : 'w-16'} bg-gray-900 text-white transition-all duration-300 flex flex-col`}>
        <div className="p-4 border-b border-gray-700">
          {sidebarOpen ? (
            <div>
              <p className="text-sm font-semibold text-white">🚨 Equipos Emergencia</p>
              <p className="text-xs text-gray-400">Clínica Pabón</p>
            </div>
          ) : (
            <p className="text-lg text-center">🚨</p>
          )}
        </div>

        <nav className="flex-1 py-4">
          {itemsFiltrados.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 text-sm transition-colors
                  ${location.pathname === item.path
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`}
              >
                <Icon size={18} />
                {sidebarOpen && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-gray-700">
          {sidebarOpen && (
            <div className="px-4 py-3 flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {usuario?.nombre?.charAt(0)}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-medium text-white truncate">{usuario?.nombre}</p>
                <p className="text-xs text-gray-400 capitalize">{usuario?.rol}</p>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-gray-400 hover:text-white hover:bg-gray-700 text-sm transition-colors"
          >
            <LogOut size={18} />
            {sidebarOpen && <span>Cerrar sesión</span>}
          </button>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-full flex items-center gap-2 px-4 py-3 text-gray-400 hover:text-white border-t border-gray-700 text-sm"
          >
            {sidebarOpen ? <><ChevronLeft size={16} /><span>Cerrar</span></> : <ChevronRight size={16} />}
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="bg-white border-b border-gray-200 px-6 py-3 flex justify-between items-center">
          <h1 className="text-lg font-semibold text-gray-800">Sistema de Equipos de Emergencia</h1>
          <div className="flex items-center gap-4">
            {esFarmacia && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">Trabajando en:</span>
                <select
                  value={empresaSeleccionada || ''}
                  onChange={(e) => cambiarEmpresa(e.target.value || null)}
                  className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm text-gray-700 focus:outline-none focus:border-blue-500 bg-yellow-50"
                >
                  <option value="">-- Seleccionar empresa --</option>
                  {empresas.map(em => (
                    <option key={em.id} value={em.id}>{em.nombre}</option>
                  ))}
                </select>
              </div>
            )}
            <span className="text-sm text-gray-500">{usuario?.nombre}</span>
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
              {usuario?.nombre?.charAt(0)}
            </div>
          </div>
        </div>
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}