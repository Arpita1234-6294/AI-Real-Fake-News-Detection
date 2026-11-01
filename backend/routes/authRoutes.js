const express = require('express');
const { registerUser, loginUser, getUserProfile } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * Public Authentication Routes
 */
router.post('/register', registerUser);
router.post('/login', loginUser);

/**
 * Protected User Profile Route
 */
router.get('/profile', protect, getUserProfile);

module.exports = router;
