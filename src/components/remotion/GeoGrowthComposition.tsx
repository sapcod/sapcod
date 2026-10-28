'use client';

import React from 'react';
import { interpolate, spring } from 'remotion';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

export const GeoGrowthComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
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

  const coreSpring = spring({
    frame: Math.max(0, loopFrame - 12),
    fps: 60,
    config: { damping: 14, mass: 1.0, stiffness: 70 },
  });

  const satSpring = spring({
    frame: Math.max(0, loopFrame - 24),
    fps: 60,
    config: { damping: 14, stiffness: 70 },
  });

  const gaugeSpring = spring({
    frame: Math.max(0, loopFrame - 38),
    fps: 60,
    config: { damping: 15, stiffness: 65 },
  });

  const footerSpring = spring({
    frame: Math.max(0, loopFrame - 52),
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

  // Slower Radar Sweep (was 2.2 -> now 1.1 degrees per frame)
  const radarAngle = (frame * 1.1) % 360;

  // Slower Sweeping Laser Scanner
  const laserY = interpolate(loopFrame % 240, [0, 240], [-20, 460]);

  // Dynamic ROI Multiplier Jitter (4.8x)
  const roiVal = (4.8 + Math.sin(loopRad * 2.5) * 0.08).toFixed(1);

  // Slower 4 Satellite Orbit Math (was 1.4 -> now 0.7 degrees per frame)
  const orbitBaseAngle = (frame * 0.7) * (Math.PI / 180);
  const orbitR = 85;
  const centerX = 230;
  const centerY = 65;

  const satellites = [
    { name: 'ChatGPT', icon: '🟢', color: '#10a37f' },
    { name: 'Perplexity', icon: '🔵', color: '#0ea5e9' },
    { name: 'Gemini', icon: '✨', color: '#3b82f6' },
    { name: 'Claude', icon: '🟠', color: '#d97706' },
  ];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: isLight
          ? 'radial-gradient(circle at 50% 20%, #ffffff 0%, #fffbeb 60%, #fef3c7 100%)'
          : 'radial-gradient(circle at 50% 20%, #2e1a05 0%, #120902 75%, #060300 100%)',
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
      {/* Matrix Grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: isLight
            ? 'linear-gradient(rgba(217, 119, 6, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(217, 119, 6, 0.08) 1px, transparent 1px)'
            : 'linear-gradient(rgba(245, 158, 11, 0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(245, 158, 11, 0.12) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
          opacity: 0.75,
          transform: `translateY(${((frame * 0.4) % 26)}px)`,
          pointerEvents: 'none',
        }}
      />

      {/* Gold Laser Scanner */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${laserY}px`,
          height: '2px',
          background: isLight
            ? 'linear-gradient(90deg, transparent, #d97706 30%, #fbbf24 50%, #d97706 70%, transparent)'
            : 'linear-gradient(90deg, transparent, #fbbf24 30%, #ffffff 50%, #fbbf24 70%, transparent)',
          boxShadow: isLight
            ? '0 0 14px 2px rgba(217, 119, 6, 0.6)'
            : '0 0 20px 4px rgba(251, 191, 36, 0.9)',
          opacity: 0.85,
          pointerEvents: 'none',
          zIndex: 6,
        }}
      />

      {/* 1. TOP HEADER */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 16px',
          background: isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(26, 15, 4, 0.92)',
          borderRadius: '14px',
          border: isLight ? '1.5px solid rgba(217, 119, 6, 0.28)' : '1px solid rgba(245, 158, 11, 0.35)',
          backdropFilter: 'blur(16px)',
          zIndex: 3,
          boxShadow: isLight ? '0 6px 20px rgba(217, 119, 6, 0.1)' : '0 10px 25px rgba(0, 0, 0, 0.5)',
          transform: `translate3d(0, ${(1 - headerSpring) * -70}px, 0)`,
          opacity: headerSpring,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b', boxShadow: '0 0 8px #f59e0b' }} />
          <span style={{ fontSize: '0.74rem', fontWeight: 800, color: isLight ? '#b45309' : '#fde68a', letterSpacing: '0.6px' }}>
            // GENERATIVE ENGINE OPTIMIZATION (GEO)
          </span>
        </div>

        <div
          style={{
            fontSize: '0.72rem',
            fontWeight: 800,
            color: isLight ? '#b45309' : '#fde68a',
            background: isLight ? 'rgba(217, 119, 6, 0.12)' : 'rgba(245, 158, 11, 0.2)',
            padding: '4px 12px',
            borderRadius: '16px',
            border: isLight ? '1px solid rgba(217, 119, 6, 0.3)' : '1px solid rgba(245, 158, 11, 0.4)',
            fontFamily: 'monospace',
          }}
        >
          {roiVal}x ROI MULTIPLIER
        </div>
      </div>

      {/* 2. AI CITATION SATELLITES & 4.8X ROI GAUGE */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          margin: '6px 0',
          zIndex: 3,
          transform: `translate3d(0, ${floatY}px, 0)`,
        }}
      >
        <div
          style={{
            background: isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(26, 15, 4, 0.88)',
            borderRadius: '16px',
            padding: '12px 14px',
            border: isLight ? '1.5px solid rgba(217, 119, 6, 0.28)' : '1px solid rgba(245, 158, 11, 0.35)',
            boxShadow: isLight ? '0 10px 25px rgba(217, 119, 6, 0.1)' : '0 12px 30px rgba(0, 0, 0, 0.5)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: '210px',
              height: '210px',
              borderRadius: '50%',
              transform: `translate(-50%, -50%) rotate(${radarAngle}deg)`,
              background: 'conic-gradient(from 0deg, transparent 0deg, transparent 310deg, rgba(245, 158, 11, 0.35) 360deg)',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />

          <svg width="100%" height="130" viewBox="0 0 460 130" style={{ overflow: 'visible', zIndex: 2 }}>
            <circle
              cx={centerX}
              cy={centerY}
              r={orbitR}
              fill="none"
              stroke={isLight ? 'rgba(217, 119, 6, 0.2)' : 'rgba(245, 158, 11, 0.3)'}
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />

            <g transform={`translate(${centerX}, ${centerY}) scale(${coreSpring}) translate(${-centerX}, ${-centerY})`}>
              <circle
                cx={centerX}
                cy={centerY}
                r="22"
                fill={isLight ? '#d97706' : '#f59e0b'}
                style={{ filter: 'drop-shadow(0 0 16px rgba(245, 158, 11, 0.85))' }}
              />
              <text x={centerX} y={centerY + 4} textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">
                BRAND CORE
              </text>
            </g>

            {satellites.map((sat, i) => {
              const angle = orbitBaseAngle + (i * (Math.PI * 2) / 4);
              const r = orbitR * satSpring;
              const sx = centerX + Math.cos(angle) * r;
              const sy = centerY + Math.sin(angle) * r;

              return (
                <g key={i}>
                  <line
                    x1={centerX}
                    y1={centerY}
                    x2={sx}
                    y2={sy}
                    stroke={isLight ? 'rgba(217, 119, 6, 0.25)' : 'rgba(245, 158, 11, 0.35)'}
                    strokeWidth="1"
                  />
                  <circle
                    cx={sx}
                    cy={sy}
                    r="14"
                    fill={isLight ? '#ffffff' : '#1a0f04'}
                    stroke={sat.color}
                    strokeWidth="2.5"
                    style={{ filter: `drop-shadow(0 0 8px ${sat.color})` }}
                  />
                  <text x={sx} y={sy + 3} textAnchor="middle" fontSize="9">
                    {sat.icon}
                  </text>
                  <text
                    x={sx}
                    y={sy + 22}
                    textAnchor="middle"
                    fill={isLight ? '#0f172a' : '#f8fafc'}
                    fontSize="7.5"
                    fontWeight="bold"
                  >
                    {sat.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div
          style={{
            background: isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(26, 15, 4, 0.88)',
            borderRadius: '14px',
            padding: '10px 14px',
            border: isLight ? '1.5px solid rgba(217, 119, 6, 0.25)' : '1px solid rgba(245, 158, 11, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: isLight ? '0 8px 20px rgba(217, 119, 6, 0.08)' : '0 10px 25px rgba(0, 0, 0, 0.4)',
            transform: `translate3d(0, ${(1 - gaugeSpring) * 60}px, 0)`,
            opacity: gaugeSpring,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.74rem' }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
            <span style={{ color: isLight ? '#0f172a' : '#f8fafc', fontWeight: 600 }}>
              AI Citation Verified: <strong style={{ color: isLight ? '#d97706' : '#fbbf24' }}>Perplexity #1 Reference</strong>
            </span>
          </div>

          <div style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 800 }}>
            ↑ +89% Visibility
          </div>
        </div>
      </div>

      {/* 3. BOTTOM BADGES */}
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
            background: isLight ? 'rgba(217, 119, 6, 0.1)' : 'rgba(245, 158, 11, 0.2)',
            border: isLight ? '1px solid rgba(217, 119, 6, 0.3)' : '1px solid rgba(245, 158, 11, 0.4)',
            padding: '7px 14px',
            borderRadius: '24px',
            fontSize: '0.74rem',
            fontWeight: 800,
            color: isLight ? '#b45309' : '#fde68a',
          }}
        >
          <i className="fas fa-rocket" style={{ fontSize: '0.88rem' }}></i>
          <span>Brand Velocity Index: 96/100</span>
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          {['Schema.org', 'Knowledge Graph', 'GEO Strategy', 'SERP Rank'].map((tech) => (
            <span
              key={tech}
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: isLight ? '#b45309' : '#fde68a',
                background: isLight ? 'rgba(217, 119, 6, 0.08)' : 'rgba(245, 158, 11, 0.15)',
                padding: '4px 10px',
                borderRadius: '16px',
                border: isLight ? '1px solid rgba(217, 119, 6, 0.25)' : '1px solid rgba(245, 158, 11, 0.3)',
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
