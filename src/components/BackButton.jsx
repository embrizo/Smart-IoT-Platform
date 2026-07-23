// ปุ่มย้อนกลับขึ้นหนึ่งระดับของลำดับชั้น (ไม่ใช่ browser back — พาไปหน้า parent เสมอ ไม่ว่าจะเข้ามาทางไหน)
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

function parentPath({ customerId, factoryId, lineId, machineId, sensorId }) {
  if (sensorId) return `/c/${customerId}/f/${factoryId}/l/${lineId}/m/${machineId}`;
  if (machineId) return `/c/${customerId}/f/${factoryId}/l/${lineId}`;
  if (lineId) return `/c/${customerId}/f/${factoryId}`;
  if (factoryId) return `/c/${customerId}`;
  if (customerId) return `/`;
  return null; // อยู่หน้า Customers แล้ว — ไม่มีที่ให้กลับ
}

export default function BackButton() {
  const params = useParams();
  const to = parentPath(params);
  if (!to) return null;

  return (
    <Link
      to={to}
      className="btn btn-ghost btn-sm"
      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, width: 'fit-content', textDecoration: 'none' }}
    >
      <ArrowLeft size={14} /> Back
    </Link>
  );
}
