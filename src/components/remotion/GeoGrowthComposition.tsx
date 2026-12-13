'use client';

import React from 'react';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

export const GeoGrowthComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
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
  const green = '#089981';
  const blue = '#2962ff';
  const purple = '#7c3aed';

  const count = 20;
  const pts = Array.from({ length: count }, (_, i) => {
    const x = 8 + (i / (count - 1)) * 415;
    const yAi = 84 - i * 3.1 + Math.sin(rad * 2 + i * 0.45) * 3.5;
    const ySeo = 92 - i * 1.8 + Math.cos(rad * 2 + i * 0.35) * 2.5;
    return { x, yAi: Math.max(12, yAi), ySeo: Math.max(24, ySeo) };
  });

  const aiLine = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.yAi.toFixed(1)}`).join(' ');
  const aiArea = `${aiLine} L 423 102 L 8 102 Z`;
  const seoLine = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.ySeo.toFixed(1)}`).join(' ');

  const scanT = 0.5 - 0.5 * Math.cos(rad);
  const idx = Math.min(count - 1, Math.floor(scanT * (count - 1)));
  const activePt = pts[idx];
  const scoreVal = Math.round(45 + ((102 - activePt.yAi) / 90) * 55);

  const aiEngines = [
    { name: 'Google AI Overviews', share: 88 + Math.round(Math.sin(rad * 2) * 3), c: blue },
    { name: 'ChatGPT Search', share: 83 + Math.round(Math.cos(rad * 2) * 3), c: green },
    { name: 'Perplexity Citations', share: 77 + Math.round(Math.sin(rad * 3) * 3), c: purple },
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
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 12px', background: panelBg, border: `1px solid ${border}`, borderRadius: '8px' }}>
        <span style={{ fontSize: '10.5px', fontWeight: 700, letterSpacing: '0.04em' }}>GEO &amp; AI SEARCH TELEMETRY</span>
        <span style={{ fontSize: '10px', fontFamily: 'monospace', color: green, fontWeight: 700 }}>+312% ORGANIC ROI</span>
      </div>

      {/* Multi-Curve GEO vs SEO Chart with Axis Grid */}
      <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '10px 12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', fontFamily: 'monospace', marginBottom: '4px' }}>
          <span style={{ color: textMuted, fontWeight: 700 }}>AI CITATION SHARE VS ORGANIC BASELINE</span>
          <span style={{ color: purple, fontWeight: 700 }}>+4.6x CTR</span>
        </div>
        <svg width="100%" height="106" viewBox="0 0 480 106" style={{ display: 'block' }}>
          <defs>
            <linearGradient id="tvGeoArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={purple} stopOpacity="0.32" />
              <stop offset="100%" stopColor={purple} stopOpacity="0.0" />
            </linearGradient>
          </defs>
          {[22, 48, 74].map((y, i) => (
            <g key={y}>
              <line x1="8" y1={y} x2="424" y2={y} stroke={gridColor} strokeWidth="1" />
              <text x="430" y={y + 3} fill={textMuted} fontSize="8" fontFamily="monospace">
                {['100%', '75%', '50%'][i]}
              </text>
            </g>
          ))}
          <path d={aiArea} fill="url(#tvGeoArea)" />
          <path d={seoLine} fill="none" stroke={blue} strokeWidth="1.5" strokeDasharray="4 4" />
          <path d={aiLine} fill="none" stroke={purple} strokeWidth="2.3" strokeLinecap="round" />
          <line x1={activePt.x} y1="6" x2={activePt.x} y2="100" stroke={textMuted} strokeDasharray="2 2" strokeWidth="1" />
          <circle cx={activePt.x} cy={activePt.yAi} r="4" fill={purple} stroke="#fff" strokeWidth="1.5" />
          <rect x="426" y={activePt.yAi - 7} width="46" height="14" rx="2" fill={purple} />
          <text x="449" y={activePt.yAi + 3} textAnchor="middle" fill="#fff" fontSize="8" fontWeight="700" fontFamily="monospace">
            {scoreVal}%
          </text>
        </svg>
      </div>

      {/* Engine Citation Bars */}
      <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '7px' }}>
        {aiEngines.map((eng) => (
          <div key={eng.name} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 600 }}>
              <span>{eng.name}</span>
              <span style={{ color: eng.c, fontFamily: 'monospace' }}>{eng.share}%</span>
            </div>
            <div style={{ height: '5px', background: isLight ? '#e2e8f0' : '#1e222d', borderRadius: '999px', overflow: 'hidden' }}>
              <div style={{ width: `${eng.share}%`, height: '100%', backgroundColor: eng.c, borderRadius: '999px' }} />
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
        <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '8px 10px' }}>
          <div style={{ fontSize: '9px', color: textMuted, fontWeight: 700 }}>TOP 3 KEYWORDS</div>
          <div style={{ fontSize: '17px', fontWeight: 800, color: blue }}>148</div>
        </div>
        <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '8px 10px' }}>
          <div style={{ fontSize: '9px', color: textMuted, fontWeight: 700 }}>CTR LIFT</div>
          <div style={{ fontSize: '17px', fontWeight: 800, color: green }}>+4.6x</div>
        </div>
        <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '8px 10px' }}>
          <div style={{ fontSize: '9px', color: textMuted, fontWeight: 700 }}>CAC DROP</div>
          <div style={{ fontSize: '17px', fontWeight: 800, color: purple }}>-42%</div>
        </div>
      </div>
    </div>
  );
};
