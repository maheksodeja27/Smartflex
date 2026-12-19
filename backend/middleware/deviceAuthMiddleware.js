// Device authentication for ESP32 / simulator.
// Headers: X-Device-Id: SF-ESP32-001   X-Device-Secret: <one-time secret from admin>
// Only the bcrypt hash of the secret is stored in MySQL.
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { fail, asyncHandler } = require('../utils/helpers');

const deviceAuthMiddleware = asyncHandler(async (req, res, next) => {
  const deviceId = req.headers['x-device-id'];
  const secret = req.headers['x-device-secret'];
  if (!deviceId || !secret) return fail(res, 'Device credentials required.', 401);
  const [rows] = await pool.query('SELECT * FROM devices WHERE device_identifier = ?', [String(deviceId)]);
  if (!rows.length) return fail(res, 'Unknown device.', 401);
  const device = rows[0];
  if (device.connection_status === 'revoked') return fail(res, 'Device credentials revoked.', 403);
  const matches = await bcrypt.compare(String(secret), device.device_secret_hash);
  if (!matches) return fail(res, 'Invalid device credentials.', 401);
  req.device = device;
  // Mark device as seen/connected (best effort, do not block the reading).
  pool.query(
    "UPDATE devices SET connection_status='connected', last_seen_at=NOW() WHERE id=?",
    [device.id]
  ).catch(() => {});
  next();
});

module.exports = deviceAuthMiddleware;
