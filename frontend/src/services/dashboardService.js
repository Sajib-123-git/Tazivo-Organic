import apiClient from './apiClient';

// Farmer APIs
export async function fetchFarmerDashboard() {
  const { data } = await apiClient.get('/farmers/me/dashboard');
  return data.data;
}

export async function fetchFarmerSalesHistory() {
  const { data } = await apiClient.get('/farmers/me/sales');
  return data.data;
}

export async function updateFarmerProfile(farmerId, payload) {
  const { data } = await apiClient.patch(`/farmers/${farmerId}`, payload);
  return data.data;
}

export async function fetchManagedProducts(params = {}) {
  const { data } = await apiClient.get('/products', {
    params: { includeUnapproved: true, limit: 100, ...params },
  });
  return data.data;
}

export async function uploadProductImage(file) {
  const formData = new FormData();
  formData.append('image', file);
  const { data } = await apiClient.post('/products/upload-image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
}

export async function createProduct(payload) {
  const { data } = await apiClient.post('/products', payload);
  return data.data;
}

export async function updateProduct(productId, payload) {
  const { data } = await apiClient.patch(`/products/${productId}`, payload);
  return data.data;
}

export async function deleteProduct(productId) {
  const { data } = await apiClient.delete(`/products/${productId}`);
  return data;
}

// Inventory APIs (Farmer & Admin)
export async function fetchInventoryHealth(params = {}) {
  const { data } = await apiClient.get('/inventory', { params });
  return data.data;
}

export async function restockInventory(productId, payload) {
  const { data } = await apiClient.post(`/inventory/${productId}/restock`, payload);
  return data.data;
}

export async function fetchStockLogs(params = {}) {
  const { data } = await apiClient.get('/inventory/logs', { params });
  return data.data;
}

// Orders & Delivery Status
export async function updateOrderStatus(orderId, payload) {
  const { data } = await apiClient.patch(`/orders/${orderId}/status`, payload);
  return data.data;
}

// Admin APIs
export async function fetchAdminDashboard() {
  const { data } = await apiClient.get('/admin/dashboard');
  return data.data;
}

export async function fetchAdminPendingApprovals() {
  const { data } = await apiClient.get('/admin/approvals/pending');
  return data.data;
}

export async function fetchAllUsers(params = {}) {
  const { data } = await apiClient.get('/users', { params });
  return data.data;
}

export async function updateUserStatus(userId, status) {
  const { data } = await apiClient.patch(`/admin/users/${userId}/status`, { status });
  return data.data;
}

export async function fetchAllFarmers(params = {}) {
  const { data } = await apiClient.get('/farmers', { params });
  return data.data;
}

export async function decideFarmerApproval(farmerId, status) {
  const { data } = await apiClient.patch(`/admin/farmers/${farmerId}/approval`, { status });
  return data.data;
}

export async function decideProductApproval(productId, payload) {
  const { data } = await apiClient.patch(`/admin/products/${productId}/approval`, payload);
  return data.data;
}

export async function fetchAllCategories() {
  const { data } = await apiClient.get('/categories', { params: { includeInactive: true } });
  return data.data;
}

export async function createCategory(payload) {
  const { data } = await apiClient.post('/categories', payload);
  return data.data;
}

export async function updateCategory(categoryId, payload) {
  const { data } = await apiClient.patch(`/categories/${categoryId}`, payload);
  return data.data;
}

export async function fetchAllPayments(params = {}) {
  const { data } = await apiClient.get('/payments', { params });
  return data.data;
}

export async function updatePaymentStatus(orderId, payload) {
  const { data } = await apiClient.patch(`/payments/order/${orderId}/status`, payload);
  return data.data;
}

export async function fetchAdminDeliveries(params = {}) {
  const { data } = await apiClient.get('/admin/deliveries', { params });
  return data.data;
}

export async function updateAdminDelivery(orderId, payload) {
  const { data } = await apiClient.patch(`/admin/deliveries/${orderId}`, payload);
  return data.data;
}

// Complaints APIs (Customer/Farmer submit, Admin manage)
export async function fetchComplaints(params = {}) {
  const { data } = await apiClient.get('/complaints', { params });
  return data.data;
}

export async function createComplaint(payload) {
  const { data } = await apiClient.post('/complaints', payload);
  return data.data;
}

export async function updateComplaintStatus(complaintId, payload) {
  const { data } = await apiClient.patch(`/complaints/${complaintId}`, payload);
  return data.data;
}

export async function fetchAdminAnalytics(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
  const { data } = await apiClient.get('/admin/analytics', { params: cleanParams });
  return data.data;
}

export async function fetchAdminAuditHistory(params = {}) {
  const { data } = await apiClient.get('/admin/audit-history', { params });
  return data.data;
}
