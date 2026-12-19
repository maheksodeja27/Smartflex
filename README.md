# SmartFlex — Wearable Joint Flexibility Assessment System

ESP32 + flex sensor → Node.js/Express backend → MySQL → React dashboard,
with a Python FastAPI AI classification service.

> **Honest status:** The software is complete and tested end-to-end with
> simulated data. The AI model is in **demonstration mode** (synthetic data,
> not clinically validated, not a diagnosis) until a real professionally
> labelled dataset exists. Exercise content is placeholder pending review by a
> qualified physiotherapist. Physical ESP32 testing + calibration must be done
> with real hardware (see `docs/HARDWARE_GUIDE.md`).

## How it works (plain words)
1. A flex sensor on the joint bends; the ESP32 reads it and sends angles over Wi-Fi.
2. The backend checks the device secret, validates readings, saves them in MySQL.
3. The patient dashboard shows live readings; on stop, ROM is calculated.
4. The AI service returns a labelled classification; approved exercises are
   recommended with a recorded reason; a PDF report can be downloaded.
5. Physiotherapists see only assigned patients and add observations.
   Admins manage users, assignments, devices and exercise review.

## Folder guide
- `frontend/` React + Vite + Tailwind dashboard (original design preserved)
- `backend/` Node.js + Express + MySQL2 API (JWT auth, role checks)
- `ai-service/` Python + FastAPI + scikit-learn (Random Forest, demo mode)
- `hardware/` ESP32 Arduino sketch + Node sensor simulator
- `database/` MySQL schema + demo seed
- `docs/` architecture, database, API, hardware and AI guides
- `tests/` end-to-end API tests

## Setup (Windows, beginner steps)
Install first: Node.js LTS (nodejs.org), MySQL + MySQL Workbench (mysql.com),
Python 3.11+ (python.org, tick "Add to PATH"), VS Code.

### 1. Database
Open MySQL Workbench, connect to your local MySQL, then open and run:
1. `database/schema.sql`
2. `database/seed_demo.sql` (demo users, password `Demo@12345` — change/remove for real use)

### 2. Backend (Terminal 1)
```bash
cd backend
copy .env.example .env
npm install
npm run dev
```
Then edit `.env`: your DB password, a long random `JWT_SECRET`, `ADMIN_SETUP_SECRET`.
Expected: `SmartFlex backend running at http://localhost:5000`
API docs: http://localhost:5000/api/docs

### 3. AI service (Terminal 2)
```bash
cd ai-service
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python training\generate_demo_dataset.py
move demo_dataset.csv training\
python training\train_model.py
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
Expected: http://localhost:8000/health shows `"status":"ok"`.
(If you skip this, the backend uses a clearly labelled demo fallback.)

### 4. Frontend (Terminal 3)
```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```
Open http://localhost:5173 and log in:
- Patient: `patient@smartflex.demo` / `Demo@12345`
- Physiotherapist: `physio@smartflex.demo` / `Demo@12345`
- Admin: `admin@smartflex.demo` / `Demo@12345`

### 5. Try an assessment without hardware
Patient dashboard → Live Monitoring → data source **Simulated** → Start →
"Send simulated readings (demo)" → Stop, save & analyze.
Or run the simulator (Terminal 4):
```bash
cd hardware\simulator
set DEVICE_SECRET=SF-DEMO-DEVICE-SECRET
set PATIENT_EMAIL=patient@smartflex.demo
set PATIENT_PASSWORD=Demo@12345
node simulator.js
```

### 6. Real ESP32
Follow `docs/HARDWARE_GUIDE.md`: wiring, Arduino IDE setup, calibration with a
goniometer, device registration in Admin → Device Management.

## Tests
With backend + database running:
```bash
node tests/e2e.test.js
cd ai-service && pytest tests/ -q
```

## Common problems
- **Backend cannot connect to database:** check MySQL is running and `.env`
  DB_USER/DB_PASSWORD/DB_NAME are correct.
- **Login fails:** did you run `seed_demo.sql`? Demo password is `Demo@12345`.
- **Frontend shows network error:** backend not running on port 5000.
- **AI classification says fallback:** AI service not running on port 8000.
- **Port already in use:** close the other program or change PORT in `.env`.

## Security rules
- Never share or commit `.env` files, JWT secrets or device secrets.
- Change demo passwords / remove demo users before real use.
- Use HTTPS before sending real patient data over a network.
- Simulated data and demo AI results are always labelled. AI output is an
  assessment classification, never a medical diagnosis.
