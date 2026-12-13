'use client';

import React from 'react';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

export const ClientLifecycleComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
  const isLight = theme === 'light';
  const loopFrame = frame % 480;
  const p = loopFrame / 480;
  const rad = p * Math.PI * 2;

  const bg = isLight
    ? 'radial-gradient(circle at 80% 20%, rgba(14, 165, 233, 0.10), transparent 52%), #f8fafc'
    : 'radial-gradient(circle at 80% 20%, rgba(56, 189, 248, 0.16), transparent 52%), #050811';
  const glass = isLight ? 'rgba(255, 255, 255, 0.90)' : 'rgba(13, 20, 36, 0.78)';
  const subGlass = isLight ? 'rgba(241, 245, 249, 0.85)' : 'rgba(255, 255, 255, 0.035)';
  const border = isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(255, 255, 255, 0.09)';
  const shadow = isLight ? '0 10px 28px -10px rgba(15, 23, 42, 0.09)' : '0 16px 36px -12px rgba(0, 0, 0, 0.65)';
  const textPrimary = isLight ? '#0f172a' : '#f8fafc';
  const textMuted = isLight ? '#64748b' : '#94a3b8';
  const blue = isLight ? '#0284c7' : '#38bdf8';
  const green = isLight ? '#059669' : '#10b981';

  const activePct = Math.round(84 + Math.sin(rad * 2) * 4);
  const milestones = [
    { phase: 'Phase 1: Architecture & PRD', status: 'COMPLETED', pct: 100 },
    { phase: 'Phase 2: Core API & Auth', status: `ACTIVE (${activePct}%)`, pct: activePct },
    { phase: 'Phase 3: QA, Security & UAT', status: 'SCHEDULED', pct: 18 + Math.round(Math.cos(rad * 2) * 6) },
  ];

  const commits = [
    'feat(auth): RBAC edge middleware verified ✓',
    'perf(db): pg-pool latency reduced to 1.8ms ✓',
    'ci(prod): staging.sapcod.io -> 200 OK ✓',
  ];
  const scrollOffset = ((p * 2) % 1) * 100;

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
        <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em' }}>CLIENT DELIVERY &amp; MILESTONES</span>
        <span style={{ fontSize: '10px', fontFamily: 'monospace', color: green, fontWeight: 700 }}>STAGING: 200 OK</span>
      </div>

      <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '12px', padding: '14px', boxShadow: shadow, display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {milestones.map((m) => (
          <div key={m.phase} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 600 }}>
              <span>{m.phase}</span>
              <span style={{ fontFamily: 'monospace', color: m.pct === 100 ? green : blue }}>{m.status}</span>
            </div>
            <div style={{ height: '6px', background: isLight ? 'rgba(241,245,249,0.9)' : 'rgba(255,255,255,0.06)', borderRadius: '999px', overflow: 'hidden' }}>
              <div style={{ width: `${m.pct}%`, height: '100%', backgroundColor: m.pct === 100 ? green : blue, borderRadius: '999px' }} />
            </div>
          </div>
        ))}
      </div>

      <div style={{ background: subGlass, border: `1px solid ${border}`, borderRadius: '10px', padding: '8px 12px', height: '32px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ position: 'relative', height: '18px', overflow: 'hidden', flex: 1 }}>
          <div style={{ transform: `translateY(-${scrollOffset}%)` }}>
            {[...commits, ...commits].map((c, i) => (
              <div key={i} style={{ height: '18px', lineHeight: '18px', fontSize: '10.5px', fontFamily: 'monospace', color: textPrimary, whiteSpace: 'nowrap' }}>
                {c}
              </div>
            ))}
          </div>
        </div>
        <span style={{ fontSize: '9.5px', fontWeight: 700, color: green, fontFamily: 'monospace', marginLeft: '10px' }}>100% IP</span>
      </div>
    </div>
  );
};
