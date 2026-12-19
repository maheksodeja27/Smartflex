import { useEffect, useMemo, useRef, useState } from 'react';
import { AreaChart, Area, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, streamReadings } from '../services/api';
import { ErrorBox, Card } from '../components/ui';

// Live Monitoring connected to the real backend:
// Start -> POST /api/assessments, readings arrive via SSE stream,
// Stop -> complete (ROM calculated by backend), Save/Analyze -> AI + recommendations.
// Without hardware, "Simulated reading" sends clearly-labelled demo readings.
export default function LiveMonitoring() {
  const [joint, setJoint] = useState('knee');
  const [dataSource, setDataSource] = useState('simulated');
  const [assessment, setAssessment] = useState(null);
  const [readings, setReadings] = useState([]);
  const [angle, setAngle] = useState(null);
  const [status, setStatus] = useState('Idle');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [simulating, setSimulating] = useState(false);
  const abortRef = useRef(null);
  const simTimer = useRef(null);
  const simAngle = useRef(15);

  const stats = useMemo(() => {
    if (!readings.length) return { min: '-', max: '-', rom: '-' };
    const vals = readings.map((r) => r.angle);
    const min = Math.min(...vals), max = Math.max(...vals);
    return { min: min.toFixed(1), max: max.toFixed(1), rom: (max - min).toFixed(1) };
  }, [readings]);

  useEffect(() => () => { abortRef.current?.abort(); clearInterval(simTimer.current); }, []);

  async function start() {
    setError(''); setMessage(''); setReadings([]); setAngle(null);
    try {
      const a = await api('/api/assessments', {
        method: 'POST',
        body: { joint_type: joint, device_id: 'SF-ESP32-001', data_source: dataSource },
      });
      setAssessment(a); setStatus('Recording');
      const controller = new AbortController();
      abortRef.current = controller;
      streamReadings(a.id, (r) => {
        setAngle(Number(r.calibrated_angle));
        setReadings((prev) => [...prev.slice(-119), {
          time: new Date(r.recorded_at).toLocaleTimeString(),
          angle: Number(r.calibrated_angle),
        }]);
      }, controller.signal).catch(() => {});
      setMessage('Assessment started. Real ESP32 readings will appear here automatically; until hardware is connected, use the simulated reading button (demo data).');
    } catch (e) { setError(e.message); }
  }

  function toggleSimulator() {
    if (simulating) { clearInterval(simTimer.current); setSimulating(false); return; }
    if (!assessment) return;
    setSimulating(true);
    simTimer.current = setInterval(async () => {
      simAngle.current += (Math.random() * 14 - 5);
      simAngle.current = Math.max(5, Math.min(135, simAngle.current));
      try {
        await api(`/api/assessments/${assessment.id}/simulated-reading`, {
          method: 'POST', body: { calibrated_angle: Number(simAngle.current.toFixed(1)) },
        });
      } catch (e) { setError(e.message); clearInterval(simTimer.current); setSimulating(false); }
    }, 800);
  }

  async function stopAndSave() {
    clearInterval(simTimer.current); setSimulating(false);
    abortRef.current?.abort();
    setError('');
    try {
      const completed = await api(`/api/assessments/${assessment.id}/complete`, { method: 'PUT', body: {} });
      setAssessment(completed); setStatus('Completed');
      const analyzed = await api(`/api/assessments/${assessment.id}/analyze`, { method: 'POST', body: {} });
      setMessage(`Saved. ROM ${completed.range_of_motion}°. AI classification: ${analyzed.ai_result.classification}` +
        `${analyzed.ai_result.is_demo ? ' (demo mode, not clinically validated)' : ''}. ` +
        (analyzed.recommendations_created
          ? `${analyzed.recommendations_created} approved exercise recommendation(s) added.`
          : 'No approved exercises yet, so no recommendations were created.'));
    } catch (e) { setError(e.message); }
  }

  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold text-slate-900">Live Monitoring</h1>
      <p className="mb-6 text-sm text-slate-500">
        SmartFlex Wearable · {status}
        {assessment ? ` · Assessment #${assessment.id} · ${assessment.data_source === 'simulated' ? 'SIMULATED data (demo)' : 'Hardware data'}` : ''}
      </p>
      <ErrorBox message={error} />
      {message && <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[['Current angle', angle != null ? `${angle.toFixed(1)}°` : '-'],
          ['Minimum angle', stats.min === '-' ? '-' : `${stats.min}°`],
          ['Maximum angle', stats.max === '-' ? '-' : `${stats.max}°`],
          ['Range of Motion', stats.rom === '-' ? '-' : `${stats.rom}°`]].map(([label, value]) => (
          <Card key={label}><p className="text-xs font-bold uppercase tracking-wider text-slate-400">{label}</p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">{value}</p></Card>
        ))}
      </div>

      <Card title="Live angle graph" className="mb-6">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={readings}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" fontSize={11} />
              <YAxis unit="°" domain={[0, 180]} fontSize={12} />
              <Tooltip />
              <Area type="monotone" dataKey="angle" stroke="#1d4ed8" fill="#bfdbfe" strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        {!readings.length && <p className="mt-3 text-center text-sm text-slate-400">No readings yet. Start an assessment to begin.</p>}
      </Card>

      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm text-slate-600">Data source{' '}
            <select value={dataSource} onChange={(e) => setDataSource(e.target.value)} disabled={status === 'Recording'}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
              <option value="simulated">Simulated (demo, no hardware)</option>
              <option value="hardware">Hardware (real ESP32)</option>
            </select></label>
          <label className="text-sm text-slate-600">Joint{' '}
            <select value={joint} onChange={(e) => setJoint(e.target.value)} disabled={status === 'Recording'}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
              <option value="knee">Knee</option><option value="elbow">Elbow</option><option value="shoulder">Shoulder</option>
            </select></label>
          {status !== 'Recording' ? (
            <button onClick={start} className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Start assessment</button>
          ) : (
            <>
              {assessment?.data_source === 'simulated' && (
                <button onClick={toggleSimulator} className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-600">
                  {simulating ? 'Stop simulated readings' : 'Send simulated readings (demo)'}
                </button>
              )}
              <button onClick={stopAndSave} className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
                Stop, save &amp; analyze
              </button>
            </>
          )}
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-400">
          Connection status: {status === 'Recording' ? 'listening for device readings' : 'not recording'}.
          Simulated readings are permanently marked as simulated in the database and reports.
        </p>
      </Card>
    </div>
  );
}
