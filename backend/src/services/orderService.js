const AppError = require('../utils/AppError');
const orderRepo = require('../repositories/orderRepository');

const IDEMPOTENCY_TTL_MS = 15 * 60 * 1000;
const idempotencyCache = new Map(); // `${customerId}:${key}` -> { orderId, expiresAt }
const inFlightCustomers = new Set();

function pruneIdempotencyCache() {
  const now = Date.now();
  for (const [cacheKey, entry] of idempotencyCache.entries()) {
    if (entry.expiresAt <= now) {
      idempotencyCache.delete(cacheKey);
    }
  }
}

async function placeOrder(payload, idempotencyKey = null) {
  const customerId = payload.customerId;
  pruneIdempotencyCache();

  const cacheKey = idempotencyKey ? `${customerId}:${idempotencyKey}` : null;
  if (cacheKey && idempotencyCache.has(cacheKey)) {
    const existingOrder = await orderRepo.findOrderById(idempotencyCache.get(cacheKey).orderId);
    if (existingOrder) {
      return { order: existingOrder, duplicatePrevented: true };
    }
  }

  if (inFlightCustomers.has(customerId)) {
    throw new AppError('Order submission is already in progress. Please wait.', 409);
  }

  inFlightCustomers.add(customerId);
  try {
    const { orderId } = await orderRepo.placeOrderViaProcedure(payload);
    if (cacheKey) {
      idempotencyCache.set(cacheKey, {
        orderId,
        expiresAt: Date.now() + IDEMPOTENCY_TTL_MS,
      });
    }
    const order = await orderRepo.findOrderById(orderId);
    return { order, duplicatePrevented: false };
  } finally {
    inFlightCustomers.delete(customerId);
  }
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
