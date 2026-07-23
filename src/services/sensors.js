// CRUD service สำหรับ sensors — list กรองด้วย machineId
import { apiClient } from './apiClient';

export const sensorsService = {
  list: (machineId) => {
    const qs = machineId ? `?machine_id=${encodeURIComponent(machineId)}` : '';
    return apiClient.get(`/sensors${qs}`);
  },
  get: (id) => apiClient.get(`/sensors/${id}`),
  create: (payload) => apiClient.post('/sensors', payload),
  update: (id, payload) => apiClient.patch(`/sensors/${id}`, payload),
  remove: (id) => apiClient.delete(`/sensors/${id}`),
};
