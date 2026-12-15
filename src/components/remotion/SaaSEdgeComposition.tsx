'use client';

import React from 'react';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

export const SaaSEdgeComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
  const isLight = theme === 'light';
  const loopFrame = frame % 480;
  const p = loopFrame / 480;
  const rad = p * Math.PI * 2;

  const bg = isLight ? '#f1f5f9' : '#080c12';
  const panelBg = isLight ? '#ffffff' : '#111622';
  const border = isLight ? '#dce7ee' : '#1f293b';
  const gridColor = isLight ? 'rgba(11, 93, 107, 0.06)' : 'rgba(69, 196, 214, 0.07)';
  const textPrimary = isLight ? '#0f172a' : '#e2e8f0';
  const textMuted = isLight ? '#64748b' : '#94a3b8';

  const teal = '#0B5D6B';
  const cyan = '#45C4D6';
  const green = '#059669';
  const blue = '#2962ff';
  const purple = '#7c3aed';

  const numPts = 28;
  const pts = Array.from({ length: numPts }, (_, i) => {
    const x = 8 + (i / (numPts - 1)) * 412;
    const phase = (i / numPts) * Math.PI * 3.5 - rad * 2;
    const y1 = 50 + Math.sin(phase) * 14 + Math.cos(phase * 1.4 + rad) * 6;
    const y2 = 72 + Math.cos(phase * 0.9 + 1.1) * 9;
    const barH = 5 + Math.abs(Math.sin(phase * 1.3)) * 14;
    return { x, y1: Math.max(12, y1), y2: Math.max(22, y2), barH };
  });

  const line1 = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y1.toFixed(1)}`).join(' ');
  const area1 = `${line1} L 420 100 L 8 100 Z`;
  const line2 = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y2.toFixed(1)}`).join(' ');

  const scanT = 0.5 - 0.5 * Math.cos(rad);
  const scanIdx = Math.min(numPts - 1, Math.floor(scanT * (numPts - 1)));
  const tracker = pts[scanIdx];

  const rps = Math.floor(1720 + (90 - tracker.y1) * 14);
  const ttfb = (9.2 + Math.cos(rad * 2) * 0.6).toFixed(1);
  const mrrInr = (485000 + Math.round(Math.sin(rad) * 12500 + 12500)).toLocaleString('en-IN');
  const pulseScale = 1 + 0.16 * Math.sin(rad * 6);

  const packet1 = (frame * 2.3) % 100;
  const packet2 = (frame * 2.3 + 33) % 100;
  const packet3 = (frame * 2.3 + 66) % 100;

  const stackNodes = [
    { label: 'Next.js 15 Edge', metric: '98/100', sub: 'Core Web Vitals', color: cyan },
    { label: 'Razorpay + GST', metric: 'Auto-Sync', sub: 'Sub + Invoicing', color: green },
    { label: 'WhatsApp AI CRM', metric: '24/7 Live', sub: 'Zero Lead Leak', color: purple },
  ];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: bg,
        padding: '12px',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        color: textPrimary,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        boxSizing: 'border-box',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {/* Top Production Cluster Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '7px 11px',
          background: panelBg,
          border: `1px solid ${border}`,
          borderRadius: '8px',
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
          <span style={{ fontSize: '10px', fontFamily: 'monospace', fontWeight: 800 }}>
            prod-saas.sapcod.io • LIVE
          </span>
        </div>
        <span
          style={{
            fontSize: '9.5px',
            fontWeight: 800,
            fontFamily: 'monospace',
            color: green,
            background: isLight ? '#ECFDF5' : 'rgba(5,150,105,0.16)',
            padding: '2px 7px',
            borderRadius: '999px',
          }}
        >
          HTTP/3 • 99.98% SLA
        </span>
      </div>

      {/* Live Throughput & Latency Telemetry Chart */}
      <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '9px 11px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', fontSize: '9px', fontFamily: 'monospace' }}>
          <span style={{ color: textMuted, fontWeight: 700 }}>LIVE TENANT REQUESTS &amp; API LATENCY</span>
          <div style={{ display: 'flex', gap: '10px', fontWeight: 800 }}>
            <span style={{ color: cyan }}>● {rps} req/s</span>
            <span style={{ color: purple }}>● P95 {ttfb}ms</span>
          </div>
        </div>

        <svg width="100%" height="102" viewBox="0 0 480 102" style={{ display: 'block' }}>
          <defs>
            <linearGradient id="tvSaasAreaV2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={cyan} stopOpacity="0.34" />
              <stop offset="100%" stopColor={teal} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[20, 46, 72].map((y, i) => (
            <g key={y}>
              <line x1="8" y1={y} x2="420" y2={y} stroke={gridColor} strokeWidth="1" />
              <text x="426" y={y + 3} fill={textMuted} fontSize="8" fontFamily="monospace">
                {['2.2K', '1.8K', '1.4K'][i]}
              </text>
            </g>
          ))}

          {pts.map((pt, i) => (
            <rect key={i} x={pt.x - 2} y={98 - pt.barH} width="4.5" height={pt.barH} fill={blue} opacity="0.24" rx="1" />
          ))}

          <path d={area1} fill="url(#tvSaasAreaV2)" />
          <path d={line2} fill="none" stroke={purple} strokeWidth="1.5" strokeDasharray="4 4" />
          <path d={line1} fill="none" stroke={cyan} strokeWidth="2.3" strokeLinecap="round" />

          {[0.2, 0.55, 0.85].map((offset, i) => {
            const pIdx = Math.min(numPts - 1, Math.floor(((scanT + offset) % 1) * (numPts - 1)));
            const pt = pts[pIdx];
            return <circle key={i} cx={pt.x} cy={pt.y1} r="2.2" fill={green} opacity="0.9" />;
          })}

          <line x1={tracker.x} y1="6" x2={tracker.x} y2="96" stroke={textMuted} strokeDasharray="2 2" strokeWidth="1" />
          <circle cx={tracker.x} cy={tracker.y1} r="4.2" fill={teal} stroke="#fff" strokeWidth="1.5" />

          <rect x="423" y={tracker.y1 - 7} width="50" height="14" rx="3" fill={teal} />
          <text x="448" y={tracker.y1 + 3} textAnchor="middle" fill="#fff" fontSize="8" fontWeight="800" fontFamily="monospace">
            {rps}
          </text>
        </svg>
      </div>

      {/* Live 4-Sprint Build & Revenue Stack Flow */}
      <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '9px 11px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <span style={{ fontSize: '9px', fontWeight: 800, color: textMuted, letterSpacing: '0.04em' }}>
            INDIA-READY SAAS &amp; MONETIZATION PIPELINE
          </span>
          <span style={{ fontSize: '9px', fontWeight: 700, color: green }}>30-Day Launch</span>
        </div>

        <div style={{ position: 'relative', height: '6px', borderRadius: '999px', background: isLight ? '#e2e8f0' : '#1e293b', overflow: 'hidden', marginBottom: '8px' }}>
          <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg, ${teal}, ${cyan}, ${green})`, opacity: 0.35 }} />
          {[packet1, packet2, packet3].map((leftPct, i) => (
            <span
              key={i}
              style={{
                position: 'absolute',
                top: '0',
                left: `${leftPct}%`,
                width: '16px',
                height: '6px',
                borderRadius: '999px',
                background: i === 0 ? cyan : i === 1 ? green : '#ffffff',
                boxShadow: `0 0 8px ${cyan}`,
              }}
            />
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
          {stackNodes.map((node) => (
            <div key={node.label} style={{ padding: '6px 7px', borderRadius: '6px', background: isLight ? '#f8fafc' : '#161e2e', border: `1px solid ${border}` }}>
              <div style={{ fontSize: '8.5px', color: textMuted, fontWeight: 700 }}>{node.label}</div>
              <div style={{ fontSize: '11.5px', fontWeight: 800, color: node.color, marginTop: '1px' }}>{node.metric}</div>
              <div style={{ fontSize: '8px', color: textMuted }}>{node.sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Telemetry Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
        <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '7px 10px' }}>
          <div style={{ fontSize: '8.5px', color: textMuted, fontWeight: 700 }}>EDGE TTFB</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: cyan }}>{ttfb}ms</div>
        </div>
        <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '7px 10px' }}>
          <div style={{ fontSize: '8.5px', color: textMuted, fontWeight: 700 }}>CODE OWNERSHIP</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: green }}>100% IP</div>
        </div>
        <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '7px 10px' }}>
          <div style={{ fontSize: '8.5px', color: textMuted, fontWeight: 700 }}>LIVE MRR</div>
          <div style={{ fontSize: '14.5px', fontWeight: 800, color: purple }}>₹{mrrInr}</div>
        </div>
      </div>
    </div>
  );
};
