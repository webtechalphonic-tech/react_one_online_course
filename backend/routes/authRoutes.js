const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { protectStudent } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { registerSchema, loginSchema } = require('../validators/schemas');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { success: false, message: 'Too many authentication attempts. Try again shortly.' },
});

router.post('/register', authLimiter, validateBody(registerSchema), authController.registerStudent);
router.post('/login', authLimiter, validateBody(loginSchema), authController.loginStudent);
router.post('/logout', authController.logoutStudent);
router.get('/me', protectStudent, authController.getCurrentStudent);
router.post('/forgot-password', authLimiter, authController.requestPasswordReset);
router.post('/reset-password/:token', authLimiter, authController.confirmPasswordReset);

module.exports = router;
