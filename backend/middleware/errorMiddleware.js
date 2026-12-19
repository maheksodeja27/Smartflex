// Central error handling: one consistent JSON shape, no stack traces to clients.
const { fail } = require('../utils/helpers');

function notFound(req, res) {
  return fail(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

// eslint-disable-next-line no-unused-vars
function errorMiddleware(err, req, res, next) {
  console.error('API error:', err.message);
  if (err.code === 'ER_DUP_ENTRY') return fail(res, 'This record already exists (duplicate value).', 409);
  if (err.type === 'entity.parse.failed') return fail(res, 'Invalid JSON in request body.', 400);
  const status = err.status || 500;
  return fail(res, status === 500 ? 'Something went wrong on the server.' : err.message, status);
}

module.exports = { notFound, errorMiddleware };
