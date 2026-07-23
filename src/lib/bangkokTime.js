// helper แปลง Date เป็นข้อความ/ส่วนประกอบตามเวลา Asia/Bangkok เสมอ
// ไม่ขึ้นกับ timezone ของเครื่อง browser ผู้ใช้ (ตามการตัดสินใจ: CSV เป็นเวลาไทย, แสดงผลเป็นไทยเสมอ)
export const BANGKOK_TZ = 'Asia/Bangkok';

// แยกปี/เดือน/วัน/ชั่วโมงของ Bangkok ออกจาก Date ด้วย Intl (แม่นยำกว่าคำนวณ offset เอง)
function bangkokParts(date) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: BANGKOK_TZ,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', hourCycle: 'h23',
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  return parts;
}

// 'YYYY-MM-DD' ตามวันที่ Bangkok — ใช้จัดกลุ่มวันสำหรับตาราง/heatmap
export function bangkokDayKey(date) {
  const p = bangkokParts(date);
  return `${p.year}-${p.month}-${p.day}`;
}

// ชั่วโมง 0-23 ตาม Bangkok — ใช้จัดกลุ่มชั่วโมงสำหรับ heatmap/hourly average
export function bangkokHour(date) {
  return Number(bangkokParts(date).hour);
}

// ตัวช่วย format ข้อความสำหรับ tooltip/axis — ห่อ timeZone ให้อัตโนมัติ
export function bangkokDateStr(date) {
  return date.toLocaleDateString('en-GB', { timeZone: BANGKOK_TZ });
}

export function bangkokShortDateStr(date) {
  return date.toLocaleDateString('en-GB', { timeZone: BANGKOK_TZ, day: '2-digit', month: 'short' });
}

export function bangkokTimeStr(date) {
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: BANGKOK_TZ });
}

export function bangkokDateTimeStr(date) {
  return date.toLocaleString('en-GB', { timeZone: BANGKOK_TZ });
}
