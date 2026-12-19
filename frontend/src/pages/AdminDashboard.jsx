import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Loading, ErrorBox, Card, fmtDate } from '../components/ui';
import AssistantBox from '../components/AssistantBox';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/api/admin/dashboard').then(setData).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading text="Loading admin dashboard…" />;
  const stats = [
    ['Total patients', data.total_patients],
    ['Total physiotherapists', data.total_physiotherapists],
    ['Pending physio approvals', data.pending_physiotherapists],
    ['Registered devices', data.registered_devices],
    ['Connected devices', data.connected_devices],
    ['Total assessments', data.total_assessments],
  ];
  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold text-slate-900">Admin Dashboard</h1>
      <p className="mb-6 text-sm text-slate-500">Live counts from the SmartFlex database.</p>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map(([label, value]) => (
          <Card key={label}><p className="text-xs font-bold uppercase text-slate-400">{label}</p>
            <p className="mt-2 text-4xl font-extrabold">{value}</p></Card>
        ))}
      </div>
      <Card title="Recent system activity">
        {data.recent_activity.length ? (
          <ul className="divide-y text-sm">
            {data.recent_activity.map((a, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2 py-3">
                <span><strong>{a.action}</strong>{a.full_name ? ` · ${a.full_name}` : ''}</span>
                <span className="text-slate-400">{fmtDate(a.created_at)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-500">No activity recorded yet.</p>}
      </Card>
      <AssistantBox endpoint="/api/admin/assistant"
        hint="Ask for a system summary: users, pending approvals, devices and exercises awaiting review." />
    </div>
  );
}
