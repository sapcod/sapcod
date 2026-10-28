'use client';

import React from 'react';
import { interpolate, spring } from 'remotion';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

export const AlgoTradingComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
  const isLight = theme === 'light';

  // 480-frame loop (8.0s at 60fps - slower, relaxed)
  const loopFrame = frame % 480;
  const loopProgress = loopFrame / 480;
  const loopRad = loopProgress * Math.PI * 2;

  // ==========================================
  // 1. FLY-IN CHOREOGRAPHY (Slower, relaxed springs)
  // ==========================================
  const headerSpring = spring({
    frame: loopFrame,
    fps: 60,
    config: { damping: 15, mass: 1.0, stiffness: 65 },
  });

  const chartSpring = spring({
    frame: Math.max(0, loopFrame - 15),
    fps: 60,
    config: { damping: 15, stiffness: 65 },
  });

  const footerSpring = spring({
    frame: Math.max(0, loopFrame - 50),
    fps: 60,
    config: { damping: 15, stiffness: 60 },
  });

  // ==========================================
  // 2. LOOP TRANSITION (Frames 445 -> 475)
  // ==========================================
  const loopFade = interpolate(loopFrame, [445, 475], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // ==========================================
  // 3. CONTINUOUS RELAXED ANIMATED STATE
  // ==========================================
  const floatY = Math.sin(loopRad) * 4;

  // Slower Sweeping Laser Scanner
  const laserY = interpolate(loopFrame % 240, [0, 240], [-20, 460]);

  // Slower Live Price Ticker Fluctuation ($67,420 -> $67,580)
  const priceOffset = Math.floor(Math.sin(loopRad * 3) * 70 + Math.cos(loopRad * 5) * 35);
  const currentPrice = 67450 + priceOffset;
  const isPriceUp = priceOffset >= 0;

  // 12 Candlesticks Data & Dynamic Oscillation
  const rawCandles = [
    { open: 40, close: 58, high: 66, low: 35, bull: true },
    { open: 58, close: 52, high: 62, low: 48, bull: false },
    { open: 52, close: 68, high: 75, low: 49, bull: true },
    { open: 68, close: 82, high: 88, low: 64, bull: true },
    { open: 82, close: 74, high: 86, low: 70, bull: false },
    { open: 74, close: 88, high: 94, low: 72, bull: true },
    { open: 88, close: 84, high: 90, low: 78, bull: false },
    { open: 84, close: 96, high: 104, low: 80, bull: true },
    { open: 96, close: 90, high: 100, low: 86, bull: false },
    { open: 90, close: 108, high: 114, low: 88, bull: true },
    { open: 108, close: 102, high: 112, low: 98, bull: false },
    { open: 102, close: 118, high: 124, low: 99, bull: true },
  ];

  // Moving Average Line Tracker X (cycles every 240 frames)
  const trackerX = interpolate(loopFrame % 240, [0, 240], [20, 440]);
  const trackerY = 65 + Math.sin(trackerX / 60 + frame * 0.06) * 16;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: isLight
          ? 'radial-gradient(circle at 50% 20%, #ffffff 0%, #f0fdf4 60%, #dcfce7 100%)'
          : 'radial-gradient(circle at 50% 20%, #061d15 0%, #030a07 75%, #010403 100%)',
        padding: '22px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        boxSizing: 'border-box',
        position: 'relative',
        overflow: 'hidden',
        color: isLight ? '#0f172a' : '#f8fafc',
        opacity: loopFade,
        perspective: '1200px',
      }}
    >
      {/* Dynamic Emerald Grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: isLight
            ? 'linear-gradient(rgba(16, 185, 129, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(16, 185, 129, 0.08) 1px, transparent 1px)'
            : 'linear-gradient(rgba(16, 185, 129, 0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(16, 185, 129, 0.12) 1px, transparent 1px)',
          backgroundSize: '25px 25px',
          opacity: 0.75,
          transform: `translateY(${((frame * 0.4) % 25)}px)`,
          pointerEvents: 'none',
        }}
      />

      {/* Emerald Laser Scanner */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${laserY}px`,
          height: '2px',
          background: isLight
            ? 'linear-gradient(90deg, transparent, #059669 30%, #34d399 50%, #059669 70%, transparent)'
            : 'linear-gradient(90deg, transparent, #10b981 30%, #ffffff 50%, #10b981 70%, transparent)',
          boxShadow: isLight
            ? '0 0 14px 2px rgba(5, 150, 105, 0.6)'
            : '0 0 20px 4px rgba(16, 185, 129, 0.9)',
          opacity: 0.85,
          pointerEvents: 'none',
          zIndex: 6,
        }}
      />

      {/* 1. TOP TICKER HEADER */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 16px',
          background: isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(10, 24, 18, 0.92)',
          borderRadius: '14px',
          border: isLight ? '1.5px solid rgba(16, 185, 129, 0.28)' : '1px solid rgba(16, 185, 129, 0.35)',
          backdropFilter: 'blur(16px)',
          zIndex: 3,
          boxShadow: isLight ? '0 6px 20px rgba(16, 185, 129, 0.1)' : '0 10px 25px rgba(0, 0, 0, 0.5)',
          transform: `translate3d(0, ${(1 - headerSpring) * -70}px, 0)`,
          opacity: headerSpring,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <i className="fas fa-bolt" style={{ color: '#10b981', fontSize: '0.9rem' }}></i>
          <span style={{ fontSize: '0.84rem', fontWeight: 900, color: isLight ? '#047857' : '#34d399', letterSpacing: '0.6px' }}>
            BTC/USDT PERP
          </span>
          <span
            style={{
              fontSize: '0.92rem',
              fontWeight: 900,
              fontFamily: 'monospace',
              color: isPriceUp ? '#10b981' : '#ef4444',
              transition: 'color 0.25s ease',
            }}
          >
            ${currentPrice.toLocaleString()}
          </span>
        </div>

        <div
          style={{
            fontSize: '0.72rem',
            fontWeight: 800,
            color: isLight ? '#047857' : '#a7f3d0',
            background: isLight ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.2)',
            padding: '4px 12px',
            borderRadius: '16px',
            border: isLight ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(16, 185, 129, 0.4)',
            fontFamily: 'monospace',
          }}
        >
          0.42ms HFT BRIDGE
        </div>
      </div>

      {/* 2. 12 CANDLESTICKS CHART */}
      <div
        style={{
          background: isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(8, 20, 15, 0.88)',
          borderRadius: '16px',
          padding: '12px 14px',
          border: isLight ? '1.5px solid rgba(16, 185, 129, 0.28)' : '1px solid rgba(16, 185, 129, 0.35)',
          boxShadow: isLight ? '0 10px 25px rgba(16, 185, 129, 0.1)' : '0 12px 30px rgba(0, 0, 0, 0.5)',
          zIndex: 3,
          position: 'relative',
          overflow: 'hidden',
          transform: `translate3d(0, ${floatY + (1 - chartSpring) * 80}px, 0)`,
          opacity: chartSpring,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 800, color: isLight ? '#047857' : '#34d399' }}>
            // 1-SEC ALGO CANDLESTICK FEED
          </span>
          <span style={{ fontSize: '0.7rem', color: '#10b981', fontWeight: 700 }}>
            ● SMA(20) Crossing
          </span>
        </div>

        <svg width="100%" height="135" viewBox="0 0 460 135" style={{ overflow: 'visible' }}>
          <line x1="0" y1="35" x2="460" y2="35" stroke={isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.07)'} strokeDasharray="3 3" />
          <line x1="0" y1="75" x2="460" y2="75" stroke={isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.07)'} strokeDasharray="3 3" />
          <line x1="0" y1="115" x2="460" y2="115" stroke={isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.07)'} strokeDasharray="3 3" />

          {/* Slower staggered candle reveals (every 3 frames) */}
          {rawCandles.map((c, i) => {
            const candleSpring = spring({
              frame: Math.max(0, loopFrame - 10 - i * 3),
              fps: 60,
              config: { damping: 15, stiffness: 75 },
            });

            const candleX = 22 + i * 36;
            const isBull = c.bull;
            const candleColor = isBull ? '#10b981' : '#ef4444';

            const dynamicJitter = i === 11 ? Math.sin(loopRad * 3.5) * 5 : 0;
            const topY = 130 - (Math.max(c.open, c.close) + dynamicJitter) * candleSpring;
            const botY = 130 - (Math.min(c.open, c.close)) * candleSpring;
            const highY = 130 - (c.high + dynamicJitter) * candleSpring;
            const lowY = 130 - c.low * candleSpring;
            const height = Math.max(4, botY - topY);

            return (
              <g key={i}>
                <line
                  x1={candleX + 11}
                  y1={highY}
                  x2={candleX + 11}
                  y2={lowY}
                  stroke={candleColor}
                  strokeWidth="1.5"
                />
                <rect
                  x={candleX}
                  y={topY}
                  width="22"
                  height={height}
                  rx="3"
                  fill={candleColor}
                  style={{ filter: isBull ? 'drop-shadow(0 0 6px rgba(16, 185, 129, 0.4))' : 'drop-shadow(0 0 6px rgba(239, 68, 68, 0.4))' }}
                />
              </g>
            );
          })}

          <path
            d="M 20,95 Q 120,80 220,65 T 440,35"
            fill="none"
            stroke={isLight ? '#0284c7' : '#38bdf8'}
            strokeWidth="2.5"
            style={{ filter: 'drop-shadow(0 0 6px #38bdf8)' }}
          />

          <circle
            cx={trackerX}
            cy={trackerY}
            r="6"
            fill="#ffffff"
            stroke="#0284c7"
            strokeWidth="2.5"
            style={{ filter: 'drop-shadow(0 0 8px #38bdf8)' }}
          />
        </svg>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '8px',
            paddingTop: '6px',
            borderTop: isLight ? '1px solid rgba(0,0,0,0.06)' : '1px solid rgba(255,255,255,0.08)',
            fontSize: '0.72rem',
            fontFamily: 'monospace',
          }}
        >
          <span style={{ color: isLight ? '#047857' : '#a7f3d0' }}>
            EXEC: <strong style={{ color: '#10b981' }}>BUY 0.50 BTC @ ${currentPrice} [FILLED]</strong>
          </span>
          <span style={{ color: '#10b981', fontWeight: 800 }}>SLIPPAGE: 0.00%</span>
        </div>
      </div>

      {/* 3. BOTTOM RISK KILL-SWITCH */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          zIndex: 3,
          transform: `translate3d(0, ${(1 - footerSpring) * 60}px, 0)`,
          opacity: footerSpring,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: isLight ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.22)',
            border: isLight ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(16, 185, 129, 0.45)',
            padding: '7px 14px',
            borderRadius: '24px',
            fontSize: '0.74rem',
            fontWeight: 800,
            color: isLight ? '#047857' : '#6ee7b7',
          }}
        >
          <span style={{ fontSize: '0.95rem' }}>🛡️</span>
          <span>Risk Kill-Switch Active (&lt; 2.5% Max DD)</span>
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          {['FIX 5.0', 'Kite/Binance', 'Async Python', 'Zero-Lag WS'].map((tech) => (
            <span
              key={tech}
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: isLight ? '#047857' : '#a7f3d0',
                background: isLight ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.16)',
                padding: '4px 10px',
                borderRadius: '16px',
                border: isLight ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid rgba(16, 185, 129, 0.35)',
              }}
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
