import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Activity, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { api } from '../../services/api';
import { ErrorBox } from '../../components/ui';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(params.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('Password must contain at least 8 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    setLoading(true);
    try {
      await api('/api/auth/reset-password', { method: 'POST', body: { token, new_password: password } });
      navigate('/select-role', { replace: true });
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }

  const inputCls = 'w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100';
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
        <Link to="/forgot-password" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-700">
          <ArrowLeft size={17} /> Back
        </Link>
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Activity size={25} /></div>
        <h1 className="text-2xl font-extrabold text-slate-900">Reset password</h1>
        <p className="mt-2 text-sm text-slate-500">Paste your reset token and choose a new password.</p>
        <div className="mt-6"><ErrorBox message={error} /></div>
        <form onSubmit={submit} className="space-y-4">
          <input required value={token} onChange={(e) => setToken(e.target.value)} placeholder="Reset token" className={inputCls} />
          <div className="relative">
            <input required type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (min 8 characters)" className={inputCls} />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-3 text-slate-400" aria-label="Show password">
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <input required type={show ? 'text' : 'password'} value={confirm} onChange={(e) => setConfirm(e.target.value)}
            placeholder="Confirm new password" className={inputCls} />
          <button disabled={loading} className="w-full rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">
            {loading ? 'Please wait…' : 'Reset password'}
          </button>
        </form>
      </div>
    </main>
  );
}
