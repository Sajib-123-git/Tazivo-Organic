const express = require('express');
const orderController = require('../controllers/orderController');
const { validateRequest, validatePositiveIntParam } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', orderController.listOrders);
router.get('/:id', validatePositiveIntParam('id'), orderController.getOrderById);

router.post(
  '/',
  validateRequest([
    { field: 'customerId', required: true, type: 'integer', min: 1 },
    { field: 'addressId', required: true, type: 'integer', min: 1 },
    { field: 'paymentMethod', required: true, enum: ['COD', 'ONLINE_SANDBOX'] },
    { field: 'deliveryFee', required: false, type: 'number', min: 0 },
    { field: 'notes', required: false, type: 'string' },
  ]),
  orderController.placeOrder
);

router.post(
  '/:id/cancel',
  validatePositiveIntParam('id'),
  validateRequest([
    { field: 'actorUserId', required: false, type: 'integer', min: 1 },
    { field: 'reason', required: false, type: 'string' },
  ]),
  orderController.cancelOrder
);

router.patch(
  '/:id/status',
  validatePositiveIntParam('id'),
  validateRequest([
    { field: 'status', required: true, enum: ['CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED'] },
    { field: 'actorUserId', required: false, type: 'integer', min: 1 },
    { field: 'notes', required: false, type: 'string' },
  ]),
  orderController.updateDeliveryStatus
);

module.exports = router;
