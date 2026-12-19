// Shared helpers: consistent API responses, validation, audit logging.
const { pool } = require('../config/db');

function ok(res, data, message = 'Success', status = 200) {
  return res.status(status).json({ success: true, message, data });
}
function fail(res, message, status = 400, errors) {
  return res.status(status).json({ success: false, message, ...(errors ? { errors } : {}) });
}
// Wrap async controllers so thrown errors reach errorMiddleware.
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const isEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const isNonEmptyString = (v, max = 255) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;
const JOINTS = ['knee', 'elbow', 'shoulder'];
const ROLES = ['patient', 'physiotherapist', 'admin'];

function publicUser(u) {
  return { id: u.id, full_name: u.full_name, email: u.email, role: u.role, is_active: !!u.is_active, created_at: u.created_at };
}

// Audit log: record security/admin events. Never store secrets. Fire-and-forget.
function audit(userId, action, entityType, entityId, details, ip) {
  pool.query(
    'INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES (?,?,?,?,?,?)',
    [userId || null, action, entityType || null, entityId || null, details ? JSON.stringify(details) : null, ip || null]
  ).catch((e) => console.error('audit log failed:', e.message));
}

module.exports = { ok, fail, asyncHandler, ApiError, isEmail, isNonEmptyString, JOINTS, ROLES, publicUser, audit };
