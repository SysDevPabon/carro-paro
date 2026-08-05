import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { setAuthToken } from '../services/api';

const AuthContext = createContext();
const MINUTOS_INACTIVIDAD = 10;
const MS_INACTIVIDAD = MINUTOS_INACTIVIDAD * 60 * 1000;

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [token, setToken] = useState(null);
  const timeoutRef = useRef(null);
  const navigate = useNavigate();

  const logout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUsuario(null);
  }, []);

  const login = (nuevoToken, nuevoUsuario) => {
    setAuthToken(nuevoToken);
    setToken(nuevoToken);
    setUsuario(nuevoUsuario);
  };

  const reiniciarTemporizador = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      logout();
      navigate('/login');
    }, MS_INACTIVIDAD);
  }, [logout, navigate]);

  // Cierra sesión tras 10 minutos sin actividad del usuario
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
    <AuthContext.Provider value={{ usuario, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}