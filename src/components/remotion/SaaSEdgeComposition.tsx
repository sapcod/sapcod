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

  const bg = isLight ? '#f1f5f9' : '#0b0e14';
  const panelBg = isLight ? '#ffffff' : '#131722';
  const border = isLight ? '#e2e8f0' : '#242a38';
  const gridColor = isLight ? 'rgba(15, 23, 42, 0.05)' : 'rgba(255, 255, 255, 0.045)';
  const textPrimary = isLight ? '#0f172a' : '#d1d4dc';
  const textMuted = isLight ? '#64748b' : '#787b86';
  const blue = '#2962ff';
  const cyan = '#00bcd4';
  const green = '#089981';
  const purple = '#7c3aed';

  const numPts = 32;
  const pts = Array.from({ length: numPts }, (_, i) => {
    const x = 8 + (i / (numPts - 1)) * 415;
    const phase = (i / numPts) * Math.PI * 4 - rad * 2;
    const y1 = 56 + Math.sin(phase) * 16 + Math.cos(phase * 1.5 + rad) * 7;
    const y2 = 76 + Math.cos(phase * 0.8 + 1.2) * 10;
    const barH = 6 + Math.abs(Math.sin(phase * 1.2)) * 16;
    return { x, y1, y2, barH };
  });

  const line1 = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y1.toFixed(1)}`).join(' ');
  const area1 = `${line1} L 423 118 L 8 118 Z`;
  const line2 = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y2.toFixed(1)}`).join(' ');

  const scanT = 0.5 - 0.5 * Math.cos(rad);
  const scanIdx = Math.min(numPts - 1, Math.floor(scanT * (numPts - 1)));
  const tracker = pts[scanIdx];

  const rps = Math.floor(1640 + (90 - tracker.y1) * 14);
  const ttfb = (7.6 + Math.cos(rad * 2) * 0.4).toFixed(1);
  const mrr = (18420 + Math.round(Math.sin(rad) * 140 + 140)).toLocaleString();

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
      {/* Top Edge Console Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 12px', background: panelBg, border: `1px solid ${border}`, borderRadius: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: green }} />
          <span style={{ fontSize: '10.5px', fontFamily: 'monospace', fontWeight: 700 }}>https://edge.sapcod.io/v15</span>
        </div>
        <span style={{ fontSize: '10px', fontWeight: 700, fontFamily: 'monospace', color: green }}>
          HTTP/3 • 200 OK
        </span>
      </div>

      {/* Grafana / TradingView-Style Throughput & Latency Chart */}
      <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '10px 12px', flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', fontSize: '9.5px', fontFamily: 'monospace' }}>
          <span style={{ color: textMuted, fontWeight: 700 }}>EDGE REQUESTS/S &amp; P95 LATENCY</span>
          <div style={{ display: 'flex', gap: '10px', fontWeight: 700 }}>
            <span style={{ color: cyan }}>● {rps} req/s</span>
            <span style={{ color: purple }}>● P95 {ttfb}ms</span>
          </div>
        </div>

        <svg width="100%" height="150" viewBox="0 0 480 142" style={{ display: 'block' }}>
          <defs>
            <linearGradient id="tvSaasArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={cyan} stopOpacity="0.32" />
              <stop offset="100%" stopColor={cyan} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid + Right Y-Axis Scale */}
          {[22, 50, 78, 106].map((y, i) => (
            <g key={y}>
              <line x1="8" y1={y} x2="424" y2={y} stroke={gridColor} strokeWidth="1" />
              <text x="430" y={y + 3} fill={textMuted} fontSize="8.5" fontFamily="monospace">
                {['2.2K', '1.8K', '1.4K', '1.0K'][i]}
              </text>
            </g>
          ))}

          {/* Time Axis */}
          {['00:10', '00:20', '00:30', '00:40'].map((t, i) => (
            <text key={t} x={60 + i * 105} y="138" fill={textMuted} fontSize="8.5" fontFamily="monospace">
              {t}
            </text>
          ))}

          {/* Sub-chart Request Histogram Bars */}
          {pts.map((pt, i) => (
            <rect key={i} x={pt.x - 2} y={122 - pt.barH} width="4.5" height={pt.barH} fill={blue} opacity="0.28" rx="1" />
          ))}

          <path d={area1} fill="url(#tvSaasArea)" />
          <path d={line2} fill="none" stroke={purple} strokeWidth="1.6" strokeDasharray="4 4" />
          <path d={line1} fill="none" stroke={cyan} strokeWidth="2.2" strokeLinecap="round" />

          {/* Moving Crosshair + Right-Axis Highlight Pill */}
          <line x1={tracker.x} y1="8" x2={tracker.x} y2="124" stroke={textMuted} strokeDasharray="3 3" strokeWidth="1" />
          <line x1="8" y1={tracker.y1} x2="424" y2={tracker.y1} stroke={cyan} strokeDasharray="3 3" strokeWidth="1" opacity="0.7" />
          <circle cx={tracker.x} cy={tracker.y1} r="4" fill={cyan} stroke="#fff" strokeWidth="1.5" />

          <rect x="426" y={tracker.y1 - 8} width="50" height="16" rx="3" fill={cyan} />
          <text x="451" y={tracker.y1 + 3} textAnchor="middle" fill="#06121e" fontSize="8.5" fontWeight="800" fontFamily="monospace">
            {rps}
          </text>
        </svg>
      </div>

      {/* Bottom Telemetry Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
        <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '9px 11px' }}>
          <div style={{ fontSize: '9px', color: textMuted, fontWeight: 700 }}>EDGE TTFB</div>
          <div style={{ fontSize: '18px', fontWeight: 800, color: cyan }}>{ttfb}ms</div>
          <div style={{ fontSize: '9px', color: green, fontWeight: 600 }}>P95 Global</div>
        </div>
        <div style={{ background: panelBg, border: `1px solid ${green}55`, borderRadius: '8px', padding: '9px 11px' }}>
          <div style={{ fontSize: '9px', color: textMuted, fontWeight: 700 }}>LIGHTHOUSE</div>
          <div style={{ fontSize: '18px', fontWeight: 800, color: green }}>100/100</div>
          <div style={{ fontSize: '9px', color: textMuted }}>Core Web Vitals</div>
        </div>
        <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '9px 11px' }}>
          <div style={{ fontSize: '9px', color: textMuted, fontWeight: 700 }}>LIVE MRR</div>
          <div style={{ fontSize: '18px', fontWeight: 800, color: purple }}>${mrr}</div>
          <div style={{ fontSize: '9px', color: green, fontWeight: 600 }}>+38% MoM</div>
        </div>
      </div>
    </div>
  );
};
