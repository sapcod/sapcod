'use client';

import React from 'react';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

// Quadratic Bezier point helper for smooth continuous packet motion
function quadBezier(t: number, p0: [number, number], p1: [number, number], p2: [number, number]): [number, number] {
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
  ];
}

export const AboutTrustComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
  const isLight = theme === 'light';
  const loopFrame = frame % 480;
  const p = loopFrame / 480; // 0..1 seamless loop
  const rad = p * Math.PI * 2;

  const bg = isLight
    ? 'radial-gradient(circle at 80% 15%, rgba(14, 165, 233, 0.10), transparent 52%), radial-gradient(circle at 15% 85%, rgba(16, 185, 129, 0.09), transparent 52%), #f8fafc'
    : 'radial-gradient(circle at 80% 15%, rgba(56, 189, 248, 0.16), transparent 52%), radial-gradient(circle at 15% 85%, rgba(16, 185, 129, 0.12), transparent 52%), #050811';

  const glass = isLight ? 'rgba(255, 255, 255, 0.90)' : 'rgba(13, 20, 36, 0.78)';
  const subGlass = isLight ? 'rgba(241, 245, 249, 0.85)' : 'rgba(255, 255, 255, 0.035)';
  const border = isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(255, 255, 255, 0.09)';
  const shadow = isLight ? '0 10px 28px -10px rgba(15, 23, 42, 0.09)' : '0 16px 36px -12px rgba(0, 0, 0, 0.65)';
  const textPrimary = isLight ? '#0f172a' : '#f8fafc';
  const textMuted = isLight ? '#64748b' : '#94a3b8';
  const blue = isLight ? '#0284c7' : '#38bdf8';
  const green = isLight ? '#059669' : '#10b981';
  const purple = isLight ? '#7c3aed' : '#a78bfa';

  // Seamless oscillating telemetry values
  const pulse = 0.55 + 0.45 * Math.sin(rad * 4);
  const csat = (98.4 + Math.sin(rad * 2) * 0.2).toFixed(1);
  const activeDeploys = 175 + Math.round((Math.sin(rad) + 1) * 1.5);

  // Global Delivery Topology nodes & arcs (viewBox 480 x 118)
  const hub: [number, number] = [278, 72]; // Mumbai Core Hub
  const targets: { name: string; pos: [number, number]; ctrl: [number, number]; ping: string; phase: number }[] = [
    { name: 'US-EAST', pos: [74, 42], ctrl: [170, 8], ping: `${12 + Math.round(Math.sin(rad * 2))}ms`, phase: 0.0 },
    { name: 'EU-FRA', pos: [194, 34], ctrl: [236, 16], ping: `${15 + Math.round(Math.cos(rad * 2))}ms`, phase: 0.33 },
    { name: 'SG-EDGE', pos: [396, 86], ctrl: [340, 56], ping: `${9 + Math.round(Math.sin(rad * 3))}ms`, phase: 0.66 },
    { name: 'UK-LON', pos: [148, 78], ctrl: [210, 96], ping: `${17 + Math.round(Math.cos(rad * 3))}ms`, phase: 0.5 },
  ];

  // Seamless scrolling deployment audit feed
  const events = [
    '✓ prod-eu-fra01 • zero-downtime rollout complete (14s)',
    '✓ iso27001-vault • AES-256 key rotation verified',
    '✓ core-api-v4 • P99 latency 9.2ms across 4 regions',
    '✓ soc2-telemetry • 0 critical CVEs • audit clean',
  ];
  const scrollOffset = ((p * 2) % 1) * 100; // 2 full cycles per 8s loop

  // CSAT circular gauge
  const r = 22;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - 0.984);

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
      {/* Top Status Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '9px 14px',
          background: glass,
          backdropFilter: 'blur(14px)',
          border: `1px solid ${border}`,
          borderRadius: '12px',
          boxShadow: shadow,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: green,
              opacity: pulse,
              boxShadow: `0 0 10px ${green}`,
            }}
          />
          <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.07em' }}>
            SAPCOD COMMAND • GLOBAL DELIVERY MESH
          </span>
        </div>
        <span
          style={{
            fontSize: '10px',
            fontWeight: 700,
            fontFamily: 'monospace',
            color: blue,
            background: isLight ? 'rgba(2,132,199,0.08)' : 'rgba(56,189,248,0.14)',
            padding: '3px 9px',
            borderRadius: '999px',
            border: `1px solid ${blue}33`,
          }}
        >
          EST. 2020 • 99.98% SLA
        </span>
      </div>

      {/* Live Global Mesh Map SVG */}
      <div
        style={{
          background: glass,
          border: `1px solid ${border}`,
          borderRadius: '12px',
          padding: '12px 14px',
          boxShadow: shadow,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
          <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.06em', color: textMuted }}>
            REAL-TIME MULTI-REGION ARCHITECTURE TELEMETRY
          </span>
          <span style={{ fontSize: '10px', fontFamily: 'monospace', color: green, fontWeight: 700 }}>
            4 CLUSTERS SYNCED
          </span>
        </div>

        <svg width="100%" height="114" viewBox="0 0 480 114" style={{ display: 'block' }}>
          {/* Dot Grid */}
          <defs>
            <pattern id="dotGridAbout" width="16" height="16" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill={isLight ? 'rgba(15,23,42,0.09)' : 'rgba(255,255,255,0.09)'} />
            </pattern>
          </defs>
          <rect width="480" height="114" fill="url(#dotGridAbout)" rx="8" />

          {/* Arcs + Moving Glowing Packets */}
          {targets.map((t, idx) => {
            const tVal = (p * 3 + t.phase) % 1;
            const [px, py] = quadBezier(tVal, hub, t.ctrl, t.pos);
            const ringScale = 5 + ((p * 2 + t.phase) % 1) * 11;
            const ringOp = 1 - ((p * 2 + t.phase) % 1);
            const pathD = `M ${hub[0]} ${hub[1]} Q ${t.ctrl[0]} ${t.ctrl[1]} ${t.pos[0]} ${t.pos[1]}`;
            return (
              <g key={t.name}>
                <path d={pathD} fill="none" stroke={idx % 2 === 0 ? blue : green} strokeWidth="1.5" strokeDasharray="4 4" opacity="0.45" />
                <circle cx={px} cy={py} r="3.5" fill={idx % 2 === 0 ? blue : green} />
                <circle cx={px} cy={py} r="8" fill={idx % 2 === 0 ? blue : green} opacity="0.24" />
                {/* Destination Node */}
                <circle cx={t.pos[0]} cy={t.pos[1]} r={ringScale} fill="none" stroke={blue} strokeWidth="1" opacity={ringOp * 0.6} />
                <circle cx={t.pos[0]} cy={t.pos[1]} r="4" fill={glass} stroke={blue} strokeWidth="2" />
                <text
                  x={t.pos[0] + (t.pos[0] > 300 ? -48 : 8)}
                  y={t.pos[1] + 4}
                  fill={textPrimary}
                  fontSize="9"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  {t.name} {t.ping}
                </text>
              </g>
            );
          })}

          {/* Central Hub Node */}
          <circle cx={hub[0]} cy={hub[1]} r={10 + Math.sin(rad * 4) * 3} fill={green} opacity="0.18" />
          <circle cx={hub[0]} cy={hub[1]} r="6" fill={green} stroke="#fff" strokeWidth="1.5" />
          <text x={hub[0] + 10} y={hub[1] + 4} fill={green} fontSize="9.5" fontWeight="800" fontFamily="monospace">
            CORE-LAB (HQ)
          </text>
        </svg>
      </div>

      {/* KPI Row + Circular CSAT Gauge */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1.25fr', gap: '10px' }}>
        <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '12px', padding: '11px 12px', boxShadow: shadow }}>
          <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.06em', color: textMuted }}>EXPERIENCE</div>
          <div style={{ fontSize: '21px', fontWeight: 800, letterSpacing: '-0.03em', marginTop: '3px' }}>7+ Yrs</div>
          <div style={{ fontSize: '9.5px', color: green, fontWeight: 600 }}>Enterprise</div>
        </div>

        <div style={{ background: glass, border: `1px solid ${blue}55`, borderRadius: '12px', padding: '11px 12px', boxShadow: shadow }}>
          <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.06em', color: textMuted }}>DEPLOYED</div>
          <div style={{ fontSize: '21px', fontWeight: 800, letterSpacing: '-0.03em', color: blue, marginTop: '3px' }}>{activeDeploys}+</div>
          <div style={{ fontSize: '9.5px', color: textMuted, fontWeight: 600 }}>Production</div>
        </div>

        <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '12px', padding: '11px 12px', boxShadow: shadow }}>
          <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.06em', color: textMuted }}>ARCHITECTS</div>
          <div style={{ fontSize: '21px', fontWeight: 800, letterSpacing: '-0.03em', color: purple, marginTop: '3px' }}>15+</div>
          <div style={{ fontSize: '9.5px', color: textMuted, fontWeight: 600 }}>Core Team</div>
        </div>

        <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '12px', padding: '10px 12px', boxShadow: shadow, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.06em', color: textMuted }}>CSAT SCORE</div>
            <div style={{ fontSize: '19px', fontWeight: 800, color: green, marginTop: '2px' }}>{csat}%</div>
          </div>
          <svg width="48" height="48" viewBox="0 0 56 56">
            <circle cx="28" cy="28" r={r} fill="none" stroke={border} strokeWidth="5" />
            <circle
              cx="28"
              cy="28"
              r={r}
              fill="none"
              stroke={green}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
              transform={`rotate(${-90 + Math.sin(rad * 2) * 4} 28 28)`}
            />
          </svg>
        </div>
      </div>

      {/* Live Rolling Audit Feed */}
      <div
        style={{
          background: subGlass,
          border: `1px solid ${border}`,
          borderRadius: '10px',
          padding: '8px 12px',
          height: '32px',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ position: 'relative', height: '18px', overflow: 'hidden', flex: 1 }}>
          <div style={{ transform: `translateY(-${scrollOffset}%)` }}>
            {[...events, ...events].map((ev, i) => (
              <div key={i} style={{ height: '18px', lineHeight: '18px', fontSize: '10.5px', fontFamily: 'monospace', color: textPrimary, whiteSpace: 'nowrap' }}>
                {ev}
              </div>
            ))}
          </div>
        </div>
        <span style={{ fontSize: '9.5px', fontWeight: 700, color: blue, fontFamily: 'monospace', marginLeft: '10px' }}>
          ISO 27001 • GDPR
        </span>
      </div>
    </div>
  );
};
