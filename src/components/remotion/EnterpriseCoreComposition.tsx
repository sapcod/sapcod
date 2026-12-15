'use client';

import React from 'react';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

export const EnterpriseCoreComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
  const isLight = theme === 'light';
  const loopFrame = frame % 480;
  const p = loopFrame / 480;
  const rad = p * Math.PI * 2;

  const bg = isLight
    ? 'radial-gradient(circle at 80% 20%, rgba(69, 196, 214, 0.14), transparent 55%), #f1f5f9'
    : 'radial-gradient(circle at 80% 20%, rgba(69, 196, 214, 0.18), transparent 55%), #070b12';
  const glass = isLight ? '#ffffff' : '#111622';
  const border = isLight ? '#dce7ee' : '#1f293b';
  const textPrimary = isLight ? '#0f172a' : '#f1f5f9';
  const textMuted = isLight ? '#64748b' : '#94a3b8';

  const teal = '#0B5D6B';
  const cyan = '#45C4D6';
  const green = '#059669';
  const purple = '#7c3aed';

  const fwdT = (p * 4) % 1;
  const retT = (p * 3 + 0.5) % 1;
  const pulseScale = 1 + 0.16 * Math.sin(rad * 6);
  const dbLatency = (1.4 + Math.cos(rad * 2) * 0.25).toFixed(1);
  const activeUsers = Math.round(142 + Math.sin(rad * 2) * 14);
  const tallySynced = Math.round(98 + Math.cos(rad * 2) * 2);

  const modules = [
    { name: 'Tally Prime + GST E-Invoice', status: `${tallySynced}% SYNCED`, load: tallySynced, color: green },
    { name: 'RBAC Anti-Theft Audit Vault', status: 'LOCKED', load: 96, color: cyan },
    { name: 'WhatsApp Cloud & Payment Sync', status: `${dbLatency}ms`, load: 88, color: purple },
  ];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: bg,
        padding: '14px',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        color: textPrimary,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '8px',
        boxSizing: 'border-box',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {/* Top Enterprise Core Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          background: glass,
          border: `1px solid ${border}`,
          borderRadius: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              background: green,
              transform: `scale(${pulseScale})`,
              boxShadow: `0 0 8px ${green}`,
              display: 'inline-block',
            }}
          />
          <span style={{ fontSize: '10px', fontWeight: 800, letterSpacing: '0.05em' }}>
            CUSTOM CORE ERP • UNLIMITED USERS
          </span>
        </div>
        <span
          style={{
            fontSize: '9.5px',
            fontFamily: 'monospace',
            color: green,
            fontWeight: 800,
            background: isLight ? '#ECFDF5' : 'rgba(5,150,105,0.16)',
            padding: '2px 7px',
            borderRadius: '999px',
          }}
        >
          ₹0 PER-SEAT FEE
        </span>
      </div>

      {/* Live Bidirectional ERP + India-Stack Data Bus */}
      <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '10px', padding: '10px 12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', fontWeight: 700, letterSpacing: '0.05em', color: textMuted, marginBottom: '6px' }}>
          <span>REAL-TIME BRANCH, BILLING &amp; TALLY SYNC BUS</span>
          <span style={{ color: cyan, fontFamily: 'monospace' }}>{activeUsers} ACTIVE STAFF</span>
        </div>

        <svg width="100%" height="114" viewBox="0 0 480 114" style={{ display: 'block' }}>
          <line x1="65" y1="42" x2="415" y2="42" stroke={border} strokeWidth="2.5" />
          <path d="M 180 42 C 205 42, 205 86, 235 86 L 315 86 C 345 86, 345 42, 370 42" fill="none" stroke={border} strokeWidth="2" strokeDasharray="4 4" />

          {/* Forward Glowing Data Packet */}
          <circle cx={65 + fwdT * 350} cy="42" r="4" fill={cyan} />
          <circle cx={65 + fwdT * 350} cy="42" r="9" fill={cyan} opacity="0.26" />

          {/* Return Glowing Packet */}
          <circle cx={415 - retT * 350} cy="42" r="3.5" fill={green} />
          <circle cx={415 - retT * 350} cy="42" r="8" fill={green} opacity="0.22" />

          {[
            { x: 65, y: 42, label: 'Branch Ops', sub: 'Multi-Site' },
            { x: 180, y: 42, label: 'RBAC Guard', sub: 'Zero Leak' },
            { x: 295, y: 42, label: 'Core ERP', sub: `${dbLatency}ms` },
            { x: 415, y: 42, label: 'Tally + GST', sub: '2-Way Sync' },
          ].map((n, i) => (
            <g key={n.label} transform={`translate(${n.x - 42}, ${n.y - 22})`}>
              <rect width="84" height="44" rx="8" fill={isLight ? '#f8fafc' : '#0f172a'} stroke={i === 2 ? cyan : border} strokeWidth="1.5" />
              <text x="42" y="19" textAnchor="middle" fill={textPrimary} fontSize="10" fontWeight="800">{n.label}</text>
              <text x="42" y="34" textAnchor="middle" fill={i === 3 ? green : textMuted} fontSize="8.5" fontFamily="monospace">{n.sub}</text>
            </g>
          ))}

          {/* AI Ops Copilot Live Query Pill */}
          <g transform="translate(130, 72)">
            <rect width="260" height="30" rx="8" fill={isLight ? '#E6F7FA' : '#131d31'} stroke={teal} strokeOpacity="0.6" />
            <text x="130" y="19" textAnchor="middle" fill={isLight ? teal : cyan} fontSize="9.2" fontWeight="700" fontFamily="monospace">
              AI Copilot: &quot;Overdue collections?&quot; → ₹14.8L
            </text>
          </g>
        </svg>
      </div>

      {/* Live Module Sync Bars */}
      <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '10px', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '7px' }}>
        {modules.map((m) => (
          <div key={m.name} style={{ display: 'grid', gridTemplateColumns: '1.8fr 1fr 0.75fr', alignItems: 'center', fontSize: '10px', fontFamily: 'monospace', gap: '8px' }}>
            <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</span>
            <div style={{ height: '5px', background: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)', borderRadius: '999px' }}>
              <div style={{ width: `${m.load}%`, height: '100%', background: m.color, borderRadius: '999px' }} />
            </div>
            <span style={{ color: m.color, fontWeight: 800, textAlign: 'right' }}>{m.status}</span>
          </div>
        ))}
      </div>

      {/* Bottom KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
        <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '8px', padding: '7px 10px' }}>
          <div style={{ fontSize: '8.5px', color: textMuted, fontWeight: 700 }}>OWNERSHIP</div>
          <div style={{ fontSize: '14px', fontWeight: 800, color: green }}>100% IP</div>
        </div>
        <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '8px', padding: '7px 10px' }}>
          <div style={{ fontSize: '8.5px', color: textMuted, fontWeight: 700 }}>MIGRATION</div>
          <div style={{ fontSize: '14px', fontWeight: 800, color: cyan }}>0s Downtime</div>
        </div>
        <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '8px', padding: '7px 10px' }}>
          <div style={{ fontSize: '8.5px', color: textMuted, fontWeight: 700 }}>SECURITY</div>
          <div style={{ fontSize: '14px', fontWeight: 800, color: purple }}>AES-256</div>
        </div>
      </div>
    </div>
  );
};
