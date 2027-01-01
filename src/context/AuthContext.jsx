import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, AUTH_TOKEN_KEY } from '../lib/api';

const AuthContext = createContext(null);
const AUTH_USER_KEY = 'homique_admin_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    const savedUser = localStorage.getItem(AUTH_USER_KEY);
    if (token && savedUser) {
      try {
        return JSON.parse(savedUser);
      } catch {
        return null;
      }
    }
    return null;
  });

  const isAuthenticated = !!user;

  const login = useCallback(async (email, password) => {
    if (!email || !password) {
      return { success: false, error: 'Email and password are required.' };
    }

    try {
      const result = await api.login(email, password);
      localStorage.setItem(AUTH_TOKEN_KEY, result.token);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(result.user));
      setUser(result.user);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message || 'Login failed.' };
    }
  }, []);

  // After a default password is changed, the server opens the rest of the panel.
  const passwordChanged = useCallback(() => {
    setUser((u) => {
      if (!u?.mustChangePassword) return u;
      const next = { ...u, mustChangePassword: false };
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    setUser(null);
  }, []);

  // The access of an employee can change while they are signed in.
  const signedIn = Boolean(user);
  useEffect(() => {
    window.addEventListener('hq-signed-out', logout);
    const refresh = () => {
      if (!signedIn || document.hidden) return;
      api.me().then((r) => { localStorage.setItem(AUTH_USER_KEY, JSON.stringify(r.user)); setUser((u) => (u && JSON.stringify(u) !== JSON.stringify(r.user) ? r.user : u)); }).catch(() => {});
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => { window.removeEventListener('hq-signed-out', logout); document.removeEventListener('visibilitychange', refresh); };
  }, [signedIn, logout]);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, login, logout, passwordChanged }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
