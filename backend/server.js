// SmartFlex backend entry point.
// React frontend <-> this Express API <-> MySQL
// ESP32/simulator -> this API -> MySQL
// This API <-> Python FastAPI AI service
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
const { checkDatabase } = require('./config/db');
const { notFound, errorMiddleware } = require('./middleware/errorMiddleware');
const { ok } = require('./utils/helpers');

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));

app.get('/', (req, res) => ok(res, { service: 'SmartFlex Backend', docs: '/api/docs' }, 'SmartFlex Backend is running!'));
app.get('/api/health', async (req, res) => {
  let database = false;
  try { database = await checkDatabase(); } catch { database = false; }
  return ok(res, { backend: 'running', database: database ? 'connected' : 'disconnected' });
});
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api/docs.json', (req, res) => res.json(swaggerSpec));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/patients', require('./routes/patientRoutes'));
app.use('/api/physiotherapists', require('./routes/physiotherapistRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/device', require('./routes/deviceRoutes'));
app.use('/api/assessments', require('./routes/assessmentRoutes'));

app.use(notFound);
app.use(errorMiddleware);

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`SmartFlex backend running at http://localhost:${PORT} (docs: /api/docs)`));
}
module.exports = app;
