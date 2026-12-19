// PDF assessment report generated from SAVED MySQL records (pdfkit).
// Includes branding, measurements, a sensor graph, AI result + limitations,
// physiotherapist notes and approved recommendations.
const PDFDocument = require('pdfkit');
const { pool } = require('../config/db');

async function buildReportPdf(assessment) {
  const [readings] = await pool.query(
    'SELECT calibrated_angle, recorded_at FROM sensor_readings WHERE assessment_id = ? ORDER BY recorded_at ASC',
    [assessment.id]
  );
  const [aiRows] = await pool.query(
    'SELECT * FROM ai_results WHERE assessment_id = ? ORDER BY created_at DESC LIMIT 1', [assessment.id]);
  const [notes] = await pool.query(
    `SELECT n.note, n.created_at, u.full_name FROM physiotherapist_notes n
     JOIN users u ON u.id = n.physiotherapist_id WHERE n.assessment_id = ? ORDER BY n.created_at ASC`,
    [assessment.id]);
  const [recs] = await pool.query(
    `SELECT e.exercise_name, e.instructions, e.precautions, r.recommendation_reason
     FROM recommendations r JOIN exercises e ON e.id = r.exercise_id
     WHERE r.assessment_id = ?`, [assessment.id]);

  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  const done = new Promise((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));

  // Header / branding
  doc.rect(0, 0, doc.page.width, 84).fill('#1d4ed8');
  doc.fillColor('#ffffff').fontSize(24).font('Helvetica-Bold').text('SmartFlex', 50, 24);
  doc.fontSize(11).font('Helvetica').text('Wearable Joint Flexibility Assessment Report', 50, 54);
  doc.fillColor('#0f172a').moveDown(3);

  const line = (label, value) => {
    doc.font('Helvetica-Bold').fontSize(11).text(`${label}: `, { continued: true });
    doc.font('Helvetica').text(value == null ? '-' : String(value));
  };
  line('Patient', assessment.patient_name);
  line('Assessment ID', assessment.id);
  line('Joint', assessment.joint_type);
  line('Device', assessment.device_identifier || 'Not recorded');
  line('Date', new Date(assessment.started_at).toLocaleString('en-IN'));
  line('Duration (seconds)', assessment.duration_seconds);
  line('Data source', assessment.data_source === 'simulated' ? 'SIMULATED (demonstration data)' : 'Hardware device');
  doc.moveDown();
  doc.font('Helvetica-Bold').fontSize(14).text('Measurements');
  line('Minimum angle', assessment.min_angle != null ? `${assessment.min_angle} degrees` : null);
  line('Maximum angle', assessment.max_angle != null ? `${assessment.max_angle} degrees` : null);
  line('Average angle', assessment.average_angle != null ? `${assessment.average_angle} degrees` : null);
  line('Range of Motion', assessment.range_of_motion != null ? `${assessment.range_of_motion} degrees` : null);

  // Simple sensor graph
  if (readings.length > 1) {
    doc.moveDown().font('Helvetica-Bold').fontSize(14).text('Sensor readings graph');
    const x0 = 60, y0 = doc.y + 10, w = 470, h = 150;
    const angles = readings.map((r) => Number(r.calibrated_angle));
    const min = Math.min(...angles), max = Math.max(...angles), span = Math.max(1, max - min);
    doc.rect(x0, y0, w, h).stroke('#cbd5e1');
    doc.strokeColor('#1d4ed8').lineWidth(2);
    angles.forEach((a, i) => {
      const x = x0 + (i / (angles.length - 1)) * w;
      const y = y0 + h - ((a - min) / span) * (h - 16) - 8;
      if (i === 0) doc.moveTo(x, y); else doc.lineTo(x, y);
    });
    doc.stroke();
    doc.fillColor('#475569').fontSize(9).font('Helvetica')
      .text(`Angle range in graph: ${min} to ${max} degrees, ${angles.length} readings`, x0, y0 + h + 6);
    doc.y = y0 + h + 26;
  }

  doc.fillColor('#0f172a').moveDown().font('Helvetica-Bold').fontSize(14).text('AI classification');
  if (aiRows.length) {
    const ai = aiRows[0];
    line('Classification', ai.classification);
    line('Model version', ai.model_version);
    if (ai.confidence != null) line('Confidence', ai.confidence);
    doc.font('Helvetica-Oblique').fontSize(10).text(ai.limitations || 'Assessment classification only. Not a medical diagnosis.');
  } else {
    doc.font('Helvetica').fontSize(11).text('No AI classification recorded for this assessment.');
  }

  doc.moveDown().font('Helvetica-Bold').fontSize(14).text('Physiotherapist observations');
  if (notes.length) notes.forEach((n) => doc.font('Helvetica').fontSize(11).text(`- ${n.note} (${n.full_name})`));
  else doc.font('Helvetica').fontSize(11).text('No observations recorded.');

  doc.moveDown().font('Helvetica-Bold').fontSize(14).text('Approved recommendations');
  if (recs.length) recs.forEach((r) => {
    doc.font('Helvetica-Bold').fontSize(11).text(`- ${r.exercise_name}`);
    if (r.instructions) doc.font('Helvetica').fontSize(10).text(`  Instructions: ${r.instructions}`);
    if (r.precautions) doc.font('Helvetica').fontSize(10).text(`  Precautions: ${r.precautions}`);
    doc.font('Helvetica').fontSize(10).text(`  Reason: ${r.recommendation_reason}`);
  });
  else doc.font('Helvetica').fontSize(11).text('No approved recommendations recorded.');

  doc.moveDown(2).font('Helvetica-Oblique').fontSize(9).fillColor('#64748b')
    .text('SmartFlex report generated from saved assessment records. This report contains measurements and an assessment classification; it is not a medical diagnosis.');
  doc.end();
  return done;
}

module.exports = { buildReportPdf };
