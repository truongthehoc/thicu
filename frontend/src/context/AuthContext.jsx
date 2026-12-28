import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getStoredToken, setStoredToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  const checkSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setAdmin(null);
      setChecking(false);
      return;
    }
    try {
      const data = await api.getMe();
      setAdmin(data.admin);
    } catch {
      setStoredToken('');
      setAdmin(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = async (username, password) => {
    const data = await api.login(username, password);
    setStoredToken(data.token);
    setAdmin(data.admin);
    return data.admin;
  };

  const logout = () => {
    setStoredToken('');
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ admin, checking, login, logout, isAuthenticated: Boolean(admin) }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
