import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowLeft } from 'lucide-react';
import { api } from '../../services/api';
import { ErrorBox } from '../../components/ui';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await api('/api/auth/forgot-password', { method: 'POST', body: { email } });
      setMessage('If an account exists for this email, password reset instructions have been created.');
    } catch (err) {
      // Backend always returns a generic success message; this is only for network errors.
      setError(err.message);
    } finally { setLoading(false); }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
        <Link to="/select-role" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-700">
          <ArrowLeft size={17} /> Back to login
        </Link>
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Activity size={25} /></div>
        <h1 className="text-2xl font-extrabold text-slate-900">Forgot password</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Enter your account email. A secure reset token (valid 1 hour) will be created.
          In development mode without email setup, the token appears in the backend terminal.
        </p>
        <div className="mt-6"><ErrorBox message={error} /></div>
        {message && <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}
        <form onSubmit={submit} className="space-y-4">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
          <button disabled={loading} className="w-full rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">
            {loading ? 'Please wait…' : 'Create reset token'}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-500">
          Have a token? <Link to="/reset-password" className="font-semibold text-blue-700">Reset password</Link>
        </p>
      </div>
    </main>
  );
}
