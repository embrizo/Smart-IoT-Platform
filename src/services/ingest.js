// service สำหรับอัปโหลด CSV เข้าเซนเซอร์ + ลบ batch ที่ import ผิดพลาด
import { apiClient } from './apiClient';

export const ingestService = {
  upload: (sensorId, file) => {
    const form = new FormData();
    form.append('file', file);
    return apiClient.postForm(`/sensors/${sensorId}/upload`, form);
  },
  deleteBatch: (batchId) => apiClient.delete(`/batches/${batchId}`),
};
