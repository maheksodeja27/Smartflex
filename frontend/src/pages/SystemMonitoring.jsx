import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Loading, ErrorBox, Card, fmtDate } from '../components/ui';

// System Monitoring from the real backend status endpoint.
export default function SystemMonitoring() {
  const [data, setData] = useState(null);
  const [exercises, setExercises] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    const [status, ex] = await Promise.all([
      api('/api/admin/system-status'), api('/api/admin/exercises')]);
    setData(status); setExercises(ex);
  }
  useEffect(() => { load().catch((e) => setError(e.message)); }, []);

  async function review(id, review_status) {
    try {
      await api(`/api/admin/exercises/${id}/review`, { method: 'PUT', body: { review_status } });
      setMessage(`Exercise marked ${review_status}.`);
      await load();
    } catch (e) { setError(e.message); }
  }
  if (error && !data) return <ErrorBox message={error} />;
  if (!data) return <Loading text="Checking system status…" />;
  const badge = (ok) => `rounded-full px-3 py-1 text-xs font-bold ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">System Monitoring</h1>
          <p className="mt-1 text-sm text-slate-500">Live backend, database, AI service and device status.</p>
        </div>
        <button onClick={() => load().catch((e) => setError(e.message))}
          className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Refresh</button>
      </div>
      <ErrorBox message={error} />
      {message && <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><p className="text-xs font-bold uppercase text-slate-400">Backend</p>
          <p className="mt-3"><span className={badge(true)}>{data.backend}</span></p></Card>
        <Card><p className="text-xs font-bold uppercase text-slate-400">Database (MySQL)</p>
          <p className="mt-3"><span className={badge(data.database === 'connected')}>{data.database}</span></p></Card>
        <Card><p className="text-xs font-bold uppercase text-slate-400">AI service</p>
          <p className="mt-3"><span className={badge(data.ai_service === 'connected')}>{data.ai_service}</span></p></Card>
        <Card><p className="text-xs font-bold uppercase text-slate-400">Devices</p>
          <p className="mt-2 text-lg font-bold">{data.devices.connected || 0} connected / {data.devices.total} registered</p>
          <p className="text-xs text-slate-400">Last seen: {data.devices.last_device_seen ? fmtDate(data.devices.last_device_seen) : 'never'}</p></Card>
      </div>
      <Card title="Exercise library review" className="mb-6">
        <p className="mb-4 text-sm text-slate-500">
          Only approved exercises can be recommended. Placeholder exercises stay pending until a
          qualified physiotherapist reviews the content.
        </p>
        {exercises.length ? (
          <ul className="divide-y text-sm">
            {exercises.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span><strong>{e.exercise_name}</strong> · {e.target_joint} · {e.review_status.replace('_', ' ')}</span>
                <span className="flex gap-2">
                  <button onClick={() => review(e.id, 'approved')} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">Approve</button>
                  <button onClick={() => review(e.id, 'rejected')} className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-bold text-white">Reject</button>
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-500">No exercises in the library yet.</p>}
      </Card>
      <Card title="Recent system activity">
        {data.recent_activity.length ? (
          <ul className="divide-y text-sm">
            {data.recent_activity.map((a, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2 py-3">
                <span><strong>{a.action}</strong>{a.entity_type ? ` · ${a.entity_type} #${a.entity_id ?? ''}` : ''}</span>
                <span className="text-slate-400">{fmtDate(a.created_at)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-500">No activity yet.</p>}
      </Card>
    </div>
  );
}
