// หน้า 404 — แสดงเมื่อ URL ไม่ตรงกับ route ใดเลย
import { AlertCircle, Home } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="container" style={{
      padding: '80px 0', textAlign: 'center',
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16,
    }}>
      <AlertCircle size={48} style={{ color: 'var(--color-text-3)' }} />
      <h1 style={{ margin: 0, fontSize: 'var(--text-3xl)' }}>404</h1>
      <p style={{ color: 'var(--color-text-2)', fontSize: 'var(--text-lg)', margin: 0 }}>
        Page not found
      </p>
      <Link to="/" className="btn btn-primary" style={{ marginTop: 8, textDecoration: 'none' }}>
        <Home size={14} /> Back to Home
      </Link>
    </div>
  );
}
