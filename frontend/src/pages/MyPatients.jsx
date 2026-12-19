import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Loading, ErrorBox, Empty, Card, fmtDay } from '../components/ui';

export default function MyPatients({ onViewDetails }) {
  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const t = setTimeout(() => {
      api(`/api/physiotherapists/patients?search=${encodeURIComponent(search)}`)
        .then(setRows).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [search]);
  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold text-slate-900">My Patients</h1>
      <p className="mb-6 text-sm text-slate-500">Patients assigned to you by the administrator.</p>
      <ErrorBox message={error} />
      <input value={search} onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by patient name, email or ID"
        className="mb-6 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500" />
      {!rows ? <Loading /> : !rows.length ? <Empty text="No assigned patients found." /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((p) => (
            <Card key={p.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{p.full_name}</h2>
                  <p className="text-sm text-slate-500">{p.patient_identifier || '-'} · {p.email}</p>
                  <p className="mt-2 text-sm text-slate-600">
                    {p.assessment_count} assessment(s) · Last: {p.last_assessment_at ? fmtDay(p.last_assessment_at) : 'none'}
                  </p>
                </div>
                <button onClick={() => onViewDetails?.(p)}
                  className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">
                  View details
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
