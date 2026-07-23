// hook กลาง — ใช้กับทุก resource ในลำดับชั้น (customers/factories/lines/machines/sensors)
// รับ service (มี list/create/update/remove) + parentId (optional)
import { useCallback, useEffect, useState } from 'react';

export function useEntityList(service, parentId) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await service.list(parentId);
      setItems(data);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [service, parentId]);

  // โหลดครั้งแรก + เมื่อ parentId เปลี่ยน — refresh อัตโนมัติ
  useEffect(() => { refresh(); }, [refresh]);

  // แทรกของใหม่ไว้ด้านหน้าให้เข้ากับ order desc created_at ของ API
  const create = useCallback(async (payload) => {
    const created = await service.create(payload);
    setItems((prev) => [created, ...prev]);
    return created;
  }, [service]);

  const update = useCallback(async (id, payload) => {
    const updated = await service.update(id, payload);
    setItems((prev) => prev.map((it) => (it.id === id ? updated : it)));
    return updated;
  }, [service]);

  const remove = useCallback(async (id) => {
    await service.remove(id);
    setItems((prev) => prev.filter((it) => it.id !== id));
  }, [service]);

  return { items, loading, error, refresh, create, update, remove };
}
