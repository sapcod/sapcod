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
    ? 'radial-gradient(circle at 80% 15%, rgba(69, 196, 214, 0.14), transparent 55%), #f1f5f9'
    : 'radial-gradient(circle at 80% 15%, rgba(124, 58, 237, 0.18), transparent 55%), #070b12';
  const glass = isLight ? '#ffffff' : '#111622';
  const border = isLight ? '#dce7ee' : '#1f293b';
  const textPrimary = isLight ? '#0f172a' : '#f1f5f9';
  const textMuted = isLight ? '#64748b' : '#94a3b8';

  const teal = '#0B5D6B';
  const cyan = '#45C4D6';
  const green = '#059669';
  const purple = '#7c3aed';

  const activeStep = Math.floor(p * 4) % 4;
  const voiceLatency = Math.round(372 + Math.sin(rad * 4) * 28);
  const pulseScale = 1 + 0.16 * Math.sin(rad * 6);
  const pulseT = (p * 4) % 1;

  const traceSteps = [
    { step: '1. Hinglish Voice + WhatsApp Intent', meta: `${voiceLatency}ms latency • Live Stream`, latency: `${voiceLatency}ms` },
    { step: '2. Private RAG & Doc Scanner', meta: 'GST Invoice + KYC • 99.4% accuracy', latency: '99.4%' },
    { step: '3. CRM / Tally Tool Execution', meta: 'BookSlot() + SyncInvoice()', latency: '112ms' },
    { step: '4. Smart Model Router & HITL', meta: 'Zero hallucination • -60% API cost', latency: 'VPC' },
  ];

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
      {/* Top Header */}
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
            AUTONOMOUS AI ORCHESTRATOR • VPC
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
          ZERO DATA RETENTION
        </span>
      </div>

      {/* Neural Agent Branching Graph SVG */}
      <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '10px', padding: '10px 12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
          <span style={{ fontSize: '9px', fontWeight: 700, color: textMuted, letterSpacing: '0.04em' }}>
            LIVE VOICE, RAG &amp; CRM ACTION GRAPH
          </span>
          {/* Live Voice Waveform Bars */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '2px', height: '14px' }}>
            {[0, 1, 2, 3, 4, 5].map((b) => {
              const h = 4 + Math.abs(Math.sin(rad * 6 + b * 0.9)) * 10;
              return (
                <span
                  key={b}
                  style={{
                    width: '2.5px',
                    height: `${h}px`,
                    borderRadius: '2px',
                    background: cyan,
                  }}
                />
              );
            })}
            <span style={{ fontSize: '8.5px', fontFamily: 'monospace', color: cyan, fontWeight: 800, marginLeft: '4px' }}>
              {voiceLatency}ms
            </span>
          </div>
        </div>

        <svg width="100%" height="88" viewBox="0 0 480 88" style={{ display: 'block' }}>
          <path d="M 72 44 Q 150 12 240 20" fill="none" stroke={border} strokeWidth="1.5" />
          <path d="M 72 44 Q 150 44 240 44" fill="none" stroke={border} strokeWidth="1.5" />
          <path d="M 72 44 Q 150 76 240 68" fill="none" stroke={border} strokeWidth="1.5" />
          <path d="M 240 20 Q 330 20 408 44" fill="none" stroke={border} strokeWidth="1.5" />
          <path d="M 240 44 L 408 44" fill="none" stroke={border} strokeWidth="1.5" />
          <path d="M 240 68 Q 330 68 408 44" fill="none" stroke={border} strokeWidth="1.5" />

          <circle cx={sx1} cy={sy1} r="3.5" fill={cyan} />
          <circle cx={sx1} cy={sy1} r="7.5" fill={cyan} opacity="0.22" />
          <circle cx={sx2} cy={sy2} r="3.5" fill={purple} />
          <circle cx={sx3} cy={sy3} r="3.5" fill={green} />
          <circle cx={sxOut} cy={syOut} r="4" fill={green} />

          <rect x="8" y="26" width="76" height="36" rx="8" fill={isLight ? '#f8fafc' : '#0f172a'} stroke={cyan} />
          <text x="46" y="47" textAnchor="middle" fill={textPrimary} fontSize="9.2" fontWeight="800">Voice / WA</text>

          {[
            { y: 4, label: 'Private RAG', c: cyan },
            { y: 30, label: 'CRM + Tally', c: purple },
            { y: 56, label: 'Guardrails', c: green },
          ].map((b) => (
            <g key={b.label}>
              <rect x="192" y={b.y} width="96" height="24" rx="6" fill={isLight ? '#f8fafc' : '#0f172a'} stroke={b.c} strokeOpacity="0.65" />
              <text x="240" y={b.y + 15.5} textAnchor="middle" fill={b.c} fontSize="9.2" fontWeight="800" fontFamily="monospace">
                {b.label}
              </text>
            </g>
          ))}

          <rect x="386" y="26" width="84" height="36" rx="8" fill={isLight ? '#ECFDF5' : '#0f172a'} stroke={green} />
          <text x="428" y="47" textAnchor="middle" fill={green} fontSize="9.2" fontWeight="800">Action Done</text>
        </svg>
      </div>

      {/* Live Execution Trace */}
      <div style={{ background: glass, border: `1px solid ${border}`, borderRadius: '10px', padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {traceSteps.map((item, idx) => {
          const isCurrent = idx === activeStep;
          return (
            <div
              key={item.step}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '5px 8px',
                borderRadius: '7px',
                background: isCurrent ? (isLight ? 'rgba(11,93,107,0.08)' : 'rgba(69,196,214,0.14)') : 'transparent',
                border: `1px solid ${isCurrent ? teal : 'transparent'}`,
              }}
            >
              <div>
                <div style={{ fontSize: '10px', fontWeight: 700, color: isCurrent ? (isLight ? teal : cyan) : textPrimary }}>{item.step}</div>
                <div style={{ fontSize: '8.8px', color: textMuted, fontFamily: 'monospace' }}>{item.meta}</div>
              </div>
              <span style={{ fontSize: '9.5px', fontFamily: 'monospace', color: green, fontWeight: 800 }}>{item.latency}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
