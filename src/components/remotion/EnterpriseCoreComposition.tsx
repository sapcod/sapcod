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
    ? 'radial-gradient(circle at 80% 20%, rgba(14, 165, 233, 0.10), transparent 52%), #f8fafc'
    : 'radial-gradient(circle at 80% 20%, rgba(56, 189, 248, 0.16), transparent 52%), #050811';
  const glass = isLight ? 'rgba(255, 255, 255, 0.90)' : 'rgba(13, 20, 36, 0.78)';
  const border = isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(255, 255, 255, 0.09)';
  const shadow = isLight ? '0 10px 28px -10px rgba(15, 23, 42, 0.09)' : '0 16px 36px -12px rgba(0, 0, 0, 0.65)';
  const textPrimary = isLight ? '#0f172a' : '#f8fafc';
  const textMuted = isLight ? '#64748b' : '#94a3b8';
  const blue = isLight ? '#0284c7' : '#38bdf8';
  const green = isLight ? '#059669' : '#10b981';

  // Seamless continuous packet streams (4x and 3x per 8s loop)
  const fwdT = (p * 4) % 1;
  const retT = (p * 3 + 0.5) % 1;
  const cpuLoad = Math.round(32 + Math.sin(rad * 3) * 8);
  const dbLatency = (1.6 + Math.cos(rad * 2) * 0.3).toFixed(1);

  const pods = [
    { name: 'api-gateway-v3-7d9f', pods: '4/4', cpu: cpuLoad, status: 'HEALTHY' },
    { name: 'auth-rbac-svc-4a2c', pods: '3/3', cpu: Math.round(18 + Math.cos(rad * 2) * 4), status: 'HEALTHY' },
    { name: 'postgres-primary-0', pods: '2/2', cpu: Math.round(42 + Math.sin(rad * 2) * 6), status: `${dbLatency}ms` },
  ];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: bg,
        padding: '18px',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        color: textPrimary,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 14px', background: glass, border: `1px solid ${border}`, borderRadius: '12px', boxShadow: shadow }}>
        <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em' }}>KUBERNETES MESH • PROD-CORE</span>
        <span style={{ fontSize: '10px', fontFamily: 'monospace', color: green, fontWeight: 700 }}>9/9 PODS READY</span>
      </div>

      {/* SVG Circuit Topology with Bidirectional Flowing Data Pulses */}
      <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '12px', padding: '12px 14px', boxShadow: shadow }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 700, letterSpacing: '0.06em', color: textMuted, marginBottom: '8px' }}>
          <span>DISTRIBUTED MICROSERVICES BUS</span>
          <span style={{ color: blue, fontFamily: 'monospace' }}>0ms WAL LAG</span>
        </div>

        <svg width="100%" height="106" viewBox="0 0 480 106" style={{ display: 'block' }}>
          {/* Connecting Bus Lines */}
          <line x1="65" y1="44" x2="415" y2="44" stroke={border} strokeWidth="2.5" />
          <path d="M 185 44 C 210 44, 210 82, 240 82 L 315 82 C 345 82, 345 44, 370 44" fill="none" stroke={border} strokeWidth="2" strokeDasharray="4 4" />

          {/* Animated Forward Packet along Main Bus */}
          <circle cx={65 + fwdT * 350} cy="44" r="4" fill={blue} />
          <circle cx={65 + fwdT * 350} cy="44" r="9" fill={blue} opacity="0.25" />

          {/* Animated Return Packet */}
          <circle cx={415 - retT * 350} cy="44" r="3.5" fill={green} />
          <circle cx={415 - retT * 350} cy="44" r="8" fill={green} opacity="0.22" />

          {/* Architecture Nodes */}
          {[
            { x: 65, y: 44, label: 'Edge LB', sub: 'TLS 1.3' },
            { x: 180, y: 44, label: 'RBAC Auth', sub: 'JWT/HMAC' },
            { x: 295, y: 44, label: 'Core Engine', sub: `${cpuLoad}% CPU` },
            { x: 415, y: 44, label: 'PostgreSQL', sub: `${dbLatency}ms` },
          ].map((n, i) => (
            <g key={n.label} transform={`translate(${n.x - 42}, ${n.y - 22})`}>
              <rect width="84" height="44" rx="8" fill={isLight ? '#ffffff' : '#0f172a'} stroke={i === 2 ? blue : border} strokeWidth="1.5" />
              <text x="42" y="19" textAnchor="middle" fill={textPrimary} fontSize="10" fontWeight="700">{n.label}</text>
              <text x="42" y="34" textAnchor="middle" fill={i === 3 ? green : textMuted} fontSize="9" fontFamily="monospace">{n.sub}</text>
            </g>
          ))}

          {/* Cache / Event Bus Node */}
          <g transform="translate(225, 68)">
            <rect width="106" height="28" rx="6" fill={isLight ? '#f1f5f9' : '#111c33'} stroke={blue} strokeOpacity="0.45" />
            <text x="53" y="18" textAnchor="middle" fill={blue} fontSize="9.5" fontWeight="700" fontFamily="monospace">
              Redis + Kafka Bus
            </text>
          </g>
        </svg>
      </div>

      {/* Live Pod Utilization Bars */}
      <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '12px', padding: '11px 14px', boxShadow: shadow, display: 'flex', flexDirection: 'column', gap: '7px' }}>
        {pods.map((svc) => (
          <div key={svc.name} style={{ display: 'grid', gridTemplateColumns: '1.6fr 0.6fr 1fr 0.7fr', alignItems: 'center', fontSize: '10.5px', fontFamily: 'monospace', gap: '8px' }}>
            <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{svc.name}</span>
            <span style={{ color: textMuted }}>{svc.pods}</span>
            <div style={{ height: '5px', background: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)', borderRadius: '999px' }}>
              <div style={{ width: `${svc.cpu}%`, height: '100%', background: blue, borderRadius: '999px' }} />
            </div>
            <span style={{ color: green, fontWeight: 700, textAlign: 'right' }}>{svc.status}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontFamily: 'monospace', color: textMuted, padding: '0 4px' }}>
        <span>ZERO-DOWNTIME BLUE/GREEN</span>
        <span style={{ color: blue, fontWeight: 700 }}>SOC2 &amp; AES-256 ENCRYPTED</span>
      </div>
    </div>
  );
};
