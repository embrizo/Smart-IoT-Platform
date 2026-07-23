// CRUD service สำหรับ production lines — list กรองด้วย factoryId
import { apiClient } from './apiClient';

export const linesService = {
  list: (factoryId) => {
    const qs = factoryId ? `?factory_id=${encodeURIComponent(factoryId)}` : '';
    return apiClient.get(`/lines${qs}`);
  },
  get: (id) => apiClient.get(`/lines/${id}`),
  create: (payload) => apiClient.post('/lines', payload),
  update: (id, payload) => apiClient.patch(`/lines/${id}`, payload),
  remove: (id) => apiClient.delete(`/lines/${id}`),
};
