const express = require('express');
const paymentController = require('../controllers/paymentController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', authorizeRoles('ADMIN'), paymentController.listPayments);
router.get('/order/:orderId', validatePositiveIntParam('orderId'), paymentController.getPaymentByOrderId);

router.patch(
  '/order/:orderId/status',
  authorizeRoles('ADMIN'),
  validatePositiveIntParam('orderId'),
  validateRequest([
    { field: 'paymentStatus', required: true, enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'] },
    { field: 'transactionRef', required: false, type: 'string' },
  ]),
  paymentController.updatePaymentStatus
);

module.exports = router;
