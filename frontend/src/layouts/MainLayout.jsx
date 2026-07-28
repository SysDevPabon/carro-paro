import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, HeartPulse, ClipboardList, ArrowUpDown,
  RefreshCw, CheckSquare, Building2, ChevronLeft, ChevronRight
} from 'lucide-react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/equipos', label: 'Equipos de Emergencia', icon: HeartPulse },
  { path: '/items', label: 'Inventario', icon: ClipboardList },
  { path: '/movimientos', label: 'Movimientos', icon: ArrowUpDown },
  { path: '/reposiciones', label: 'Reposiciones', icon: RefreshCw },
  { path: '/verificaciones', label: 'Verificaciones', icon: CheckSquare },
  { path: '/servicios', label: 'Servicios', icon: Building2 },
];

export default function MainLayout({ children }) {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-60' : 'w-16'} bg-gray-900 text-white transition-all duration-300 flex flex-col`}>
        {/* Logo */}
        <div className="p-4 border-b border-gray-700">
          {sidebarOpen ? (
            <div>
              <p className="text-sm font-semibold text-white">🚨 Equipos de Emergencia</p>
              <p className="text-xs text-gray-400">Clínica Pabón</p>
            </div>
          ) : (
            <p className="text-lg text-center">🚨</p>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4">
          {navItems.map((item) => {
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

        {/* Toggle */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-4 text-gray-400 hover:text-white border-t border-gray-700 flex items-center gap-2 text-sm"
        >
          {sidebarOpen ? <><ChevronLeft size={16} /><span>Cerrar</span></> : <ChevronRight size={16} />}
        </button>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <div className="bg-white border-b border-gray-200 px-6 py-3 flex justify-between items-center">
          <h1 className="text-lg font-semibold text-gray-800">
            Sistema de Equipos de Emergencia
          </h1>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">Christian Fernando Albornoz</span>
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
              CF
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}