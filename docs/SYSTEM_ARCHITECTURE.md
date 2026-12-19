# SmartFlex — System Architecture (Phase 2)

## Decisions locked (user approved defaults, 16 Dec 2026)
- Database: **MySQL only** (`smartflex_db`). No MongoDB anywhere.
- First joint: **Knee**. Other joints (elbow/shoulder) stay in UI but knee is the calibrated/demo path.
- Physiotherapist accounts: **admin-approved** (self-register creates a *pending* account; admin activates).
- Hardware: **simulator first** (clearly labelled SIMULATED), ESP32 sketch ready to flash when device is available.
- AI: **demonstration mode** until a real labelled dataset exists. Never presented as clinically validated or as a diagnosis.
- Exercise library: seeded placeholders marked **pending professional review**; recommendations are explainable rules, not prescriptions.
- Password reset: secure token flow; email sending added when an email service is configured (dev mode shows token in backend console only).
- Demo runs on the user's Windows laptop: MySQL + MySQL Workbench, VS Code terminals.

## The four parts (plain words)
1. **Frontend (React + Vite + Tailwind)** — what the user sees in the browser. Existing design preserved.
2. **Backend (Node.js + Express)** — the trusted middle layer. Checks who you are (JWT), what your role allows, validates data, talks to MySQL, AI service, and ESP32 devices. Secrets live only here.
3. **Database (MySQL)** — permanent storage: users, devices, assessments, readings, AI results, exercises, notes, audit logs.
4. **AI service (Python + FastAPI + scikit-learn)** — receives assessment numbers from the backend, returns a classification + model version + limitations. It never touches the database directly.
5. **Hardware (ESP32 + flex sensor)** — reads the sensor, converts raw value to calibrated angle, sends readings over Wi-Fi to the backend with device credentials.

## Data flow (the final workflow)
```
Patient logs in (JWT from backend, role from database)
  -> starts assessment (backend creates assessments row, status=in_progress)
  -> ESP32/simulator POSTs readings to /api/device/readings (device auth)
  -> backend validates + saves to sensor_readings, pushes live via SSE
  -> frontend Live Monitoring shows real readings as they arrive
  -> patient completes assessment (backend calculates min/max/avg/ROM/duration)
  -> backend sends features to FastAPI /predict, saves ai_results row
  -> rule-based recommendations from approved exercise library
  -> patient + assigned physiotherapist view result; physio adds notes
  -> PDF report generated from saved records
```

## Live monitoring choice: Server-Sent Events (SSE)
Chosen over WebSockets because data flows one way (server -> browser), SSE works over plain HTTP, auto-reconnects in the browser, and needs no extra library. The patient opens `GET /api/assessments/:id/stream` (JWT checked); the backend emits each new reading for that assessment. If two-way control is ever needed, WebSockets can replace it without changing the database or device API.

## Security model
- Passwords: bcrypt hash only (`password_hash`), never returned by any API.
- Login returns a short-lived JWT (role + user id inside, signed with `JWT_SECRET` from backend `.env`).
- Every protected route: `authMiddleware` (valid JWT + active account) then `roleMiddleware` (patient/physiotherapist/admin), then ownership checks (patient = own records only; physio = assigned patients only; admin = all).
- Devices authenticate with `device_identifier` + secret; only the secret's hash is stored; admin can revoke/rotate.
- Validation on every input; prepared SQL statements only; rate limiting on auth + device routes; CORS restricted to the frontend origin; audit log for admin/security events.
- Frontend never contains secrets and never connects to MySQL.

## Folder structure (created in Phase 2)
```
SmartFlex-Final/
  frontend/    React app (preserved design) — src/{components,pages,routes,services}
  backend/     Express API — config/ controllers/ middleware/ routes/ services/ utils/
  ai-service/  FastAPI — app/ models/ training/
  hardware/    esp32/ Arduino sketch + wiring/calibration guide
  database/    SQL schema + seed + legacy schema kept for reference
  docs/        architecture, database, API, hardware, AI, setup guides
  tests/       backend API tests + end-to-end checklist
  README.md    beginner setup guide (Phase 11, started in Phase 2)
  .gitignore   node_modules, .env, dist, venv, caches excluded
```

## What Phase 2 changed vs the original ZIP
- One copy of each file (duplicates removed after hash verification they were identical).
- Frontend moved into `frontend/`; correct `package.json` created (React 19, Vite 8, Tailwind 4, Recharts, lucide-react, react-router-dom) — **production build verified working**.
- Fixed case-sensitive import `./PhysioDashboard` -> `./physiodashboard` (broke on Linux).
- Removed unused Vite-template `src/App.css` (imported nowhere).
- Backend code preserved as-is for now (rewritten in Phase 4); empty module folders created.
- No design, branding, page, or component was redesigned or removed.
