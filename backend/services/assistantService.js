// Safe rule-based assistant (Phase 8 expands this).
// It answers ONLY from the caller's authorized records, never diagnoses,
// never prescribes, and never invents readings. No external LLM key needed.
const { pool } = require('../config/db');

const UNSAFE = ['diagnos', 'disease', 'medicine', 'treatment', 'cure', 'prescri', 'surgery', 'pain killer', 'tablet'];
function unsafeAnswer(q) {
  if (!UNSAFE.some((w) => q.includes(w))) return null;
  return 'I cannot diagnose conditions or prescribe treatment or medicine. ' +
    'I can only summarize recorded measurements. Please discuss symptoms and treatment with your physiotherapist or doctor.';
}

async function patientAssistant(user, question) {
  const q = String(question || '').toLowerCase();
  const unsafe = unsafeAnswer(q);
  if (unsafe) return unsafe;
  const [rows] = await pool.query(
    `SELECT id, joint_type, started_at, min_angle, max_angle, range_of_motion, status, data_source
     FROM assessments WHERE patient_id = ? ORDER BY started_at DESC LIMIT 5`,
    [user.id]
  );
  if (q.includes('range of motion') || q.includes('rom')) {
    return 'Range of Motion (ROM) means how far your joint moved during the assessment: ' +
      'maximum angle minus minimum angle. For example, moving from 10 degrees to 125 degrees is a ROM of 115 degrees.';
  }
  if (!rows.length) {
    return 'You do not have any recorded assessments yet. Start an assessment from Live Monitoring, ' +
      'and I will be able to summarize your recorded measurements here.';
  }
  const latest = rows[0];
  if (q.includes('latest') || q.includes('last') || q.includes('recent') || q.includes('summary') || q.includes('history')) {
    const lines = rows.map((a) =>
      `#${a.id} ${a.joint_type} on ${new Date(a.started_at).toLocaleDateString('en-IN')}: ` +
      (a.status === 'completed'
        ? `min ${a.min_angle}°, max ${a.max_angle}°, ROM ${a.range_of_motion}°`
        : `status ${a.status}`) +
      (a.data_source === 'simulated' ? ' (simulated data)' : '')
    );
    return `Here are your recorded assessments:\n${lines.join('\n')}\n` +
      'These are measurements only, not a medical diagnosis. Please discuss them with your physiotherapist.';
  }
  if (q.includes('exercise')) {
    const [recs] = await pool.query(
      `SELECT e.exercise_name FROM recommendations r JOIN exercises e ON e.id = r.exercise_id
       WHERE r.patient_id = ? ORDER BY r.created_at DESC LIMIT 5`, [user.id]);
    if (!recs.length) return 'No approved exercise recommendations are recorded for you yet. ' +
      'Recommendations appear after an assessment is analyzed and approved exercises exist for your joint.';
    return `Your recorded recommended exercises are: ${recs.map((r) => r.exercise_name).join(', ')}. ` +
      'Open Exercise Recommendations for instructions and precautions, and confirm suitability with your physiotherapist.';
  }
  return `Your latest recorded assessment (#${latest.id}, ${latest.joint_type}) ` +
    (latest.status === 'completed'
      ? `recorded ROM ${latest.range_of_motion} degrees (min ${latest.min_angle}°, max ${latest.max_angle}°).`
      : `has status ${latest.status}.`) +
    ' You can ask me about your history, what ROM means, or your recorded exercises.';
}

async function physiotherapistAssistant(user, question) {
  const q = String(question || '').toLowerCase();
  const unsafe = unsafeAnswer(q);
  if (unsafe) return unsafe;
  const [[counts]] = await pool.query(
    `SELECT COUNT(DISTINCT pa.patient_id) assigned,
       (SELECT COUNT(*) FROM assessments a JOIN patient_assignments x ON x.patient_id = a.patient_id
        WHERE x.physiotherapist_id = ? AND x.assignment_status = 'active' AND a.status = 'completed'
          AND NOT EXISTS (SELECT 1 FROM physiotherapist_notes n WHERE n.assessment_id = a.id)) pending_reviews
     FROM patient_assignments pa WHERE pa.physiotherapist_id = ? AND pa.assignment_status = 'active'`,
    [user.id, user.id]);
  const [recent] = await pool.query(
    `SELECT a.id, u.full_name patient_name, a.joint_type, a.range_of_motion, a.started_at, a.data_source
     FROM assessments a JOIN patient_assignments pa ON pa.patient_id = a.patient_id
     JOIN users u ON u.id = a.patient_id
     WHERE pa.physiotherapist_id = ? AND pa.assignment_status = 'active' AND a.status = 'completed'
     ORDER BY a.started_at DESC LIMIT 5`, [user.id]);
  const lines = recent.map((a) =>
    `#${a.id} ${a.patient_name} (${a.joint_type}) ROM ${a.range_of_motion}° on ${new Date(a.started_at).toLocaleDateString('en-IN')}` +
    (a.data_source === 'simulated' ? ' (simulated)' : ''));
  return `You have ${counts.assigned} assigned patient(s) and ${counts.pending_reviews} completed assessment(s) without notes. ` +
    (lines.length ? `Recent: ${lines.join('; ')}. ` : 'No completed assessments yet. ') +
    'Only your assigned patients are included. Measurements only, not a diagnosis.';
}

async function adminAssistant(user, question) {
  const q = String(question || '').toLowerCase();
  const unsafe = unsafeAnswer(q);
  if (unsafe) return unsafe;
  const [[c]] = await pool.query(
    `SELECT (SELECT COUNT(*) FROM users WHERE role='patient') patients,
       (SELECT COUNT(*) FROM users WHERE role='physiotherapist') physios,
       (SELECT COUNT(*) FROM users WHERE role='physiotherapist' AND is_active=0) pending_physios,
       (SELECT COUNT(*) FROM devices) devices,
       (SELECT COUNT(*) FROM devices WHERE connection_status='connected') connected,
       (SELECT COUNT(*) FROM assessments) assessments,
       (SELECT COUNT(*) FROM exercises WHERE review_status='pending_review') pending_exercises`);
  return `System summary: ${c.patients} patient(s), ${c.physios} physiotherapist(s) (${c.pending_physios} pending approval), ` +
    `${c.connected}/${c.devices} device(s) connected, ${c.assessments} assessment(s), ` +
    `${c.pending_exercises} exercise(s) pending professional review.`;
}

module.exports = { patientAssistant, physiotherapistAssistant, adminAssistant };
