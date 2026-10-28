'use client';

import React from 'react';
import { interpolate, spring } from 'remotion';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

export const SaaSEdgeComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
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

  const waveSpring = spring({
    frame: Math.max(0, loopFrame - 12),
    fps: 60,
    config: { damping: 15, stiffness: 65 },
  });

  const pill1Spring = spring({
    frame: Math.max(0, loopFrame - 24),
    fps: 60,
    config: { damping: 14, stiffness: 70 },
  });

  const gaugeSpring = spring({
    frame: Math.max(0, loopFrame - 34),
    fps: 60,
    config: { damping: 13, stiffness: 75 },
  });

  const pill2Spring = spring({
    frame: Math.max(0, loopFrame - 44),
    fps: 60,
    config: { damping: 14, stiffness: 70 },
  });

  const bottomSpring = spring({
    frame: Math.max(0, loopFrame - 56),
    fps: 60,
    config: { damping: 15, stiffness: 65 },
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
  // Continuous 3D floating
  const floatY = Math.sin(loopRad) * 4.5;

  // Slower sweeping laser scan line
  const laserY = interpolate(loopFrame % 240, [0, 240], [-20, 460]);

  // Gentle harmonic wave oscillations
  const waveAmp = Math.sin(loopRad * 2) * 10;

  // Slower Data Packets sliding along wave (cycles every 160 frames)
  const packet1Progress = ((loopFrame * 1.0) % 160) / 160;
  const packet1X = packet1Progress * 500;
  const packet1Y = 55 + Math.sin((packet1X / 55) + (frame * 0.08)) * (14 + waveAmp * 0.25);

  const packet2Progress = (((loopFrame * 1.0) + 80) % 160) / 160;
  const packet2X = packet2Progress * 500;
  const packet2Y = 55 + Math.sin((packet2X / 55) + (frame * 0.08)) * (14 + waveAmp * 0.25);

  // Live Jitter Metrics
  const latency = (8.4 + Math.sin(loopRad * 3) * 0.5).toFixed(1);
  const throughput = Math.floor(24800 + Math.sin(loopRad * 2) * 1200).toLocaleString();
  const mrr = Math.floor(18450 + Math.sin(loopRad * 1.5) * 380).toLocaleString();

  // Equalizer Bars Heights (10 bars) - Slower oscillation
  const barHeights = [0.4, 0.75, 0.9, 0.6, 0.85, 0.95, 0.7, 0.88, 0.65, 0.5].map((base, i) => {
    return Math.max(15, Math.floor((base + Math.sin(loopRad * 3.5 + i * 0.6) * 0.3) * 100));
  });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: isLight
          ? 'radial-gradient(circle at 50% 20%, #ffffff 0%, #f0f7ff 60%, #e0edff 100%)'
          : 'radial-gradient(circle at 50% 20%, #0c2045 0%, #050a1a 75%, #02040b 100%)',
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
            ? 'linear-gradient(rgba(0, 102, 255, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 102, 255, 0.08) 1px, transparent 1px)'
            : 'linear-gradient(rgba(0, 102, 255, 0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 102, 255, 0.15) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          opacity: 0.8,
          transform: `translateY(${((frame * 0.4) % 28)}px)`,
          pointerEvents: 'none',
        }}
      />

      {/* Sweeping Laser Scanner */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${laserY}px`,
          height: '2px',
          background: isLight
            ? 'linear-gradient(90deg, transparent, #0066ff 30%, #38bdf8 50%, #0066ff 70%, transparent)'
            : 'linear-gradient(90deg, transparent, #38bdf8 30%, #ffffff 50%, #38bdf8 70%, transparent)',
          boxShadow: isLight
            ? '0 0 14px 2px rgba(0, 102, 255, 0.6)'
            : '0 0 20px 4px rgba(56, 189, 248, 0.9)',
          opacity: 0.85,
          pointerEvents: 'none',
          zIndex: 6,
        }}
      />

      {/* 1. TOP BROWSER CHROME */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 16px',
          background: isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(15, 23, 42, 0.9)',
          borderRadius: '14px',
          border: isLight ? '1px solid rgba(0, 102, 255, 0.22)' : '1px solid rgba(255, 255, 255, 0.14)',
          backdropFilter: 'blur(16px)',
          zIndex: 3,
          boxShadow: isLight ? '0 6px 20px rgba(0, 102, 255, 0.08)' : '0 10px 25px rgba(0, 0, 0, 0.4)',
          transform: `translate3d(0, ${(1 - headerSpring) * -70}px, 0)`,
          opacity: headerSpring,
        }}
      >
        <div style={{ display: 'flex', gap: '7px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444', boxShadow: '0 0 6px #ef4444' }} />
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b', boxShadow: '0 0 6px #f59e0b' }} />
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 6px #10b981' }} />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: isLight ? 'rgba(0, 102, 255, 0.08)' : 'rgba(0, 0, 0, 0.5)',
            padding: '4px 18px',
            borderRadius: '20px',
            fontSize: '0.74rem',
            fontFamily: 'monospace',
            color: isLight ? '#0066ff' : '#93c5fd',
            border: isLight ? '1px solid rgba(0, 102, 255, 0.2)' : '1px solid rgba(255, 255, 255, 0.1)',
            fontWeight: 700,
          }}
        >
          <span style={{ color: '#10b981' }}>🔒</span>
          <span>https://edge.sapcod.io/v15</span>
        </div>

        <div
          style={{
            fontSize: '0.7rem',
            fontWeight: 800,
            color: isLight ? '#047857' : '#34d399',
            background: isLight ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.18)',
            padding: '3px 10px',
            borderRadius: '16px',
            border: isLight ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(16, 185, 129, 0.4)',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
          }}
        >
          <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
          99.98% SLA
        </div>
      </div>

      {/* 2. CENTER DYNAMIC WAVE & LIVE METRICS */}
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
            background: isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(15, 23, 42, 0.85)',
            borderRadius: '16px',
            padding: '14px 16px',
            border: isLight ? '1.5px solid rgba(0, 102, 255, 0.22)' : '1px solid rgba(56, 189, 248, 0.3)',
            boxShadow: isLight ? '0 10px 25px rgba(0, 102, 255, 0.08)' : '0 12px 30px rgba(0, 0, 0, 0.45)',
            position: 'relative',
            overflow: 'hidden',
            transform: `translate3d(0, ${(1 - waveSpring) * 80}px, 0) scale(${0.7 + waveSpring * 0.3})`,
            opacity: waveSpring,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: isLight ? '#0066ff' : '#38bdf8', letterSpacing: '0.6px' }}>
              // EDGE CDN HARMONIC MESH
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: isLight ? '#475569' : '#94a3b8' }}>
              <span>Live Traffic</span>
              <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
            </div>
          </div>

          <svg width="100%" height="95" viewBox="0 0 500 95" style={{ overflow: 'visible' }}>
            <defs>
              <linearGradient id="saasWaveGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0066ff" stopOpacity="0.8" />
                <stop offset="50%" stopColor="#38bdf8" stopOpacity="1" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.8" />
              </linearGradient>
            </defs>

            <path
              d={`M 0,${60 + waveAmp * 0.3} Q 125,${30 - waveAmp} 250,${55 + waveAmp * 0.2} T 500,${50 - waveAmp * 0.4}`}
              fill="none"
              stroke={isLight ? 'rgba(0, 102, 255, 0.2)' : 'rgba(56, 189, 248, 0.25)'}
              strokeWidth="2"
              strokeDasharray="6 4"
            />

            <path
              d={`M 0,${50 - waveAmp * 0.4} Q 125,${80 + waveAmp} 250,${45 - waveAmp * 0.3} T 500,${55 + waveAmp * 0.2}`}
              fill="none"
              stroke="url(#saasWaveGrad)"
              strokeWidth="3.5"
            />

            <circle
              cx={packet1X}
              cy={packet1Y}
              r="6.5"
              fill="#ffffff"
              stroke="#0066ff"
              strokeWidth="3"
              style={{ filter: 'drop-shadow(0 0 8px #38bdf8)' }}
            />

            <circle
              cx={packet2X}
              cy={packet2Y}
              r="6.5"
              fill="#ffffff"
              stroke="#10b981"
              strokeWidth="3"
              style={{ filter: 'drop-shadow(0 0 8px #10b981)' }}
            />
          </svg>
        </div>

        {/* 3 Live Metric Bento Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
          <div
            style={{
              background: isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(15, 23, 42, 0.85)',
              borderRadius: '14px',
              padding: '12px',
              border: isLight ? '1.5px solid rgba(0, 102, 255, 0.22)' : '1px solid rgba(56, 189, 248, 0.3)',
              textAlign: 'center',
              backdropFilter: 'blur(14px)',
              boxShadow: isLight ? '0 8px 20px rgba(0, 102, 255, 0.08)' : '0 10px 25px rgba(0, 0, 0, 0.4)',
              transform: `translate3d(${(1 - pill1Spring) * -120}px, ${(1 - pill1Spring) * 50}px, 0) scale(${pill1Spring})`,
              opacity: pill1Spring,
            }}
          >
            <div style={{ fontSize: '0.68rem', color: isLight ? '#475569' : '#94a3b8', fontWeight: 700 }}>
              EDGE TTFB
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: isLight ? '#0066ff' : '#38bdf8', lineHeight: 1.2 }}>
              {latency}ms
            </div>
            <div style={{ fontSize: '0.66rem', color: '#10b981', fontWeight: 700 }}>
              <i className="fas fa-bolt" style={{ marginRight: '4px' }}></i> 95th Percentile
            </div>
          </div>

          <div
            style={{
              background: isLight
                ? 'linear-gradient(145deg, #ffffff, #f0fdf4)'
                : 'linear-gradient(145deg, rgba(16, 185, 129, 0.25), rgba(15, 23, 42, 0.9))',
              borderRadius: '14px',
              padding: '12px',
              border: isLight ? '2px solid rgba(16, 185, 129, 0.4)' : '1.5px solid rgba(16, 185, 129, 0.55)',
              textAlign: 'center',
              backdropFilter: 'blur(16px)',
              boxShadow: isLight ? '0 10px 25px rgba(16, 185, 129, 0.14)' : '0 12px 30px rgba(16, 185, 129, 0.35)',
              transform: `translate3d(0, ${(1 - gaugeSpring) * 90}px, 0) scale(${0.5 + gaugeSpring * 0.5})`,
              opacity: gaugeSpring,
            }}
          >
            <div style={{ fontSize: '0.68rem', color: isLight ? '#047857' : '#6ee7b7', fontWeight: 800 }}>
              LIGHTHOUSE
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#10b981', lineHeight: 1.2 }}>
              100/100
            </div>
            <div style={{ fontSize: '0.66rem', color: isLight ? '#059669' : '#34d399', fontWeight: 700 }}>
              ★ Core Web Vitals
            </div>
          </div>

          <div
            style={{
              background: isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(15, 23, 42, 0.85)',
              borderRadius: '14px',
              padding: '12px',
              border: isLight ? '1.5px solid rgba(168, 85, 247, 0.25)' : '1px solid rgba(168, 85, 247, 0.35)',
              textAlign: 'center',
              backdropFilter: 'blur(14px)',
              boxShadow: isLight ? '0 8px 20px rgba(168, 85, 247, 0.08)' : '0 10px 25px rgba(0, 0, 0, 0.4)',
              transform: `translate3d(${(1 - pill2Spring) * 120}px, ${(1 - pill2Spring) * 50}px, 0) scale(${pill2Spring})`,
              opacity: pill2Spring,
            }}
          >
            <div style={{ fontSize: '0.68rem', color: isLight ? '#475569' : '#94a3b8', fontWeight: 700 }}>
              LIVE MRR
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: isLight ? '#9333ea' : '#c084fc', lineHeight: 1.2 }}>
              ${mrr}
            </div>
            <div style={{ fontSize: '0.66rem', color: '#10b981', fontWeight: 700 }}>↑ +38% MoM</div>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM EQUALIZER & TECH STACK */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          zIndex: 3,
          transform: `translate3d(0, ${(1 - bottomSpring) * 60}px, 0)`,
          opacity: bottomSpring,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: '4px',
            height: '24px',
            padding: '4px 8px',
            background: isLight ? 'rgba(0, 102, 255, 0.08)' : 'rgba(0, 0, 0, 0.5)',
            borderRadius: '8px',
            border: isLight ? '1px solid rgba(0, 102, 255, 0.2)' : '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          {barHeights.map((h, i) => (
            <div
              key={i}
              style={{
                width: '4px',
                height: `${h}%`,
                borderRadius: '2px',
                background: 'linear-gradient(180deg, #38bdf8, #0066ff)',
                transition: 'height 0.12s ease',
              }}
            />
          ))}
        </div>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {['Next.js 15', 'React 19', 'Edge CDN', 'TypeScript'].map((tech) => (
            <span
              key={tech}
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: isLight ? '#0066ff' : '#93c5fd',
                background: isLight ? 'rgba(0, 102, 255, 0.08)' : 'rgba(0, 102, 255, 0.18)',
                padding: '4px 10px',
                borderRadius: '16px',
                border: isLight ? '1px solid rgba(0, 102, 255, 0.25)' : '1px solid rgba(0, 102, 255, 0.35)',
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
