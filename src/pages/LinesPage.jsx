// รายชื่อ production line ในโรงงาน (Level 3)
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import BackButton from '../components/BackButton';
import Breadcrumb from '../components/Breadcrumb';
import ConfirmDialog from '../components/ConfirmDialog';
import EntityModal from '../components/EntityModal';
import HierarchyList from '../components/HierarchyList';
import { useEntityList } from '../hooks/useEntityList';
import { LINE_FIELDS } from '../lib/entityFields';
import { linesService } from '../services/lines';

export default function LinesPage() {
  const { customerId, factoryId } = useParams();
  const navigate = useNavigate();
  const { items, loading, error, create, update, remove } = useEntityList(linesService, factoryId);

  const [modal, setModal] = useState({ open: false, editing: null });
  const [confirm, setConfirm] = useState({ open: false, target: null });

  const handleSave = async (payload) => {
    if (modal.editing) await update(modal.editing.id, payload);
    else await create({ ...payload, factory_id: factoryId });
  };

  return (
    <div className="container" style={{ padding: '24px 0', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <BackButton />
      <Breadcrumb />
      <h1 style={{ margin: 0 }}>Production Lines</h1>

      <HierarchyList
        items={items}
        loading={loading}
        error={error}
        addLabel="+ Add Line"
        emptyLabel="No production lines in this factory yet"
        renderMeta={(l) => l.description || ''}
        onOpen={(l) => navigate(`/c/${customerId}/f/${factoryId}/l/${l.id}`)}
        onAdd={() => setModal({ open: true, editing: null })}
        onEdit={(l) => setModal({ open: true, editing: l })}
        onDelete={(l) => setConfirm({ open: true, target: l })}
      />

      <EntityModal
        isOpen={modal.open}
        title={modal.editing ? 'Edit Line' : 'Add Line'}
        fields={LINE_FIELDS}
        initialValues={modal.editing ?? {}}
        onSave={handleSave}
        onClose={() => setModal({ open: false, editing: null })}
      />

      <ConfirmDialog
        isOpen={confirm.open}
        title="Delete Line?"
        message={`Delete "${confirm.target?.name}"?`}
        warning="This also deletes all machines, sensors, and readings under this line."
        onConfirm={() => remove(confirm.target.id)}
        onClose={() => setConfirm({ open: false, target: null })}
      />
    </div>
  );
}
