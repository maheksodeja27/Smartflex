import { useEffect, useState } from 'react';
import { api, downloadPdf } from '../services/api';
import { Loading, ErrorBox, Empty, Card, fmtDate } from '../components/ui';

// Professional Reports: real sessions of assigned patients, PDF + CSV export.
export default function PhysioReport({ onViewAssessment }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    (async () => {
      try {
        const patients = await api('/api/physiotherapists/patients');
        const all = [];
        for (const p of patients) {
          const list = await api(`/api/physiotherapists/patients/${p.id}/assessments`);
          list.forEach((a) => all.push({ ...a, patient_name: p.full_name }));
        }
        all.sort((x, y) => new Date(y.started_at) - new Date(x.started_at));
        setRows(all);
      } catch (e) { setError(e.message); }
    })();
  }, []);

  function exportCsv() {
    const headers = ['Assessment ID', 'Patient', 'Joint', 'Date', 'Min', 'Max', 'ROM', 'Status', 'Source', 'AI classification'];
    const lines = rows.map((a) => [a.id, a.patient_name, a.joint_type, a.started_at, a.min_angle, a.max_angle,
      a.range_of_motion, a.status, a.data_source, a.ai_classification || '']
      .map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(','));
    const blob = new Blob(['\uFEFF' + [headers.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'SmartFlex-Professional-Report.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  if (error) return <ErrorBox message={error} />;
  if (!rows) return <Loading text="Loading reports…" />;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Professional Reports</h1>
          <p className="mt-1 text-sm text-slate-500">Assessment sessions of your assigned patients.</p>
        </div>
        <button onClick={exportCsv} disabled={!rows.length}
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50">
          Export CSV
        </button>
      </div>
      {!rows.length ? <Empty text="No assessment sessions yet." /> : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b text-slate-500">
                <th className="py-2 pr-4">Patient</th><th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Joint</th><th className="py-2 pr-4">ROM</th>
                <th className="py-2 pr-4">Classification</th><th className="py-2 pr-4">Source</th><th />
              </tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id} className="border-b last:border-0">
                    <td className="py-3 pr-4 font-semibold">{a.patient_name}</td>
                    <td className="py-3 pr-4">{fmtDate(a.started_at)}</td>
                    <td className="py-3 pr-4 capitalize">{a.joint_type}</td>
                    <td className="py-3 pr-4">{a.range_of_motion ?? '-'}°</td>
                    <td className="py-3 pr-4">{a.ai_classification || '-'}</td>
                    <td className="py-3 pr-4">{a.data_source === 'simulated' ? 'Simulated' : 'Hardware'}</td>
                    <td className="py-3">
                      <div className="flex gap-3">
                        <button onClick={() => onViewAssessment?.(a.id)} className="font-semibold text-blue-700">Analyze</button>
                        <button onClick={() => downloadPdf(`/api/physiotherapists/assessments/${a.id}/report`, `SmartFlex-Assessment-${a.id}.pdf`).catch((e) => setError(e.message))}
                          className="font-semibold text-emerald-700">PDF</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-slate-400">Classification labels are assessment categories, not medical diagnoses. Demo-mode results are labelled in each PDF.</p>
        </Card>
      )}
    </div>
  );
}
