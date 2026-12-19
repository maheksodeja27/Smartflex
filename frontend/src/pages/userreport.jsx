import { useEffect, useState } from 'react';
import { api, downloadPdf } from '../services/api';
import { Loading, ErrorBox, Empty, Card, fmtDate } from '../components/ui';

// Assessment Report: preview of the real saved record + real PDF download.
export default function UserReport({ assessmentId }) {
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
  if (!data) return <Loading text="Loading report…" />;
  if (data.empty) return <Empty text="No assessments yet, so there is no report to show." />;
  const a = data.assessment;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-slate-900">Assessment Report</h1>
        <button onClick={() => downloadPdf(`/api/assessments/${a.id}/report`, `SmartFlex-Assessment-${a.id}.pdf`).catch((e) => setError(e.message))}
          className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
          Download PDF
        </button>
      </div>
      <Card>
        <div className="mb-6 rounded-2xl bg-blue-700 p-6 text-white">
          <p className="text-2xl font-extrabold">SMARTFLEX</p>
          <p className="text-sm text-blue-100">Wearable Joint Flexibility Assessment Report</p>
        </div>
        <dl className="divide-y text-sm">
          {[['Patient', a.patient_name], ['Assessment ID', `#${a.id}`], ['Joint', a.joint_type],
            ['Device', a.device_identifier || '-'], ['Date', fmtDate(a.started_at)],
            ['Duration', a.duration_seconds != null ? `${a.duration_seconds} seconds` : '-'],
            ['Minimum angle', a.min_angle != null ? `${a.min_angle}°` : '-'],
            ['Maximum angle', a.max_angle != null ? `${a.max_angle}°` : '-'],
            ['Range of Motion', a.range_of_motion != null ? `${a.range_of_motion}°` : '-'],
            ['Data source', a.data_source === 'simulated' ? 'Simulated (demo data)' : 'Hardware'],
            ['AI classification', data.ai_result ? data.ai_result.classification : 'Not analyzed yet'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between py-2.5">
              <dt className="text-slate-500">{k}</dt><dd className="font-semibold capitalize text-slate-800">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-xs leading-5 text-slate-400">
          {data.ai_result?.limitations || 'This report contains measurements and an assessment classification; it is not a medical diagnosis.'}
        </p>
      </Card>
    </div>
  );
}
