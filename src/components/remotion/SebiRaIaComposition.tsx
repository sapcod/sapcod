'use client';

import React from 'react';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

export const SebiRaIaComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
  const isLight = theme === 'light';
  const loopFrame = frame % 480;
  const p = loopFrame / 480;
  const rad = p * Math.PI * 2;

  const bg = isLight
    ? 'radial-gradient(circle at 80% 15%, rgba(16, 185, 129, 0.10), transparent 52%), radial-gradient(circle at 15% 85%, rgba(2, 132, 199, 0.08), transparent 52%), #f8fafc'
    : 'radial-gradient(circle at 80% 15%, rgba(16, 185, 129, 0.16), transparent 52%), radial-gradient(circle at 15% 85%, rgba(56, 189, 248, 0.12), transparent 52%), #050811';
  const glass = isLight ? 'rgba(255, 255, 255, 0.92)' : 'rgba(13, 20, 36, 0.80)';
  const subGlass = isLight ? 'rgba(241, 245, 249, 0.9)' : 'rgba(255, 255, 255, 0.035)';
  const border = isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(255, 255, 255, 0.09)';
  const shadow = isLight ? '0 10px 28px -10px rgba(15, 23, 42, 0.09)' : '0 16px 36px -12px rgba(0, 0, 0, 0.65)';
  const textPrimary = isLight ? '#0f172a' : '#f8fafc';
  const textMuted = isLight ? '#64748b' : '#94a3b8';
  const green = isLight ? '#059669' : '#10b981';
  const blue = isLight ? '#0284c7' : '#38bdf8';

  // 6-Stage Client Onboarding Packet Progress (2 cycles per 8s loop)
  const pipeT = (p * 2) % 1;
  const activeStage = Math.floor(pipeT * 6);
  const stages = ['Lead', 'PAN OCR', 'DigiLocker', 'MITC eSign', '18% GST', 'Signals'];

  // Live P&L Bars
  const bars = [42, 58, 49, 72, 64, 84, 76, 94];
  const pnl = (482500 + Math.round(Math.sin(rad * 2) * 8500)).toLocaleString('en-IN');

  // Seamless Audit Vault Ticker
  const vaultLogs = [
    '✓ 01_KYC_PAN_DigiLocker • CVL KRA Verified',
    '✓ 02_MITC_12Page_eSign • ₹1.51L Fee Cap OK',
    '✓ 03_Research_Archive • 5-Yr Retention Synced',
    '✓ 04_Reg25_3_Audit_Vault • 8-Folder Export Ready',
  ];
  const scrollOffset = ((p * 2) % 1) * 100;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: bg,
        padding: '16px',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        color: textPrimary,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {/* Top Compliance Engine Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '9px 14px',
          background: glass,
          border: `1px solid ${border}`,
          borderRadius: '12px',
          boxShadow: shadow,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: green,
              boxShadow: `0 0 8px ${green}`,
            }}
          />
          <span style={{ fontSize: '10.5px', fontWeight: 700, letterSpacing: '0.06em' }}>
            SEBI REG 25(3) ENGINE
          </span>
        </div>
        <span
          style={{
            fontSize: '10px',
            fontFamily: 'monospace',
            fontWeight: 700,
            color: green,
            background: isLight ? 'rgba(5,150,105,0.09)' : 'rgba(16,185,129,0.14)',
            padding: '3px 9px',
            borderRadius: '999px',
          }}
        >
          AUDIT SCORE: 100%
        </span>
      </div>

      {/* 6-Stage Client Onboarding & KYC Flow */}
      <div
        style={{
          background: glass,
          border: `1px solid ${border}`,
          borderRadius: '12px',
          padding: '12px 14px',
          boxShadow: shadow,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', fontWeight: 700, color: textMuted, marginBottom: '8px' }}>
          <span>6-STAGE AUTOMATED ONBOARDING PIPELINE</span>
          <span style={{ color: blue, fontFamily: 'monospace' }}>₹1.51L CAP GUARD</span>
        </div>

        <svg width="100%" height="62" viewBox="0 0 480 62" style={{ display: 'block' }}>
          {/* Base Track */}
          <line x1="32" y1="22" x2="448" y2="22" stroke={border} strokeWidth="2.5" />
          {/* Active Progress Track */}
          <line x1="32" y1="22" x2={32 + pipeT * 416} y2="22" stroke={green} strokeWidth="2.8" />
          {/* Moving Glow Packet */}
          <circle cx={32 + pipeT * 416} cy="22" r="4.5" fill={green} />
          <circle cx={32 + pipeT * 416} cy="22" r="9" fill={green} opacity="0.25" />

          {stages.map((label, idx) => {
            const cx = 32 + idx * 83.2;
            const isDone = idx <= activeStage;
            return (
              <g key={label}>
                <circle
                  cx={cx}
                  cy="22"
                  r="10"
                  fill={isDone ? green : isLight ? '#ffffff' : '#0f172a'}
                  stroke={isDone ? green : border}
                  strokeWidth="1.5"
                />
                <text
                  x={cx}
                  y="25.5"
                  textAnchor="middle"
                  fill={isDone ? '#ffffff' : textMuted}
                  fontSize="9"
                  fontWeight="800"
                >
                  {idx + 1}
                </text>
                <text
                  x={cx}
                  y="48"
                  textAnchor="middle"
                  fill={isDone ? textPrimary : textMuted}
                  fontSize="8.5"
                  fontWeight="700"
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Live Signal Desk & Verified P&L Sync */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '10px' }}>
        <div
          style={{
            background: glass,
            border: `1px solid ${border}`,
            borderRadius: '12px',
            padding: '11px 12px',
            boxShadow: shadow,
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', fontWeight: 700, color: textMuted }}>
            <span>LIVE SIGNAL DESK</span>
            <span style={{ color: blue, fontFamily: 'monospace' }}>TELEGRAM SYNC</span>
          </div>
          <div style={{ padding: '6px 8px', borderRadius: '7px', background: subGlass, display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontFamily: 'monospace' }}>
            <span style={{ fontWeight: 700 }}>NIFTY 24,850 CE</span>
            <span style={{ color: green, fontWeight: 800 }}>+24.2%</span>
          </div>
          <div style={{ padding: '6px 8px', borderRadius: '7px', background: subGlass, display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontFamily: 'monospace' }}>
            <span style={{ fontWeight: 700 }}>BANKNIFTY 52,400 PE</span>
            <span style={{ color: green, fontWeight: 800 }}>+18.6%</span>
          </div>
        </div>

        <div
          style={{
            background: glass,
            border: `1px solid ${border}`,
            borderRadius: '12px',
            padding: '11px 12px',
            boxShadow: shadow,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ fontSize: '9.5px', fontWeight: 700, color: textMuted }}>VERIFIED P&amp;L LEDGER</div>
          <div style={{ fontSize: '16px', fontWeight: 800, color: green }}>+₹{pnl}</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '32px' }}>
            {bars.map((b, i) => {
              const h = Math.round(((b + Math.sin(rad * 2 + i) * 6) / 100) * 30);
              return (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: `${Math.max(8, h)}px`,
                    borderRadius: '2px',
                    background: i % 2 === 0 ? blue : green,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Scrolling 8-Folder Audit Vault Ticker */}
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
            {[...vaultLogs, ...vaultLogs].map((log, i) => (
              <div key={i} style={{ height: '18px', lineHeight: '18px', fontSize: '10px', fontFamily: 'monospace', color: textPrimary, whiteSpace: 'nowrap' }}>
                {log}
              </div>
            ))}
          </div>
        </div>
        <span style={{ fontSize: '9.5px', fontWeight: 700, color: green, fontFamily: 'monospace', marginLeft: '10px' }}>
          18% GST PDF
        </span>
      </div>
    </div>
  );
};
