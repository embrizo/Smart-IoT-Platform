// service สำหรับถาม AI assistant — ส่งคำถาม + scope ปัจจุบัน (ID ที่ user กำลังดูอยู่)
import { apiClient } from './apiClient';

export const assistantService = {
  ask: (question, scope) => apiClient.post('/assistant', { question, scope }),
};
