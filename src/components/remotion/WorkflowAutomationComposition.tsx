'use client';

import React from 'react';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

function cubicBezier(t: number, p0: [number, number], p1: [number, number], p2: [number, number], p3: [number, number]): [number, number] {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return [
    uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
    uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
  ];
}

export const WorkflowAutomationComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
  const isLight = theme === 'light';
  const loopFrame = frame % 480;
  const p = loopFrame / 480;

  const bg = isLight
    ? 'radial-gradient(circle at 20% 20%, rgba(14, 165, 233, 0.10), transparent 52%), #f8fafc'
    : 'radial-gradient(circle at 20% 20%, rgba(56, 189, 248, 0.16), transparent 52%), #050811';
  const glass = isLight ? 'rgba(255, 255, 255, 0.90)' : 'rgba(13, 20, 36, 0.78)';
  const border = isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(255, 255, 255, 0.09)';
  const shadow = isLight ? '0 10px 28px -10px rgba(15, 23, 42, 0.09)' : '0 16px 36px -12px rgba(0, 0, 0, 0.65)';
  const textPrimary = isLight ? '#0f172a' : '#f8fafc';
  const textMuted = isLight ? '#64748b' : '#94a3b8';
  const blue = isLight ? '#0284c7' : '#38bdf8';
  const green = isLight ? '#059669' : '#10b981';
  const purple = isLight ? '#7c3aed' : '#a78bfa';

  const stage = Math.floor((p * 4) % 4);
  const segT = (p * 4) % 1;
  const execCount = 8490 + Math.floor(p * 4);

  // Node coordinates in 480x210 SVG canvas
  // 0: Webhook (78, 52) -> 1: AI Scorer (240, 52) -> 2: CRM Upsert (400, 52) -> 3: Slack & Email (240, 152)
  const wires: Array<{ from: [number, number]; c1: [number, number]; c2: [number, number]; to: [number, number]; c: string }> = [
    { from: [128, 52], c1: [160, 52], c2: [160, 52], to: [190, 52], c: blue },
    { from: [292, 52], c1: [324, 52], c2: [324, 52], to: [354, 52], c: purple },
    { from: [404, 80], c1: [404, 148], c2: [320, 152], to: [294, 152], c: green },
    { from: [186, 152], c1: [76, 152], c2: [76, 110], to: [76, 80], c: blue },
  ];

  const activeWire = wires[stage];
  const [px, py] = cubicBezier(segT, activeWire.from, activeWire.c1, activeWire.c2, activeWire.to);

  const nodes = [
    { id: 0, x: 24, y: 24, w: 104, h: 56, title: 'Webhook POST', sub: '/v1/lead-in', c: blue },
    { id: 1, x: 190, y: 24, w: 102, h: 56, title: 'AI Lead Scorer', sub: 'Score: 94/100', c: purple },
    { id: 2, x: 354, y: 24, w: 102, h: 56, title: 'CRM Upsert', sub: 'Prisma Sync', c: green },
    { id: 3, x: 186, y: 124, w: 108, h: 56, title: 'Email + Slack', sub: 'Dispatched ✓', c: green },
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
        <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em' }}>AUTONOMOUS WORKFLOW ENGINE</span>
        <span style={{ fontSize: '10px', fontFamily: 'monospace', color: green, fontWeight: 700 }}>ACTIVE • 0 ERRORS</span>
      </div>

      {/* Connected Node Canvas SVG */}
      <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '12px', padding: '12px', boxShadow: shadow }}>
        <svg width="100%" height="202" viewBox="0 0 480 202" style={{ display: 'block' }}>
          <defs>
            <pattern id="wfDots" width="16" height="16" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill={isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)'} />
            </pattern>
          </defs>
          <rect width="480" height="202" fill="url(#wfDots)" rx="8" />

          {/* Bezier Wires */}
          {wires.map((w, idx) => (
            <path
              key={idx}
              d={`M ${w.from[0]} ${w.from[1]} C ${w.c1[0]} ${w.c1[1]}, ${w.c2[0]} ${w.c2[1]}, ${w.to[0]} ${w.to[1]}`}
              fill="none"
              stroke={idx === stage ? w.c : border}
              strokeWidth={idx === stage ? '2.2' : '1.5'}
              strokeDasharray={idx === stage ? undefined : '4 4'}
            />
          ))}

          {/* Moving Pulse */}
          <circle cx={px} cy={py} r="4.5" fill={activeWire.c} />
          <circle cx={px} cy={py} r="10" fill={activeWire.c} opacity="0.25" />

          {/* Nodes */}
          {nodes.map((n) => {
            const isAct = n.id === stage;
            return (
              <g key={n.id}>
                <rect
                  x={n.x}
                  y={n.y}
                  width={n.w}
                  height={n.h}
                  rx="10"
                  fill={isLight ? '#ffffff' : '#0f172a'}
                  stroke={isAct ? n.c : border}
                  strokeWidth={isAct ? '2' : '1.2'}
                />
                <circle cx={n.x + n.w - 12} cy={n.y + 13} r="3.5" fill={isAct ? n.c : green} />
                <text x={n.x + 10} y={n.y + 24} fill={textPrimary} fontSize="10" fontWeight="700">
                  {n.title}
                </text>
                <text x={n.x + 10} y={n.y + 40} fill={textMuted} fontSize="9" fontFamily="monospace">
                  {n.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Live Execution Log Bar */}
      <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '12px', padding: '11px 14px', boxShadow: shadow, fontFamily: 'monospace', fontSize: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ color: textPrimary }}>
          <strong style={{ color: blue }}>EXEC #{execCount}</strong> • {nodes[stage].title} ({Math.round(segT * 100)}%)
        </span>
        <span style={{ color: green, fontWeight: 700 }}>340ms • 200 OK</span>
      </div>
    </div>
  );
};
