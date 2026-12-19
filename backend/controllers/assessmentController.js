// Assessment lifecycle: start -> readings arrive -> complete -> analyze -> report.
const { pool } = require('../config/db');
const { ok, fail, asyncHandler, ApiError, JOINTS, audit } = require('../utils/helpers');
const { getAssessment, assertCanAccessAssessment, calculateSummary, subscribe, unsubscribe } =
  require('../services/assessmentService');
const { analyzeAssessment } = require('../services/aiService');
const { generateRecommendations } = require('../services/recommendationService');
const { buildReportPdf } = require('../services/reportService');

const createAssessment = asyncHandler(async (req, res) => {
  const { joint_type = 'knee', device_id, data_source = 'simulated' } = req.body || {};
  if (!JOINTS.includes(joint_type)) return fail(res, `joint_type must be one of: ${JOINTS.join(', ')}`);
  if (!['hardware', 'simulated'].includes(data_source)) return fail(res, 'data_source must be hardware or simulated.');
  let device = null;
  if (device_id) {
    const [rows] = await pool.query(
      'SELECT * FROM devices WHERE id = ? OR device_identifier = ?', [device_id, device_id]);
    device = rows[0];
    if (!device) return fail(res, 'Device not found.');
    if (device.patient_id && device.patient_id !== req.user.id) {
      return fail(res, 'This device is assigned to another patient.', 403);
    }
    if (device.connection_status === 'revoked') return fail(res, 'Device credentials are revoked.', 403);
  }
  const [result] = await pool.query(
    `INSERT INTO assessments (patient_id, device_id, joint_type, status, data_source)
     VALUES (?,?,?,'in_progress',?)`,
    [req.user.id, device ? device.id : null, joint_type, data_source]);
  audit(req.user.id, 'assessment.start', 'assessments', result.insertId, { joint_type, data_source }, req.ip);
  return ok(res, await getAssessment(result.insertId), 'Assessment started.', 201);
});

const completeAssessment = asyncHandler(async (req, res) => {
  const assessment = await getAssessment(req.params.id);
  await assertCanAccessAssessment(req.user, assessment);
  if (assessment.status !== 'in_progress') return fail(res, 'Assessment is not in progress.', 409);
  const summary = await calculateSummary(assessment.id);
  if (!summary) return fail(res, 'No readings recorded yet. Send readings before completing.');
  await pool.query(
    `UPDATE assessments SET status='completed', completed_at=NOW(),
       min_angle=?, max_angle=?, average_angle=?, range_of_motion=?, duration_seconds=?
     WHERE id=?`,
    [summary.min_angle, summary.max_angle, summary.average_angle,
     summary.range_of_motion, summary.duration_seconds, assessment.id]);
  audit(req.user.id, 'assessment.complete', 'assessments', assessment.id, summary, req.ip);
  return ok(res, { ...(await getAssessment(assessment.id)), ...summary }, 'Assessment completed.');
});

const cancelAssessment = asyncHandler(async (req, res) => {
  const assessment = await getAssessment(req.params.id);
  await assertCanAccessAssessment(req.user, assessment);
  if (assessment.status !== 'in_progress') return fail(res, 'Only an in-progress assessment can be cancelled.', 409);
  await pool.query("UPDATE assessments SET status='cancelled', completed_at=NOW() WHERE id=?", [assessment.id]);
  return ok(res, await getAssessment(assessment.id), 'Assessment cancelled.');
});

const getReadings = asyncHandler(async (req, res) => {
  const assessment = await getAssessment(req.params.id);
  await assertCanAccessAssessment(req.user, assessment);
  const [rows] = await pool.query(
    `SELECT id, raw_sensor_value, calibrated_angle, recorded_at
     FROM sensor_readings WHERE assessment_id = ? ORDER BY recorded_at ASC`, [assessment.id]);
  return ok(res, rows);
});

// Live stream (SSE). Browser EventSource cannot send Authorization headers,
// so the frontend uses fetch-streaming with the JWT header (Phase 5).
const streamReadings = asyncHandler(async (req, res) => {
  const assessment = await getAssessment(req.params.id);
  await assertCanAccessAssessment(req.user, assessment);
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.write(`event: connected\ndata: ${JSON.stringify({ assessment_id: assessment.id })}\n\n`);
  subscribe(String(assessment.id), res);
  const heartbeat = setInterval(() => res.write(': heartbeat\n\n'), 25000);
  req.on('close', () => { clearInterval(heartbeat); unsubscribe(String(assessment.id), res); });
});

const analyzeAssessmentHandler = asyncHandler(async (req, res) => {
  const assessment = await getAssessment(req.params.id);
  await assertCanAccessAssessment(req.user, assessment);
  if (assessment.status !== 'completed') return fail(res, 'Complete the assessment before analysis.', 409);
  const [readingRows] = await pool.query(
    'SELECT calibrated_angle FROM sensor_readings WHERE assessment_id = ? ORDER BY recorded_at, id',
    [assessment.id]);
  const features = {
    assessment_id: assessment.id,
    joint_type: assessment.joint_type,
    min_angle: Number(assessment.min_angle),
    max_angle: Number(assessment.max_angle),
    range_of_motion: Number(assessment.range_of_motion),
    average_angle: Number(assessment.average_angle),
    duration_seconds: assessment.duration_seconds,
    reading_count: readingRows.length,
    angles: readingRows.map((r) => Number(r.calibrated_angle)),
  };
  const ai = await analyzeAssessment(features);
  const [result] = await pool.query(
    `INSERT INTO ai_results
       (assessment_id, classification, confidence, model_version, feature_version, limitations, is_demo)
     VALUES (?,?,?,?,?,?,?)`,
    [assessment.id, ai.classification, ai.confidence, ai.model_version,
     ai.feature_version, ai.limitations, ai.is_demo]);
  const recommendationsCreated = await generateRecommendations(assessment);
  audit(req.user.id, 'assessment.analyze', 'assessments', assessment.id,
    { classification: ai.classification, is_demo: ai.is_demo }, req.ip);
  return ok(res, {
    ai_result: { id: result.insertId, ...ai },
    recommendations_created: recommendationsCreated,
    note: recommendationsCreated === 0
      ? 'No approved exercises exist for this joint yet, so no recommendations were created.'
      : undefined,
  }, 'Assessment analyzed.');
});

const assessmentReport = asyncHandler(async (req, res) => {
  const assessment = await getAssessment(req.params.id);
  await assertCanAccessAssessment(req.user, assessment);
  const pdf = await buildReportPdf(assessment);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="SmartFlex-Assessment-${assessment.id}.pdf"`);
  return res.send(pdf);
});

module.exports = {
  createAssessment, completeAssessment, cancelAssessment,
  getReadings, streamReadings, analyzeAssessmentHandler, assessmentReport,
};

// DEMO ONLY: patient sends a clearly-labelled simulated reading for their
// own SIMULATED assessment (no hardware yet). Real hardware readings come
// through POST /api/device/readings with device credentials. Simulated
// assessments stay marked data_source='simulated' forever.
const simulatedReading = asyncHandler(async (req, res) => {
  const assessment = await getAssessment(req.params.id);
  await assertCanAccessAssessment(req.user, assessment);
  if (assessment.data_source !== 'simulated') {
    return fail(res, 'Simulated readings are only allowed on simulated assessments.', 403);
  }
  if (assessment.status !== 'in_progress') return fail(res, 'Assessment is not in progress.', 409);
  const angle = Number(req.body?.calibrated_angle);
  if (!Number.isFinite(angle) || angle < 0 || angle > 180) {
    return fail(res, 'calibrated_angle must be between 0 and 180.');
  }
  const raw = Math.round((angle / 180) * 4095);
  await pool.query(
    'INSERT INTO sensor_readings (assessment_id, device_id, raw_sensor_value, calibrated_angle) VALUES (?,?,?,?)',
    [assessment.id, assessment.device_id, raw, angle]);
  const { publishReading } = require('../services/assessmentService');
  publishReading(assessment.id, {
    assessment_id: assessment.id, raw_sensor_value: raw, calibrated_angle: angle,
    recorded_at: new Date().toISOString(), data_source: 'simulated',
  });
  return ok(res, { saved: 1, simulated: true }, 'Simulated reading saved (demo data).', 201);
});
module.exports.simulatedReading = simulatedReading;
