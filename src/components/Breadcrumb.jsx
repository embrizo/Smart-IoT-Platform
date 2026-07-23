// breadcrumb แสดง path ตามลำดับชั้น — ดึงชื่อของแต่ละระดับจาก API ด้วย ID ที่อยู่ใน URL
import { useEffect, useState } from 'react';
import { ChevronRight, Home } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

import { customersService } from '../services/customers';
import { factoriesService } from '../services/factories';
import { linesService } from '../services/lines';
import { machinesService } from '../services/machines';
import { sensorsService } from '../services/sensors';

// map ระดับ → service + path builder
const LEVELS = [
  { param: 'customerId', service: customersService, path: (p) => `/c/${p.customerId}` },
  { param: 'factoryId', service: factoriesService, path: (p) => `/c/${p.customerId}/f/${p.factoryId}` },
  { param: 'lineId', service: linesService, path: (p) => `/c/${p.customerId}/f/${p.factoryId}/l/${p.lineId}` },
  { param: 'machineId', service: machinesService, path: (p) => `/c/${p.customerId}/f/${p.factoryId}/l/${p.lineId}/m/${p.machineId}` },
  { param: 'sensorId', service: sensorsService, path: (p) => `/c/${p.customerId}/f/${p.factoryId}/l/${p.lineId}/m/${p.machineId}/s/${p.sensorId}` },
];

export default function Breadcrumb() {
  const params = useParams();
  const active = LEVELS.filter((lv) => params[lv.param]);
  const [names, setNames] = useState({});

  useEffect(() => {
    // ดึงชื่อแต่ละระดับพร้อมกันแบบ parallel — ไม่ต้องรอเรียงตามลำดับ
    let cancelled = false;
    Promise.all(active.map((lv) => lv.service.get(params[lv.param]).then((obj) => [lv.param, obj?.name])))
      .then((entries) => {
        if (cancelled) return;
        setNames(Object.fromEntries(entries));
      })
      .catch(() => { /* เงียบไว้ — breadcrumb ไม่ควรทำให้หน้า error */ });
    return () => { cancelled = true; };
    // ใช้ค่าของ params โดยตรงเป็น dep แทน active (array สร้างใหม่ทุก render)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.customerId, params.factoryId, params.lineId, params.machineId, params.sensorId]);

  return (
    <nav
      aria-label="Breadcrumb"
      style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', color: 'var(--color-text-3)', fontSize: 'var(--text-sm)' }}
    >
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'inherit', textDecoration: 'none' }}>
        <Home size={12} /> Customers
      </Link>
      {active.map((lv, i) => {
        const isLast = i === active.length - 1;
        const label = names[lv.param] || '…';
        const to = lv.path(params);
        return (
          <span key={lv.param} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ChevronRight size={12} />
            {isLast ? (
              <span style={{ color: 'var(--color-text)', fontWeight: 500 }}>{label}</span>
            ) : (
              <Link to={to} style={{ color: 'inherit', textDecoration: 'none' }}>{label}</Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
