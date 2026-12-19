// OpenAPI (Swagger) documentation served at /api/docs
const paths = {};
function add(path, method, summary, secured = true) {
  paths[path] = paths[path] || {};
  paths[path][method] = {
    summary,
    ...(secured ? { security: [{ bearerAuth: [] }] } : {}),
    responses: { 200: { description: 'Success: { success, message, data }' },
                 400: { description: 'Validation error' },
                 401: { description: 'Login required / invalid credentials' },
                 403: { description: 'Forbidden for this role/account' },
                 404: { description: 'Not found' } },
  };
}
// Auth
add('/api/auth/register', 'post', 'Register patient (active) or physiotherapist (pending approval)', false);
add('/api/auth/login', 'post', 'Login, returns JWT + user with role from database', false);
add('/api/auth/logout', 'post', 'Logout (client discards token)');
add('/api/auth/forgot-password', 'post', 'Create password reset token', false);
add('/api/auth/reset-password', 'post', 'Reset password with token', false);
add('/api/auth/admin-setup', 'post', 'One-time first admin creation with setup secret', false);
add('/api/users/me', 'get', 'Current user + profile');
add('/api/users/me', 'put', 'Update own name');
add('/api/users/me/password', 'put', 'Change own password');
// Patient
add('/api/patients/dashboard', 'get', 'Patient dashboard summary');
add('/api/patients/assessments', 'get', 'Own assessment history');
add('/api/patients/assessments/{id}', 'get', 'Own assessment details + readings + AI + recommendations');
add('/api/patients/progress', 'get', 'Progress series, filters: joint, from, to');
add('/api/patients/recommendations', 'get', 'Own approved exercise recommendations');
add('/api/patients/recommendations/{id}/complete', 'post', 'Mark exercise completed');
add('/api/patients/profile', 'put', 'Update patient profile');
add('/api/patients/assistant', 'post', 'Safe assistant over own records');
// Physiotherapist
add('/api/physiotherapists/dashboard', 'get', 'Physio dashboard: assigned patients, pending reviews');
add('/api/physiotherapists/patients', 'get', 'Assigned patients only (search supported)');
add('/api/physiotherapists/patients/{id}', 'get', 'Assigned patient details');
add('/api/physiotherapists/patients/{id}/assessments', 'get', 'Assigned patient assessments');
add('/api/physiotherapists/assessments/{id}/notes', 'post', 'Add professional observation');
add('/api/physiotherapists/assessments/{id}/notes', 'get', 'List observations');
add('/api/physiotherapists/assessments/{id}/report', 'get', 'Download PDF report');
add('/api/physiotherapists/profile', 'put', 'Update physio profile');
// Admin
add('/api/admin/dashboard', 'get', 'Platform counts + recent activity');
add('/api/admin/users', 'get', 'List/search users, filters: role, status');
add('/api/admin/users/{id}/status', 'put', 'Activate/deactivate (approve physio)');
add('/api/admin/users/{id}/role', 'put', 'Change user role');
add('/api/admin/assignments', 'post', 'Assign patient to physiotherapist');
add('/api/admin/assignments/{id}/end', 'put', 'End assignment');
add('/api/admin/devices', 'get', 'List devices');
add('/api/admin/devices', 'post', 'Register device, returns one-time secret');
add('/api/admin/devices/{id}', 'put', 'Update device / rotate secret');
add('/api/admin/devices/{id}', 'delete', 'Revoke device credentials');
add('/api/admin/exercises', 'get', 'List exercise library');
add('/api/admin/exercises', 'post', 'Add exercise (pending review)');
add('/api/admin/exercises/{id}/review', 'put', 'Approve/reject exercise');
add('/api/admin/system-status', 'get', 'Backend, database, AI, device status');
// Device + assessments
add('/api/device/readings', 'post', 'ESP32/simulator sends readings (X-Device-Id + X-Device-Secret headers)', false);
add('/api/device/heartbeat', 'post', 'Device heartbeat (device headers)', false);
add('/api/device/status/{id}', 'get', 'Device status');
add('/api/assessments', 'post', 'Patient starts assessment');
add('/api/assessments/{id}/complete', 'put', 'Complete + calculate min/max/avg/ROM');
add('/api/assessments/{id}/cancel', 'put', 'Cancel in-progress assessment');
add('/api/assessments/{id}/readings', 'get', 'Stored readings');
add('/api/assessments/{id}/stream', 'get', 'Live readings stream (Server-Sent Events)');
add('/api/assessments/{id}/analyze', 'post', 'AI classification + recommendations');
add('/api/assessments/{id}/report', 'get', 'Download PDF report');

module.exports = {
  openapi: '3.0.0',
  info: {
    title: 'SmartFlex API',
    version: '1.0.0',
    description: 'Wearable joint flexibility assessment API. Roles come from the database via JWT. ' +
      'AI output is an assessment classification, not a medical diagnosis.',
  },
  servers: [{ url: 'http://localhost:5000' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
  },
  paths,
};
