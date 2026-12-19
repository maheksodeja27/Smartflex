import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Loading, ErrorBox, Card } from '../components/ui';

// My Profile: real account data from /api/users/me + patient profile API.
export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pw, setPw] = useState({ current_password: '', new_password: '', confirm: '' });

  useEffect(() => {
    api('/api/users/me').then((me) => {
      setUser(me);
      setForm({
        full_name: me.full_name, email: me.email,
        patient_identifier: me.profile?.patient_identifier || '',
        phone: me.profile?.phone || '', date_of_birth: me.profile?.date_of_birth?.slice(0, 10) || '',
        gender: me.profile?.gender || '', address: me.profile?.address || '',
        emergency_contact: me.profile?.emergency_contact || '',
      });
    }).catch((e) => setError(e.message));
  }, []);

  if (error && !form) return <ErrorBox message={error} />;
  if (!form) return <Loading text="Loading your profile…" />;
  const inputCls = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:bg-white';
  const field = (label, key, type = 'text', disabled = false) => (
    <label className="block text-sm text-slate-600">{label}
      <input type={type} disabled={disabled} value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={`${inputCls} mt-1`} />
    </label>
  );

  async function save(e) {
    e.preventDefault(); setError(''); setMessage('');
    try {
      await api('/api/patients/profile', { method: 'PUT', body: form });
      setMessage('Profile saved to your SmartFlex account.');
    } catch (err) { setError(err.message); }
  }
  async function changePassword(e) {
    e.preventDefault(); setError(''); setMessage('');
    if (pw.new_password.length < 8) return setError('New password must be at least 8 characters.');
    if (pw.new_password !== pw.confirm) return setError('New passwords do not match.');
    try {
      await api('/api/users/me/password', { method: 'PUT', body: pw });
      setPw({ current_password: '', new_password: '', confirm: '' });
      setMessage('Password changed successfully.');
    } catch (err) { setError(err.message); }
  }

  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold text-slate-900">My Profile</h1>
      <p className="mb-6 text-sm text-slate-500">Patient ID: {form.patient_identifier || '-'} · Role: {user?.role}</p>
      <ErrorBox message={error} />
      {message && <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}
      <Card title="Personal information" className="mb-6">
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          {field('Full name', 'full_name')}
          {field('Email (cannot change)', 'email', 'email', true)}
          {field('Phone', 'phone')}
          {field('Date of birth', 'date_of_birth', 'date')}
          {field('Gender', 'gender')}
          {field('Emergency contact', 'emergency_contact')}
          <div className="sm:col-span-2">{field('Address', 'address')}</div>
          <button className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 sm:col-span-2">Save profile</button>
        </form>
      </Card>
      <Card title="Change password">
        <form onSubmit={changePassword} className="grid gap-4 sm:grid-cols-3">
          <input type="password" required placeholder="Current password" value={pw.current_password}
            onChange={(e) => setPw({ ...pw, current_password: e.target.value })} className={inputCls} />
          <input type="password" required placeholder="New password" value={pw.new_password}
            onChange={(e) => setPw({ ...pw, new_password: e.target.value })} className={inputCls} />
          <input type="password" required placeholder="Confirm new password" value={pw.confirm}
            onChange={(e) => setPw({ ...pw, confirm: e.target.value })} className={inputCls} />
          <button className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 sm:col-span-3">Change password</button>
        </form>
      </Card>
    </div>
  );
}
