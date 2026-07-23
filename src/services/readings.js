// service สำหรับดึง readings + สถิติของเซนเซอร์
import { apiClient } from './apiClient';

// รับ range = { from, to, limit } — ค่าเวลาเป็น ISO string หรือ Date
function toIsoIfDate(v) {
  return v instanceof Date ? v.toISOString() : v;
}

function buildQuery({ from, to, limit } = {}) {
  const params = new URLSearchParams();
  if (from) params.set('from', toIsoIfDate(from));
  if (to) params.set('to', toIsoIfDate(to));
  if (limit) params.set('limit', String(limit));
  const s = params.toString();
  return s ? `?${s}` : '';
}

export const readingsService = {
  list: (sensorId, range) => apiClient.get(`/sensors/${sensorId}/readings${buildQuery(range)}`),
  stats: (sensorId, range) => apiClient.get(`/sensors/${sensorId}/stats${buildQuery(range)}`),
};
