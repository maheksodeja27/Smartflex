// Authentication + role authorization middleware.
// Every protected route runs: authMiddleware -> roleMiddleware(...) -> controller.
// Ownership checks (own data / assigned patients) happen in services/controllers.
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { fail, asyncHandler } = require('../utils/helpers');

const authMiddleware = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return fail(res, 'Login required. Please sign in.', 401);
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return fail(res, 'Session expired or invalid. Please sign in again.', 401);
  }
  const [rows] = await pool.query(
    'SELECT id, full_name, email, role, is_active, created_at FROM users WHERE id = ?',
    [payload.sub]
  );
  if (!rows.length) return fail(res, 'Account not found.', 401);
  if (!rows[0].is_active) return fail(res, 'Account is inactive or pending approval.', 403);
  req.user = rows[0]; // role always from database, never trusted from token alone
  next();
});

function roleMiddleware(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return fail(res, 'You do not have permission to do this.', 403);
    }
    next();
  };
}

module.exports = { authMiddleware, roleMiddleware };
