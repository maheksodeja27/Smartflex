#!/usr/bin/env node
/*
  SmartFlex sensor SIMULATOR (no physical hardware needed)
  ========================================================
  Sends clearly-labelled SIMULATED readings to the real backend device API,
  exactly like the ESP32 would (same endpoint, same device headers).
  Assessments created here use data_source='simulated' permanently.

  Usage (demo seed data):
    BACKEND_URL=http://localhost:5000 \
    DEVICE_ID=SF-ESP32-001 DEVICE_SECRET=SF-DEMO-DEVICE-SECRET \
    PATIENT_EMAIL=patient@smartflex.demo PATIENT_PASSWORD=Demo@12345 \
    node simulator.js

  Or send to an assessment you already started in the dashboard:
    ASSESSMENT_ID=5 DEVICE_ID=SF-ESP32-001 DEVICE_SECRET=... node simulator.js

  Options: DURATION_SECONDS=20  INTERVAL_MS=500  JOINT=knee
  Requires Node.js 18+ (built-in fetch). No npm install needed.
*/
const BACKEND = process.env.BACKEND_URL || 'http://localhost:5000';
const DEVICE_ID = process.env.DEVICE_ID || 'SF-ESP32-001';
const DEVICE_SECRET = process.env.DEVICE_SECRET;
const DURATION = Number(process.env.DURATION_SECONDS || 20);
const INTERVAL = Number(process.env.INTERVAL_MS || 500);
const JOINT = process.env.JOINT || 'knee';

if (!DEVICE_SECRET) {
  console.error('DEVICE_SECRET is required (from Admin > Device Management, or the demo seed secret).');
  process.exit(1);
}

async function api(path, { method = 'GET', body, token, device = false } = {}) {
  const res = await fetch(`${BACKEND}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(device ? { 'X-Device-Id': DEVICE_ID, 'X-Device-Secret': DEVICE_SECRET } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) throw new Error(data.message || `HTTP ${res.status} on ${path}`);
  return data.data;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  let assessmentId = process.env.ASSESSMENT_ID ? Number(process.env.ASSESSMENT_ID) : null;
  let token = null;

  if (!assessmentId) {
    const email = process.env.PATIENT_EMAIL;
    const password = process.env.PATIENT_PASSWORD;
    if (!email || !password) {
      console.error('Give ASSESSMENT_ID, or PATIENT_EMAIL + PATIENT_PASSWORD so the simulator can create a simulated assessment.');
      process.exit(1);
    }
    const login = await api('/api/auth/login', { method: 'POST', body: { email, password } });
    token = login.token;
    const assessment = await api('/api/assessments', {
      method: 'POST', token,
      body: { joint_type: JOINT, device_id: DEVICE_ID, data_source: 'simulated' },
    });
    assessmentId = assessment.id;
    console.log(`[SIMULATOR] Created simulated assessment #${assessmentId} (${JOINT})`);
  }

  await api('/api/device/heartbeat', { method: 'POST', body: {}, device: true });
  console.log(`[SIMULATOR] Sending simulated readings to assessment #${assessmentId} for ${DURATION}s...`);
  console.log('[SIMULATOR] Watch them live in the patient dashboard > Live Monitoring.');

  const steps = Math.floor((DURATION * 1000) / INTERVAL);
  for (let i = 0; i <= steps; i++) {
    // Smooth knee flexion curve: 10 -> 125 -> 10 degrees (sine), plus tiny noise.
    const phase = (i / steps) * Math.PI;
    const angle = 10 + Math.sin(phase) * 115 + (Math.random() * 2 - 1);
    const clamped = Math.max(0, Math.min(180, angle));
    const raw = Math.round((clamped / 180) * 4095);
    await api('/api/device/readings', {
      method: 'POST', device: true,
      body: { assessment_id: assessmentId, readings: [{ raw_sensor_value: raw, calibrated_angle: Number(clamped.toFixed(2)) }] },
    });
    process.stdout.write(`\r[SIMULATOR] raw=${raw} angle=${clamped.toFixed(1)} deg   `);
    await sleep(INTERVAL);
  }
  console.log('\n[SIMULATOR] Done sending.');

  if (token) {
    const completed = await api(`/api/assessments/${assessmentId}/complete`, { method: 'PUT', body: {}, token });
    console.log(`[SIMULATOR] Assessment completed. ROM = ${completed.range_of_motion} degrees`);
    const analyzed = await api(`/api/assessments/${assessmentId}/analyze`, { method: 'POST', body: {}, token });
    console.log(`[SIMULATOR] AI classification: ${analyzed.ai_result.classification}` +
      `${analyzed.ai_result.is_demo ? ' (demo mode)' : ''}; recommendations: ${analyzed.recommendations_created}`);
  } else {
    console.log('[SIMULATOR] Now stop/save the assessment from the dashboard.');
  }
}

main().catch((err) => { console.error('\n[SIMULATOR] Error:', err.message); process.exit(1); });
