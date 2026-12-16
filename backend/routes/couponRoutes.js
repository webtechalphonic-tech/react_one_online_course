const express = require('express');
const couponController = require('../controllers/couponController');
const { optionalStudent } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { couponValidateSchema } = require('../validators/schemas');

const router = express.Router();

router.get('/course/:courseId', optionalStudent, couponController.getCouponsForCourse);
router.post(
  '/validate',
  optionalStudent,
  validateBody(couponValidateSchema),
  couponController.validateCouponEndpoint
);

module.exports = router;
