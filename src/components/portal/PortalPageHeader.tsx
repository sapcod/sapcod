'use client';

import React from 'react';

export interface PortalStatItem {
  label: string;
  value: string | number;
  subtext?: string;
  accent?: string;
}

interface PortalPageHeaderProps {
  badge: string;
  title: string;
  description: string;
  tips?: string[];
  stats: PortalStatItem[];
  actions?: React.ReactNode;
}

/**
 * Unified, informational top header + live stats strip used identically
 * across Admin, Client, Staff, and Partner panel pages.
 */
export default function PortalPageHeader({
  badge,
  title,
  description,
  tips = [],
  stats,
  actions,
}: PortalPageHeaderProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '18px' }}>
      {/* Sleek Unified Dark-Teal Banner (matches reference screenshot) */}
      <div
        style={{
          padding: '20px 24px',
          borderRadius: '16px',
          background: 'linear-gradient(135deg, #0B5D6B 0%, #0F172A 100%)',
          color: '#FFFFFF',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          boxShadow: '0 12px 28px -14px rgba(11, 93, 107, 0.4)',
        }}
      >
        <div style={{ maxWidth: '780px' }}>
          <div
            style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              color: '#45C4D6',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              marginBottom: '4px',
            }}
          >
            {badge}
          </div>
          <h1 style={{ margin: '0 0 5px', fontSize: '1.3rem', fontWeight: 900, color: '#FFFFFF' }}>{title}</h1>
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#CBD5E1', lineHeight: 1.45 }}>{description}</p>
        </div>
        {actions && <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>{actions}</div>}
      </div>

      {/* Live Stats Strip */}
      {stats.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
            gap: '12px',
          }}
        >
          {stats.map((st, idx) => (
            <div
              key={idx}
              className="portal-card"
              style={{
                padding: '14px 16px',
                borderRadius: '12px',
                background: 'var(--portal-surface, #FFFFFF)',
                border: '1px solid var(--portal-border, #E2ECEF)',
                borderTop: `3px solid ${st.accent || '#0B5D6B'}`,
              }}
            >
              <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--portal-text-muted, #64748B)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {st.label}
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 900, color: st.accent || '#0F172A', margin: '4px 0 2px' }}>
                {st.value}
              </div>
              {st.subtext && (
                <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted, #64748B)', fontWeight: 600 }}>
                  {st.subtext}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
