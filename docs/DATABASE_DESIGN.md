# SmartFlex — MySQL Database Design (Phase 2 plan, built in Phase 3)

Database name: `smartflex_db` · Engine: InnoDB · Charset: utf8mb4
Rule: one `users` table for all roles (replaces legacy patients/admins/physiotherapists tables, so one email = one person).

## Tables (13 required + exercise_completions)

1. **users** — id PK, full_name, email UNIQUE, password_hash, role ENUM('patient','physiotherapist','admin'), is_active BOOLEAN (physio pending approval = 0), created_at, updated_at
2. **patient_profiles** — id PK, user_id FK->users UNIQUE, patient_identifier UNIQUE (SF-P001), phone, date_of_birth, gender, address, emergency_contact, created_at, updated_at
3. **physiotherapist_profiles** — id PK, user_id FK->users UNIQUE, phone, qualification, registration_number, workplace, city, bio, created_at, updated_at
4. **devices** — id PK, device_identifier UNIQUE (SF-ESP32-001), patient_id FK->users NULL, device_secret_hash, joint_type, connection_status ENUM('connected','disconnected','revoked'), calibration_version, last_seen_at, created_at, updated_at
5. **patient_assignments** — id PK, patient_id FK->users, physiotherapist_id FK->users, assignment_status ENUM('active','ended'), created_at, ended_at; UNIQUE(patient_id, physiotherapist_id, assignment_status) handled in app logic + index
6. **assessments** — id PK, patient_id FK->users, device_id FK->devices NULL, joint_type, started_at, completed_at, min_angle, max_angle, average_angle, range_of_motion, duration_seconds, status ENUM('in_progress','completed','cancelled'), data_source ENUM('hardware','simulated'), created_at, updated_at
7. **sensor_readings** — id PK, assessment_id FK->assessments, device_id FK->devices, raw_sensor_value INT, calibrated_angle DECIMAL(6,2), recorded_at DATETIME(3); index (assessment_id, recorded_at)
8. **ai_results** — id PK, assessment_id FK->assessments, classification, confidence DECIMAL NULL (only when meaningful), model_version, feature_version, limitations TEXT, is_demo BOOLEAN, created_at
9. **exercises** — id PK, exercise_name, target_joint, description, instructions, precautions, sets_reps (only when professionally approved), review_status ENUM('pending_review','approved','rejected'), reviewed_by FK->users NULL, created_at, updated_at
10. **recommendations** — id PK, patient_id FK->users, assessment_id FK->assessments, exercise_id FK->exercises, recommendation_reason, reviewed_by FK->users NULL, created_at
11. **physiotherapist_notes** — id PK, assessment_id FK->assessments, physiotherapist_id FK->users, note TEXT, created_at, updated_at
12. **password_reset_tokens** — id PK, user_id FK->users, token_hash, expires_at, used_at NULL, created_at
13. **audit_logs** — id PK, user_id FK->users NULL, action, entity_type, entity_id, details JSON, ip_address, created_at
14. **exercise_completions** (extra) — id PK, patient_id FK->users, recommendation_id FK->recommendations, completed_at, note

## Relationships in plain words
- One user has one patient profile OR one physio profile (admins have none).
- One patient has many assessments; one assessment has many sensor readings, one AI result (latest), many notes, many recommendations.
- One device belongs to at most one patient at a time; readings remember which device sent them.
- A physio sees a patient only through an active row in patient_assignments.
- Exercises exist independently; recommendations link a patient + assessment to an approved exercise with a written reason.

## Integrity rules
- Foreign keys with ON DELETE RESTRICT for clinical records (never silently delete assessments/readings); profiles CASCADE with user.
- Indexes on every FK + email, device_identifier, patient_identifier, (patient_id, started_at), (assessment_id, recorded_at).
- Transactions: register (user+profile), complete assessment (summary update), device reading batch insert, admin approve physio.
- Angles stored as DECIMAL degrees; ROM = max_angle - min_angle calculated by backend, stored for reporting.
- `data_source` on assessments keeps simulated data permanently distinguishable from hardware data.
