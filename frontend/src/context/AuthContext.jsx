import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { setAuthToken, setEmpresaActiva } from '../services/api';

const AuthContext = createContext();
const MINUTOS_INACTIVIDAD = 10;
const MS_INACTIVIDAD = MINUTOS_INACTIVIDAD * 60 * 1000;

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [token, setToken] = useState(null);
  const [empresaSeleccionada, setEmpresaSeleccionada] = useState(null);
  const timeoutRef = useRef(null);
  const navigate = useNavigate();

  const logout = useCallback(() => {
    setAuthToken(null);
    setEmpresaActiva(null);
    setToken(null);
    setUsuario(null);
    setEmpresaSeleccionada(null);
  }, []);

  const login = (nuevoToken, nuevoUsuario) => {
    setAuthToken(nuevoToken);
    setToken(nuevoToken);
    setUsuario(nuevoUsuario);
  };

  // Cambia cuál empresa está viendo/gestionando el usuario (solo aplica a regente)
  const cambiarEmpresa = (empresaId) => {
    setEmpresaActiva(empresaId);
    setEmpresaSeleccionada(empresaId);
  };

  const reiniciarTemporizador = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      logout();
      navigate('/login');
    }, MS_INACTIVIDAD);
  }, [logout, navigate]);

  useEffect(() => {
    if (!usuario) {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      return;
    }

    const eventos = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    reiniciarTemporizador();
    eventos.forEach(ev => window.addEventListener(ev, reiniciarTemporizador));

    return () => {
      eventos.forEach(ev => window.removeEventListener(ev, reiniciarTemporizador));
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [usuario, reiniciarTemporizador]);

  return (
    <AuthContext.Provider value={{ usuario, token, login, logout, empresaSeleccionada, cambiarEmpresa }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}