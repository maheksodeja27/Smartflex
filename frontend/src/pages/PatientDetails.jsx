import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Loading, ErrorBox, Empty, Card, fmtDate } from '../components/ui';

export default function PatientDetails({ patient, onViewAssessment }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!patient) return;
    api(`/api/physiotherapists/patients/${patient.id}`).then(setData).catch((e) => setError(e.message));
  }, [patient]);
  if (!patient) return <Empty text="Select a patient from My Patients to see details." />;
  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading text="Loading patient details…" />;
  const p = data.patient;
  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold text-slate-900">Patient Details</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={p.full_name}>
          <dl className="divide-y text-sm">
            {[['Patient ID', p.patient_identifier], ['Email', p.email], ['Phone', p.phone],
              ['Date of birth', p.date_of_birth?.slice(0, 10)], ['Gender', p.gender],
              ['Address', p.address], ['Emergency contact', p.emergency_contact]].map(([k, v]) => (
              <div key={k} className="flex justify-between py-2.5">
                <dt className="text-slate-500">{k}</dt><dd className="font-semibold text-slate-800">{v || '-'}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card title="Device information">
          {data.devices.length ? data.devices.map((d) => (
            <p key={d.device_identifier} className="py-2 text-sm">
              <strong>{d.device_identifier}</strong> · {d.joint_type} · <span className="capitalize">{d.connection_status}</span>
              {d.last_seen_at ? ` · last seen ${fmtDate(d.last_seen_at)}` : ''}
            </p>
          )) : <p className="text-sm text-slate-500">No device assigned to this patient.</p>}
        </Card>
      </div>
      <Card title="Assessment history & progress" className="mt-6">
        {data.assessments.length ? (
          <ul className="divide-y text-sm">
            {data.assessments.map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-2 py-3">
                <span>{fmtDate(a.started_at)} · <span className="capitalize">{a.joint_type}</span>
                  {a.data_source === 'simulated' ? ' · simulated' : ''} · {a.status}</span>
                <button onClick={() => onViewAssessment?.(a.id)} className="font-semibold text-blue-700">
                  ROM {a.range_of_motion ?? '-'}° · Analyze
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-500">No assessments yet.</p>}
      </Card>
    </div>
  );
}
