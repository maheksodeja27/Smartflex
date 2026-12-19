// Current-user profile endpoints: GET/PUT /api/users/me, change password.
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { ok, fail, asyncHandler, isNonEmptyString, publicUser, audit } = require('../utils/helpers');

const getMe = asyncHandler(async (req, res) => {
  const user = publicUser(req.user);
  if (req.user.role === 'patient') {
    const [rows] = await pool.query('SELECT * FROM patient_profiles WHERE user_id = ?', [req.user.id]);
    user.profile = rows[0] || null;
  } else if (req.user.role === 'physiotherapist') {
    const [rows] = await pool.query('SELECT * FROM physiotherapist_profiles WHERE user_id = ?', [req.user.id]);
    user.profile = rows[0] || null;
  }
  return ok(res, user);
});

const updateMe = asyncHandler(async (req, res) => {
  const { full_name } = req.body || {};
  if (full_name !== undefined) {
    if (!isNonEmptyString(full_name, 120)) return fail(res, 'Full name cannot be empty.');
    await pool.query('UPDATE users SET full_name = ? WHERE id = ?', [full_name.trim(), req.user.id]);
  }
  return getMe(req, res);
});

const changePassword = asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body || {};
  if (typeof current_password !== 'string' || typeof new_password !== 'string' || new_password.length < 8) {
    return fail(res, 'Current password and new password (min 8 characters) are required.');
  }
  const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  const matches = await bcrypt.compare(current_password, rows[0].password_hash);
  if (!matches) return fail(res, 'Current password is incorrect.', 401);
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?',
    [await bcrypt.hash(new_password, 12), req.user.id]);
  audit(req.user.id, 'auth.change_password', 'users', req.user.id, null, req.ip);
  return ok(res, null, 'Password changed successfully.');
});

module.exports = { getMe, updateMe, changePassword };
