import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Loading, ErrorBox, Card, fmtDate } from '../components/ui';
import AssistantBox from '../components/AssistantBox';

export default function PhysioDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/api/physiotherapists/dashboard').then(setData).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading text="Loading physiotherapist dashboard…" />;
  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold text-slate-900">Dashboard Overview</h1>
      <p className="mb-6 text-sm text-slate-500">Only patients assigned to you are shown.</p>
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Card><p className="text-xs font-bold uppercase text-slate-400">Assigned patients</p>
          <p className="mt-2 text-4xl font-extrabold">{data.assigned_patients}</p></Card>
        <Card><p className="text-xs font-bold uppercase text-slate-400">Pending reviews (no notes yet)</p>
          <p className="mt-2 text-4xl font-extrabold">{data.pending_reviews}</p></Card>
      </div>
      <Card title="Recent assessments">
        {data.recent_assessments.length ? (
          <ul className="divide-y text-sm">
            {data.recent_assessments.map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-2 py-3">
                <span><strong>{a.patient_name}</strong> · <span className="capitalize">{a.joint_type}</span> · {fmtDate(a.started_at)}
                  {a.data_source === 'simulated' ? ' · simulated' : ''}</span>
                <span className="font-semibold">ROM {a.range_of_motion ?? '-'}° · {a.status}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-500">No assessments from assigned patients yet.</p>}
      </Card>
      <AssistantBox endpoint="/api/physiotherapists/assistant"
        hint="Ask about your assigned patients and pending reviews. Only your assigned patients are included; no diagnosis or prescription." />
    </div>
  );
}
