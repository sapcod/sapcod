'use client';

import React from 'react';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

function quadBezier(t: number, p0: [number, number], p1: [number, number], p2: [number, number]): [number, number] {
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
  ];
}

export const AiAgentsComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
  const isLight = theme === 'light';
  const loopFrame = frame % 480;
  const p = loopFrame / 480;
  const rad = p * Math.PI * 2;

  const bg = isLight
    ? 'radial-gradient(circle at 80% 15%, rgba(124, 58, 237, 0.10), transparent 52%), #f8fafc'
    : 'radial-gradient(circle at 80% 15%, rgba(167, 139, 250, 0.16), transparent 52%), #050811';
  const glass = isLight ? 'rgba(255, 255, 255, 0.90)' : 'rgba(13, 20, 36, 0.78)';
  const border = isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(255, 255, 255, 0.09)';
  const shadow = isLight ? '0 10px 28px -10px rgba(15, 23, 42, 0.09)' : '0 16px 36px -12px rgba(0, 0, 0, 0.65)';
  const textPrimary = isLight ? '#0f172a' : '#f8fafc';
  const textMuted = isLight ? '#64748b' : '#94a3b8';
  const blue = isLight ? '#0284c7' : '#38bdf8';
  const green = isLight ? '#059669' : '#10b981';
  const purple = isLight ? '#7c3aed' : '#a78bfa';

  const activeStep = Math.floor(p * 4) % 4;
  const tokPerSec = Math.floor(144 + Math.sin(rad * 4) * 14);
  const pulseT = (p * 4) % 1;

  const traceSteps = [
    { step: '1. Semantic Vector Retrieval', meta: '1,420 chunks • 0.94 cosine sim', latency: '42ms' },
    { step: '2. Autonomous Tool Execution', meta: 'CRM_Lookup() + SQL_Query()', latency: '118ms' },
    { step: '3. Guardrail & PII Verification', meta: '0 hallucinations • Schema valid', latency: '24ms' },
    { step: '4. Streaming Final Synthesis', meta: `${tokPerSec} tok/s • Gemini Pro`, latency: 'Live' },
  ];

  // Neural graph synaptic paths
  const [sx1, sy1] = quadBezier(pulseT, [72, 46], [150, 14], [240, 22]);
  const [sx2, sy2] = quadBezier((pulseT + 0.33) % 1, [72, 46], [150, 46], [240, 46]);
  const [sx3, sy3] = quadBezier((pulseT + 0.66) % 1, [72, 46], [150, 78], [240, 70]);
  const [sxOut, syOut] = quadBezier(pulseT, [240, 46], [330, 46], [408, 46]);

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
        <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em' }}>MULTI-AGENT RAG ORCHESTRATOR</span>
        <span style={{ fontSize: '10px', fontFamily: 'monospace', color: purple, fontWeight: 700 }}>{tokPerSec} TOK/S • LIVE</span>
      </div>

      {/* Neural Agent Branching Graph SVG */}
      <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '12px', padding: '10px 14px', boxShadow: shadow }}>
        <svg width="100%" height="90" viewBox="0 0 480 90" style={{ display: 'block' }}>
          <path d="M 72 46 Q 150 14 240 22" fill="none" stroke={border} strokeWidth="1.5" />
          <path d="M 72 46 Q 150 46 240 46" fill="none" stroke={border} strokeWidth="1.5" />
          <path d="M 72 46 Q 150 78 240 70" fill="none" stroke={border} strokeWidth="1.5" />
          <path d="M 240 22 Q 330 22 408 46" fill="none" stroke={border} strokeWidth="1.5" />
          <path d="M 240 46 L 408 46" fill="none" stroke={border} strokeWidth="1.5" />
          <path d="M 240 70 Q 330 70 408 46" fill="none" stroke={border} strokeWidth="1.5" />

          <circle cx={sx1} cy={sy1} r="3.5" fill={blue} />
          <circle cx={sx2} cy={sy2} r="3.5" fill={purple} />
          <circle cx={sx3} cy={sy3} r="3.5" fill={green} />
          <circle cx={sxOut} cy={syOut} r="4" fill={purple} />

          {/* Input Node */}
          <rect x="8" y="28" width="76" height="36" rx="8" fill={isLight ? '#fff' : '#0f172a'} stroke={blue} />
          <text x="46" y="49" textAnchor="middle" fill={textPrimary} fontSize="9.5" fontWeight="700">Intent Prompt</text>

          {/* Tool Branch Nodes */}
          {[
            { y: 6, label: 'Vector RAG', c: blue },
            { y: 32, label: 'Tool Calls', c: purple },
            { y: 58, label: 'Guardrails', c: green },
          ].map((b) => (
            <g key={b.label}>
              <rect x="192" y={b.y} width="96" height="24" rx="6" fill={isLight ? '#fff' : '#0f172a'} stroke={b.c} strokeOpacity="0.6" />
              <text x="240" y={b.y + 15.5} textAnchor="middle" fill={b.c} fontSize="9.5" fontWeight="700" fontFamily="monospace">
                {b.label}
              </text>
            </g>
          ))}

          {/* Output Node */}
          <rect x="386" y="28" width="84" height="36" rx="8" fill={isLight ? '#fff' : '#0f172a'} stroke={green} />
          <text x="428" y="49" textAnchor="middle" fill={green} fontSize="9.5" fontWeight="700">Verified JSON</text>
        </svg>
      </div>

      {/* Live Step-by-Step Trace */}
      <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '12px', padding: '10px 14px', boxShadow: shadow, display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {traceSteps.map((item, idx) => {
          const isCurrent = idx === activeStep;
          return (
            <div
              key={item.step}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 10px',
                borderRadius: '8px',
                background: isCurrent ? (isLight ? 'rgba(2,132,199,0.09)' : 'rgba(56,189,248,0.14)') : 'transparent',
                border: `1px solid ${isCurrent ? blue : 'transparent'}`,
              }}
            >
              <div>
                <div style={{ fontSize: '10.5px', fontWeight: 700, color: isCurrent ? blue : textPrimary }}>{item.step}</div>
                <div style={{ fontSize: '9.5px', color: textMuted, fontFamily: 'monospace' }}>{item.meta}</div>
              </div>
              <span style={{ fontSize: '10px', fontFamily: 'monospace', color: green, fontWeight: 700 }}>{item.latency}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
