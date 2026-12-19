// JWT creation. The token carries user id + role from the DATABASE.
// Frontend can display the role but can never change it: the signature
// (JWT_SECRET, backend only) would break.
const jwt = require('jsonwebtoken');

function generateToken(user) {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set in backend/.env');
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}
module.exports = generateToken;
