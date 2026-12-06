const express = require('express');
const orderController = require('../controllers/orderController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', orderController.listOrders);
router.get('/:id', validatePositiveIntParam('id'), orderController.getOrderById);

router.post(
  '/',
  authorizeRoles('CUSTOMER'),
  validateRequest([
    { field: 'addressId', required: true, type: 'integer', min: 1 },
    { field: 'paymentMethod', required: true, enum: ['COD', 'ONLINE_SANDBOX'] },
    { field: 'deliveryFee', required: false, type: 'number', min: 0 },
    { field: 'notes', required: false, type: 'string' },
  ]),
  orderController.placeOrder
);

router.post(
  '/:id/cancel',
  authorizeRoles('CUSTOMER', 'ADMIN'),
  validatePositiveIntParam('id'),
  validateRequest([{ field: 'reason', required: false, type: 'string' }]),
  orderController.cancelOrder
);

router.patch(
  '/:id/status',
  authorizeRoles('ADMIN', 'FARMER'),
  validatePositiveIntParam('id'),
  validateRequest([
    { field: 'status', required: true, enum: ['CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED'] },
    { field: 'notes', required: false, type: 'string' },
  ]),
  orderController.updateDeliveryStatus
);

module.exports = router;
