import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Equipos from './pages/Equipos';
import Items from './pages/Items';
import Movimientos from './pages/Movimientos';
import Reposiciones from './pages/Reposiciones';
import Verificaciones from './pages/Verificaciones';
import Servicios from './pages/Servicios';
import Usuarios from './pages/Usuarios';
import Auditoria from './pages/Auditoria';
import Reportes from './pages/Reportes';
import CargaMasiva from './pages/CargaMasiva';
import EquiposBiomedicos from './pages/EquiposBiomedicos';
import Configuracion from './pages/Configuracion';
import Permisos from './pages/Permisos';

function RutaProtegida({ children }) {
  const { usuario, empresaSeleccionada } = useAuth();
  if (!usuario) return <Navigate to="/login" />;
  return (
    <MainLayout>
      <div key={empresaSeleccionada || 'todas'}>{children}</div>
    </MainLayout>
  );
}

function AppRoutes() {
  const { usuario } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={usuario ? <Navigate to={usuario.rol === 'biomedico' ? '/equipos-biomedicos' : '/'} /> : <Login />} />
      <Route path="/" element={<RutaProtegida><Dashboard /></RutaProtegida>} />
      <Route path="/equipos" element={<RutaProtegida><Equipos /></RutaProtegida>} />
      <Route path="/items" element={<RutaProtegida><Items /></RutaProtegida>} />
      <Route path="/movimientos" element={<RutaProtegida><Movimientos /></RutaProtegida>} />
      <Route path="/reposiciones" element={<RutaProtegida><Reposiciones /></RutaProtegida>} />
      <Route path="/verificaciones" element={<RutaProtegida><Verificaciones /></RutaProtegida>} />
      <Route path="/servicios" element={<RutaProtegida><Servicios /></RutaProtegida>} />
      <Route path="/usuarios" element={<RutaProtegida><Usuarios /></RutaProtegida>} />
      <Route path="/auditoria" element={<RutaProtegida><Auditoria /></RutaProtegida>} />
      <Route path="/reportes" element={<RutaProtegida><Reportes /></RutaProtegida>} />
      <Route path="/carga-masiva" element={<RutaProtegida><CargaMasiva /></RutaProtegida>} />
      <Route path="/equipos-biomedicos" element={<RutaProtegida><EquiposBiomedicos /></RutaProtegida>} />
      <Route path="/configuracion" element={<RutaProtegida><Configuracion /></RutaProtegida>} />
      <Route path="/permisos" element={<RutaProtegida><Permisos /></RutaProtegida>} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}