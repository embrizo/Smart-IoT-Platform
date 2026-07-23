// ตัวอัปโหลด CSV ต่อเซนเซอร์ — ส่งไฟล์ไป backend ผ่าน multipart แล้วให้ backend parse+insert เอง
// (เดิม parse ฝั่ง client ด้วย PapaParse — ย้าย logic นั้นไปที่ backend/app/routers/ingest.py แล้ว)
import { AlertCircle, CheckCircle, FileText, Loader2, Upload } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';

import { ingestService } from '../services/ingest';

export default function CSVUploader({ sensorId, onUploaded }) {
  const inputRef = useRef();
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFile = useCallback(async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please upload a .csv file');
      return;
    }
    setUploading(true);
    setError(null);
    setResult(null);
    try {
      const res = await ingestService.upload(sensorId, file);
      setResult({ fileName: file.name, ...res });
      onUploaded?.(res);
    } catch (e) {
      setError(e.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [sensorId, onUploaded]);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }, [handleFile]);

  const onDragOver = (e) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);

  if (result && !uploading) {
    return (
      <div className="glass-card card-glow-green" style={{ padding: 'var(--space-5)', display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
        <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', background: 'rgba(16,185,129,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <FileText size={20} color="var(--color-green)" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {result.fileName}
          </div>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-green)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <CheckCircle size={12} /> Imported {result.row_count.toLocaleString()} readings
            {result.skipped_count > 0 ? ` (${result.skipped_count} skipped)` : ''}
          </div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => inputRef.current?.click()} style={{ flexShrink: 0 }}>
          <Upload size={14} /> Upload another
        </button>
        <input ref={inputRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={(e) => handleFile(e.target.files[0])} />
      </div>
    );
  }

  return (
    <div>
      <div
        className={`drop-zone ${dragging ? 'drag-over' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
      >
        <input ref={inputRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={(e) => handleFile(e.target.files[0])} />

        {uploading ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--space-4)' }}>
              <Loader2 size={40} color="var(--color-cyan)" style={{ animation: 'spin-slow 1s linear infinite' }} />
            </div>
            <div className="drop-zone-title">Uploading &amp; importing…</div>
          </div>
        ) : (
          <>
            <div className="drop-zone-icon">📊</div>
            <div className="drop-zone-title">
              Drop CSV file here or <span style={{ color: 'var(--color-cyan)' }}>browse</span>
            </div>
            <div className="drop-zone-subtitle" style={{ marginTop: 8 }}>
              Needs TimeStamp + Temperature columns · thresholds come from sensor config
            </div>
            <div style={{ marginTop: 'var(--space-4)', display: 'flex', gap: 'var(--space-2)', justifyContent: 'center', flexWrap: 'wrap' }}>
              <span className="tag tag-cyan">TimeStamp</span>
              <span className="tag tag-cyan">Temperature</span>
            </div>
          </>
        )}
        {error && (
          <div style={{ marginTop: 'var(--space-4)', display: 'flex', alignItems: 'center', gap: 6, color: 'var(--color-red)', fontSize: 'var(--text-sm)' }}>
            <AlertCircle size={16} /> {error}
          </div>
        )}
      </div>
    </div>
  );
}
