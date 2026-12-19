// Kept for compatibility; new code uses context/AuthContext + services/api.
import { api, setToken } from './api';

export async function authenticate({ role, mode, full_name, email, password }) {
  if (mode === 'signup') {
    return api('/api/auth/register', {
      method: 'POST',
      body: { full_name: full_name.trim(), email: email.trim(), password, role: role === 'user' ? 'patient' : role },
    });
  }
  const data = await api('/api/auth/login', {
    method: 'POST',
    body: { email: email.trim(), password },
  });
  setToken(data.token);
  return data;
}
