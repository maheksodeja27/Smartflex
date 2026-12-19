// Authentication state for the whole app.
// The user's role comes from the BACKEND login response / /api/users/me,
// never from a frontend dropdown or URL.
import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) { setLoading(false); return; }
    api('/api/users/me')
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const data = await api('/api/auth/login', { method: 'POST', body: { email, password } });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function register(full_name, email, password, role) {
    return api('/api/auth/register', { method: 'POST', body: { full_name, email, password, role } });
  }

  async function logout() {
    try { await api('/api/auth/logout', { method: 'POST' }); } catch { /* token cleared anyway */ }
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export const dashboardPathForRole = (role) =>
  role === 'admin' ? '/dashboard/admin'
  : role === 'physiotherapist' ? '/dashboard/physiotherapist'
  : '/dashboard/user';
