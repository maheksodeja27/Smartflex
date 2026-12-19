import { useEffect, useState } from 'react';
import { LineChart, Line, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, downloadPdf } from '../services/api';
import { Loading, ErrorBox, Empty, Card, fmtDate } from '../components/ui';

// Assessment Analysis for an assigned patient's assessment:
// measurements, graph, AI result, historical comparison, professional notes.
export default function PhysioAssessment({ assessmentId }) {
  const [data, setData] = useState(null);
  const [notes, setNotes] = useState([]);
  const [history, setHistory] = useState([]);
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load(id) {
    // Reuse patient-details style endpoint through physio access checks:
    const [readings, notesRes] = await Promise.all([
      api(`/api/assessments/${id}/readings`),
      api(`/api/physiotherapists/assessments/${id}/notes`),
    ]);
    setNotes(notesRes);
    return readings;
  }

  useEffect(() => {
    (async () => {
      try {
        let id = assessmentId;
        const dash = await api('/api/physiotherapists/dashboard');
        setHistory(dash.recent_assessments);
        if (!id) {
          if (!dash.recent_assessments.length) { setData({ empty: true }); return; }
          id = dash.recent_assessments[0].id;
        }
        const readings = await load(id);
        // Assessment summary comes from the patient's assessment list via dashboard data;
        // fetch full details through report-safe endpoints:
        const patients = await api('/api/physiotherapists/patients');
        let found = null;
        for (const p of patients) {
          const list = await api(`/api/physiotherapists/patients/${p.id}/assessments`);
          found = list.find((a) => a.id === id);
          if (found) { found.patient_name = p.full_name; break; }
        }
        setData({ assessment: found, readings });
      } catch (e) { setError(e.message); }
    })();
  }, [assessmentId]);

  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading text="Loading assessment analysis…" />;
  if (data.empty || !data.assessment) return <Empty text="No assessments from assigned patients yet." />;
  const a = data.assessment;
  const chart = data.readings.map((r) => ({
    time: new Date(r.recorded_at).toLocaleTimeString(), angle: Number(r.calibrated_angle),
  }));
  const previous = history.filter((h) => h.id !== a.id && h.status === 'completed').slice(0, 3);

  async function saveNote(e) {
    e.preventDefault(); setError(''); setMessage('');
    try {
      await api(`/api/physiotherapists/assessments/${a.id}/notes`, { method: 'POST', body: { note } });
      setNote('');
      setNotes(await api(`/api/physiotherapists/assessments/${a.id}/notes`));
      setMessage('Observation saved.');
    } catch (err) { setError(err.message); }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Assessment Analysis</h1>
          <p className="mt-1 text-sm text-slate-500">
            {a.patient_name} · <span className="capitalize">{a.joint_type}</span> · {fmtDate(a.started_at)}
            {a.data_source === 'simulated' ? ' · SIMULATED data' : ''}
          </p>
        </div>
        <button onClick={() => downloadPdf(`/api/physiotherapists/assessments/${a.id}/report`, `SmartFlex-Assessment-${a.id}.pdf`).catch((e) => setError(e.message))}
          className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
          Download PDF report
        </button>
      </div>
      {message && <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}
      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        {[['Minimum', a.min_angle], ['Maximum', a.max_angle], ['Average', a.average_angle], ['ROM', a.range_of_motion]].map(([k, v]) => (
          <Card key={k}><p className="text-xs font-bold uppercase text-slate-400">{k} angle</p>
            <p className="mt-2 text-3xl font-extrabold">{v ?? '-'}°</p></Card>
        ))}
      </div>
      <Card title="Time-series sensor analysis" className="mb-6">
        {chart.length ? (
          <div className="h-72"><ResponsiveContainer width="100%" height="100%">
            <LineChart data={chart}><CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" fontSize={11} /><YAxis unit="°" domain={[0, 180]} fontSize={12} />
              <Tooltip /><Line type="monotone" dataKey="angle" stroke="#1d4ed8" strokeWidth={3} />
            </LineChart></ResponsiveContainer></div>
        ) : <p className="text-sm text-slate-500">No readings stored.</p>}
        <p className="mt-3 text-sm text-slate-600">AI classification: <strong>{a.ai_classification || 'not analyzed yet'}</strong>
          <span className="text-slate-400"> (assessment classification, not a diagnosis; demo mode is labelled in the report)</span></p>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Previous session comparison">
          {previous.length ? (
            <ul className="divide-y text-sm">
              {previous.map((h) => (
                <li key={h.id} className="flex justify-between py-3">
                  <span>{h.patient_name} · {fmtDate(h.started_at)}</span>
                  <strong>ROM {h.range_of_motion ?? '-'}°</strong>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-500">No previous completed sessions to compare.</p>}
        </Card>
        <Card title="Professional observations">
          {notes.length ? (
            <ul className="mb-4 space-y-3 text-sm">
              {notes.map((n) => (
                <li key={n.id} className="rounded-xl bg-slate-50 p-3">
                  {n.note}<span className="mt-1 block text-xs text-slate-400">{n.physiotherapist_name} · {fmtDate(n.created_at)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mb-4 text-sm text-slate-500">No observations yet.</p>}
          <form onSubmit={saveNote}>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} required rows={3}
              placeholder="Enter your professional observations here…"
              className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500" />
            <button className="mt-3 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Save observation</button>
          </form>
        </Card>
      </div>
    </div>
  );
}
