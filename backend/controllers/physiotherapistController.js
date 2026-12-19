// Physiotherapist endpoints. A physio can ONLY access patients with an
// ACTIVE row in patient_assignments. This is enforced in SQL, not the UI.
const { pool } = require('../config/db');
const { ok, fail, asyncHandler, ApiError, isNonEmptyString } = require('../utils/helpers');
const { getAssessment, assertCanAccessAssessment } = require('../services/assessmentService');
const { physiotherapistAssistant } = require('../services/assistantService');
const { buildReportPdf } = require('../services/reportService');

async function assertAssigned(physioId, patientId) {
  const [rows] = await pool.query(
    `SELECT id FROM patient_assignments
     WHERE patient_id = ? AND physiotherapist_id = ? AND assignment_status = 'active'`,
    [patientId, physioId]);
  if (!rows.length) throw new ApiError(403, 'This patient is not assigned to you.');
}

const dashboard = asyncHandler(async (req, res) => {
  const [[counts]] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM patient_assignments
        WHERE physiotherapist_id = ? AND assignment_status = 'active') AS assigned_patients,
       (SELECT COUNT(*) FROM assessments a
        JOIN patient_assignments pa ON pa.patient_id = a.patient_id
        WHERE pa.physiotherapist_id = ? AND pa.assignment_status = 'active'
          AND a.status = 'completed'
          AND NOT EXISTS (SELECT 1 FROM physiotherapist_notes n WHERE n.assessment_id = a.id)
       ) AS pending_reviews`,
    [req.user.id, req.user.id]);
  const [recent] = await pool.query(
    `SELECT a.id, a.joint_type, a.started_at, a.range_of_motion, a.status, a.data_source,
            u.full_name AS patient_name
     FROM assessments a
     JOIN patient_assignments pa ON pa.patient_id = a.patient_id
     JOIN users u ON u.id = a.patient_id
     WHERE pa.physiotherapist_id = ? AND pa.assignment_status = 'active'
     ORDER BY a.started_at DESC LIMIT 10`, [req.user.id]);
  return ok(res, { ...counts, recent_assessments: recent });
});

const listPatients = asyncHandler(async (req, res) => {
  const search = `%${String(req.query.search || '').trim()}%`;
  const [rows] = await pool.query(
    `SELECT u.id, u.full_name, u.email, pp.patient_identifier, pp.phone,
            pa.created_at AS assigned_at,
            (SELECT COUNT(*) FROM assessments WHERE patient_id = u.id) AS assessment_count,
            (SELECT MAX(started_at) FROM assessments WHERE patient_id = u.id) AS last_assessment_at
     FROM patient_assignments pa
     JOIN users u ON u.id = pa.patient_id
     LEFT JOIN patient_profiles pp ON pp.user_id = u.id
     WHERE pa.physiotherapist_id = ? AND pa.assignment_status = 'active'
       AND (u.full_name LIKE ? OR u.email LIKE ? OR pp.patient_identifier LIKE ?)
     ORDER BY u.full_name ASC`,
    [req.user.id, search, search, search]);
  return ok(res, rows);
});

const patientDetails = asyncHandler(async (req, res) => {
  await assertAssigned(req.user.id, req.params.id);
  const [users] = await pool.query(
    `SELECT u.id, u.full_name, u.email, u.created_at, pp.patient_identifier, pp.phone,
            pp.date_of_birth, pp.gender, pp.address, pp.emergency_contact
     FROM users u LEFT JOIN patient_profiles pp ON pp.user_id = u.id WHERE u.id = ?`,
    [req.params.id]);
  if (!users.length) throw new ApiError(404, 'Patient not found.');
  const [devices] = await pool.query(
    'SELECT device_identifier, joint_type, connection_status, last_seen_at FROM devices WHERE patient_id = ?',
    [req.params.id]);
  const [assessments] = await pool.query(
    `SELECT id, joint_type, started_at, min_angle, max_angle, range_of_motion, status, data_source
     FROM assessments WHERE patient_id = ? ORDER BY started_at DESC`, [req.params.id]);
  return ok(res, { patient: users[0], devices, assessments });
});

const patientAssessments = asyncHandler(async (req, res) => {
  await assertAssigned(req.user.id, req.params.id);
  const [rows] = await pool.query(
    `SELECT a.*, (SELECT classification FROM ai_results WHERE assessment_id = a.id
                  ORDER BY created_at DESC LIMIT 1) AS ai_classification
     FROM assessments a WHERE a.patient_id = ? ORDER BY a.started_at DESC`, [req.params.id]);
  return ok(res, rows);
});

const addNote = asyncHandler(async (req, res) => {
  const assessment = await getAssessment(req.params.id);
  await assertCanAccessAssessment(req.user, assessment);
  if (!isNonEmptyString(req.body?.note, 5000)) return fail(res, 'Note text is required.');
  const [result] = await pool.query(
    'INSERT INTO physiotherapist_notes (assessment_id, physiotherapist_id, note) VALUES (?,?,?)',
    [assessment.id, req.user.id, req.body.note.trim()]);
  return ok(res, { id: result.insertId }, 'Observation saved.', 201);
});

const listNotes = asyncHandler(async (req, res) => {
  const assessment = await getAssessment(req.params.id);
  await assertCanAccessAssessment(req.user, assessment);
  const [rows] = await pool.query(
    `SELECT n.id, n.note, n.created_at, u.full_name AS physiotherapist_name
     FROM physiotherapist_notes n JOIN users u ON u.id = n.physiotherapist_id
     WHERE n.assessment_id = ? ORDER BY n.created_at ASC`, [assessment.id]);
  return ok(res, rows);
});

const assessmentReport = asyncHandler(async (req, res) => {
  const assessment = await getAssessment(req.params.id);
  await assertCanAccessAssessment(req.user, assessment);
  const pdf = await buildReportPdf(assessment);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="SmartFlex-Assessment-${assessment.id}.pdf"`);
  return res.send(pdf);
});

const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['phone', 'qualification', 'registration_number', 'workplace', 'city', 'bio'];
  const sets = [], params = [];
  for (const field of allowed) {
    if (req.body?.[field] !== undefined) { sets.push(`${field} = ?`); params.push(req.body[field] || null); }
  }
  if (req.body?.full_name) {
    await pool.query('UPDATE users SET full_name = ? WHERE id = ?', [String(req.body.full_name).trim(), req.user.id]);
  }
  if (sets.length) {
    params.push(req.user.id);
    await pool.query(`UPDATE physiotherapist_profiles SET ${sets.join(', ')} WHERE user_id = ?`, params);
  }
  const [rows] = await pool.query('SELECT * FROM physiotherapist_profiles WHERE user_id = ?', [req.user.id]);
  return ok(res, rows[0] || null, 'Profile updated.');
});

const assistant = asyncHandler(async (req, res) => {
  if (!isNonEmptyString(req.body?.question)) return fail(res, 'Question is required.', 400);
  return ok(res, { answer: await physiotherapistAssistant(req.user, req.body.question) });
});

module.exports = { dashboard, listPatients, patientDetails, patientAssessments, addNote, listNotes, assessmentReport, updateProfile, assistant };
