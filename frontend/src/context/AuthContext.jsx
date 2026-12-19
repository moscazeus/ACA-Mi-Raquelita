import { createContext, useContext, useEffect, useState } from 'react';
import {
  loginAdmin,
  verificarSesionAdmin,
  STORAGE_KEY_TOKEN,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [cargandoAuth, setCargandoAuth] = useState(true);

  useEffect(() => {
    const validarSesion = async () => {
      try {
        const token = localStorage.getItem(STORAGE_KEY_TOKEN);
        if (!token) {
          setAdmin(null);
          return;
        }
        const res = await verificarSesionAdmin();
        setAdmin(res.data.admin);
      } catch {
        try {
          localStorage.removeItem(STORAGE_KEY_TOKEN);
        } catch {
          // Ignorar error de almacenamiento
        }
        setAdmin(null);
      } finally {
        setCargandoAuth(false);
      }
    };

    validarSesion();
  }, []);

  const iniciarSesion = async (usuario, password) => {
    const res = await loginAdmin({ usuario, password });
    localStorage.setItem(STORAGE_KEY_TOKEN, res.data.token);
    setAdmin(res.data.admin);
    return res.data;
  };

  const cerrarSesion = () => {
    try {
      localStorage.removeItem(STORAGE_KEY_TOKEN);
    } catch {
      // Ignorar error de almacenamiento
    }
    setAdmin(null);
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        esAdmin: Boolean(admin),
        cargandoAuth,
        iniciarSesion,
        cerrarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return ctx;
}