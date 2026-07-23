// ตัวกลางเรียก REST API ของ FastAPI backend
// base URL อ่านจาก VITE_API_BASE_URL (ตั้งใน .env.development) — fallback 8000 กันลืมตั้ง

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

// callback สำหรับ toast — ตั้งจาก ToastProvider ตอน mount
let _errorHandler = null;
export function setErrorHandler(fn) { _errorHandler = fn; }

// ทำ error เป็น object เดียวกันตลอด — มี status, message, body ให้ frontend จัดการง่าย
class ApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

async function request(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  // GET/DELETE ไม่ควรมี body — ตัดออกกันบางเซิร์ฟเวอร์งอแง
  if (body !== undefined && method !== 'GET' && method !== 'DELETE') {
    opts.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, opts);
  } catch (netErr) {
    // fetch โยน error ก็ต่อเมื่อเชื่อมต่อไม่ได้จริง ๆ (backend ล่ม/CORS block)
    const err = new ApiError(`Network error: ${netErr.message}`, 0, null);
    if (_errorHandler) _errorHandler(err);
    throw err;
  }

  if (!res.ok) {
    // พยายามอ่านเป็น JSON ก่อน (FastAPI ส่ง {detail: ...}) ถ้าไม่ได้ค่อยตกไปเป็น text
    let errBody = null;
    try { errBody = await res.json(); } catch { errBody = await res.text().catch(() => null); }
    const detail = errBody?.detail ?? errBody ?? res.statusText;
    const msg = typeof detail === 'string' ? detail : JSON.stringify(detail);
    const err = new ApiError(msg, res.status, errBody);
    if (_errorHandler) _errorHandler(err);
    throw err;
  }

  // 204 No Content (เช่น DELETE) — ไม่มี body ให้ parse
  if (res.status === 204) return null;
  return res.json();
}

// สำหรับ multipart/form-data (อัปโหลดไฟล์) — ห้ามตั้ง Content-Type เอง ให้ browser ใส่ boundary ให้
async function requestForm(method, path, formData) {
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, { method, body: formData });
  } catch (netErr) {
    const err = new ApiError(`Network error: ${netErr.message}`, 0, null);
    if (_errorHandler) _errorHandler(err);
    throw err;
  }
  if (!res.ok) {
    let errBody = null;
    try { errBody = await res.json(); } catch { errBody = await res.text().catch(() => null); }
    const detail = errBody?.detail ?? errBody ?? res.statusText;
    const msg = typeof detail === 'string' ? detail : JSON.stringify(detail);
    const err = new ApiError(msg, res.status, errBody);
    if (_errorHandler) _errorHandler(err);
    throw err;
  }
  if (res.status === 204) return null;
  return res.json();
}

export const apiClient = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
  postForm: (path, formData) => requestForm('POST', path, formData),
};

export { ApiError };
