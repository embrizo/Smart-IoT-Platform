// รายชื่อเซนเซอร์ในเครื่องจักร (Level 5) — leaf ก่อนเข้าหน้าดังบอร์ด
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import BackButton from '../components/BackButton';
import Breadcrumb from '../components/Breadcrumb';
import ConfirmDialog from '../components/ConfirmDialog';
import EntityModal from '../components/EntityModal';
import HierarchyList from '../components/HierarchyList';
import { useEntityList } from '../hooks/useEntityList';
import { SENSOR_FIELDS } from '../lib/entityFields';
import { sensorsService } from '../services/sensors';

export default function SensorsPage() {
  const { customerId, factoryId, lineId, machineId } = useParams();
  const navigate = useNavigate();
  const { items, loading, error, create, update, remove } = useEntityList(sensorsService, machineId);

  const [modal, setModal] = useState({ open: false, editing: null });
  const [confirm, setConfirm] = useState({ open: false, target: null });

  const handleSave = async (payload) => {
    if (modal.editing) await update(modal.editing.id, payload);
    else await create({ ...payload, machine_id: machineId });
  };

  const meta = (s) => {
    const parts = [];
    if (s.metric) parts.push(s.metric);
    if (s.unit) parts.push(`unit: ${s.unit}`);
    if (s.high_threshold != null || s.low_threshold != null) {
      parts.push(`thresholds: ${s.low_threshold ?? '-'} / ${s.high_threshold ?? '-'}`);
    }
    return parts.join(' · ');
  };

  return (
    <div className="container" style={{ padding: '24px 0', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <BackButton />
      <Breadcrumb />
      <h1 style={{ margin: 0 }}>Sensors</h1>

      <HierarchyList
        items={items}
        loading={loading}
        error={error}
        addLabel="+ Add Sensor"
        emptyLabel="No sensors in this machine yet"
        renderMeta={meta}
        onOpen={(s) => navigate(`/c/${customerId}/f/${factoryId}/l/${lineId}/m/${machineId}/s/${s.id}`)}
        onAdd={() => setModal({ open: true, editing: null })}
        onEdit={(s) => setModal({ open: true, editing: s })}
        onDelete={(s) => setConfirm({ open: true, target: s })}
      />

      <EntityModal
        isOpen={modal.open}
        title={modal.editing ? 'Edit Sensor' : 'Add Sensor'}
        fields={SENSOR_FIELDS}
        initialValues={modal.editing ?? {}}
        onSave={handleSave}
        onClose={() => setModal({ open: false, editing: null })}
      />

      <ConfirmDialog
        isOpen={confirm.open}
        title="Delete Sensor?"
        message={`Delete "${confirm.target?.name}"?`}
        warning="This also deletes all readings recorded by this sensor."
        onConfirm={() => remove(confirm.target.id)}
        onClose={() => setConfirm({ open: false, target: null })}
      />
    </div>
  );
}
