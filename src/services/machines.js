// CRUD service สำหรับ machines — list กรองด้วย lineId
import { apiClient } from './apiClient';

export const machinesService = {
  list: (lineId) => {
    const qs = lineId ? `?line_id=${encodeURIComponent(lineId)}` : '';
    return apiClient.get(`/machines${qs}`);
  },
  get: (id) => apiClient.get(`/machines/${id}`),
  create: (payload) => apiClient.post('/machines', payload),
  update: (id, payload) => apiClient.patch(`/machines/${id}`, payload),
  remove: (id) => apiClient.delete(`/machines/${id}`),
};
