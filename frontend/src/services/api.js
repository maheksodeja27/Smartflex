// Central API service: every frontend page talks to the backend through here.
// The JWT is attached automatically. On 401 (expired session) the user is
// sent back to role selection. No secrets live in the frontend.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const TOKEN_KEY = 'smartflex-token';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export async function api(path, { method = 'GET', body, headers = {} } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot connect to SmartFlex server. Check whether the backend is running.');
  }
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && getToken()) {
    setToken(null);
    if (!window.location.pathname.startsWith('/login')) window.location.href = '/select-role';
  }
  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'Request failed. Please try again.');
  }
  return data.data;
}

// Download a PDF report (needs the JWT header, so plain <a href> cannot be used).
export async function downloadPdf(path, filename) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!response.ok) throw new Error('Could not download the report.');
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// Live readings stream (SSE over fetch so the JWT header can be sent).
export async function streamReadings(assessmentId, onReading, signal) {
  const response = await fetch(`${API_BASE_URL}/api/assessments/${assessmentId}/stream`, {
    headers: { Authorization: `Bearer ${getToken()}` },
    signal,
  });
  if (!response.ok || !response.body) throw new Error('Live stream could not be opened.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop();
    for (const evt of events) {
      const line = evt.split('\n').find((l) => l.startsWith('data:'));
      if (evt.includes('event: reading') && line) {
        try { onReading(JSON.parse(line.slice(5).trim())); } catch { /* ignore partial */ }
      }
    }
  }
}
