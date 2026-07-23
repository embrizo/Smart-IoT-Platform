// หน้าดังบอร์ดของเซนเซอร์ตัวเดียว — ผูก Overview/Analysis/Heatmap/Alerts เข้ากับ readings จาก API
import { Upload } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router-dom';

import BackButton from '../components/BackButton';
import Breadcrumb from '../components/Breadcrumb';
import CSVUploader from '../components/CSVUploader';
import { SensorDataProvider, useData } from '../context/SensorDataContext';
import AlertsPage from './AlertsPage';
import AnalysisPage from './AnalysisPage';
import HeatmapPage from './HeatmapPage';
import OverviewPage from './OverviewPage';

const TABS = [
  { id: 'overview', label: 'Overview', Component: OverviewPage },
  { id: 'analysis', label: 'Temperature Analysis', Component: AnalysisPage },
  { id: 'heatmap', label: 'Heat Pattern', Component: HeatmapPage },
  { id: 'alerts', label: 'Alerts', Component: AlertsPage },
];

function DashboardTabs({ sensorId }) {
  const { stats, loading, error, refresh } = useData();
  const [tab, setTab] = useState('overview');
  const [showUploader, setShowUploader] = useState(false);
  const hasData = Boolean(stats);

  if (loading) {
    return <div style={{ padding: 24, color: 'var(--color-text-3)' }}>Loading readings…</div>;
  }
  if (error) {
    return (
      <div className="glass-card card-glow-red" style={{ padding: 24, color: 'var(--color-red-light)' }}>
        Error loading sensor data: {error.message}
      </div>
    );
  }

  const handleUploaded = () => {
    refresh();
  };

  // ไม่มีข้อมูลเลย — โชว์ตัวอัปโหลดตรง ๆ แทนแท็บดังบอร์ด
  if (!hasData) {
    return (
      <div className="glass-card" style={{ padding: 24 }}>
        <h3 style={{ marginTop: 0, textAlign: 'center' }}>No readings yet</h3>
        <p style={{ color: 'var(--color-text-2)', textAlign: 'center', marginBottom: 20 }}>
          Upload a CSV to start monitoring this sensor.
        </p>
        <CSVUploader sensorId={sensorId} onUploaded={handleUploaded} />
      </div>
    );
  }

  const Active = TABS.find((t) => t.id === tab)?.Component;

  return (
    <div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 8, borderBottom: '1px solid var(--color-border)', alignItems: 'center' }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`btn btn-ghost btn-sm ${tab === t.id ? 'active' : ''}`}
            style={{
              borderRadius: '6px 6px 0 0',
              borderBottom: tab === t.id ? '2px solid var(--color-cyan)' : '2px solid transparent',
              color: tab === t.id ? 'var(--color-cyan)' : undefined,
            }}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
        <button
          className="btn btn-ghost btn-sm"
          style={{ marginLeft: 'auto' }}
          onClick={() => setShowUploader((v) => !v)}
        >
          <Upload size={14} /> Upload CSV
        </button>
      </div>

      {showUploader && (
        <div style={{ marginBottom: 16 }}>
          <CSVUploader
            sensorId={sensorId}
            onUploaded={() => { handleUploaded(); setShowUploader(false); }}
          />
        </div>
      )}

      <Active />
    </div>
  );
}

export default function SensorDashboardPage() {
  const { sensorId } = useParams();

  return (
    <div className="container" style={{ padding: '24px 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <BackButton />
      <Breadcrumb />
      <SensorDataProvider sensorId={sensorId}>
        <DashboardTabs sensorId={sensorId} />
      </SensorDataProvider>
    </div>
  );
}
