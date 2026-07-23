// แผงแชท AI assistant — ลอยมุมขวาล่าง เปิด/ปิดได้ ใช้ scope จาก URL params ปัจจุบันอัตโนมัติ
import { Bot, Loader2, Send, X } from 'lucide-react';
import { useState } from 'react';
import Markdown from 'react-markdown';
import { useParams } from 'react-router-dom';

import { assistantService } from '../services/assistant';

function buildScope(params) {
  // ส่งเฉพาะ id ที่มีอยู่จริงใน URL ปัจจุบัน (route อื่นจะไม่มี field พวกนี้เลย)
  return {
    customer_id: params.customerId ?? null,
    factory_id: params.factoryId ?? null,
    line_id: params.lineId ?? null,
    machine_id: params.machineId ?? null,
    sensor_id: params.sensorId ?? null,
  };
}

export default function AssistantPanel() {
  const params = useParams();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]); // [{ role: 'user'|'assistant', text }]
  const [loading, setLoading] = useState(false);

  const handleAsk = async (e) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setQuestion('');
    setLoading(true);
    try {
      const res = await assistantService.ask(q, buildScope(params));
      setMessages((prev) => [...prev, { role: 'assistant', text: res.answer }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', text: `⚠ ${err.message}`, isError: true }]);
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="btn btn-primary"
        style={{
          position: 'fixed', bottom: 20, right: 20, zIndex: 900,
          borderRadius: '50%', width: 52, height: 52, padding: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: 'var(--shadow-md)',
        }}
        title="Ask the AI assistant"
      >
        <Bot size={22} />
      </button>
    );
  }

  return (
    <div
      className="glass-card"
      style={{
        position: 'fixed', bottom: 20, right: 20, zIndex: 900,
        width: 360, maxWidth: '92vw', height: 480, maxHeight: '80vh',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderBottom: '1px solid var(--color-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 'var(--text-sm)' }}>
          <Bot size={16} style={{ color: 'var(--color-cyan)' }} /> AI Assistant
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)} title="Close">
          <X size={14} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {messages.length === 0 && (
          <div style={{ color: 'var(--color-text-3)', fontSize: 'var(--text-xs)' }}>
            Ask about the data you're viewing — e.g. "summarize this sensor's alerts" or "which day had the most HIGH events?"
          </div>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '88%',
              background: m.role === 'user' ? 'var(--color-blue)' : m.isError ? 'rgba(239,68,68,0.12)' : 'var(--color-surface)',
              color: m.role === 'user' ? '#fff' : 'var(--color-text)',
              border: m.role === 'user' ? 'none' : '1px solid var(--color-border)',
              borderRadius: 10,
              padding: '8px 12px',
              fontSize: 'var(--text-sm)',
            }}
          >
            {m.role === 'assistant' ? (
              <div className="markdown-body">
                <Markdown>{m.text}</Markdown>
              </div>
            ) : (
              m.text
            )}
          </div>
        ))}
        {loading && (
          <div style={{ alignSelf: 'flex-start', color: 'var(--color-text-3)', display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--text-xs)' }}>
            <Loader2 size={14} style={{ animation: 'spin-slow 1s linear infinite' }} /> Thinking…
          </div>
        )}
      </div>

      <form onSubmit={handleAsk} style={{ display: 'flex', gap: 6, padding: 10, borderTop: '1px solid var(--color-border)' }}>
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about this data…"
          disabled={loading}
          style={{
            flex: 1, padding: '8px 10px', borderRadius: 6,
            border: '1px solid var(--color-border)', background: 'var(--color-bg-2)',
            color: 'var(--color-text)', fontSize: 'var(--text-sm)',
          }}
        />
        <button type="submit" className="btn btn-primary btn-sm" disabled={loading || !question.trim()}>
          <Send size={14} />
        </button>
      </form>
    </div>
  );
}
