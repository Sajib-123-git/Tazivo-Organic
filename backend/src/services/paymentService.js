const AppError = require('../utils/AppError');
const paymentRepo = require('../repositories/paymentRepository');

async function listPayments(filters) {
  return paymentRepo.findAllPayments(filters);
}

async function getPaymentByOrderId(orderId) {
  const payment = await paymentRepo.findPaymentByOrderId(orderId);
  if (!payment) {
    throw new AppError('Payment record not found for order', 404);
  }
  return payment;
}

async function updatePaymentStatus(orderId, payload) {
  const affected = await paymentRepo.updatePaymentStatus(orderId, payload);
  if (!affected) {
    throw new AppError('Payment record not found for order', 404);
  }
  return getPaymentByOrderId(orderId);
}

module.exports = {
  listPayments,
  getPaymentByOrderId,
  updatePaymentStatus,
};
