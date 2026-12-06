const AppError = require('../utils/AppError');
const orderRepo = require('../repositories/orderRepository');

async function placeOrder(payload) {
  const { orderId } = await orderRepo.placeOrderViaProcedure(payload);
  return orderRepo.findOrderById(orderId);
}

async function listOrders(filters) {
  return orderRepo.findOrders(filters);
}

async function getOrderById(orderId) {
  const order = await orderRepo.findOrderById(orderId);
  if (!order) {
    throw new AppError('Order not found', 404);
  }
  return order;
}

async function cancelOrder(orderId, { actorUserId, reason }) {
  await orderRepo.cancelOrderViaProcedure({ orderId, actorUserId, reason });
  return getOrderById(orderId);
}

async function updateDeliveryStatus(orderId, { status, actorUserId, notes }) {
  await orderRepo.updateDeliveryStatusViaProcedure({
    orderId,
    newStatus: status,
    actorUserId,
    notes,
  });
  return getOrderById(orderId);
}

module.exports = {
  placeOrder,
  listOrders,
  getOrderById,
  cancelOrder,
  updateDeliveryStatus,
};
