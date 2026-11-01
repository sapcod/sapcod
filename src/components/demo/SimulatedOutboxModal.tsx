'use client';

import React from 'react';

interface SimulatedOutboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  outbox: Array<{
    id: string;
    type: 'email' | 'payment' | 'trade' | 'whatsapp';
    recipient?: string;
    title: string;
    payload: Record<string, unknown>;
    timestamp: number;
  }>;
}

export default function SimulatedOutboxModal({ isOpen, onClose, outbox }: SimulatedOutboxModalProps) {
  if (!isOpen) return null;

  return (
    <div className="demo-modal-backdrop" role="dialog" aria-modal="true">
      <div className="demo-modal-card" style={{ maxWidth: '640px', textAlign: 'left' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
          <h3 className="demo-modal-title" style={{ margin: 0, fontSize: '1.2rem' }}>
            <i className="fas fa-inbox" style={{ color: '#38bdf8', marginRight: '8px' }}></i>
            Simulated Outbox &amp; Logs
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '1.2rem', cursor: 'pointer' }}
          >
            &times;
          </button>
        </div>

        <p style={{ fontSize: '0.84rem', color: '#94a3b8', marginBottom: '16px' }}>
          This sandbox intercepts external calls. Real SMTP, SMS, and trading APIs are air-gapped. Below are the actions simulated during your tour:
        </p>

        <div style={{ maxHeight: '350px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {outbox.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 10px', color: '#64748b', fontSize: '0.9rem' }}>
              <i className="fas fa-envelopes-bulk" style={{ fontSize: '2rem', display: 'block', marginBottom: '8px' }}></i>
              No simulated dispatches recorded yet in this session.
            </div>
          ) : (
            outbox.map((item) => (
              <div
                key={item.id}
                style={{
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '8px',
                  padding: '12px',
                  fontSize: '0.85rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase', fontSize: '0.72rem' }}>
                    {item.type} (SIMULATED)
                  </span>
                  <span style={{ color: '#64748b', fontSize: '0.75rem' }}>
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div style={{ fontWeight: 600, color: '#f3f4f6', marginBottom: '4px' }}>{item.title}</div>
                {item.recipient && (
                  <div style={{ color: '#94a3b8', fontSize: '0.78rem' }}>Recipient: {item.recipient}</div>
                )}
              </div>
            ))
          )}
        </div>

        <div style={{ marginTop: '20px', textAlign: 'right' }}>
          <button
            type="button"
            onClick={onClose}
            className="btn-demo-quote"
            style={{ width: 'auto' }}
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
}

