// หน้าแรก — รายชื่อลูกค้าทั้งหมด (Level 1)
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import BackButton from '../components/BackButton';
import Breadcrumb from '../components/Breadcrumb';
import ConfirmDialog from '../components/ConfirmDialog';
import EntityModal from '../components/EntityModal';
import HierarchyList from '../components/HierarchyList';
import { useEntityList } from '../hooks/useEntityList';
import { CUSTOMER_FIELDS } from '../lib/entityFields';
import { customersService } from '../services/customers';

export default function CustomersPage() {
  const navigate = useNavigate();
  const { items, loading, error, create, update, remove } = useEntityList(customersService);

  const [modal, setModal] = useState({ open: false, editing: null });
  const [confirm, setConfirm] = useState({ open: false, target: null });

  const handleSave = async (payload) => {
    if (modal.editing) await update(modal.editing.id, payload);
    else await create(payload);
  };

  return (
    <div className="container" style={{ padding: '24px 0', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <BackButton />
      <Breadcrumb />
      <h1 style={{ margin: 0 }}>Customers</h1>

      <HierarchyList
        items={items}
        loading={loading}
        error={error}
        addLabel="+ Add Customer"
        emptyLabel="No customers yet"
        emptyHint="Click Add to create your first customer (top of the hierarchy)."
        onOpen={(c) => navigate(`/c/${c.id}`)}
        onAdd={() => setModal({ open: true, editing: null })}
        onEdit={(c) => setModal({ open: true, editing: c })}
        onDelete={(c) => setConfirm({ open: true, target: c })}
      />

      <EntityModal
        isOpen={modal.open}
        title={modal.editing ? 'Edit Customer' : 'Add Customer'}
        fields={CUSTOMER_FIELDS}
        initialValues={modal.editing ?? {}}
        onSave={handleSave}
        onClose={() => setModal({ open: false, editing: null })}
      />

      <ConfirmDialog
        isOpen={confirm.open}
        title="Delete Customer?"
        message={`Delete "${confirm.target?.name}"?`}
        warning="This also deletes all factories, lines, machines, sensors, and readings under this customer."
        onConfirm={() => remove(confirm.target.id)}
        onClose={() => setConfirm({ open: false, target: null })}
      />
    </div>
  );
}
