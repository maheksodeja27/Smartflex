import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Loading, ErrorBox, Empty, Card, fmtDay } from '../components/ui';

// User Management on real accounts: search, filter, activate/deactivate
// (this is how pending physiotherapists get approved), role change,
// and patient -> physiotherapist assignment.
export default function AdminUserManagement() {
  const [users, setUsers] = useState(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [assign, setAssign] = useState({ patient_id: '', physiotherapist_id: '' });

  async function load() {
    const q = new URLSearchParams();
    if (search) q.set('search', search);
    if (roleFilter) q.set('role', roleFilter);
    setUsers(await api(`/api/admin/users?${q}`));
  }
  useEffect(() => { load().catch((e) => setError(e.message)); }, [search, roleFilter]);

  async function act(fn, okMsg) {
    setError(''); setMessage('');
    try { await fn(); setMessage(okMsg); await load(); }
    catch (e) { setError(e.message); }
  }
  const patients = (users || []).filter((u) => u.role === 'patient');
  const physios = (users || []).filter((u) => u.role === 'physiotherapist');
  const selectCls = 'rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500';

  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold text-slate-900">User Management</h1>
      <p className="mb-6 text-sm text-slate-500">Real registered accounts. Activate a physiotherapist to approve them.</p>
      <ErrorBox message={error} />
      {message && <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}
      <div className="mb-6 flex flex-wrap gap-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or email…"
          className="min-w-64 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500" />
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className={selectCls}>
          <option value="">All roles</option><option value="patient">Patients</option>
          <option value="physiotherapist">Physiotherapists</option><option value="admin">Admins</option>
        </select>
      </div>
      {!users ? <Loading /> : !users.length ? <Empty text="No users found." /> : (
        <Card title="Registered accounts" className="mb-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b text-slate-500">
                <th className="py-2 pr-4">Name</th><th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th><th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Joined</th><th />
              </tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b last:border-0">
                    <td className="py-3 pr-4 font-semibold">{u.full_name}
                      {u.patient_identifier ? <span className="block text-xs font-normal text-slate-400">{u.patient_identifier}</span> : null}</td>
                    <td className="py-3 pr-4">{u.email}</td>
                    <td className="py-3 pr-4">
                      <select value={u.role} className={selectCls}
                        onChange={(e) => act(() => api(`/api/admin/users/${u.id}/role`, { method: 'PUT', body: { role: e.target.value } }), 'Role updated.')}>
                        <option value="patient">patient</option>
                        <option value="physiotherapist">physiotherapist</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="py-3 pr-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                        {u.is_active ? 'Active' : 'Inactive / pending'}
                      </span>
                    </td>
                    <td className="py-3 pr-4">{fmtDay(u.created_at)}</td>
                    <td className="py-3">
                      <button onClick={() => act(
                        () => api(`/api/admin/users/${u.id}/status`, { method: 'PUT', body: { is_active: !u.is_active } }),
                        u.is_active ? 'Account deactivated.' : 'Account activated.')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold text-white ${u.is_active ? 'bg-red-500 hover:bg-red-600' : 'bg-emerald-600 hover:bg-emerald-700'}`}>
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <Card title="Assign patient to physiotherapist">
        <form className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => { e.preventDefault(); act(
            () => api('/api/admin/assignments', { method: 'POST', body: {
              patient_id: Number(assign.patient_id), physiotherapist_id: Number(assign.physiotherapist_id) } }),
            'Patient assigned.'); }}>
          <label className="text-sm text-slate-600">Patient<br />
            <select required value={assign.patient_id} onChange={(e) => setAssign({ ...assign, patient_id: e.target.value })} className={selectCls}>
              <option value="">Select patient</option>
              {patients.map((p) => <option key={p.id} value={p.id}>{p.full_name} ({p.email})</option>)}
            </select></label>
          <label className="text-sm text-slate-600">Physiotherapist<br />
            <select required value={assign.physiotherapist_id} onChange={(e) => setAssign({ ...assign, physiotherapist_id: e.target.value })} className={selectCls}>
              <option value="">Select physiotherapist</option>
              {physios.map((p) => <option key={p.id} value={p.id}>{p.full_name} ({p.email})</option>)}
            </select></label>
          <button className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Assign</button>
        </form>
      </Card>
    </div>
  );
}
