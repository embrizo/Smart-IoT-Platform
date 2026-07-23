// dialog ยืนยันการลบ — เตือน cascade เผื่อผู้ใช้ลืมว่าจะลบลูกหลานตามด้วย
import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({
  isOpen,
  title = 'Confirm',
  message,
  warning,
  confirmLabel = 'Delete',
  onConfirm,
  onClose,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError(e.message || 'Delete failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-card card-glow-red"
        style={{ width: 'min(420px, 92vw)', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <AlertTriangle size={20} style={{ color: 'var(--color-red-light)', flexShrink: 0, marginTop: 2 }} />
          <div>
            <h3 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>{title}</h3>
            <p style={{ margin: '8px 0 0 0', color: 'var(--color-text-2)', fontSize: 'var(--text-sm)' }}>
              {message}
            </p>
            {warning && (
              <p style={{ margin: '8px 0 0 0', color: 'var(--color-red-light)', fontSize: 'var(--text-xs)' }}>
                {warning}
              </p>
            )}
          </div>
        </div>

        {error && (
          <div style={{ color: 'var(--color-red-light)', fontSize: 'var(--text-sm)' }}>{error}</div>
        )}

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost btn-sm" onClick={onClose} disabled={busy}>Cancel</button>
          <button
            className="btn btn-sm"
            style={{ background: 'var(--color-red)', color: '#fff' }}
            onClick={handleConfirm}
            disabled={busy}
          >
            {busy ? 'Deleting…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
