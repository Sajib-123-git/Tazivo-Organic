const express = require('express');
const paymentController = require('../controllers/paymentController');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', paymentController.listPayments);
router.get('/order/:orderId', validatePositiveIntParam('orderId'), paymentController.getPaymentByOrderId);

router.patch(
  '/order/:orderId/status',
  validatePositiveIntParam('orderId'),
  validateRequest([
    { field: 'paymentStatus', required: true, enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'] },
    { field: 'transactionRef', required: false, type: 'string' },
  ]),
  paymentController.updatePaymentStatus
);

module.exports = router;
