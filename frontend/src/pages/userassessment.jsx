import { useEffect, useState } from 'react';
import { LineChart, Line, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, downloadPdf } from '../services/api';
import { Loading, ErrorBox, Empty, Card, fmtDate } from '../components/ui';

// Assessment Details: real record from MySQL (selected id, or latest).
export default function UserAssessment({ assessmentId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        let id = assessmentId;
        if (!id) {
          const list = await api('/api/patients/assessments');
          if (!list.length) { setData({ empty: true }); return; }
          id = list[0].id;
        }
        setData(await api(`/api/patients/assessments/${id}`));
      } catch (e) { setError(e.message); }
    })();
  }, [assessmentId]);

  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading text="Loading assessment details…" />;
  if (data.empty) return <Empty text="No assessments yet. Start one from Live Monitoring." />;

  const a = data.assessment;
  const chart = data.readings.map((r) => ({
    time: new Date(r.recorded_at).toLocaleTimeString(),
    angle: Number(r.calibrated_angle),
  }));
  const rows = [
    ['Assessment ID', `#${a.id}`], ['Joint', a.joint_type], ['Date', fmtDate(a.started_at)],
    ['Duration', a.duration_seconds != null ? `${a.duration_seconds} seconds` : '-'],
    ['Device', a.device_identifier || '-'], ['Status', a.status],
    ['Data source', a.data_source === 'simulated' ? 'Simulated (demo data)' : 'Hardware'],
    ['Minimum angle', a.min_angle != null ? `${a.min_angle}°` : '-'],
    ['Maximum angle', a.max_angle != null ? `${a.max_angle}°` : '-'],
    ['Average angle', a.average_angle != null ? `${a.average_angle}°` : '-'],
    ['Range of Motion', a.range_of_motion != null ? `${a.range_of_motion}°` : '-'],
  ];
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Assessment Details</h1>
          <p className="mt-1 text-sm text-slate-500">Recorded measurements from your SmartFlex assessment.</p>
        </div>
        <button onClick={() => downloadPdf(`/api/assessments/${a.id}/report`, `SmartFlex-Assessment-${a.id}.pdf`).catch((e) => setError(e.message))}
          className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
          Download PDF report
        </button>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Assessment information">
          <dl className="divide-y text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between py-2.5">
                <dt className="text-slate-500">{k}</dt><dd className="font-semibold capitalize text-slate-800">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card title="Assessment classification">
          {data.ai_result ? (
            <>
              <p className="text-2xl font-extrabold text-slate-900">{data.ai_result.classification}</p>
              <p className="mt-2 text-sm text-slate-500">Model: {data.ai_result.model_version}
                {data.ai_result.confidence != null ? ` · Confidence: ${data.ai_result.confidence}` : ''}</p>
              {data.ai_result.is_demo ? (
                <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Demonstration mode — not clinically validated and not a medical diagnosis.
                </p>
              ) : null}
              <p className="mt-3 text-xs leading-5 text-slate-400">{data.ai_result.limitations}</p>
            </>
          ) : <p className="text-sm text-slate-500">No AI classification yet. Complete the assessment and run analysis from Live Monitoring.</p>}
        </Card>
      </div>
      <Card title="Sensor reading analysis" className="mt-6">
        {chart.length ? (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chart}>
                <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="time" fontSize={11} />
                <YAxis unit="°" domain={[0, 180]} fontSize={12} /><Tooltip />
                <Line type="monotone" dataKey="angle" stroke="#1d4ed8" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : <p className="text-sm text-slate-500">No readings stored for this assessment.</p>}
      </Card>
      <Card title="Recommended exercises" className="mt-6">
        {data.recommendations.length ? (
          <ul className="space-y-4">
            {data.recommendations.map((r) => (
              <li key={r.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="font-bold text-slate-900">{r.exercise_name} {r.completed ? '✓ completed' : ''}</p>
                {r.instructions && <p className="mt-1 text-sm text-slate-600">{r.instructions}</p>}
                {r.precautions && <p className="mt-1 text-sm text-amber-700">Precautions: {r.precautions}</p>}
                <p className="mt-1 text-xs text-slate-400">{r.recommendation_reason}</p>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-500">No approved recommendations for this assessment yet.</p>}
      </Card>
    </div>
  );
}
