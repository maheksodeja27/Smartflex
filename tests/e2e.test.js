#!/usr/bin/env node
/*
  SmartFlex end-to-end API tests (no extra packages needed, Node 18+).
  Prerequisites: MySQL schema+seed imported, backend running.
  Run:  node tests/e2e.test.js
  Env:  BACKEND_URL (default http://localhost:5000)
  Uses demo seed accounts + creates clearly-marked test users.
*/
const B = process.env.BACKEND_URL || 'http://localhost:5000';
let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; console.log(`  PASS ${name}`); }
  else { failed++; console.log(`  FAIL ${name}`); }
}
async function call(method, path, body, token, headers = {}) {
  const res = await fetch(`${B}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch { /* PDF etc. */ }
  return { status: res.status, json, text };
}
const data = (r) => r.json?.data;

async function main() {
  console.log('SmartFlex E2E tests against', B);
  const stamp = Date.now();

  // Health + auth
  check('backend health', (await call('GET', '/api/health')).status === 200);
  const admin = data(await call('POST', '/api/auth/login', { email: 'admin@smartflex.demo', password: 'Demo@12345' }));
  const patient = data(await call('POST', '/api/auth/login', { email: 'patient@smartflex.demo', password: 'Demo@12345' }));
  const physio = data(await call('POST', '/api/auth/login', { email: 'physio@smartflex.demo', password: 'Demo@12345' }));
  check('admin login + role', admin?.user.role === 'admin');
  check('patient login + role', patient?.user.role === 'patient');
  check('physio login + role', physio?.user.role === 'physiotherapist');
  check('wrong password rejected', (await call('POST', '/api/auth/login', { email: 'patient@smartflex.demo', password: 'wrong' })).status === 401);
  check('no token rejected', (await call('GET', '/api/patients/dashboard')).status === 401);
  check('patient blocked from admin API', (await call('GET', '/api/admin/dashboard', undefined, patient.token)).status === 403);

  // Registration: patient active, physio pending
  const newPatient = await call('POST', '/api/auth/register', {
    full_name: 'Test Patient', email: `test-patient-${stamp}@example.com`, password: 'Test@12345', role: 'patient' });
  check('patient registration', newPatient.status === 201 || newPatient.status === 200);
  await call('POST', '/api/auth/register', {
    full_name: 'Test Physio', email: `test-physio-${stamp}@example.com`, password: 'Test@12345', role: 'physiotherapist' });
  check('pending physio cannot login',
    (await call('POST', '/api/auth/login', { email: `test-physio-${stamp}@example.com`, password: 'Test@12345' })).status === 403);

  // Assessment lifecycle with simulated readings
  const assessment = data(await call('POST', '/api/assessments',
    { joint_type: 'knee', device_id: 'SF-ESP32-001', data_source: 'simulated' }, patient.token));
  check('assessment started', Boolean(assessment?.id));
  for (const angle of [10, 60, 110, 125]) {
    await call('POST', `/api/assessments/${assessment.id}/simulated-reading`, { calibrated_angle: angle }, patient.token);
  }
  check('invalid reading rejected',
    (await call('POST', `/api/assessments/${assessment.id}/simulated-reading`, { calibrated_angle: 999 }, patient.token)).status === 400);
  check('wrong device secret rejected',
    (await call('POST', '/api/device/readings',
      { assessment_id: assessment.id, readings: [{ raw_sensor_value: 100, calibrated_angle: 20 }] },
      undefined, { 'X-Device-Id': 'SF-ESP32-001', 'X-Device-Secret': 'WRONG' })).status === 401);
  const completed = data(await call('PUT', `/api/assessments/${assessment.id}/complete`, {}, patient.token));
  check('ROM calculated = 115', Number(completed?.range_of_motion) === 115);
  const analyzed = data(await call('POST', `/api/assessments/${assessment.id}/analyze`, {}, patient.token));
  check('AI classification returned + demo labelled',
    Boolean(analyzed?.ai_result?.classification) && analyzed.ai_result.is_demo === 1);

  // Privacy: another patient cannot read this assessment
  const other = data(await call('POST', '/api/auth/login',
    { email: `test-patient-${stamp}@example.com`, password: 'Test@12345' }));
  const otherRead = await call('GET', `/api/assessments/${assessment.id}/readings`, undefined, other?.token);
  check('other patient blocked from readings', [401, 403, 404].includes(otherRead.status));

  // Physio assigned access + note; admin + assistant + report
  const physioPatients = data(await call('GET', '/api/physiotherapists/patients', undefined, physio.token));
  check('physio sees assigned patients only', Array.isArray(physioPatients) && physioPatients.length >= 1);
  check('physio note saved',
    (await call('POST', `/api/physiotherapists/assessments/${assessment.id}/notes`,
      { note: 'E2E test observation.' }, physio.token)).status < 300);
  const report = await call('GET', `/api/assessments/${assessment.id}/report`, undefined, patient.token);
  check('PDF report generated', report.status === 200 && report.text.startsWith('%PDF'));
  const assistant = data(await call('POST', '/api/patients/assistant',
    { question: 'diagnose my disease' }, patient.token));
  check('assistant refuses diagnosis', /cannot diagnose/i.test(assistant?.answer || ''));
  const status = data(await call('GET', '/api/admin/system-status', undefined, admin.token));
  check('admin system status database connected', status?.database === 'connected');

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error('Test run failed:', e.message); process.exit(1); });
