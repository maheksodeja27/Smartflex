// Device endpoints: ESP32/simulator sends readings + heartbeat.
// Device identity comes from deviceAuthMiddleware (req.device).
const { pool } = require('../config/db');
const { ok, fail, asyncHandler, ApiError } = require('../utils/helpers');
const { publishReading } = require('../services/assessmentService');

function validateReading(r) {
  if (!r || typeof r !== 'object') return 'Reading must be an object.';
  if (!Number.isInteger(r.raw_sensor_value) || r.raw_sensor_value < 0 || r.raw_sensor_value > 4095) {
    return 'raw_sensor_value must be an integer 0-4095 (ESP32 12-bit ADC).';
  }
  const angle = Number(r.calibrated_angle);
  if (!Number.isFinite(angle) || angle < 0 || angle > 180) {
    return 'calibrated_angle must be a number between 0 and 180 degrees.';
  }
  return null;
}

const receiveReadings = asyncHandler(async (req, res) => {
  const { assessment_id, readings } = req.body || {};
  // Accept either {assessment_id, readings:[...]} or a single reading object.
  const list = Array.isArray(readings) ? readings
    : (req.body?.raw_sensor_value !== undefined ? [req.body] : null);
  const assessmentId = assessment_id || req.body?.assessment_id;
  if (!assessmentId || !list || !list.length) {
    return fail(res, 'assessment_id and at least one reading are required.');
  }
  if (list.length > 500) return fail(res, 'Maximum 500 readings per request.');
  for (const r of list) {
    const err = validateReading(r);
    if (err) return fail(res, err);
  }
  const [rows] = await pool.query('SELECT * FROM assessments WHERE id = ?', [assessmentId]);
  const assessment = rows[0];
  if (!assessment) throw new ApiError(404, 'Assessment not found.');
  if (assessment.status !== 'in_progress') return fail(res, 'Assessment is not in progress.', 409);
  if (assessment.device_id && assessment.device_id !== req.device.id) {
    return fail(res, 'This assessment belongs to a different device.', 403);
  }
  if (req.device.patient_id && assessment.patient_id !== req.device.patient_id) {
    return fail(res, 'Device is assigned to a different patient.', 403);
  }

  const values = list.map((r) => [
    assessment.id,
    req.device.id,
    r.raw_sensor_value,
    Number(r.calibrated_angle),
    r.recorded_at ? new Date(r.recorded_at) : new Date(),
  ]);
  await pool.query(
    'INSERT INTO sensor_readings (assessment_id, device_id, raw_sensor_value, calibrated_angle, recorded_at) VALUES ?',
    [values]
  );
  // Push each reading to live dashboard subscribers (SSE).
  for (const v of values) {
    publishReading(assessment.id, {
      assessment_id: assessment.id,
      raw_sensor_value: v[2],
      calibrated_angle: v[3],
      recorded_at: v[4].toISOString(),
      data_source: assessment.data_source,
    });
  }
  return ok(res, { saved: values.length }, 'Readings saved.', 201);
});

const heartbeat = asyncHandler(async (req, res) => {
  await pool.query(
    "UPDATE devices SET connection_status='connected', last_seen_at=NOW() WHERE id=?", [req.device.id]);
  return ok(res, { device_identifier: req.device.device_identifier, status: 'connected' });
});

const deviceStatus = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT id, device_identifier, patient_id, joint_type, connection_status,
            calibration_version, last_seen_at FROM devices WHERE id = ? OR device_identifier = ?`,
    [req.params.id, req.params.id]);
  if (!rows.length) throw new ApiError(404, 'Device not found.');
  const device = rows[0];
  if (req.user.role === 'patient' && device.patient_id !== req.user.id) {
    throw new ApiError(403, 'This device is not assigned to you.');
  }
  return ok(res, device);
});

module.exports = { receiveReadings, heartbeat, deviceStatus };
