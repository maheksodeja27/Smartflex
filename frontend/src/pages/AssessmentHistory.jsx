import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Loading, ErrorBox, Empty, Card, fmtDate } from '../components/ui';

export default function AssessmentHistory({ onView }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/api/patients/assessments').then(setRows).catch((e) => setError(e.message));
  }, []);
  if (error) return <ErrorBox message={error} />;
  if (!rows) return <Loading text="Loading your assessment history…" />;
  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold text-slate-900">Assessment History</h1>
      <p className="mb-6 text-sm text-slate-500">Your recorded assessments from the SmartFlex database.</p>
      {!rows.length ? <Empty text="No assessments yet. Start one from Live Monitoring." /> : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b text-slate-500">
                <th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Joint</th>
                <th className="py-2 pr-4">ROM</th><th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Source</th><th className="py-2 pr-4">AI classification</th><th />
              </tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id} className="border-b last:border-0">
                    <td className="py-3 pr-4">{fmtDate(a.started_at)}</td>
                    <td className="py-3 pr-4 capitalize">{a.joint_type}</td>
                    <td className="py-3 pr-4">{a.range_of_motion != null ? `${a.range_of_motion}°` : '-'}</td>
                    <td className="py-3 pr-4 capitalize">{a.status.replace('_', ' ')}</td>
                    <td className="py-3 pr-4">{a.data_source === 'simulated' ? 'Simulated (demo)' : 'Hardware'}</td>
                    <td className="py-3 pr-4">{a.ai_classification || '-'}</td>
                    <td className="py-3"><button onClick={() => onView?.(a.id)} className="font-semibold text-blue-700 hover:text-blue-800">View details</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
