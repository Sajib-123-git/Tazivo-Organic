const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const paymentService = require('../services/paymentService');

const listPayments = asyncHandler(async (req, res) => {
  const payments = await paymentService.listPayments({ status: req.query.status });
  sendSuccess(res, { data: payments });
});

const getPaymentByOrderId = asyncHandler(async (req, res) => {
  const payment = await paymentService.getPaymentByOrderId(Number(req.params.orderId));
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
