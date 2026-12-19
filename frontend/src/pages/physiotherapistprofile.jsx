import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Loading, ErrorBox, Card } from '../components/ui';

export default function PhysiotherapistProfile() {
  const { user } = useAuth();
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    api('/api/users/me').then((me) => setForm({
      full_name: me.full_name, email: me.email,
      phone: me.profile?.phone || '', qualification: me.profile?.qualification || '',
      registration_number: me.profile?.registration_number || '',
      workplace: me.profile?.workplace || '', city: me.profile?.city || '', bio: me.profile?.bio || '',
    })).catch((e) => setError(e.message));
  }, []);
  if (error && !form) return <ErrorBox message={error} />;
  if (!form) return <Loading text="Loading your profile…" />;
  const inputCls = 'mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:bg-white';
  const field = (label, key, placeholder = '', disabled = false) => (
    <label className="block text-sm text-slate-600">{label}
      <input disabled={disabled} value={form[key]} placeholder={placeholder}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={inputCls} />
    </label>
  );
  async function save(e) {
    e.preventDefault(); setError(''); setMessage('');
    try {
      await api('/api/physiotherapists/profile', { method: 'PUT', body: form });
      setMessage('Profile saved.');
    } catch (err) { setError(err.message); }
  }
  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold text-slate-900">My Profile</h1>
      <p className="mb-6 text-sm text-slate-500">Physiotherapist account · {user?.email}</p>
      <ErrorBox message={error} />
      {message && <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}
      <Card title="Personal & professional information">
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          {field('Full name', 'full_name')}
          {field('Email (cannot change)', 'email', '', true)}
          {field('Contact number', 'phone', 'Enter contact number')}
          {field('Qualification', 'qualification', 'Example: BPT, MPT')}
          {field('Registration number', 'registration_number', 'Enter registration number')}
          {field('Workplace', 'workplace', 'Enter workplace')}
          {field('City', 'city', 'Enter city')}
          <label className="block text-sm text-slate-600 sm:col-span-2">Professional introduction
            <textarea rows={3} value={form.bio} placeholder="Write a short professional introduction…"
              onChange={(e) => setForm({ ...form, bio: e.target.value })} className={inputCls} />
          </label>
          <button className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 sm:col-span-2">Save profile</button>
        </form>
      </Card>
    </div>
  );
}
