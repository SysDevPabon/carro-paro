import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, HeartPulse, ClipboardList, ArrowUpDown,
  RefreshCw, CheckSquare, Building2, Users, ChevronLeft,
  ChevronRight, LogOut, Shield, FileBarChart, Settings, Upload, Stethoscope
} from 'lucide-react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'enfermeria', 'regente', 'supervisor'] },
  { path: '/equipos', label: 'Equipos de Emergencia', icon: HeartPulse, roles: ['admin', 'enfermeria', 'supervisor'] },
  { path: '/items', label: 'Inventario', icon: ClipboardList, roles: ['admin', 'enfermeria', 'regente', 'supervisor'] },
  { path: '/equipos-biomedicos', label: 'Equipos biomédicos', icon: Stethoscope, roles: ['admin', 'enfermeria', 'regente', 'supervisor'] },
  { path: '/movimientos', label: 'Movimientos', icon: ArrowUpDown, roles: ['admin', 'enfermeria', 'supervisor'] },
  { path: '/reposiciones', label: 'Reposiciones', icon: RefreshCw, roles: ['admin', 'regente', 'supervisor'] },
  { path: '/verificaciones', label: 'Verificaciones', icon: CheckSquare, roles: ['admin', 'enfermeria', 'supervisor'] },
  { path: '/servicios', label: 'Servicios', icon: Building2, roles: ['admin'] },
  { path: '/usuarios', label: 'Usuarios', icon: Users, roles: ['admin'] },
  { path: '/auditoria', label: 'Auditoría', icon: Shield, roles: ['admin'] },
  { path: '/reportes', label: 'Reportes', icon: FileBarChart, roles: ['admin', 'enfermeria', 'regente', 'supervisor'] },
  { path: '/carga-masiva', label: 'Carga masiva', icon: Upload, roles: ['admin', 'regente','enfermeria'] },
  { path: '/equipos-biomedicos', label: 'Equipos biomédicos', icon: Stethoscope, roles: ['admin', 'enfermeria', 'regente', 'supervisor'] },
  { path: '/configuracion', label: 'Configuración', icon: Settings, roles: ['admin'] },
];

export default function MainLayout({ children }) {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const itemsFiltrados = navItems.filter(item => item.roles.includes(usuario?.rol));

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-60' : 'w-16'} bg-gray-900 text-white transition-all duration-300 flex flex-col`}>
        {/* Logo */}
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

        {/* Nav */}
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

        {/* Usuario y logout */}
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
          <div className="flex items-center gap-3">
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