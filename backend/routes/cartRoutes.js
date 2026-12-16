const express = require('express');
const cartController = require('../controllers/cartController');
const { protectStudent } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protectStudent);
router.get('/', cartController.getMyCart);
router.post('/add', cartController.addCourseToCart);
router.post('/sync', cartController.syncGuestCart);
router.delete('/clear', cartController.clearMyCart);
router.delete('/remove/:courseId', cartController.removeCourseFromCart);

module.exports = router;
