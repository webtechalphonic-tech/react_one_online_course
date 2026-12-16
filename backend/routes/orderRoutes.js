const express = require('express');
const paymentOrderController = require('../controllers/paymentOrderController');
const { protectStudent } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const { createPaymentOrderSchema } = require('../validators/schemas');

const router = express.Router();

router.use(protectStudent);
router.post(
  '/create',
  validateBody(createPaymentOrderSchema),
  paymentOrderController.createPaymentOrder
);
router.get('/my-orders', paymentOrderController.getMyOrders);
router.get('/:id', paymentOrderController.getOrderById);

module.exports = router;
