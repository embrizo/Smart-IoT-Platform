// grid ของ "children" ในแต่ละระดับของลำดับชั้น — ใช้ร่วมได้ทั้ง 5 หน้า
// (Customers/Factories/Lines/Machines/Sensors)
import { ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';

export default function HierarchyList({
  items,
  loading,
  error,
  onOpen,
  onAdd,
  onEdit,
  onDelete,
  addLabel = '+ Add',
  emptyLabel = 'No items yet',
  emptyHint,
  renderMeta,
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* แถวปุ่ม Add — ยึดขวาบนของ list */}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn btn-primary btn-sm" onClick={onAdd}>
          <Plus size={14} /> {addLabel}
        </button>
      </div>

      {loading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="skeleton" style={{ height: 18, width: '60%' }} />
              <div className="skeleton" style={{ height: 12, width: '40%' }} />
              <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                <div className="skeleton" style={{ height: 24, width: 24, borderRadius: 6 }} />
                <div className="skeleton" style={{ height: 24, width: 24, borderRadius: 6 }} />
              </div>
            </div>
          ))}
        </div>
      )}
      {error && (
        <div className="glass-card card-glow-red" style={{ padding: 16, color: 'var(--color-red-light)' }}>
          Error: {error.message}
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="glass-card" style={{ padding: 32, textAlign: 'center' }}>
          <div style={{ fontSize: 'var(--text-lg)', color: 'var(--color-text-2)', marginBottom: 4 }}>
            {emptyLabel}
          </div>
          {emptyHint && (
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-3)' }}>{emptyHint}</div>
          )}
          {onAdd && (
            <button className="btn btn-primary" onClick={onAdd} style={{ marginTop: 16 }}>
              <Plus size={14} /> {addLabel}
            </button>
          )}
        </div>
      )}

      {/* Grid ของการ์ด — ตอบสนอง viewport ด้วย auto-fill */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
        {items.map((item) => (
          <div
            key={item.id}
            className="glass-card"
            style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, cursor: onOpen ? 'pointer' : 'default' }}
            onClick={() => onOpen?.(item)}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <div style={{ fontWeight: 600, fontSize: 'var(--text-base)' }}>{item.name}</div>
              {onOpen && <ChevronRight size={16} style={{ color: 'var(--color-text-3)' }} />}
            </div>

            {/* meta line ให้แต่ละหน้ากำหนดเองว่าจะโชว์อะไร (location, type, threshold, …) */}
            {renderMeta && (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-3)' }}>
                {renderMeta(item)}
              </div>
            )}

            {/* action row — หยุด event ไม่ให้เผลอ trigger onOpen ตอนคลิกปุ่ม */}
            <div style={{ display: 'flex', gap: 6, marginTop: 4 }} onClick={(e) => e.stopPropagation()}>
              <button className="btn btn-ghost btn-sm" onClick={() => onEdit(item)} title="Edit">
                <Pencil size={12} />
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => onDelete(item)}
                title="Delete"
                style={{ color: 'var(--color-red-light)' }}
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
