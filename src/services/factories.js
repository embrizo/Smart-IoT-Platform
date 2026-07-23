// CRUD service สำหรับ factories — list กรองด้วย customerId ถ้าส่งมา
import { apiClient } from './apiClient';

export const factoriesService = {
  list: (customerId) => {
    const qs = customerId ? `?customer_id=${encodeURIComponent(customerId)}` : '';
    return apiClient.get(`/factories${qs}`);
  },
  get: (id) => apiClient.get(`/factories/${id}`),
  create: (payload) => apiClient.post('/factories', payload),
  update: (id, payload) => apiClient.patch(`/factories/${id}`, payload),
  remove: (id) => apiClient.delete(`/factories/${id}`),
};
