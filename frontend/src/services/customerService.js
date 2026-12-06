import apiClient from './apiClient';

export async function fetchUserAddresses(userId) {
  const { data } = await apiClient.get(`/users/${userId}/addresses`);
  return data.data;
}

export async function addUserAddress(userId, payload) {
  const { data } = await apiClient.post(`/users/${userId}/addresses`, payload);
  return data.data;
}

export async function fetchOrders() {
  const { data } = await apiClient.get('/orders');
  return data.data;
}

export async function fetchOrderById(orderId) {
  const { data } = await apiClient.get(`/orders/${orderId}`);
  return data.data;
}

export async function placeOrder(payload, idempotencyKey) {
  const headers = idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {};
  const { data } = await apiClient.post('/orders', payload, { headers });
  return data.data;
}

export async function cancelOrder(orderId, reason) {
  const { data } = await apiClient.post(`/orders/${orderId}/cancel`, { reason });
  return data.data;
}

export async function submitProductReview(payload) {
  const { data } = await apiClient.post('/reviews', payload);
  return data.data;
}
