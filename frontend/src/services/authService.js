import apiClient from './apiClient';

export async function loginUser(credentials) {
  const { data } = await apiClient.post('/auth/login', credentials);
  return data.data;
}

export async function registerCustomer(payload) {
  const { data } = await apiClient.post('/auth/register/customer', payload);
  return data.data;
}

export async function registerFarmer(payload) {
  const { data } = await apiClient.post('/auth/register/farmer', payload);
  return data.data;
}

export async function logoutUser() {
  const { data } = await apiClient.post('/auth/logout');
  return data;
}

export async function fetchMyProfile() {
  const { data } = await apiClient.get('/auth/me');
  return data.data;
}

export async function updateMyProfile(payload) {
  const { data } = await apiClient.patch('/auth/me', payload);
  return data.data;
}
