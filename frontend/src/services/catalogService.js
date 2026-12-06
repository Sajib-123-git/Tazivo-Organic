import apiClient from './apiClient';

export async function fetchProducts(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
  const { data } = await apiClient.get('/products', { params: cleanParams });
  return data.data;
}

export async function fetchProductById(productId) {
  const { data } = await apiClient.get(`/products/${productId}`);
  return data.data;
}

export async function fetchCategories() {
  const { data } = await apiClient.get('/categories');
  return data.data;
}

export async function fetchProductReviews(productId) {
  const { data } = await apiClient.get(`/reviews/product/${productId}`);
  return data.data;
}

export async function fetchApprovedFarmers() {
  const { data } = await apiClient.get('/farmers', {
    params: { verificationStatus: 'APPROVED' },
  });
  return data.data;
}
