const express = require('express');
const physio = require('../controllers/physiotherapistController');
const { authMiddleware, roleMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware, roleMiddleware('physiotherapist'));
router.get('/dashboard', physio.dashboard);
router.get('/patients', physio.listPatients);
router.get('/patients/:id', physio.patientDetails);
router.get('/patients/:id/assessments', physio.patientAssessments);
router.post('/assessments/:id/notes', physio.addNote);
router.get('/assessments/:id/notes', physio.listNotes);
router.get('/assessments/:id/report', physio.assessmentReport);
router.put('/profile', physio.updateProfile);

router.post('/assistant', physio.assistant);
module.exports = router;
