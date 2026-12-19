const express = require('express');
const { rateLimit } = require('express-rate-limit');
const device = require('../controllers/deviceController');
const deviceAuth = require('../middleware/deviceAuthMiddleware');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();
// Readings can arrive several times per second; allow generous but bounded rate.
const deviceLimiter = rateLimit({ windowMs: 60 * 1000, max: 1200, standardHeaders: true, legacyHeaders: false });

router.post('/readings', deviceLimiter, deviceAuth, device.receiveReadings);
router.post('/heartbeat', deviceLimiter, deviceAuth, device.heartbeat);
router.get('/status/:id', authMiddleware, device.deviceStatus);

module.exports = router;
