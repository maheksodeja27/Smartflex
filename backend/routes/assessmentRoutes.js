const express = require('express');
const assessment = require('../controllers/assessmentController');
const { authMiddleware, roleMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);
router.post('/', roleMiddleware('patient'), assessment.createAssessment);
router.put('/:id/complete', assessment.completeAssessment);
router.put('/:id/cancel', assessment.cancelAssessment);
router.get('/:id/readings', assessment.getReadings);
router.get('/:id/stream', assessment.streamReadings);
router.post('/:id/analyze', assessment.analyzeAssessmentHandler);
router.post('/:id/simulated-reading', roleMiddleware('patient'), assessment.simulatedReading);
router.get('/:id/report', assessment.assessmentReport);

module.exports = router;
