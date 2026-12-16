const express = require('express');
const paymentOrderController = require('../controllers/paymentOrderController');
const { protectStudent } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { createPaymentOrderSchema } = require('../validators/schemas');

const router = express.Router();

router.use(protectStudent);
router.post(
  '/create-order',
  validateBody(createPaymentOrderSchema),
  paymentOrderController.createPaymentOrder
);
router.post('/verify', paymentOrderController.verifyPaymentAndEnroll);

module.exports = router;
