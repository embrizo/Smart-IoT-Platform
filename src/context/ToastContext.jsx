// ระบบ toast แจ้งเตือน — แสดง error/success/info ชั่วคราวที่มุมบนขวา, หายเองใน 5 วินาที
import { createContext, useCallback, useContext, useState } from 'react';
import { AlertTriangle, CheckCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

let _nextId = 0;

const ICONS = { error: AlertTriangle, success: CheckCircle, info: Info };

const BORDER_COLORS = {
  error: 'rgba(239,68,68,0.35)',
  success: 'rgba(16,185,129,0.35)',
  info: 'rgba(6,182,212,0.35)',
};

const ICON_COLORS = {
  error: 'var(--color-red-light)',
  success: 'var(--color-green-light)',
  info: 'var(--color-cyan-light)',
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'error', duration = 5000) => {
    const id = ++_nextId;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div style={{
        position: 'fixed', top: 72, right: 16, zIndex: 9999,
        display: 'flex', flexDirection: 'column', gap: 8,
        pointerEvents: 'none', maxWidth: 400,
      }}>
        {toasts.map((t) => {
          const Icon = ICONS[t.type] || Info;
          return (
            <div
              key={t.id}
              style={{
                pointerEvents: 'auto',
                display: 'flex', alignItems: 'flex-start', gap: 10,
                padding: '12px 16px',
                background: 'var(--color-bg-2)',
                border: `1px solid ${BORDER_COLORS[t.type] || BORDER_COLORS.info}`,
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-md)',
                fontSize: 'var(--text-sm)',
                color: 'var(--color-text)',
                animation: 'fade-up 200ms ease',
              }}
            >
              <Icon size={16} style={{ color: ICON_COLORS[t.type] || ICON_COLORS.info, flexShrink: 0, marginTop: 1 }} />
              <span style={{ flex: 1 }}>{t.message}</span>
              <button
                onClick={() => removeToast(t.id)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-3)', padding: 0, flexShrink: 0 }}
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast ต้องอยู่ภายใน ToastProvider');
  return ctx;
}
