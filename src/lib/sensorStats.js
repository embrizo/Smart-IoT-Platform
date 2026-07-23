// ฟังก์ชันบริสุทธิ์คำนวณสถิติจาก rows ของเซนเซอร์
// เอา logic มาจาก DataContext.jsx (บรรทัด 85–118) เพื่อให้ Phase 4 นำกลับมาใช้กับข้อมูลจาก API
// รูปร่าง output ต้องเหมือนของเดิมทุกฟิลด์ เพื่อให้หน้าดังบอร์ดใช้ต่อได้โดยไม่แก้

// row ที่คาดหวัง:
//   { timestamp: Date, ts: number(millis), temp: number, high: number, low: number, status: string, ... }

export function computeSensorStats(rows) {
  // ไม่มีข้อมูล — คืน null เหมือน DataContext เดิม
  if (!rows?.length) return null;

  const temps = rows.map((r) => r.temp);
  const alertRows = rows.filter((r) => r.status !== 'NORMAL');
  const highRows = rows.filter((r) => r.status === 'HIGH');
  const lowRows = rows.filter((r) => r.status === 'LOW');

  const avg = temps.reduce((a, b) => a + b, 0) / temps.length;
  const max = Math.max(...temps);
  const min = Math.min(...temps);
  // variance / stddev — สูตรเหมือนเดิม (population, ไม่ใช่ sample)
  const variance = temps.reduce((a, b) => a + (b - avg) ** 2, 0) / temps.length;
  const stdDev = Math.sqrt(variance);

  const maxRow = rows[temps.indexOf(max)];
  const minRow = rows[temps.indexOf(min)];
  const last = rows[rows.length - 1];
  const first = rows[0];

  return {
    count: rows.length,
    avg: +avg.toFixed(2),
    max: +max.toFixed(2),
    min: +min.toFixed(2),
    stdDev: +stdDev.toFixed(2),
    alertCount: alertRows.length,
    highCount: highRows.length,
    lowCount: lowRows.length,
    normalPct: +((rows.filter((r) => r.status === 'NORMAL').length / rows.length) * 100).toFixed(1),
    maxRow,
    minRow,
    dateStart: first?.timestamp,
    dateEnd: last?.timestamp,
    currentHigh: last?.high,
    currentLow: last?.low,
    lastTemp: last?.temp,
    lastStatus: last?.status,
  };
}
