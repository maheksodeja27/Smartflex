// Assessment business logic shared by controllers:
// - who may access an assessment (owner patient / assigned physio / admin)
// - summary calculation from stored readings
// - live SSE subscribers for the monitoring screen
const { pool } = require('../config/db');
const { ApiError } = require('../utils/helpers');

async function getAssessment(id) {
  const [rows] = await pool.query(
    `SELECT a.*, u.full_name AS patient_name, d.device_identifier
     FROM assessments a
     JOIN users u ON u.id = a.patient_id
     LEFT JOIN devices d ON d.id = a.device_id
     WHERE a.id = ?`,
    [id]
  );
  return rows[0] || null;
}

async function assertCanAccessAssessment(user, assessment) {
  if (!assessment) throw new ApiError(404, 'Assessment not found.');
  if (user.role === 'admin') return;
  if (user.role === 'patient' && assessment.patient_id === user.id) return;
  if (user.role === 'physiotherapist') {
    const [rows] = await pool.query(
      `SELECT id FROM patient_assignments
       WHERE patient_id = ? AND physiotherapist_id = ? AND assignment_status = 'active'`,
      [assessment.patient_id, user.id]
    );
    if (rows.length) return;
  }
  throw new ApiError(403, 'You do not have access to this assessment.');
}

async function calculateSummary(assessmentId) {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS n, MIN(calibrated_angle) AS min_a, MAX(calibrated_angle) AS max_a,
            AVG(calibrated_angle) AS avg_a,
            TIMESTAMPDIFF(SECOND, MIN(recorded_at), MAX(recorded_at)) AS span_seconds
     FROM sensor_readings WHERE assessment_id = ?`,
    [assessmentId]
  );
  const r = rows[0];
  if (!r.n) return null;
  const min = Number(r.min_a), max = Number(r.max_a);
  return {
    readings_count: r.n,
    min_angle: min,
    max_angle: max,
    average_angle: Number(Number(r.avg_a).toFixed(2)),
    range_of_motion: Number((max - min).toFixed(2)),
    duration_seconds: Math.max(0, r.span_seconds || 0),
  };
}

// --- Live monitoring (Server-Sent Events) ---
const subscribers = new Map(); // assessmentId -> Set<res>
function subscribe(assessmentId, res) {
  if (!subscribers.has(assessmentId)) subscribers.set(assessmentId, new Set());
  subscribers.get(assessmentId).add(res);
}
function unsubscribe(assessmentId, res) {
  const set = subscribers.get(assessmentId);
  if (set) { set.delete(res); if (!set.size) subscribers.delete(assessmentId); }
}
function publishReading(assessmentId, reading) {
  const set = subscribers.get(String(assessmentId));
  if (!set) return;
  const payload = `event: reading\ndata: ${JSON.stringify(reading)}\n\n`;
  for (const res of set) res.write(payload);
}

module.exports = { getAssessment, assertCanAccessAssessment, calculateSummary, subscribe, unsubscribe, publishReading };
