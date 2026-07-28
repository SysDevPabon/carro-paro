import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import Dashboard from './pages/Dashboard';
import Equipos from './pages/Equipos';
import Items from './pages/Items';
import Movimientos from './pages/Movimientos';
import Reposiciones from './pages/Reposiciones';
import Verificaciones from './pages/Verificaciones';
import Servicios from './pages/Servicios';

export default function App() {
  return (
    <BrowserRouter>
      <MainLayout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/equipos" element={<Equipos />} />
          <Route path="/items" element={<Items />} />
          <Route path="/movimientos" element={<Movimientos />} />
          <Route path="/reposiciones" element={<Reposiciones />} />
          <Route path="/verificaciones" element={<Verificaciones />} />
          <Route path="/servicios" element={<Servicios />} />
        </Routes>
      </MainLayout>
    </BrowserRouter>
  );
}