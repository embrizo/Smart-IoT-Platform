// modal สำหรับ add/edit ทุก entity — ขับด้วย field config array
// รูปแบบ field: { name, label, type: 'text'|'number', required?: boolean, placeholder?: string }
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

export default function EntityModal({
  isOpen,
  title,
  fields,
  initialValues = {},
  onSave,
  onClose,
  submitLabel = 'Save',
}) {
  // เก็บค่าฟอร์มเป็น string ทั้งหมด — แปลง type ตอนกด save
  const [values, setValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // reset ฟอร์มทุกครั้งที่เปิดใหม่ / เปลี่ยน initialValues
  useEffect(() => {
    if (!isOpen) return;
    const init = {};
    for (const f of fields) {
      const v = initialValues[f.name];
      init[f.name] = v == null ? '' : String(v);
    }
    setValues(init);
    setError(null);
  }, [isOpen, fields, initialValues]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // ตรวจ required ก่อนส่ง — จับตั้งแต่ต้นทางกันเซิร์ฟเวอร์เด้ง 422
    const missing = fields.filter((f) => f.required && !String(values[f.name] ?? '').trim());
    if (missing.length) {
      setError(`Missing required: ${missing.map((f) => f.label).join(', ')}`);
      return;
    }

    // แปลง type: number → Number, ค่าว่าง → null
    const payload = {};
    for (const f of fields) {
      const raw = values[f.name];
      if (raw === '' || raw == null) {
        payload[f.name] = null;
      } else if (f.type === 'number') {
        const n = Number(raw);
        if (Number.isNaN(n)) {
          setError(`Invalid number for ${f.label}`);
          return;
        }
        payload[f.name] = n;
      } else {
        payload[f.name] = raw;
      }
    }

    setSaving(true);
    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  // backdrop click → ปิด (แต่ไม่ปิดเมื่อคลิกในเนื้อ modal)
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
      }}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="glass-card"
        style={{ width: 'min(440px, 92vw)', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>{title}</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} title="Close">
            <X size={14} />
          </button>
        </div>

        {fields.map((f) => (
          <label key={f.name} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-2)' }}>
              {f.label}{f.required ? ' *' : ''}
            </span>
            <input
              type={f.type === 'number' ? 'number' : 'text'}
              step={f.type === 'number' ? 'any' : undefined}
              value={values[f.name] ?? ''}
              onChange={(e) => setValues((prev) => ({ ...prev, [f.name]: e.target.value }))}
              placeholder={f.placeholder || ''}
              required={f.required}
              style={{
                padding: '8px 12px', borderRadius: 6,
                border: '1px solid var(--color-border)',
                background: 'var(--color-bg-2)', color: 'var(--color-text)',
                fontSize: 'var(--text-sm)',
              }}
            />
          </label>
        ))}

        {error && (
          <div style={{ color: 'var(--color-red-light)', fontSize: 'var(--text-sm)' }}>{error}</div>
        )}

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            {saving ? 'Saving…' : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
