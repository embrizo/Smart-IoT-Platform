// Navbar สำหรับ Phase 3 — โลโก้ + toggle theme
// tab ของหน้าดังบอร์ด (Overview/Analysis/…) จะย้ายไปอยู่ใน SensorDashboard เอง (Phase 4)
import { Cpu, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export default function Navbar() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const stored = localStorage.getItem('theme');
    const system = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialDark = stored ? stored === 'dark' : system;
    if (initialDark) {
      root.classList.add('dark');
      setIsDark(true);
    } else {
      root.classList.remove('dark');
      setIsDark(false);
    }
  }, []);

  const toggleTheme = () => {
    const root = document.documentElement;
    const nowDark = root.classList.toggle('dark');
    setIsDark(nowDark);
    localStorage.setItem('theme', nowDark ? 'dark' : 'light');
  };

  return (
    <nav className="navbar" role="navigation" aria-label="Main navigation">
      <div className="navbar-inner">
        {/* โลโก้ + ชื่อแอป — คลิกกลับหน้า Customers */}
        <Link to="/" className="navbar-logo" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
          <div className="navbar-logo-icon">
            <Cpu size={18} color="#fff" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center', lineHeight: 1.2 }}>
            <span style={{ fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-text)' }}>
              Smart <span style={{ color: 'var(--color-cyan)' }}>IoT Platform</span>
            </span>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-3)', fontWeight: 400, marginTop: '2px', lineHeight: 1 }}>
              Multi-tenant
            </span>
          </div>
        </Link>

        <div className="navbar-actions" style={{ marginLeft: 'auto' }}>
          <button
            className="btn btn-ghost btn-sm"
            onClick={toggleTheme}
            title="Toggle Light/Dark Theme"
            style={{ padding: '6px 8px' }}
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
    </nav>
  );
}
