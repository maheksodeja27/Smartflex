import { useState } from 'react';
import { api } from '../services/api';
import { Card } from './ui';

// Safe rule-based assistant box. Answers come only from authorized records;
// it does not diagnose or prescribe.
export default function AssistantBox({ endpoint, hint }) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  async function ask(e) {
    e.preventDefault(); setError('');
    try {
      const data = await api(endpoint, { method: 'POST', body: { question } });
      setAnswer(data.answer);
    } catch (err) { setError(err.message); }
  }
  return (
    <Card title="SmartFlex assistant" className="mt-6">
      <p className="mb-3 text-sm text-slate-500">{hint}</p>
      <form onSubmit={ask} className="flex gap-2">
        <input value={question} onChange={(e) => setQuestion(e.target.value)} required
          placeholder="Ask about recorded data…"
          className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500" />
        <button className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Ask</button>
      </form>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {answer && <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{answer}</pre>}
    </Card>
  );
}
