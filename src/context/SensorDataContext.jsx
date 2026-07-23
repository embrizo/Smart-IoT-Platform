// context ของหน้าดังบอร์ดเซนเซอร์ — แทนที่ DataContext เดิม (ที่ parse CSV ฝั่ง client)
// ดึง readings จาก API แล้ว map เป็น row shape เดิมทุกฟิลด์ เพื่อให้หน้า Overview/Analysis/Heatmap/Alerts ใช้ต่อได้โดยไม่แก้
import { createContext, useContext, useEffect, useState, useCallback } from 'react';

import { readingsService } from '../services/readings';
import { sensorsService } from '../services/sensors';
import { useSensorStats } from '../hooks/useSensorStats';
import { bangkokDayKey, bangkokHour, bangkokDateStr, bangkokTimeStr } from '../lib/bangkokTime';

const SensorDataContext = createContext(null);

// เพดานดึง readings ต่อครั้ง — ใช้ค่าสูงสุดที่ backend อนุญาต (100000) เพื่อให้ default = full range
const READINGS_LIMIT = 100000;

function mapReading(r, idx, high, low) {
  const date = new Date(r.ts);
  return {
    idx,
    timestamp: date,
    ts: date.getTime(),
    temp: Number(r.value),
    high,
    low,
    status: (r.status || 'NORMAL').toUpperCase(),
    dateStr: bangkokDateStr(date),
    timeStr: bangkokTimeStr(date),
    hour: bangkokHour(date),
    dayKey: bangkokDayKey(date),
  };
}

export function SensorDataProvider({ sensorId, children }) {
  const [sensor, setSensor] = useState(null);
  const [parsedRows, setParsedRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    if (!sensorId) return;
    setLoading(true);
    setError(null);
    try {
      const [sensorObj, readings] = await Promise.all([
        sensorsService.get(sensorId),
        readingsService.list(sensorId, { limit: READINGS_LIMIT }),
      ]);
      // fallback ให้เหมือนพฤติกรรมเดิมของ DataContext (default High=80, Low=15) ถ้า sensor ไม่ได้ตั้ง threshold
      const high = sensorObj.high_threshold != null ? Number(sensorObj.high_threshold) : 80;
      const low = sensorObj.low_threshold != null ? Number(sensorObj.low_threshold) : 15;
      setSensor(sensorObj);
      setParsedRows(readings.map((r, i) => mapReading(r, i, high, low)));
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [sensorId]);

  useEffect(() => { refresh(); }, [refresh]);

  // memoize ด้วย useSensorStats แทนเรียก computeSensorStats ตรง ๆ — กัน recompute เกินจำเป็น
  const stats = useSensorStats(parsedRows);

  return (
    <SensorDataContext.Provider value={{ sensor, parsedRows, stats, loading, error, refresh }}>
      {children}
    </SensorDataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(SensorDataContext);
  if (!ctx) throw new Error('useData must be used within SensorDataProvider');
  return ctx;
}
