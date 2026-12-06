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
