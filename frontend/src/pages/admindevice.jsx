import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Loading, ErrorBox, Empty, Card, fmtDate } from '../components/ui';

// Device Management on the real backend registry (no more localStorage).
// Creating a device returns a one-time secret to put into the ESP32 sketch.
export default function AdminDevice() {
  const [devices, setDevices] = useState(null);
  const [patients, setPatients] = useState([]);
  const [form, setForm] = useState({ device_identifier: '', patient_id: '', joint_type: 'knee', calibration_version: '' });
  const [newSecret, setNewSecret] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    const [d, u] = await Promise.all([api('/api/admin/devices'), api('/api/admin/users?role=patient')]);
    setDevices(d); setPatients(u);
  }
  useEffect(() => { load().catch((e) => setError(e.message)); }, []);

  async function create(e) {
    e.preventDefault(); setError(''); setMessage(''); setNewSecret(null);
    try {
      const data = await api('/api/admin/devices', { method: 'POST', body: {
        device_identifier: form.device_identifier,
        patient_id: form.patient_id ? Number(form.patient_id) : null,
        joint_type: form.joint_type,
        calibration_version: form.calibration_version || null,
      } });
      setNewSecret(data);
      setForm({ device_identifier: '', patient_id: '', joint_type: 'knee', calibration_version: '' });
      await load();
    } catch (err) { setError(err.message); }
  }
  async function revoke(id) {
    if (!window.confirm('Revoke this device? It will no longer be able to send readings.')) return;
    try { await api(`/api/admin/devices/${id}`, { method: 'DELETE' }); setMessage('Device revoked.'); await load(); }
    catch (e) { setError(e.message); }
  }
  async function rotate(id) {
    try {
      const data = await api(`/api/admin/devices/${id}`, { method: 'PUT', body: { rotate_secret: true } });
      setNewSecret(data); await load();
    } catch (e) { setError(e.message); }
  }
  const inputCls = 'mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500';

  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold text-slate-900">Device Management</h1>
      <p className="mb-6 text-sm text-slate-500">Registered ESP32 devices, assignment and connection status from the backend.</p>
      <ErrorBox message={error} />
      {message && <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}
      {newSecret && (
        <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
          <p className="font-bold">Device secret (shown only once — save it now)</p>
          <p className="mt-2 break-all font-mono">{newSecret.device_secret}</p>
          <p className="mt-2">Put this secret into the ESP32 sketch / simulator configuration. It cannot be recovered later; rotate it if lost.</p>
        </div>
      )}
      <Card title="Register new device" className="mb-6">
        <form onSubmit={create} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm text-slate-600">Device ID
            <input required value={form.device_identifier} placeholder="Example: SF-ESP32-002"
              onChange={(e) => setForm({ ...form, device_identifier: e.target.value })} className={inputCls} /></label>
          <label className="text-sm text-slate-600">Assign to patient
            <select value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })} className={inputCls}>
              <option value="">Not assigned yet</option>
              {patients.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
            </select></label>
          <label className="text-sm text-slate-600">Joint
            <select value={form.joint_type} onChange={(e) => setForm({ ...form, joint_type: e.target.value })} className={inputCls}>
              <option value="knee">Knee</option><option value="elbow">Elbow</option><option value="shoulder">Shoulder</option>
            </select></label>
          <label className="text-sm text-slate-600">Calibration version
            <input value={form.calibration_version} placeholder="Example: knee-v1"
              onChange={(e) => setForm({ ...form, calibration_version: e.target.value })} className={inputCls} /></label>
          <button className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 sm:col-span-2 lg:col-span-4">
            Register device
          </button>
        </form>
      </Card>
      {!devices ? <Loading /> : !devices.length ? <Empty text="No devices registered yet." /> : (
        <Card title="Device registry">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b text-slate-500">
                <th className="py-2 pr-4">Device ID</th><th className="py-2 pr-4">Patient</th>
                <th className="py-2 pr-4">Joint</th><th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Last communication</th><th />
              </tr></thead>
              <tbody>
                {devices.map((d) => (
                  <tr key={d.id} className="border-b last:border-0">
                    <td className="py-3 pr-4 font-semibold">{d.device_identifier}</td>
                    <td className="py-3 pr-4">{d.patient_name || 'Unassigned'}</td>
                    <td className="py-3 pr-4 capitalize">{d.joint_type}</td>
                    <td className="py-3 pr-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                        d.connection_status === 'connected' ? 'bg-emerald-50 text-emerald-700'
                        : d.connection_status === 'revoked' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-600'}`}>
                        {d.connection_status}
                      </span>
                    </td>
                    <td className="py-3 pr-4">{d.last_seen_at ? fmtDate(d.last_seen_at) : 'Never'}</td>
                    <td className="py-3">
                      <div className="flex gap-3">
                        <button onClick={() => rotate(d.id)} className="font-semibold text-blue-700">Rotate secret</button>
                        {d.connection_status !== 'revoked' && (
                          <button onClick={() => revoke(d.id)} className="font-semibold text-red-600">Revoke</button>
                        )}
                      </div>
                    </td>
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
