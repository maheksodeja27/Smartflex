// Patient endpoints. A patient can ONLY ever see their own records:
// every query is filtered by req.user.id from the verified JWT.
const { pool } = require('../config/db');
const { ok, fail, asyncHandler, ApiError, JOINTS } = require('../utils/helpers');
const { getAssessment, assertCanAccessAssessment } = require('../services/assessmentService');
const { patientAssistant } = require('../services/assistantService');

const dashboard = asyncHandler(async (req, res) => {
  const [assessments] = await pool.query(
    `SELECT id, joint_type, started_at, completed_at, min_angle, max_angle,
            range_of_motion, status, data_source
     FROM assessments WHERE patient_id = ? ORDER BY started_at DESC LIMIT 5`, [req.user.id]);
  const [devices] = await pool.query(
    `SELECT device_identifier, joint_type, connection_status, last_seen_at
     FROM devices WHERE patient_id = ?`, [req.user.id]);
  const completed = assessments.filter((a) => a.status === 'completed');
  return ok(res, {
    welcome_name: req.user.full_name,
    latest_assessment: assessments[0] || null,
    recent_assessments: assessments,
    devices,
    progress_summary: {
      completed_assessments: completed.length,
      latest_rom: completed[0]?.range_of_motion ?? null,
      previous_rom: completed[1]?.range_of_motion ?? null,
    },
  });
});

const listAssessments = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT a.*, d.device_identifier,
            (SELECT classification FROM ai_results WHERE assessment_id = a.id
             ORDER BY created_at DESC LIMIT 1) AS ai_classification
     FROM assessments a LEFT JOIN devices d ON d.id = a.device_id
     WHERE a.patient_id = ? ORDER BY a.started_at DESC`, [req.user.id]);
  return ok(res, rows);
});

const assessmentDetails = asyncHandler(async (req, res) => {
  const assessment = await getAssessment(req.params.id);
  await assertCanAccessAssessment(req.user, assessment);
  const [readings] = await pool.query(
    'SELECT raw_sensor_value, calibrated_angle, recorded_at FROM sensor_readings WHERE assessment_id = ? ORDER BY recorded_at ASC',
    [assessment.id]);
  const [ai] = await pool.query(
    'SELECT * FROM ai_results WHERE assessment_id = ? ORDER BY created_at DESC LIMIT 1', [assessment.id]);
  const [recs] = await pool.query(
    `SELECT r.id, r.recommendation_reason, e.exercise_name, e.description, e.instructions,
            e.precautions, e.sets_reps,
            EXISTS(SELECT 1 FROM exercise_completions c WHERE c.recommendation_id = r.id) AS completed
     FROM recommendations r JOIN exercises e ON e.id = r.exercise_id
     WHERE r.assessment_id = ?`, [assessment.id]);
  return ok(res, { assessment, readings, ai_result: ai[0] || null, recommendations: recs });
});

const progress = asyncHandler(async (req, res) => {
  const { joint, from, to } = req.query;
  const where = ['patient_id = ?', "status = 'completed'"];
  const params = [req.user.id];
  if (joint) {
    if (!JOINTS.includes(joint)) return fail(res, `Joint must be one of: ${JOINTS.join(', ')}`);
    where.push('joint_type = ?'); params.push(joint);
  }
  if (from) { where.push('started_at >= ?'); params.push(from); }
  if (to) { where.push('started_at <= ?'); params.push(to); }
  const [rows] = await pool.query(
    `SELECT id, joint_type, started_at, min_angle, max_angle, average_angle, range_of_motion, data_source
     FROM assessments WHERE ${where.join(' AND ')} ORDER BY started_at ASC`, params);
  return ok(res, rows);
});

const recommendations = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT r.id, r.assessment_id, r.recommendation_reason, r.created_at,
            e.exercise_name, e.target_joint, e.description, e.instructions, e.precautions, e.sets_reps,
            EXISTS(SELECT 1 FROM exercise_completions c WHERE c.recommendation_id = r.id) AS completed
     FROM recommendations r JOIN exercises e ON e.id = r.exercise_id
     WHERE r.patient_id = ? ORDER BY r.created_at DESC`, [req.user.id]);
  return ok(res, rows);
});

const completeRecommendation = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id FROM recommendations WHERE id = ? AND patient_id = ?', [req.params.id, req.user.id]);
  if (!rows.length) throw new ApiError(404, 'Recommendation not found.');
  await pool.query(
    'INSERT INTO exercise_completions (patient_id, recommendation_id, note) VALUES (?,?,?)',
    [req.user.id, req.params.id, req.body?.note || null]);
  return ok(res, null, 'Exercise marked as completed.', 201);
});

const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['phone', 'date_of_birth', 'gender', 'address', 'emergency_contact'];
  const sets = [], params = [];
  for (const field of allowed) {
    if (req.body?.[field] !== undefined) { sets.push(`${field} = ?`); params.push(req.body[field] || null); }
  }
  if (req.body?.full_name) {
    await pool.query('UPDATE users SET full_name = ? WHERE id = ?', [String(req.body.full_name).trim(), req.user.id]);
  }
  if (sets.length) {
    params.push(req.user.id);
    await pool.query(`UPDATE patient_profiles SET ${sets.join(', ')} WHERE user_id = ?`, params);
  }
  const [rows] = await pool.query('SELECT * FROM patient_profiles WHERE user_id = ?', [req.user.id]);
  return ok(res, rows[0] || null, 'Profile updated.');
});

const assistant = asyncHandler(async (req, res) => {
  const answer = await patientAssistant(req.user, req.body?.question);
  return ok(res, { answer });
});

module.exports = { dashboard, listAssessments, assessmentDetails, progress, recommendations, completeRecommendation, updateProfile, assistant };
