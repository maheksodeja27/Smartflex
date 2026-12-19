const express = require('express');
const patient = require('../controllers/patientController');
const { authMiddleware, roleMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware, roleMiddleware('patient'));
router.get('/dashboard', patient.dashboard);
router.get('/assessments', patient.listAssessments);
router.get('/assessments/:id', patient.assessmentDetails);
router.get('/progress', patient.progress);
router.get('/recommendations', patient.recommendations);
router.post('/recommendations/:id/complete', patient.completeRecommendation);
router.put('/profile', patient.updateProfile);
router.post('/assistant', patient.assistant);

module.exports = router;
