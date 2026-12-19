# SmartFlex — Database Guide (MySQL + MySQL Workbench)

Plain words: MySQL is the software that stores SmartFlex data in tables (like Excel sheets that are linked together). MySQL Workbench is the app where you can see those tables by clicking.

## One-time install (Windows)
1. Download **MySQL Installer** from mysql.com and install **MySQL Server** + **MySQL Workbench**.
2. During setup, set a root password and write it down safely. You will type it into `backend/.env` yourself — never send it in chat.
3. Open MySQL Workbench, click your local connection (usually `Local instance MySQL80`), enter the root password.

## Import the SmartFlex database
1. In Workbench: **File → Open SQL Script…** and choose `database/schema.sql` from the SmartFlex folder.
2. Click the lightning-bolt **Execute** button. You should see green ticks, no red errors.
3. In the left **Schemas** panel, click the refresh icon. `smartflex_db` appears with 14 tables.
4. (Optional demo data) Repeat with `database/seed_demo.sql`. This adds demo admin/patient/physio accounts (password `Demo@12345`), one demo device, placeholder exercises (pending review), and one simulated assessment. Delete demo accounts before real use.

## Verify it worked (run these in a Workbench query tab)
```sql
USE smartflex_db;
SHOW TABLES;                       -- expect 14 tables
SELECT id, full_name, email, role, is_active FROM users;   -- demo users if seeded
SELECT * FROM assessments;         -- 1 simulated demo assessment if seeded
SELECT COUNT(*) FROM sensor_readings;
```

## Connect the backend to it
1. Copy `backend/.env.example` to `backend/.env`.
2. Fill `DB_USER`, `DB_PASSWORD` (your MySQL password), `DB_NAME=smartflex_db`, and change `JWT_SECRET` + `ADMIN_SETUP_SECRET` to long random values.
3. The backend reads `.env` at startup (Phase 4). If you see "MySQL connection failed", check: MySQL service running? Password correct? Database imported?

## Common errors
- **Access denied for user** — wrong password in `.env`, or user does not exist.
- **Unknown database 'smartflex_db'** — schema.sql not imported yet.
- **Table doesn't exist** — schema import stopped halfway; re-run schema.sql and read the first red error.
- **Cannot connect / ECONNREFUSED** — MySQL Server service is stopped; start it from Windows Services.

## Safety rules
- `.env` never goes to GitHub or chat. Passwords in the database are bcrypt hashes, never plain text.
- Clinical records (assessments/readings) cannot be deleted by accident: foreign keys use RESTRICT.
- Simulated assessments stay marked `data_source='simulated'` forever.
