// Admin endpoints: dashboard counts, user management, assignments,
// device registry (with one-time secrets + revoke), exercise review,
// system status. Admin role is verified by roleMiddleware before this runs.
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { pool, checkDatabase } = require('../config/db');
const { ok, fail, asyncHandler, ApiError, isNonEmptyString, JOINTS, ROLES, audit } = require('../utils/helpers');
const { aiHealth } = require('../services/aiService');
const { adminAssistant } = require('../services/assistantService');

const dashboard = asyncHandler(async (req, res) => {
  const [[counts]] = await pool.query(
    `SELECT
      (SELECT COUNT(*) FROM users WHERE role='patient') AS total_patients,
      (SELECT COUNT(*) FROM users WHERE role='physiotherapist') AS total_physiotherapists,
      (SELECT COUNT(*) FROM users WHERE role='physiotherapist' AND is_active=0) AS pending_physiotherapists,
      (SELECT COUNT(*) FROM devices) AS registered_devices,
      (SELECT COUNT(*) FROM devices WHERE connection_status='connected') AS connected_devices,
      (SELECT COUNT(*) FROM assessments) AS total_assessments,
      (SELECT COUNT(*) FROM assessments WHERE status='completed') AS completed_assessments`);
  const [activity] = await pool.query(
    `SELECT a.action, a.entity_type, a.entity_id, a.created_at, u.full_name, u.email
     FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
     ORDER BY a.created_at DESC LIMIT 15`);
  return ok(res, { ...counts, recent_activity: activity });
});

const listUsers = asyncHandler(async (req, res) => {
  const search = `%${String(req.query.search || '').trim()}%`;
  const where = ['(u.full_name LIKE ? OR u.email LIKE ?)'];
  const params = [search, search];
  if (req.query.role) {
    if (!ROLES.includes(req.query.role)) return fail(res, 'Invalid role filter.');
    where.push('u.role = ?'); params.push(req.query.role);
  }
  if (req.query.status === 'active') where.push('u.is_active = 1');
  if (req.query.status === 'inactive') where.push('u.is_active = 0');
  const [rows] = await pool.query(
    `SELECT u.id, u.full_name, u.email, u.role, u.is_active, u.created_at, pp.patient_identifier
     FROM users u LEFT JOIN patient_profiles pp ON pp.user_id = u.id
     WHERE ${where.join(' AND ')} ORDER BY u.created_at DESC`, params);
  return ok(res, rows);
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const { is_active } = req.body || {};
  if (typeof is_active !== 'boolean') return fail(res, 'is_active (true/false) is required.');
  if (Number(req.params.id) === req.user.id && !is_active) {
    return fail(res, 'You cannot deactivate your own admin account.');
  }
  const [result] = await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, req.params.id]);
  if (!result.affectedRows) throw new ApiError(404, 'User not found.');
  audit(req.user.id, is_active ? 'admin.user_activate' : 'admin.user_deactivate', 'users', req.params.id, null, req.ip);
  return ok(res, null, is_active ? 'Account activated.' : 'Account deactivated.');
});

const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body || {};
  if (!ROLES.includes(role)) return fail(res, `Role must be one of: ${ROLES.join(', ')}`);
  if (Number(req.params.id) === req.user.id) return fail(res, 'You cannot change your own role.');
  const [result] = await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
  if (!result.affectedRows) throw new ApiError(404, 'User not found.');
  audit(req.user.id, 'admin.user_role_change', 'users', req.params.id, { role }, req.ip);
  return ok(res, null, 'User role updated.');
});

const createAssignment = asyncHandler(async (req, res) => {
  const { patient_id, physiotherapist_id } = req.body || {};
  if (!patient_id || !physiotherapist_id) return fail(res, 'patient_id and physiotherapist_id are required.');
  const [users] = await pool.query(
    'SELECT id, role FROM users WHERE id IN (?,?)', [patient_id, physiotherapist_id]);
  const patient = users.find((u) => u.id === Number(patient_id));
  const physio = users.find((u) => u.id === Number(physiotherapist_id));
  if (!patient || patient.role !== 'patient') return fail(res, 'Patient account not found.');
  if (!physio || physio.role !== 'physiotherapist') return fail(res, 'Physiotherapist account not found.');
  const [existing] = await pool.query(
    `SELECT id FROM patient_assignments WHERE patient_id=? AND physiotherapist_id=? AND assignment_status='active'`,
    [patient_id, physiotherapist_id]);
  if (existing.length) return fail(res, 'This assignment already exists.', 409);
  const [result] = await pool.query(
    'INSERT INTO patient_assignments (patient_id, physiotherapist_id) VALUES (?,?)',
    [patient_id, physiotherapist_id]);
  audit(req.user.id, 'admin.assignment_create', 'patient_assignments', result.insertId, { patient_id, physiotherapist_id }, req.ip);
  return ok(res, { id: result.insertId }, 'Patient assigned to physiotherapist.', 201);
});

const endAssignment = asyncHandler(async (req, res) => {
  const [result] = await pool.query(
    `UPDATE patient_assignments SET assignment_status='ended', ended_at=NOW()
     WHERE id=? AND assignment_status='active'`, [req.params.id]);
  if (!result.affectedRows) throw new ApiError(404, 'Active assignment not found.');
  audit(req.user.id, 'admin.assignment_end', 'patient_assignments', req.params.id, null, req.ip);
  return ok(res, null, 'Assignment ended.');
});

const listDevices = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT d.id, d.device_identifier, d.patient_id, d.joint_type, d.connection_status,
            d.calibration_version, d.last_seen_at, d.created_at, u.full_name AS patient_name
     FROM devices d LEFT JOIN users u ON u.id = d.patient_id ORDER BY d.created_at DESC`);
  return ok(res, rows);
});

const createDevice = asyncHandler(async (req, res) => {
  const { device_identifier, patient_id, joint_type = 'knee', calibration_version } = req.body || {};
  if (!isNonEmptyString(device_identifier, 60)) return fail(res, 'device_identifier is required (example SF-ESP32-002).');
  if (!JOINTS.includes(joint_type)) return fail(res, `joint_type must be one of: ${JOINTS.join(', ')}`);
  if (patient_id) {
    const [rows] = await pool.query("SELECT id FROM users WHERE id=? AND role='patient'", [patient_id]);
    if (!rows.length) return fail(res, 'Patient account not found.');
  }
  // One-time secret: shown ONCE in this response, only its hash is stored.
  const secret = crypto.randomBytes(24).toString('hex');
  const [result] = await pool.query(
    `INSERT INTO devices (device_identifier, patient_id, device_secret_hash, joint_type, calibration_version)
     VALUES (?,?,?,?,?)`,
    [device_identifier.trim(), patient_id || null, await bcrypt.hash(secret, 10), joint_type, calibration_version || null]);
  audit(req.user.id, 'admin.device_create', 'devices', result.insertId, { device_identifier }, req.ip);
  return ok(res, { id: result.insertId, device_identifier, device_secret: secret,
    warning: 'Save this device secret now. It is shown only once and cannot be recovered.' },
    'Device registered.', 201);
});

const updateDevice = asyncHandler(async (req, res) => {
  const allowed = ['patient_id', 'joint_type', 'calibration_version'];
  const sets = [], params = [];
  for (const f of allowed) {
    if (req.body?.[f] !== undefined) {
      if (f === 'joint_type' && !JOINTS.includes(req.body[f])) return fail(res, 'Invalid joint_type.');
      sets.push(`${f} = ?`); params.push(req.body[f] || null);
    }
  }
  if (req.body?.rotate_secret) {
    const secret = crypto.randomBytes(24).toString('hex');
    sets.push('device_secret_hash = ?', "connection_status = 'disconnected'");
    params.push(await bcrypt.hash(secret, 10));
    params.push(req.params.id);
    const [result] = await pool.query(`UPDATE devices SET ${sets.join(', ')} WHERE id = ?`, params);
    if (!result.affectedRows) throw new ApiError(404, 'Device not found.');
    audit(req.user.id, 'admin.device_secret_rotate', 'devices', req.params.id, null, req.ip);
    return ok(res, { device_secret: secret, warning: 'Save this new secret now. Shown only once.' }, 'Device updated.');
  }
  if (!sets.length) return fail(res, 'Nothing to update.');
  params.push(req.params.id);
  const [result] = await pool.query(`UPDATE devices SET ${sets.join(', ')} WHERE id = ?`, params);
  if (!result.affectedRows) throw new ApiError(404, 'Device not found.');
  return ok(res, null, 'Device updated.');
});

const revokeDevice = asyncHandler(async (req, res) => {
  const [result] = await pool.query(
    "UPDATE devices SET connection_status='revoked' WHERE id = ?", [req.params.id]);
  if (!result.affectedRows) throw new ApiError(404, 'Device not found.');
  audit(req.user.id, 'admin.device_revoke', 'devices', req.params.id, null, req.ip);
  return ok(res, null, 'Device credentials revoked. It can no longer send readings.');
});

const listExercises = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM exercises ORDER BY created_at DESC');
  return ok(res, rows);
});

const createExercise = asyncHandler(async (req, res) => {
  const { exercise_name, target_joint = 'knee', description, instructions, precautions, sets_reps } = req.body || {};
  if (!isNonEmptyString(exercise_name, 160)) return fail(res, 'exercise_name is required.');
  if (!JOINTS.includes(target_joint)) return fail(res, 'Invalid target_joint.');
  const [result] = await pool.query(
    `INSERT INTO exercises (exercise_name, target_joint, description, instructions, precautions, sets_reps)
     VALUES (?,?,?,?,?,?)`,
    [exercise_name.trim(), target_joint, description || null, instructions || null, precautions || null, sets_reps || null]);
  return ok(res, { id: result.insertId, review_status: 'pending_review' },
    'Exercise added as pending review. Approve it before it can be recommended.', 201);
});

const reviewExercise = asyncHandler(async (req, res) => {
  const { review_status } = req.body || {};
  if (!['approved', 'rejected', 'pending_review'].includes(review_status)) {
    return fail(res, 'review_status must be approved, rejected or pending_review.');
  }
  const [result] = await pool.query(
    'UPDATE exercises SET review_status = ?, reviewed_by = ? WHERE id = ?',
    [review_status, req.user.id, req.params.id]);
  if (!result.affectedRows) throw new ApiError(404, 'Exercise not found.');
  audit(req.user.id, 'admin.exercise_review', 'exercises', req.params.id, { review_status }, req.ip);
  return ok(res, null, `Exercise marked ${review_status}.`);
});

const systemStatus = asyncHandler(async (req, res) => {
  let database = false;
  try { database = await checkDatabase(); } catch { database = false; }
  const ai = await aiHealth();
  const [[devices]] = await pool.query(
    `SELECT COUNT(*) AS total,
            SUM(connection_status='connected') AS connected,
            MAX(last_seen_at) AS last_device_seen FROM devices`);
  const [recent] = await pool.query(
    `SELECT action, entity_type, entity_id, created_at FROM audit_logs
     ORDER BY created_at DESC LIMIT 10`);
  return ok(res, {
    backend: 'running',
    database: database ? 'connected' : 'disconnected',
    ai_service: ai ? 'connected' : 'unavailable (demo fallback active)',
    devices,
    recent_activity: recent,
  });
});

const assistant = asyncHandler(async (req, res) => {
  if (!isNonEmptyString(req.body?.question)) return fail(res, 'Question is required.', 400);
  return ok(res, { answer: await adminAssistant(req.user, req.body.question) });
});

module.exports = {
  dashboard, listUsers, updateUserStatus, updateUserRole,
  createAssignment, endAssignment,
  listDevices, createDevice, updateDevice, revokeDevice,
  listExercises, createExercise, reviewExercise, systemStatus, assistant,
};
