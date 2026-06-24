import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5001/api',
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('rsmml_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const authApi = {
  login: (email, password) => api.post('/auth/login', { email, password })
};

export const contractsApi = {
  list: () => api.get('/contracts'),
  create: (data) => api.post('/contracts', data),
  update: (id, data) => api.put(`/contracts/${id}`, data),
  uploadDoc: (formData) => api.post('/contracts/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
};

export const vendorsApi = {
  list: () => api.get('/vendors'),
  searchParticipants: (q) => api.get('/vendors/search/participants', { params: { q } }),
  create: (data) => api.post('/vendors', data),
  update: (id, data) => api.put(`/vendors/${id}`, data)
};

export const monitoringApi = {
  contracts: () => api.get('/monitoring/contracts'),
  start: (contractId) => api.post(`/monitoring/start/${contractId}`),
  createProgress: (data) => api.post('/monitoring/monthly-progress', data)
};

export default api;
