const express = require('express');
const user = require('../controllers/userController');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);
router.get('/me', user.getMe);
router.put('/me', user.updateMe);
router.put('/me/password', user.changePassword);

module.exports = router;
