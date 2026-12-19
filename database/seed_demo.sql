-- ============================================================
-- SmartFlex - DEMO seed data (OPTIONAL)
-- Import AFTER schema.sql. Everything here is demonstration data,
-- NOT real patients and NOT clinically reviewed content.
-- Demo login password for all three demo users: Demo@12345
-- Demo device: SF-ESP32-001, device secret: SF-DEMO-DEVICE-SECRET
-- Delete these accounts / change passwords before any real use.
-- ============================================================

USE smartflex_db;

-- Demo users (bcrypt hash of Demo@12345)
INSERT IGNORE INTO users (full_name, email, password_hash, role, is_active) VALUES
  ('Demo Admin',           'admin@smartflex.demo',   '$2b$10$sRrAw72QXaUwk22hT50vFeplsgTiNPTJPwlmWR6lu8utqGJdJVgIK', 'admin',           1),
  ('Demo Patient',         'patient@smartflex.demo', '$2b$10$sRrAw72QXaUwk22hT50vFeplsgTiNPTJPwlmWR6lu8utqGJdJVgIK', 'patient',         1),
  ('Demo Physiotherapist', 'physio@smartflex.demo',  '$2b$10$sRrAw72QXaUwk22hT50vFeplsgTiNPTJPwlmWR6lu8utqGJdJVgIK', 'physiotherapist', 1);

SELECT id INTO @patient_id FROM users WHERE email = 'patient@smartflex.demo';
SELECT id INTO @physio_id  FROM users WHERE email = 'physio@smartflex.demo';

INSERT IGNORE INTO patient_profiles (user_id, patient_identifier, phone)
VALUES (@patient_id, 'SF-P001', '+91-9000000001');

INSERT IGNORE INTO physiotherapist_profiles (user_id, phone, qualification, workplace, city)
VALUES (@physio_id, '+91-9000000002', 'BPT (demo)', 'Demo Clinic', 'Pune');

-- Assign demo patient to demo physiotherapist
INSERT INTO patient_assignments (patient_id, physiotherapist_id, assignment_status)
SELECT @patient_id, @physio_id, 'active'
WHERE NOT EXISTS (
  SELECT 1 FROM patient_assignments
  WHERE patient_id = @patient_id AND physiotherapist_id = @physio_id
    AND assignment_status = 'active'
);

-- Demo device (bcrypt hash of SF-DEMO-DEVICE-SECRET), assigned to demo patient
INSERT IGNORE INTO devices
  (device_identifier, patient_id, device_secret_hash, joint_type, connection_status, calibration_version)
VALUES
  ('SF-ESP32-001', @patient_id,
   '$2b$10$MRyOrtJ8d6.wCBpxSRLacuK28QPdD4WvTIB0nv5zAP7RTPaJixPxu',
   'knee', 'disconnected', 'demo-v1');

SELECT id INTO @device_id FROM devices WHERE device_identifier = 'SF-ESP32-001';

-- Placeholder exercise library: PENDING professional review on purpose.
-- An admin must approve exercises before they can be recommended.
INSERT INTO exercises (exercise_name, target_joint, description, instructions, precautions, sets_reps, review_status)
SELECT 'Heel Slides (demo placeholder)', 'knee',
       'Placeholder content for software testing only.',
       'To be written/confirmed by a qualified physiotherapist.',
       'Stop if pain occurs. Pending professional review.', NULL, 'pending_review'
WHERE NOT EXISTS (SELECT 1 FROM exercises WHERE exercise_name = 'Heel Slides (demo placeholder)');

INSERT INTO exercises (exercise_name, target_joint, description, instructions, precautions, sets_reps, review_status)
SELECT 'Quadriceps Sets (demo placeholder)', 'knee',
       'Placeholder content for software testing only.',
       'To be written/confirmed by a qualified physiotherapist.',
       'Stop if pain occurs. Pending professional review.', NULL, 'pending_review'
WHERE NOT EXISTS (SELECT 1 FROM exercises WHERE exercise_name = 'Quadriceps Sets (demo placeholder)');

-- One completed SIMULATED demo assessment with readings + demo AI result,
-- so dashboards/reports have labelled sample data to display.
INSERT INTO assessments
  (patient_id, device_id, joint_type, started_at, completed_at,
   min_angle, max_angle, average_angle, range_of_motion, duration_seconds,
   status, data_source)
SELECT @patient_id, @device_id, 'knee',
       NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 1 DAY + INTERVAL 155 SECOND,
       10.00, 125.00, 72.50, 115.00, 155, 'completed', 'simulated'
WHERE NOT EXISTS (
  SELECT 1 FROM assessments WHERE patient_id = @patient_id AND data_source = 'simulated'
);

SELECT id INTO @assessment_id FROM assessments
WHERE patient_id = @patient_id AND data_source = 'simulated'
ORDER BY id ASC LIMIT 1;

INSERT INTO sensor_readings (assessment_id, device_id, raw_sensor_value, calibrated_angle, recorded_at)
SELECT @assessment_id, @device_id, v.raw, v.angle,
       NOW() - INTERVAL 1 DAY + INTERVAL v.sec SECOND
FROM (
  SELECT 320 AS raw, 10.00 AS angle, 0 AS sec UNION ALL
  SELECT 610, 42.00, 30 UNION ALL
  SELECT 900, 75.00, 60 UNION ALL
  SELECT 1150, 105.00, 90 UNION ALL
  SELECT 1300, 125.00, 120 UNION ALL
  SELECT 980, 85.00, 155
) AS v
WHERE NOT EXISTS (SELECT 1 FROM sensor_readings WHERE assessment_id = @assessment_id);

INSERT INTO ai_results
  (assessment_id, classification, confidence, model_version, feature_version, limitations, is_demo)
SELECT @assessment_id, 'Demo: Category A', NULL, 'demo-model-v1', 'features-v1',
       'Demonstration mode only. Not clinically validated. Not a medical diagnosis.', 1
WHERE NOT EXISTS (SELECT 1 FROM ai_results WHERE assessment_id = @assessment_id);
