// hook คำนวณสถิติจาก rows — memoize ให้ recompute เฉพาะตอน rows เปลี่ยน
import { useMemo } from 'react';

import { computeSensorStats } from '../lib/sensorStats';

export function useSensorStats(rows) {
  return useMemo(() => computeSensorStats(rows), [rows]);
}
