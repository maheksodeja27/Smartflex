-- ============================================================
-- SmartFlex - MySQL Database Schema (Phase 3)
-- Database: smartflex_db | MySQL 8+ | InnoDB | utf8mb4
-- Import this file FIRST in MySQL Workbench (see docs/DATABASE_GUIDE.md).
-- It creates the database and all tables. It contains NO user data.
-- Demo/sample data is in seed_demo.sql (optional, clearly labelled).
-- ============================================================

CREATE DATABASE IF NOT EXISTS smartflex_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE smartflex_db;

-- ------------------------------------------------------------
-- 1. users: ONE table for all roles (patient/physiotherapist/admin).
--    One email = one person. Role comes from here, never from frontend.
--    Physiotherapists register with is_active = 0 until an admin approves.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(120) NOT NULL,
  email         VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('patient','physiotherapist','admin') NOT NULL DEFAULT 'patient',
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role),
  KEY idx_users_active (is_active)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 2. patient_profiles: extra patient information (1-to-1 with users)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS patient_profiles (
  id                 BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id            BIGINT UNSIGNED NOT NULL,
  patient_identifier VARCHAR(20) NOT NULL,
  phone              VARCHAR(20) NULL,
  date_of_birth      DATE NULL,
  gender             VARCHAR(20) NULL,
  address            VARCHAR(255) NULL,
  emergency_contact  VARCHAR(120) NULL,
  created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_patient_profiles_user (user_id),
  UNIQUE KEY uq_patient_profiles_identifier (patient_identifier),
  CONSTRAINT fk_patient_profiles_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 3. physiotherapist_profiles: professional information (1-to-1)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS physiotherapist_profiles (
  id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id             BIGINT UNSIGNED NOT NULL,
  phone               VARCHAR(20) NULL,
  qualification       VARCHAR(120) NULL,
  registration_number VARCHAR(60) NULL,
  workplace           VARCHAR(160) NULL,
  city                VARCHAR(80) NULL,
  bio                 TEXT NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_physio_profiles_user (user_id),
  CONSTRAINT fk_physio_profiles_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 4. devices: registered ESP32 wearables.
--    Only the HASH of the device secret is stored. Admin can revoke.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS devices (
  id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  device_identifier   VARCHAR(60) NOT NULL,
  patient_id          BIGINT UNSIGNED NULL,
  device_secret_hash  VARCHAR(255) NOT NULL,
  joint_type          VARCHAR(40) NOT NULL DEFAULT 'knee',
  connection_status   ENUM('connected','disconnected','revoked') NOT NULL DEFAULT 'disconnected',
  calibration_version VARCHAR(40) NULL,
  last_seen_at        DATETIME NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_devices_identifier (device_identifier),
  KEY idx_devices_patient (patient_id),
  KEY idx_devices_status (connection_status),
  CONSTRAINT fk_devices_patient FOREIGN KEY (patient_id)
    REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 5. patient_assignments: which physio may see which patient.
--    Backend checks an ACTIVE row before showing any patient data.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS patient_assignments (
  id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  patient_id          BIGINT UNSIGNED NOT NULL,
  physiotherapist_id  BIGINT UNSIGNED NOT NULL,
  assignment_status   ENUM('active','ended') NOT NULL DEFAULT 'active',
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at            DATETIME NULL,
  KEY idx_assignments_patient (patient_id, assignment_status),
  KEY idx_assignments_physio (physiotherapist_id, assignment_status),
  CONSTRAINT fk_assignments_patient FOREIGN KEY (patient_id)
    REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_assignments_physio FOREIGN KEY (physiotherapist_id)
    REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 6. assessments: one measurement session.
--    data_source permanently separates simulated from hardware data.
--    range_of_motion = max_angle - min_angle (calculated by backend).
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assessments (
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  patient_id        BIGINT UNSIGNED NOT NULL,
  device_id         BIGINT UNSIGNED NULL,
  joint_type        VARCHAR(40) NOT NULL DEFAULT 'knee',
  started_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at      DATETIME NULL,
  min_angle         DECIMAL(6,2) NULL,
  max_angle         DECIMAL(6,2) NULL,
  average_angle     DECIMAL(6,2) NULL,
  range_of_motion   DECIMAL(6,2) NULL,
  duration_seconds  INT UNSIGNED NULL,
  status            ENUM('in_progress','completed','cancelled') NOT NULL DEFAULT 'in_progress',
  data_source       ENUM('hardware','simulated') NOT NULL DEFAULT 'simulated',
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_assessments_patient_time (patient_id, started_at),
  KEY idx_assessments_device (device_id),
  KEY idx_assessments_status (status),
  CONSTRAINT fk_assessments_patient FOREIGN KEY (patient_id)
    REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_assessments_device FOREIGN KEY (device_id)
    REFERENCES devices(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 7. sensor_readings: every raw + calibrated measurement.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sensor_readings (
  id               BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  assessment_id    BIGINT UNSIGNED NOT NULL,
  device_id        BIGINT UNSIGNED NULL,
  raw_sensor_value INT NOT NULL,
  calibrated_angle DECIMAL(6,2) NOT NULL,
  recorded_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_readings_assessment_time (assessment_id, recorded_at),
  KEY idx_readings_device (device_id),
  CONSTRAINT fk_readings_assessment FOREIGN KEY (assessment_id)
    REFERENCES assessments(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_readings_device FOREIGN KEY (device_id)
    REFERENCES devices(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 8. ai_results: classification output (NOT a medical diagnosis).
--    is_demo = 1 while no clinically validated dataset/model exists.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_results (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  assessment_id   BIGINT UNSIGNED NOT NULL,
  classification  VARCHAR(120) NOT NULL,
  confidence      DECIMAL(5,4) NULL,
  model_version   VARCHAR(60) NOT NULL,
  feature_version VARCHAR(60) NOT NULL,
  limitations     TEXT NULL,
  is_demo         TINYINT(1) NOT NULL DEFAULT 1,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_ai_results_assessment (assessment_id, created_at),
  CONSTRAINT fk_ai_results_assessment FOREIGN KEY (assessment_id)
    REFERENCES assessments(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 9. exercises: professionally reviewed exercise library.
--    Only review_status='approved' exercises can be recommended.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS exercises (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  exercise_name VARCHAR(160) NOT NULL,
  target_joint  VARCHAR(40) NOT NULL DEFAULT 'knee',
  description   TEXT NULL,
  instructions  TEXT NULL,
  precautions   TEXT NULL,
  sets_reps     VARCHAR(120) NULL,
  review_status ENUM('pending_review','approved','rejected') NOT NULL DEFAULT 'pending_review',
  reviewed_by   BIGINT UNSIGNED NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_exercises_joint_status (target_joint, review_status),
  CONSTRAINT fk_exercises_reviewer FOREIGN KEY (reviewed_by)
    REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 10. recommendations: approved exercise suggested for an assessment,
--     always with a human-readable reason (explainable rules).
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS recommendations (
  id                    BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  patient_id            BIGINT UNSIGNED NOT NULL,
  assessment_id         BIGINT UNSIGNED NOT NULL,
  exercise_id           BIGINT UNSIGNED NOT NULL,
  recommendation_reason VARCHAR(500) NOT NULL,
  reviewed_by           BIGINT UNSIGNED NULL,
  created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_recommendations_patient (patient_id, created_at),
  KEY idx_recommendations_assessment (assessment_id),
  CONSTRAINT fk_recommendations_patient FOREIGN KEY (patient_id)
    REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_recommendations_assessment FOREIGN KEY (assessment_id)
    REFERENCES assessments(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_recommendations_exercise FOREIGN KEY (exercise_id)
    REFERENCES exercises(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_recommendations_reviewer FOREIGN KEY (reviewed_by)
    REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 11. physiotherapist_notes: professional observations per assessment
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS physiotherapist_notes (
  id                 BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  assessment_id      BIGINT UNSIGNED NOT NULL,
  physiotherapist_id BIGINT UNSIGNED NOT NULL,
  note               TEXT NOT NULL,
  created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_notes_assessment (assessment_id, created_at),
  CONSTRAINT fk_notes_assessment FOREIGN KEY (assessment_id)
    REFERENCES assessments(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_notes_physio FOREIGN KEY (physiotherapist_id)
    REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 12. password_reset_tokens: only token HASH stored, short expiry
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    BIGINT UNSIGNED NOT NULL,
  token_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at    DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_reset_tokens_user (user_id, expires_at),
  CONSTRAINT fk_reset_tokens_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 13. audit_logs: security/admin events. Never store secrets here.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     BIGINT UNSIGNED NULL,
  action      VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NULL,
  entity_id   BIGINT UNSIGNED NULL,
  details     JSON NULL,
  ip_address  VARCHAR(45) NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit_user_time (user_id, created_at),
  KEY idx_audit_action_time (action, created_at),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 14. exercise_completions: patient marks a recommended exercise done
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS exercise_completions (
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  patient_id        BIGINT UNSIGNED NOT NULL,
  recommendation_id BIGINT UNSIGNED NOT NULL,
  completed_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  note              VARCHAR(255) NULL,
  KEY idx_completions_patient (patient_id, completed_at),
  CONSTRAINT fk_completions_patient FOREIGN KEY (patient_id)
    REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_completions_recommendation FOREIGN KEY (recommendation_id)
    REFERENCES recommendations(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;
