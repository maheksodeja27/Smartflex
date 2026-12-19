# SmartFlex — API Plan (Phase 2 plan, built in Phase 4, documented with Swagger)

Base URL (dev): `http://localhost:5000` · Frontend uses `VITE_API_BASE_URL`.
Response format everywhere: `{ "success": true, "data": {...}, "message": "..." }` or `{ "success": false, "message": "...", "errors": [...] }`.
Auth: `Authorization: Bearer <JWT>` on protected routes. Roles come from the database, never from the frontend.

## Auth & users
- POST /api/auth/register — patient self-register; physio register creates pending (is_active=0) account. Admin cannot self-register.
- POST /api/auth/login — returns JWT + user (id, name, email, role).
- POST /api/auth/logout — client discards token; audit log entry.
- POST /api/auth/forgot-password — creates hashed reset token (1h expiry); generic response always.
- POST /api/auth/reset-password — token + new password.
- POST /api/auth/admin-setup — first admin only, setup secret (kept from existing code).
- GET /api/users/me · PUT /api/users/me · PUT /api/users/me/password

## Patient (role=patient, own data only)
- GET /api/patients/dashboard — latest assessment, device status, recent history, progress summary
- GET /api/patients/assessments · GET /api/patients/assessments/:id
- GET /api/patients/progress?joint=&from=&to=
- GET /api/patients/recommendations · POST /api/patients/recommendations/:id/complete
- PUT /api/patients/profile
- POST /api/patients/assistant — safe assistant, own records only

## Physiotherapist (role=physiotherapist, assigned patients only)
- GET /api/physiotherapists/dashboard
- GET /api/physiotherapists/patients?search= · GET /api/physiotherapists/patients/:id
- GET /api/physiotherapists/patients/:id/assessments
- POST /api/physiotherapists/assessments/:id/notes · GET .../notes
- GET /api/physiotherapists/assessments/:id/report (PDF)
- POST /api/physiotherapists/assistant

## Admin (role=admin)
- GET /api/admin/dashboard — counts + recent activity
- GET /api/admin/users?search=&role=&status= · PUT /api/admin/users/:id/status · PUT /api/admin/users/:id/role
- POST /api/admin/assignments · PUT /api/admin/assignments/:id/end
- GET /api/admin/devices · POST /api/admin/devices (returns one-time device secret) · PUT /api/admin/devices/:id · DELETE /api/admin/devices/:id (revoke)
- GET /api/admin/system-status — backend, DB, AI service, device transmission, recent errors
- GET /api/admin/exercises · PUT /api/admin/exercises/:id/review (approve/reject)

## Device (device auth header X-Device-Id + X-Device-Secret)
- POST /api/device/readings — single or batch readings for an in-progress assessment
- POST /api/device/heartbeat — updates last_seen_at + connection_status
- GET /api/device/status/:id — admin/owner view

## Assessments (patient owner / assigned physio / admin)
- POST /api/assessments — start (joint, device, data_source)
- PUT /api/assessments/:id/complete — calculate min/max/avg/ROM/duration
- GET /api/assessments/:id/readings
- GET /api/assessments/:id/stream — SSE live readings
- POST /api/assessments/:id/analyze — backend -> FastAPI -> save ai_results + recommendations
- GET /api/assessments/:id/report — PDF download

## AI service (internal only, backend -> FastAPI, not public)
- GET /health · POST /predict {min,max,rom,avg,duration,joint} -> {classification, confidence|null, model_version, feature_version, limitations, is_demo}
