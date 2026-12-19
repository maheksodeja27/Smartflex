import { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar';
import LiveMonitoring from './pages/LiveMonitoring';
import UserAssessment from './pages/userassessment';
import UserReport from './pages/userreport';
import Userprofile from './pages/userprofile';
import AssessmentHistory from './pages/AssessmentHistory';
import ProgressTracking from './pages/ProgressTracking';
import { api } from './services/api';
import { useAuth } from './context/AuthContext';
import { Loading, ErrorBox, Empty, Card, fmtDate } from './components/ui';

// Patient dashboard shell. Design preserved (dark navy sidebar, blue theme);
// data now comes from the backend. The temporary role-preview dropdown is GONE:
// role comes from the authenticated backend account.
function App() {
  const { user } = useAuth();
  const [activePage, setActivePage] = useState('Dashboard Overview');
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [error, setError] = useState('');
  const [assistantQ, setAssistantQ] = useState('');
  const [assistantA, setAssistantA] = useState('');

  useEffect(() => {
    if (activePage !== 'Dashboard Overview' && activePage !== 'Exercise Plan') return;
    Promise.all([api('/api/patients/dashboard'), api('/api/patients/recommendations')])
      .then(([d, r]) => { setDashboard(d); setRecommendations(r); })
      .catch((e) => setError(e.message));
  }, [activePage]);

  async function completeExercise(id) {
    try {
      await api(`/api/patients/recommendations/${id}/complete`, { method: 'POST', body: {} });
      setRecommendations(await api('/api/patients/recommendations'));
    } catch (e) { setError(e.message); }
  }

  async function askAssistant(e) {
    e.preventDefault();
    try {
      const data = await api('/api/patients/assistant', { method: 'POST', body: { question: assistantQ } });
      setAssistantA(data.answer);
    } catch (err) { setError(err.message); }
  }

  const completedCount = recommendations.filter((r) => r.completed).length;
  const completion = recommendations.length ? Math.round((completedCount / recommendations.length) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-slate-800 md:flex">
      <Sidebar activePage={activePage} setActivePage={setActivePage} />
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-slate-200/80 bg-white px-5 py-4 md:px-9">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-600">SmartFlex / Patient</p>
            <p className="mt-1 text-sm text-slate-500">Rehabilitation made more manageable</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">{user?.full_name || 'Patient Portal'}</p>
              <p className="text-xs text-slate-500">Personal dashboard</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
              {(user?.full_name || 'P').charAt(0)}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] p-5 md:p-9">
          <ErrorBox message={error} />

          {activePage === 'Dashboard Overview' && (
            !dashboard ? <Loading text="Loading your dashboard…" /> : (
              <>
                <section className="mb-8 grid items-center gap-6 xl:grid-cols-[1fr_340px]">
                  <div>
                    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" /> YOUR REHABILITATION SPACE
                    </span>
                    <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
                      Welcome back, {dashboard.welcome_name}!
                    </h1>
                    <p className="mt-3 max-w-2xl leading-7 text-slate-500">
                      {dashboard.latest_assessment
                        ? `Latest ${dashboard.latest_assessment.joint_type} assessment: ROM ${dashboard.latest_assessment.range_of_motion ?? '-'}° on ${fmtDate(dashboard.latest_assessment.started_at)}${dashboard.latest_assessment.data_source === 'simulated' ? ' (simulated demo data)' : ''}.`
                        : 'No assessments yet. Start your first assessment from Live Monitoring.'}
                    </p>
                    <button onClick={() => setActivePage('Live Monitoring')}
                      className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700">
                      Start live monitoring →
                    </button>
                  </div>
                  <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-cyan-500 p-6 text-white shadow-xl">
                    <p className="text-sm text-blue-100">Exercise completion</p>
                    <p className="mt-2 text-4xl font-extrabold">{completion}%</p>
                    <p className="mt-2 text-sm text-blue-100">{completedCount} of {recommendations.length} recommended exercises completed</p>
                    <div className="mt-4 h-2 rounded-full bg-white/25">
                      <div className="h-2 rounded-full bg-white" style={{ width: `${completion}%` }} />
                    </div>
                  </div>
                </section>

                <div className="mb-6 grid gap-4 sm:grid-cols-3">
                  <Card><p className="text-xs font-bold uppercase text-slate-400">Completed assessments</p>
                    <p className="mt-2 text-3xl font-extrabold">{dashboard.progress_summary.completed_assessments}</p></Card>
                  <Card><p className="text-xs font-bold uppercase text-slate-400">Latest ROM</p>
                    <p className="mt-2 text-3xl font-extrabold">{dashboard.progress_summary.latest_rom ?? '-'}°</p></Card>
                  <Card><p className="text-xs font-bold uppercase text-slate-400">Device status</p>
                    <p className="mt-2 text-lg font-bold capitalize">
                      {dashboard.devices.length ? `${dashboard.devices[0].device_identifier}: ${dashboard.devices[0].connection_status}` : 'No device assigned'}
                    </p></Card>
                </div>

                <Card title="Recent assessments" className="mb-6">
                  {dashboard.recent_assessments.length ? (
                    <ul className="divide-y text-sm">
                      {dashboard.recent_assessments.map((a) => (
                        <li key={a.id} className="flex flex-wrap justify-between gap-2 py-3">
                          <span>{fmtDate(a.started_at)} · <span className="capitalize">{a.joint_type}</span>
                            {a.data_source === 'simulated' ? ' · simulated' : ''}</span>
                          <button className="font-semibold text-blue-700"
                            onClick={() => { setSelectedAssessmentId(a.id); setActivePage('Assessment Details'); }}>
                            ROM {a.range_of_motion ?? '-'}° · View
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-sm text-slate-500">No assessments recorded yet.</p>}
                </Card>

                <Card title="SmartFlex assistant">
                  <p className="mb-3 text-sm text-slate-500">Ask about your recorded measurements, history, ROM, or exercises. The assistant only uses your own records and does not diagnose.</p>
                  <form onSubmit={askAssistant} className="flex gap-2">
                    <input value={assistantQ} onChange={(e) => setAssistantQ(e.target.value)}
                      placeholder="Example: Summarize my assessment history"
                      className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500" />
                    <button className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Ask</button>
                  </form>
                  {assistantA && <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{assistantA}</pre>}
                </Card>
              </>
            )
          )}

          {activePage === 'Exercise Plan' && (
            <div>
              <h1 className="mb-2 text-3xl font-bold text-slate-900">Exercise Recommendations</h1>
              <p className="mb-6 text-sm text-slate-500">
                Only professionally approved exercises are recommended, with the reason recorded.
                Confirm suitability with your physiotherapist.
              </p>
              {!recommendations.length ? <Empty text="No recommendations yet. Complete and analyze an assessment first." /> : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {recommendations.map((r) => (
                    <Card key={r.id}>
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="text-lg font-bold text-slate-900">{r.exercise_name}</h2>
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${r.completed ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>
                          {r.completed ? 'Completed ✓' : 'Pending'}
                        </span>
                      </div>
                      {r.description && <p className="mt-2 text-sm text-slate-600">{r.description}</p>}
                      {r.instructions && <p className="mt-2 text-sm text-slate-600"><strong>Instructions:</strong> {r.instructions}</p>}
                      {r.sets_reps && <p className="mt-2 text-sm text-slate-600"><strong>Sets/reps:</strong> {r.sets_reps}</p>}
                      {r.precautions && <p className="mt-2 text-sm text-amber-700"><strong>Precautions:</strong> {r.precautions}</p>}
                      <p className="mt-2 text-xs text-slate-400">{r.recommendation_reason}</p>
                      {!r.completed && (
                        <button onClick={() => completeExercise(r.id)}
                          className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
                          Mark completed
                        </button>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {activePage === 'Help Centre' && (
            <Card title="Help Centre">
              <ul className="space-y-3 text-sm leading-6 text-slate-600">
                <li><strong>How does an assessment work?</strong> Open Live Monitoring, start an assessment, move your joint while the wearable records, then stop and save. Range of Motion is calculated from your readings.</li>
                <li><strong>Simulated vs hardware data:</strong> until your ESP32 device is connected, demo readings are marked simulated everywhere, including reports.</li>
                <li><strong>AI classification:</strong> an assessment category for tracking, not a medical diagnosis. Demo mode is labelled until a validated model exists.</li>
                <li><strong>Exercises:</strong> only approved exercises are recommended. Ask your physiotherapist if anything is unclear or painful.</li>
              </ul>
            </Card>
          )}

          {activePage === 'Live Monitoring' && <LiveMonitoring />}
          {activePage === 'Assessment Details' && <UserAssessment assessmentId={selectedAssessmentId} />}
          {activePage === 'Assessment Report' && <UserReport assessmentId={selectedAssessmentId} />}
          {activePage === 'Assessment History' && (
            <AssessmentHistory onView={(id) => { setSelectedAssessmentId(id); setActivePage('Assessment Details'); }} />
          )}
          {activePage === 'Progress Tracking' && <ProgressTracking />}
          {activePage === 'My Profile' && <Userprofile />}
        </main>
      </div>
    </div>
  );
}

export default App;
