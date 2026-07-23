// รายชื่อโรงงานของลูกค้ารายหนึ่ง (Level 2)
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import BackButton from '../components/BackButton';
import Breadcrumb from '../components/Breadcrumb';
import ConfirmDialog from '../components/ConfirmDialog';
import EntityModal from '../components/EntityModal';
import HierarchyList from '../components/HierarchyList';
import { useEntityList } from '../hooks/useEntityList';
import { FACTORY_FIELDS } from '../lib/entityFields';
import { factoriesService } from '../services/factories';

export default function FactoriesPage() {
  const { customerId } = useParams();
  const navigate = useNavigate();
  const { items, loading, error, create, update, remove } = useEntityList(factoriesService, customerId);

  const [modal, setModal] = useState({ open: false, editing: null });
  const [confirm, setConfirm] = useState({ open: false, target: null });

  const handleSave = async (payload) => {
    if (modal.editing) {
      await update(modal.editing.id, payload);
    } else {
      // เติม parent id (customer_id) อัตโนมัติจาก URL ตอนสร้างใหม่
      await create({ ...payload, customer_id: customerId });
    }
  };

  return (
    <div className="container" style={{ padding: '24px 0', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <BackButton />
      <Breadcrumb />
      <h1 style={{ margin: 0 }}>Factories</h1>

      <HierarchyList
        items={items}
        loading={loading}
        error={error}
        addLabel="+ Add Factory"
        emptyLabel="No factories in this customer yet"
        renderMeta={(f) => f.location ? `Location: ${f.location}` : ''}
        onOpen={(f) => navigate(`/c/${customerId}/f/${f.id}`)}
        onAdd={() => setModal({ open: true, editing: null })}
        onEdit={(f) => setModal({ open: true, editing: f })}
        onDelete={(f) => setConfirm({ open: true, target: f })}
      />

      <EntityModal
        isOpen={modal.open}
        title={modal.editing ? 'Edit Factory' : 'Add Factory'}
        fields={FACTORY_FIELDS}
        initialValues={modal.editing ?? {}}
        onSave={handleSave}
        onClose={() => setModal({ open: false, editing: null })}
      />

      <ConfirmDialog
        isOpen={confirm.open}
        title="Delete Factory?"
        message={`Delete "${confirm.target?.name}"?`}
        warning="This also deletes all lines, machines, sensors, and readings under this factory."
        onConfirm={() => remove(confirm.target.id)}
        onClose={() => setConfirm({ open: false, target: null })}
      />
    </div>
  );
}
