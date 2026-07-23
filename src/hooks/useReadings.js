// hook ดึง readings + stats ของเซนเซอร์ตามช่วงเวลา
import { useEffect, useState } from 'react';
import { readingsService } from '../services/readings';

export function useReadings(sensorId, range = {}) {
  const [readings, setReadings] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ใช้ primitive dep แทน object เพื่อไม่ให้ useEffect ทำงานทุก render
  const from = range.from ?? null;
  const to = range.to ?? null;
  const limit = range.limit ?? null;

  useEffect(() => {
    if (!sensorId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      readingsService.list(sensorId, { from, to, limit }),
      readingsService.stats(sensorId, { from, to }),
    ])
      .then(([rs, st]) => {
        if (cancelled) return;
        setReadings(rs);
        setStats(st);
      })
      .catch((e) => { if (!cancelled) setError(e); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [sensorId, from, to, limit]);

  return { readings, stats, loading, error };
}
