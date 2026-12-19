const express = require('express');
const admin = require('../controllers/adminController');
const { authMiddleware, roleMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware, roleMiddleware('admin'));
router.get('/dashboard', admin.dashboard);
router.get('/users', admin.listUsers);
router.put('/users/:id/status', admin.updateUserStatus);
router.put('/users/:id/role', admin.updateUserRole);
router.post('/assignments', admin.createAssignment);
router.put('/assignments/:id/end', admin.endAssignment);
router.get('/devices', admin.listDevices);
router.post('/devices', admin.createDevice);
router.put('/devices/:id', admin.updateDevice);
router.delete('/devices/:id', admin.revokeDevice);
router.get('/exercises', admin.listExercises);
router.post('/exercises', admin.createExercise);
router.put('/exercises/:id/review', admin.reviewExercise);
router.get('/system-status', admin.systemStatus);

router.post('/assistant', admin.assistant);
module.exports = router;
