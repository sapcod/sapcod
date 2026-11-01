'use client';

import React from 'react';
import Link from 'next/link';

interface SessionEndedModalProps {
  isOpen: boolean;
  projectTitle: string;
  category: string;
  slug: string;
  onRestart: () => void;
  reason?: string;
}

export default function SessionEndedModal({
  isOpen,
  projectTitle,
  category,
  slug,
  onRestart,
  reason,
}: SessionEndedModalProps) {
  if (!isOpen) return null;

  return (
    <div className="demo-modal-backdrop" role="dialog" aria-modal="true">
      <div className="demo-modal-card">
        <div style={{ fontSize: '2.5rem', color: '#38bdf8', marginBottom: '16px' }}>
          <i className="fas fa-hourglass-end"></i>
        </div>

        <h3 className="demo-modal-title">Demo Session Concluded</h3>

        <p className="demo-modal-sub">
          {reason || `Your 60-minute interactive sandbox tour of ${projectTitle} has ended. All volatile mock session data has been safely purged to protect sandbox integrity.`}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <Link
            href={`/#quote?subject=${encodeURIComponent(`Turnkey Order for ${projectTitle}`)}`}
            className="btn-demo-buy"
            style={{ width: '100%', padding: '12px', justifyContent: 'center' }}
          >
            <i className="fas fa-bag-shopping"></i> Purchase Turnkey License
          </Link>

          <Link
            href={`/#contact?subject=${encodeURIComponent(`Custom Engineering for ${projectTitle}`)}`}
            className="btn-demo-quote"
            style={{ width: '100%', padding: '12px', justifyContent: 'center' }}
          >
            <i className="fas fa-handshake"></i> Book Technical Architecture Call
          </Link>

          <button
            type="button"
            onClick={onRestart}
            className="sidebar-nav-item"
            style={{
              width: '100%',
              padding: '10px',
              justifyContent: 'center',
              border: '1px solid var(--demo-border)',
              marginTop: '8px',
            }}
          >
            <i className="fas fa-rotate-right"></i> Start Fresh Demo Tour
          </button>

          <Link
            href={`/portfolio/${category}/${slug}`}
            style={{ fontSize: '0.85rem', color: '#94a3b8', textDecoration: 'none', marginTop: '4px' }}
          >
            Return to Technical Specifications &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}

