// รายชื่อเครื่องจักรในสายการผลิต (Level 4)
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import BackButton from '../components/BackButton';
import Breadcrumb from '../components/Breadcrumb';
import ConfirmDialog from '../components/ConfirmDialog';
import EntityModal from '../components/EntityModal';
import HierarchyList from '../components/HierarchyList';
import { useEntityList } from '../hooks/useEntityList';
import { MACHINE_FIELDS } from '../lib/entityFields';
import { machinesService } from '../services/machines';

export default function MachinesPage() {
  const { customerId, factoryId, lineId } = useParams();
  const navigate = useNavigate();
  const { items, loading, error, create, update, remove } = useEntityList(machinesService, lineId);

  const [modal, setModal] = useState({ open: false, editing: null });
  const [confirm, setConfirm] = useState({ open: false, target: null });

  const handleSave = async (payload) => {
    if (modal.editing) await update(modal.editing.id, payload);
    else await create({ ...payload, line_id: lineId });
  };

  return (
    <div className="container" style={{ padding: '24px 0', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <BackButton />
      <Breadcrumb />
      <h1 style={{ margin: 0 }}>Machines</h1>

      <HierarchyList
        items={items}
        loading={loading}
        error={error}
        addLabel="+ Add Machine"
        emptyLabel="No machines in this line yet"
        renderMeta={(m) => m.type ? `Type: ${m.type}` : ''}
        onOpen={(m) => navigate(`/c/${customerId}/f/${factoryId}/l/${lineId}/m/${m.id}`)}
        onAdd={() => setModal({ open: true, editing: null })}
        onEdit={(m) => setModal({ open: true, editing: m })}
        onDelete={(m) => setConfirm({ open: true, target: m })}
      />

      <EntityModal
        isOpen={modal.open}
        title={modal.editing ? 'Edit Machine' : 'Add Machine'}
        fields={MACHINE_FIELDS}
        initialValues={modal.editing ?? {}}
        onSave={handleSave}
        onClose={() => setModal({ open: false, editing: null })}
      />

      <ConfirmDialog
        isOpen={confirm.open}
        title="Delete Machine?"
        message={`Delete "${confirm.target?.name}"?`}
        warning="This also deletes all sensors and readings under this machine."
        onConfirm={() => remove(confirm.target.id)}
        onClose={() => setConfirm({ open: false, target: null })}
      />
    </div>
  );
}
