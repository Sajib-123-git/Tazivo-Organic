const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const orderService = require('../services/orderService');

const placeOrder = asyncHandler(async (req, res) => {
  const order = await orderService.placeOrder(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Order placed successfully', data: order });
});

const listOrders = asyncHandler(async (req, res) => {
  const orders = await orderService.listOrders({
    customerId: req.query.customerId,
    status: req.query.status,
  });
  sendSuccess(res, { data: orders });
});

const getOrderById = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderById(Number(req.params.id));
  sendSuccess(res, { data: order });
});

const cancelOrder = asyncHandler(async (req, res) => {
  const order = await orderService.cancelOrder(Number(req.params.id), req.body || {});
  sendSuccess(res, { message: 'Order cancelled and stock restored', data: order });
});

const updateDeliveryStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateDeliveryStatus(Number(req.params.id), req.body);
  sendSuccess(res, { message: 'Order delivery status updated', data: order });
});

module.exports = {
  placeOrder,
  listOrders,
  getOrderById,
  cancelOrder,
  updateDeliveryStatus,
};
