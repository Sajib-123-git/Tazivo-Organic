import apiClient from './apiClient';

export async function fetchCart(userId) {
  const { data } = await apiClient.get(`/cart/${userId}`);
  return data.data;
}

export async function addCartItem(userId, { productId, quantity }) {
  const { data } = await apiClient.post(`/cart/${userId}/items`, { productId, quantity });
  return data.data;
}

export async function updateCartItemQty(userId, productId, quantity) {
  const { data } = await apiClient.put(`/cart/${userId}/items/${productId}`, { quantity });
  return data.data;
}

export async function removeCartItem(userId, productId) {
  const { data } = await apiClient.delete(`/cart/${userId}/items/${productId}`);
  return data.data;
}

export async function clearCart(userId) {
  const { data } = await apiClient.delete(`/cart/${userId}`);
  return data.data;
}
