const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const paymentService = require('../services/paymentService');
const orderService = require('../services/orderService');

const listPayments = asyncHandler(async (req, res) => {
  const payments = await paymentService.listPayments({ status: req.query.status });
  sendSuccess(res, { data: payments });
});

const getPaymentByOrderId = asyncHandler(async (req, res) => {
  const orderId = Number(req.params.orderId);
  if (req.user.role !== 'ADMIN') {
    const order = await orderService.getOrderById(orderId);
    if (order.CUSTOMER_ID !== req.user.userId) {
      throw new AppError('Forbidden: cannot view payment for another customer order', 403);
    }
  }
  const payment = await paymentService.getPaymentByOrderId(orderId);
  sendSuccess(res, { data: payment });
});

const updatePaymentStatus = asyncHandler(async (req, res) => {
  const payment = await paymentService.updatePaymentStatus(Number(req.params.orderId), req.body);
  sendSuccess(res, { message: 'Payment status updated', data: payment });
});

module.exports = {
  listPayments,
  getPaymentByOrderId,
  updatePaymentStatus,
};
