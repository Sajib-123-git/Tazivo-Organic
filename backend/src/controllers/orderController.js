const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const orderService = require('../services/orderService');

const placeOrder = asyncHandler(async (req, res) => {
  const idempotencyKey =
    req.get('X-Idempotency-Key') || req.body.idempotencyKey || null;

  const { order, duplicatePrevented } = await orderService.placeOrder(
    {
      ...req.body,
      customerId: req.user.userId,
    },
    idempotencyKey
  );

  sendSuccess(res, {
    statusCode: duplicatePrevented ? 200 : 201,
    message: duplicatePrevented
      ? 'Duplicate order submission prevented; returning existing order'
      : 'Order placed successfully',
    data: order,
  });
});

const listOrders = asyncHandler(async (req, res) => {
  let customerId = req.query.customerId;
  let farmerId;

  if (req.user.role === 'CUSTOMER') {
    customerId = req.user.userId;
  } else if (req.user.role === 'FARMER') {
    customerId = undefined;
    farmerId = req.user.farmerId;
  }

  const orders = await orderService.listOrders({
    customerId,
    farmerId,
    status: req.query.status,
  });
  sendSuccess(res, { data: orders });
});

const getOrderById = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderById(Number(req.params.id));

  if (req.user.role === 'CUSTOMER' && order.CUSTOMER_ID !== req.user.userId) {
    throw new AppError('Forbidden: cannot view another customer order', 403);
  }
  if (
    req.user.role === 'FARMER' &&
    !order.items.some((item) => item.FARMER_ID === req.user.farmerId)
  ) {
    throw new AppError('Forbidden: order does not contain your farm products', 403);
  }

  sendSuccess(res, { data: order });
});

const cancelOrder = asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  const existing = await orderService.getOrderById(orderId);

  if (req.user.role === 'CUSTOMER' && existing.CUSTOMER_ID !== req.user.userId) {
    throw new AppError('Forbidden: cannot cancel another customer order', 403);
  }

  const order = await orderService.cancelOrder(orderId, {
    actorUserId: req.user.userId,
    reason: req.body?.reason,
  });
  sendSuccess(res, { message: 'Order cancelled and stock restored', data: order });
});

const updateDeliveryStatus = asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  const existing = await orderService.getOrderById(orderId);

  if (req.user.role === 'FARMER') {
    const ownsItem = existing.items.some((item) => item.FARMER_ID === req.user.farmerId);
    if (!ownsItem) {
      throw new AppError('Forbidden: order does not contain your farm products', 403);
    }
    if (!['CONFIRMED', 'PACKED'].includes(req.body.status.toUpperCase())) {
      throw new AppError('Farmers may only mark orders CONFIRMED or PACKED', 403);
    }
  }

  const order = await orderService.updateDeliveryStatus(orderId, {
    status: req.body.status,
    actorUserId: req.user.userId,
    notes: req.body.notes,
  });
  sendSuccess(res, { message: 'Order delivery status updated', data: order });
});

module.exports = {
  placeOrder,
  listOrders,
  getOrderById,
  cancelOrder,
  updateDeliveryStatus,
};
