// Authentication: register, login, logout, forgot/reset password, first-admin setup.
// Roles: patient self-registers active; physiotherapist registers PENDING
// (is_active=0) until an admin approves; admin only via one-time setup.
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { pool } = require('../config/db');
const generateToken = require('../utils/generateToken');
const { ok, fail, asyncHandler, isEmail, isNonEmptyString, publicUser, audit } = require('../utils/helpers');

const register = asyncHandler(async (req, res) => {
  const { full_name, email, password, role = 'patient' } = req.body || {};
  if (!isNonEmptyString(full_name, 120)) return fail(res, 'Full name is required.');
  if (!isEmail(email)) return fail(res, 'A valid email address is required.');
  if (typeof password !== 'string' || password.length < 8) return fail(res, 'Password must be at least 8 characters.');
  if (!['patient', 'physiotherapist'].includes(role)) {
    return fail(res, 'Only patient or physiotherapist accounts can self-register.');
  }
  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(password, 12);
  const isActive = role === 'patient' ? 1 : 0; // physio pending admin approval

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query(
      'INSERT INTO users (full_name, email, password_hash, role, is_active) VALUES (?,?,?,?,?)',
      [full_name.trim(), normalizedEmail, passwordHash, role, isActive]
    );
    const userId = result.insertId;
    let patientIdentifier = null;
    if (role === 'patient') {
      patientIdentifier = `SF-P${String(userId).padStart(3, '0')}`;
      await conn.query(
        'INSERT INTO patient_profiles (user_id, patient_identifier) VALUES (?,?)',
        [userId, patientIdentifier]
      );
    } else {
      await conn.query('INSERT INTO physiotherapist_profiles (user_id) VALUES (?)', [userId]);
    }
    await conn.commit();
    audit(userId, 'auth.register', 'users', userId, { role }, req.ip);
    return ok(res, { id: userId, role, patient_identifier: patientIdentifier, is_active: !!isActive },
      role === 'physiotherapist'
        ? 'Physiotherapist account created. An admin must approve it before you can log in.'
        : 'Account created successfully. Please log in.', 201);
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') return fail(res, 'This email is already registered.', 409);
    throw err;
  } finally { conn.release(); }
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!isEmail(email) || typeof password !== 'string' || !password) {
    return fail(res, 'Email and password are required.');
  }
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()]);
  const user = rows[0];
  // Compare against a dummy hash when user is missing, so response timing
  // does not reveal whether the email exists.
  const hash = user ? user.password_hash : '$2b$10$sRrAw72QXaUwk22hT50vFeplsgTiNPTJPwlmWR6lu8utqGJdJVgIK';
  const matches = await bcrypt.compare(password, hash);
  if (!user || !matches) return fail(res, 'Invalid email or password.', 401);
  if (!user.is_active) {
    return fail(res, user.role === 'physiotherapist'
      ? 'Your physiotherapist account is pending admin approval.'
      : 'Your account is inactive. Please contact the administrator.', 403);
  }
  audit(user.id, 'auth.login', 'users', user.id, { role: user.role }, req.ip);
  return ok(res, { token: generateToken(user), user: publicUser(user) }, 'Login successful!');
});

const logout = asyncHandler(async (req, res) => {
  audit(req.user.id, 'auth.logout', 'users', req.user.id, null, req.ip);
  return ok(res, null, 'Logged out. Please discard your token on the client.');
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body || {};
  // Always return the same message so emails cannot be enumerated.
  const generic = 'If an account exists for this email, password reset instructions have been created.';
  if (!isEmail(email)) return ok(res, null, generic);
  const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', [email.trim().toLowerCase()]);
  if (rows.length) {
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await pool.query(
      'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?,?, DATE_ADD(NOW(), INTERVAL 1 HOUR))',
      [rows[0].id, tokenHash]
    );
    audit(rows[0].id, 'auth.forgot_password', 'users', rows[0].id, null, req.ip);
    if (process.env.NODE_ENV !== 'production') {
      // Development only: no email service configured yet (see Phase 11 guide).
      console.log(`[DEV] Password reset token for ${email}: ${token}`);
    }
    // TODO(Phase 11/deployment): send token by email via configured SMTP service.
  }
  return ok(res, null, generic);
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, new_password } = req.body || {};
  if (!isNonEmptyString(token, 200)) return fail(res, 'Reset token is required.');
  if (typeof new_password !== 'string' || new_password.length < 8) {
    return fail(res, 'New password must be at least 8 characters.');
  }
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const [rows] = await pool.query(
    `SELECT id, user_id FROM password_reset_tokens
     WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()`,
    [tokenHash]
  );
  if (!rows.length) return fail(res, 'Reset token is invalid or expired.', 400);
  const passwordHash = await bcrypt.hash(new_password, 12);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, rows[0].user_id]);
    await conn.query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?', [rows[0].id]);
    await conn.commit();
  } catch (err) { await conn.rollback(); throw err; } finally { conn.release(); }
  audit(rows[0].user_id, 'auth.reset_password', 'users', rows[0].user_id, null, req.ip);
  return ok(res, null, 'Password reset successful. Please log in.');
});

// One-time first admin setup (kept from the original project, adapted to users table).
const adminSetup = asyncHandler(async (req, res) => {
  const { full_name, email, password, setup_secret } = req.body || {};
  if (!isNonEmptyString(full_name, 120) || !isEmail(email) ||
      typeof password !== 'string' || password.length < 8 || !setup_secret) {
    return fail(res, 'Full name, valid email, password (min 8) and setup secret are required.');
  }
  if (!process.env.ADMIN_SETUP_SECRET || setup_secret !== process.env.ADMIN_SETUP_SECRET) {
    return fail(res, 'Invalid setup authorization.', 403);
  }
  const conn = await pool.getConnection();
  try {
    const [[lock]] = await conn.query("SELECT GET_LOCK('smartflex_admin_setup', 10) AS acquired");
    if (lock.acquired !== 1) return fail(res, 'Admin setup is temporarily unavailable.', 503);
    try {
      const [[count]] = await conn.query("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'");
      if (count.total > 0) return fail(res, 'Initial Admin setup has already been completed.', 403);
      const passwordHash = await bcrypt.hash(password, 12);
      const [result] = await conn.query(
        "INSERT INTO users (full_name, email, password_hash, role, is_active) VALUES (?,?,?,'admin',1)",
        [full_name.trim(), email.trim().toLowerCase(), passwordHash]
      );
      audit(result.insertId, 'auth.admin_setup', 'users', result.insertId, null, req.ip);
      return ok(res, { admin_id: result.insertId }, 'First Admin created successfully.', 201);
    } finally {
      await conn.query("SELECT RELEASE_LOCK('smartflex_admin_setup')");
    }
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return fail(res, 'This email is already registered.', 409);
    throw err;
  } finally { conn.release(); }
});

module.exports = { register, login, logout, forgotPassword, resetPassword, adminSetup };
