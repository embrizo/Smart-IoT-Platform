// CRUD service สำหรับ customers
import { apiClient } from './apiClient';

export const customersService = {
  // customer ไม่มี parent — list ตัวเลือกที่ 1 ถูกส่ง (แต่ไม่ใช้) เพื่อให้ interface เหมือน service อื่น
  list: (_parentId) => apiClient.get('/customers'),
  get: (id) => apiClient.get(`/customers/${id}`),
  create: (payload) => apiClient.post('/customers', payload),
  update: (id, payload) => apiClient.patch(`/customers/${id}`, payload),
  remove: (id) => apiClient.delete(`/customers/${id}`),
};
