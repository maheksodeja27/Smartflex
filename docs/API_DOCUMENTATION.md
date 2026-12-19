# SmartFlex — API Documentation

Interactive documentation (Swagger): start the backend, open **http://localhost:5000/api/docs**
Machine-readable spec: `GET /api/docs.json` (44 documented paths)

## Basics
- Base URL (dev): `http://localhost:5000`
- Every response: `{ "success": true/false, "message": "...", "data": ... }`
- Login returns a JWT. Send it on protected routes: `Authorization: Bearer <token>`
- Role comes from the database. Patient = own data only. Physiotherapist = assigned patients only. Admin = all.
- Devices send headers instead: `X-Device-Id: SF-ESP32-001` and `X-Device-Secret: <secret from admin>`

## Try it in Postman (beginner steps)
1. `POST /api/auth/login` with JSON body `{"email":"patient@smartflex.demo","password":"Demo@12345"}` (demo seed only).
2. Copy `data.token` from the response.
3. `GET /api/patients/dashboard` with header `Authorization: Bearer <token>`.
4. Start assessment: `POST /api/assessments` body `{"joint_type":"knee","device_id":"SF-ESP32-001","data_source":"simulated"}`.
5. Send readings as the device: `POST /api/device/readings` with device headers and body
   `{"assessment_id": <id>, "readings":[{"raw_sensor_value":900,"calibrated_angle":75}]}`.
6. Complete: `PUT /api/assessments/<id>/complete`, then analyze: `POST /api/assessments/<id>/analyze`.
7. Report PDF: `GET /api/assessments/<id>/report`.

Full endpoint list with summaries is in the Swagger page and `docs/API_PLAN.md`.
AI classification is an assessment classification, not a medical diagnosis; demo mode is labelled `is_demo: 1`.
