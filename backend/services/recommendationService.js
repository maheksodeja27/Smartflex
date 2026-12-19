// Explainable rule-based recommendations (Phase 8 refines the assistant).
// Rules only select from APPROVED exercises and always store a written reason.
// This does not prescribe rehabilitation; a physiotherapist reviews the plan.
const { pool } = require('../config/db');

async function generateRecommendations(assessment) {
  const [existing] = await pool.query(
    'SELECT id FROM recommendations WHERE assessment_id = ?', [assessment.id]
  );
  if (existing.length) return existing.length;

  const [exercises] = await pool.query(
    `SELECT id, exercise_name FROM exercises
     WHERE target_joint = ? AND review_status = 'approved'
     ORDER BY id ASC LIMIT 3`,
    [assessment.joint_type]
  );
  if (!exercises.length) return 0; // nothing approved yet: honest empty result

  const rom = Number(assessment.range_of_motion || 0);
  const reason =
    `Rule-based suggestion: ${assessment.joint_type} assessment ROM was ${rom} degrees. ` +
    'Exercise selected from the professionally approved library for this joint. ' +
    'Please confirm suitability with your physiotherapist.';

  for (const ex of exercises) {
    await pool.query(
      `INSERT INTO recommendations
         (patient_id, assessment_id, exercise_id, recommendation_reason)
       VALUES (?,?,?,?)`,
      [assessment.patient_id, assessment.id, ex.id, reason]
    );
  }
  return exercises.length;
}

module.exports = { generateRecommendations };
