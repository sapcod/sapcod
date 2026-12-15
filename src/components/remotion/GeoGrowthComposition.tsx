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
  const amber = '#f59e0b';

  // Live animated telemetry curves
  const count = 22;
  const pts = Array.from({ length: count }, (_, i) => {
    const x = 8 + (i / (count - 1)) * 412;
    const yAi = 82 - i * 3.0 + Math.sin(rad * 2 + i * 0.42) * 3.4;
    const ySeo = 90 - i * 1.7 + Math.cos(rad * 2 + i * 0.35) * 2.4;
    return { x, yAi: Math.max(12, yAi), ySeo: Math.max(24, ySeo) };
  });

  const aiLine = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.yAi.toFixed(1)}`).join(' ');
  const aiArea = `${aiLine} L 420 100 L 8 100 Z`;
  const seoLine = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.ySeo.toFixed(1)}`).join(' ');

  const scanT = 0.5 - 0.5 * Math.cos(rad);
  const idx = Math.min(count - 1, Math.floor(scanT * (count - 1)));
  const activePt = pts[idx];
  const roasVal = (3.8 + ((100 - activePt.yAi) / 90) * 2.4).toFixed(1);

  // Live floating particles moving along the funnel pipeline
  const particle1X = ((frame * 2.4) % 100);
  const particle2X = ((frame * 2.4 + 33) % 100);
  const particle3X = ((frame * 2.4 + 66) % 100);
  const pulseScale = 1 + 0.16 * Math.sin(rad * 6);

  // Live practical lead qualification feed
  const livePipeline = [
    {
      label: 'Meta + Google Ads',
      metric: `${Math.round(380 + Math.sin(rad * 2) * 24)} Leads`,
      sub: '₹248 Avg CPL',
      color: blue,
    },
    {
      label: '30s AI WhatsApp Bot',
      metric: `${Math.round(92 + Math.cos(rad * 2) * 4)}% Qualified`,
      sub: 'Zero Lead Leak',
      color: green,
    },
    {
      label: 'AI Search (GEO)',
      metric: `${Math.round(86 + Math.sin(rad * 3) * 4)}% Cited`,
      sub: 'ChatGPT + Gemini',
      color: purple,
    },
  ];

  const liveRevLakhs = (14.2 + Math.sin(rad * 2) * 1.1).toFixed(1);
  const liveDeals = Math.round(42 + Math.cos(rad * 2) * 4);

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
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Top Live Status Header */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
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
            LIVE 24/7 GROWTH &amp; ROI ENGINE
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
          {roasVal}x BLENDED ROAS
        </span>
      </div>

      {/* Live Revenue & GEO Curve */}
      <div
        style={{
          background: panelBg,
          border: `1px solid ${border}`,
          borderRadius: '8px',
          padding: '9px 11px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '9px',
            fontFamily: 'monospace',
            marginBottom: '4px',
          }}
        >
          <span style={{ color: textMuted, fontWeight: 700 }}>
            AI FUNNEL REVENUE VELOCITY VS LEGACY ADS
          </span>
          <span style={{ color: cyan, fontWeight: 800 }}>+40% CONV. LIFT</span>
        </div>
        <svg width="100%" height="96" viewBox="0 0 480 96" style={{ display: 'block' }}>
          <defs>
            <linearGradient id="sapcodGrowthGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={cyan} stopOpacity="0.34" />
              <stop offset="100%" stopColor={teal} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[20, 44, 68].map((y, i) => (
            <g key={y}>
              <line x1="8" y1={y} x2="420" y2={y} stroke={gridColor} strokeWidth="1" />
              <text x="426" y={y + 3} fill={textMuted} fontSize="8" fontFamily="monospace">
                {['₹18L', '₹12L', '₹6L'][i]}
              </text>
            </g>
          ))}
          <path d={aiArea} fill="url(#sapcodGrowthGrad)" />
          <path d={seoLine} fill="none" stroke={amber} strokeWidth="1.4" strokeDasharray="4 4" opacity="0.85" />
          <path d={aiLine} fill="none" stroke={cyan} strokeWidth="2.4" strokeLinecap="round" />

          {/* Live animated particle dots traveling along the pipeline */}
          {[0.18, 0.52, 0.84].map((offset, i) => {
            const pIdx = Math.min(count - 1, Math.floor(((scanT + offset) % 1) * (count - 1)));
            const pt = pts[pIdx];
            return <circle key={i} cx={pt.x} cy={pt.yAi} r="2.2" fill={green} opacity="0.85" />;
          })}

          <line
            x1={activePt.x}
            y1="6"
            x2={activePt.x}
            y2="92"
            stroke={textMuted}
            strokeDasharray="2 2"
            strokeWidth="1"
          />
          <circle cx={activePt.x} cy={activePt.yAi} r="4.5" fill={teal} stroke="#fff" strokeWidth="1.5" />
          <rect x="423" y={activePt.yAi - 7} width="50" height="14" rx="3" fill={teal} />
          <text
            x="448"
            y={activePt.yAi + 3}
            textAnchor="middle"
            fill="#fff"
            fontSize="8"
            fontWeight="800"
            fontFamily="monospace"
          >
            {roasVal}x
          </text>
        </svg>
      </div>

      {/* Live Practical Particle Funnel Flow (Ads -> 30s WhatsApp AI -> Booked Call) */}
      <div
        style={{
          background: panelBg,
          border: `1px solid ${border}`,
          borderRadius: '8px',
          padding: '9px 11px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <span style={{ fontSize: '9px', fontWeight: 800, color: textMuted, letterSpacing: '0.04em' }}>
            LIVE LEAD PIPELINE (ZERO LEAKAGE)
          </span>
          <span style={{ fontSize: '9px', fontWeight: 700, color: green }}>28s Avg Reply</span>
        </div>

        <div style={{ position: 'relative', height: '6px', borderRadius: '999px', background: isLight ? '#e2e8f0' : '#1e293b', overflow: 'hidden', marginBottom: '8px' }}>
          <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg, ${blue}, ${cyan}, ${green})`, opacity: 0.35 }} />
          {[particle1X, particle2X, particle3X].map((leftPct, i) => (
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
          {livePipeline.map((item) => (
            <div
              key={item.label}
              style={{
                padding: '6px 7px',
                borderRadius: '6px',
                background: isLight ? '#f8fafc' : '#161e2e',
                border: `1px solid ${border}`,
              }}
            >
              <div style={{ fontSize: '8.5px', color: textMuted, fontWeight: 700 }}>{item.label}</div>
              <div style={{ fontSize: '11.5px', fontWeight: 800, color: item.color, marginTop: '1px' }}>{item.metric}</div>
              <div style={{ fontSize: '8px', color: textMuted }}>{item.sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom KPI Strip in Indian Rupees */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
        <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '7px 10px' }}>
          <div style={{ fontSize: '8.5px', color: textMuted, fontWeight: 700 }}>PIPELINE VALUE</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: green }}>₹{liveRevLakhs}L</div>
        </div>
        <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '7px 10px' }}>
          <div style={{ fontSize: '8.5px', color: textMuted, fontWeight: 700 }}>BOOKED CALLS</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: cyan }}>{liveDeals}/mo</div>
        </div>
        <div style={{ background: panelBg, border: `1px solid ${border}`, borderRadius: '8px', padding: '7px 10px' }}>
          <div style={{ fontSize: '8.5px', color: textMuted, fontWeight: 700 }}>AI SEARCH CITATIONS</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: purple }}>+312%</div>
        </div>
      </div>
    </div>
  );
};
