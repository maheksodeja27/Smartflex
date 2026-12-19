import { useEffect, useState } from 'react';
import { LineChart, Line, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../services/api';
import { Loading, ErrorBox, Empty, Card, fmtDay } from '../components/ui';

export default function ProgressTracking() {
  const [joint, setJoint] = useState('knee');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const q = new URLSearchParams({ joint });
    if (from) q.set('from', from);
    if (to) q.set('to', `${to} 23:59:59`);
    setRows(null);
    api(`/api/patients/progress?${q}`).then(setRows).catch((e) => setError(e.message));
  }, [joint, from, to]);

  const chart = (rows || []).map((r) => ({
    date: fmtDay(r.started_at),
    ROM: Number(r.range_of_motion),
    Min: Number(r.min_angle),
    Max: Number(r.max_angle),
  }));
  const inputCls = 'rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500';

  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold text-slate-900">Progress Tracking</h1>
      <p className="mb-6 text-sm text-slate-500">Compare your completed assessments over time. Simulated sessions are labelled in history.</p>
      <ErrorBox message={error} />
      <Card className="mb-6">
        <div className="flex flex-wrap items-end gap-4">
          <label className="text-sm text-slate-600">Joint<br />
            <select value={joint} onChange={(e) => setJoint(e.target.value)} className={inputCls}>
              <option value="knee">Knee</option><option value="elbow">Elbow</option><option value="shoulder">Shoulder</option>
            </select></label>
          <label className="text-sm text-slate-600">From<br />
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls} /></label>
          <label className="text-sm text-slate-600">To<br />
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputCls} /></label>
        </div>
      </Card>
      {!rows ? <Loading /> : !rows.length ? <Empty text="No completed assessments for this filter yet." /> : (
        <>
          <Card title="Range of Motion over time" className="mb-6">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chart}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis unit="°" fontSize={12} />
                  <Tooltip />
                  <Line type="monotone" dataKey="ROM" stroke="#1d4ed8" strokeWidth={3} />
                  <Line type="monotone" dataKey="Max" stroke="#06b6d4" strokeWidth={2} />
                  <Line type="monotone" dataKey="Min" stroke="#94a3b8" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card title="Sessions">
            <ul className="divide-y text-sm">
              {rows.map((r) => (
                <li key={r.id} className="flex flex-wrap justify-between gap-2 py-3">
                  <span>{fmtDay(r.started_at)} · <span className="capitalize">{r.joint_type}</span>{r.data_source === 'simulated' ? ' · simulated' : ''}</span>
                  <span className="font-semibold">ROM {r.range_of_motion}° (min {r.min_angle}°, max {r.max_angle}°)</span>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
