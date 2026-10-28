'use client';

import React from 'react';
import { interpolate, spring } from 'remotion';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

export const AboutTrustComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
  const isLight = theme === 'light';

  // 480-frame loop (8.0 seconds at 60fps - slower, buttery-smooth)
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

  const card1Spring = spring({
    frame: Math.max(0, loopFrame - 12),
    fps: 60,
    config: { damping: 15, mass: 1.0, stiffness: 65 },
  });

  const card2Spring = spring({
    frame: Math.max(0, loopFrame - 24),
    fps: 60,
    config: { damping: 14, mass: 1.0, stiffness: 70 },
  });

  const card3Spring = spring({
    frame: Math.max(0, loopFrame - 36),
    fps: 60,
    config: { damping: 15, mass: 1.0, stiffness: 65 },
  });

  const gaugeSpring = spring({
    frame: Math.max(0, loopFrame - 48),
    fps: 60,
    config: { damping: 15, stiffness: 60 },
  });

  const footerSpring = spring({
    frame: Math.max(0, loopFrame - 60),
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
  // Slower 3D Harmonic Floating
  const floatY = Math.sin(loopRad) * 5;
  const floatRotate = Math.sin(loopRad * 0.5) * 1.2;

  // Gentle Cyber Ring Rotation
  const ring1Rotation = (frame * 0.75) % 360;
  const ring2Rotation = -(frame * 0.55) % 360;

  // Slower Sweeping Laser Scan Line (240 frame cycle = 4 seconds per sweep)
  const laserY = interpolate(loopFrame % 240, [0, 240], [-20, 460]);

  // Slower, smoother Count-Up
  const countProgress = interpolate(loopFrame, [20, 100], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const years = Math.min(7, Math.floor(countProgress * 7));
  const projects = Math.min(175, Math.floor(countProgress * 175));
  const team = Math.min(15, Math.floor(countProgress * 15));

  // Satisfaction Gauge Progress (fills gently to 98%)
  const baseGauge = interpolate(loopFrame, [40, 120], [0, 98], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const gaugePercent = loopFrame > 120 ? 98 + Math.sin(loopRad * 2.5) * 0.4 : baseGauge;

  // Slower Shimmer Glint
  const shimmerPos = interpolate(loopFrame % 200, [0, 200], [-100, 250]);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: isLight
          ? 'radial-gradient(circle at 50% 20%, #ffffff 0%, #f1f7ff 60%, #e2eaf8 100%)'
          : 'radial-gradient(circle at 50% 20%, #0d1e40 0%, #050814 75%, #020308 100%)',
        padding: '24px',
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
      {/* Dynamic Animated Matrix Grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: isLight
            ? 'linear-gradient(rgba(0, 102, 255, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 102, 255, 0.08) 1px, transparent 1px)'
            : 'linear-gradient(rgba(0, 102, 255, 0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 102, 255, 0.15) 1px, transparent 1px)',
          backgroundSize: '30px 30px',
          opacity: 0.8,
          transform: `translateY(${((frame * 0.4) % 30)}px)`,
          pointerEvents: 'none',
        }}
      />

      {/* Sweeping Laser Scan Line */}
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

      {/* Central Rotating Holographic Rings */}
      <div
        style={{
          position: 'absolute',
          top: '46%',
          left: '50%',
          width: '320px',
          height: '320px',
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none',
          opacity: isLight ? 0.35 : 0.45,
          zIndex: 1,
        }}
      >
        <svg width="320" height="320" viewBox="0 0 320 320">
          <circle
            cx="160"
            cy="160"
            r="150"
            stroke={isLight ? '#0066ff' : '#38bdf8'}
            strokeWidth="1.5"
            strokeDasharray="14 10"
            fill="none"
            transform={`rotate(${ring1Rotation} 160 160)`}
          />
          <circle
            cx="160"
            cy="160"
            r="110"
            stroke={isLight ? '#0284c7' : '#60a5fa'}
            strokeWidth="1.2"
            strokeDasharray="8 6"
            fill="none"
            transform={`rotate(${ring2Rotation} 160 160)`}
          />
        </svg>
      </div>

      {/* 1. TOP HEADER BAR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 3,
          transform: `translate3d(0, ${(1 - headerSpring) * -70}px, 0)`,
          opacity: headerSpring,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 14px',
            background: isLight ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.16)',
            border: isLight ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(16, 185, 129, 0.45)',
            borderRadius: '24px',
            fontSize: '0.78rem',
            fontWeight: 800,
            color: isLight ? '#047857' : '#34d399',
            letterSpacing: '0.8px',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 2px 12px rgba(16, 185, 129, 0.25)',
          }}
        >
          <i className="fas fa-trophy" style={{ fontSize: '0.85rem' }}></i>
          <span>AWARD-WINNING INNOVATION LAB</span>
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: `${shimmerPos}%`,
              width: '50px',
              height: '100%',
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent)',
              transform: 'skewX(-25deg)',
            }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            fontSize: '0.74rem',
            fontFamily: 'monospace',
            color: isLight ? '#0284c7' : '#38bdf8',
            background: isLight ? 'rgba(2, 132, 199, 0.1)' : 'rgba(56, 189, 248, 0.12)',
            padding: '5px 12px',
            borderRadius: '20px',
            border: isLight ? '1px solid rgba(2, 132, 199, 0.3)' : '1px solid rgba(56, 189, 248, 0.35)',
            fontWeight: 700,
          }}
        >
          <div
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: isLight ? '#0284c7' : '#38bdf8',
              boxShadow: `0 0 ${8 + Math.sin(loopRad * 2) * 4}px ${isLight ? '#0284c7' : '#38bdf8'}`,
            }}
          />
          EST. 2020 • GLOBAL SCALE
        </div>
      </div>

      {/* 2. CENTER 3 BENTO CARDS */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1.15fr 1fr',
          gap: '12px',
          margin: '10px 0',
          zIndex: 3,
          transform: `translate3d(0, ${floatY}px, 0) rotate(${floatRotate}deg)`,
        }}
      >
        {/* Card 1 */}
        <div
          style={{
            background: isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(15, 23, 42, 0.85)',
            borderRadius: '16px',
            padding: '16px 10px',
            border: isLight ? '1.5px solid rgba(2, 132, 199, 0.28)' : '1px solid rgba(56, 189, 248, 0.35)',
            textAlign: 'center',
            backdropFilter: 'blur(16px)',
            boxShadow: isLight
              ? '0 12px 28px rgba(2, 132, 199, 0.12)'
              : '0 15px 35px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255,255,255,0.12)',
            transform: `translate3d(${(1 - card1Spring) * -140}px, ${(1 - card1Spring) * 60}px, 0) rotate(${(1 - card1Spring) * -15}deg) scale(${0.7 + card1Spring * 0.3})`,
            opacity: card1Spring,
          }}
        >
          <div
            style={{
              fontSize: '2.1rem',
              fontWeight: 900,
              color: isLight ? '#0284c7' : '#38bdf8',
              lineHeight: 1,
              textShadow: isLight ? '0 2px 8px rgba(2, 132, 199, 0.2)' : '0 0 18px rgba(56, 189, 248, 0.7)',
            }}
          >
            {years}+
          </div>
          <div style={{ fontSize: '0.72rem', color: isLight ? '#475569' : '#94a3b8', marginTop: '6px', fontWeight: 700 }}>
            Years In Tech
          </div>
        </div>

        {/* Card 2 */}
        <div
          style={{
            background: isLight
              ? 'linear-gradient(145deg, #ffffff, #eff6ff)'
              : 'linear-gradient(145deg, rgba(0, 102, 255, 0.35), rgba(15, 23, 42, 0.95))',
            borderRadius: '18px',
            padding: '18px 12px',
            border: isLight ? '2px solid rgba(0, 102, 255, 0.45)' : '1.5px solid rgba(0, 102, 255, 0.7)',
            textAlign: 'center',
            backdropFilter: 'blur(20px)',
            boxShadow: isLight
              ? '0 18px 40px rgba(0, 102, 255, 0.22)'
              : '0 22px 50px rgba(0, 102, 255, 0.45), inset 0 1px 0 rgba(255,255,255,0.25)',
            transform: `translate3d(0, ${(1 - card2Spring) * 110}px, 0) scale(${0.4 + card2Spring * 0.6})`,
            opacity: card2Spring,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              fontSize: '2.5rem',
              fontWeight: 900,
              background: isLight
                ? 'linear-gradient(135deg, #0066ff, #0284c7)'
                : 'linear-gradient(135deg, #ffffff, #60a5fa)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              lineHeight: 1,
              filter: isLight ? 'none' : 'drop-shadow(0 0 16px rgba(0, 102, 255, 0.9))',
            }}
          >
            {projects}+
          </div>
          <div style={{ fontSize: '0.75rem', color: isLight ? '#0066ff' : '#60a5fa', marginTop: '6px', fontWeight: 800 }}>
            Projects Deployed
          </div>
        </div>

        {/* Card 3 */}
        <div
          style={{
            background: isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(15, 23, 42, 0.85)',
            borderRadius: '16px',
            padding: '16px 10px',
            border: isLight ? '1.5px solid rgba(168, 85, 247, 0.28)' : '1px solid rgba(168, 85, 247, 0.35)',
            textAlign: 'center',
            backdropFilter: 'blur(16px)',
            boxShadow: isLight
              ? '0 12px 28px rgba(168, 85, 247, 0.12)'
              : '0 15px 35px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255,255,255,0.12)',
            transform: `translate3d(${(1 - card3Spring) * 140}px, ${(1 - card3Spring) * 60}px, 0) rotate(${(1 - card3Spring) * 15}deg) scale(${0.7 + card3Spring * 0.3})`,
            opacity: card3Spring,
          }}
        >
          <div
            style={{
              fontSize: '2.1rem',
              fontWeight: 900,
              color: isLight ? '#9333ea' : '#c084fc',
              lineHeight: 1,
              textShadow: isLight ? '0 2px 8px rgba(168, 85, 247, 0.2)' : '0 0 18px rgba(168, 85, 247, 0.7)',
            }}
          >
            {team}+
          </div>
          <div style={{ fontSize: '0.72rem', color: isLight ? '#475569' : '#94a3b8', marginTop: '6px', fontWeight: 700 }}>
            Core Architects
          </div>
        </div>
      </div>

      {/* 3. CLIENT SATISFACTION BAR */}
      <div
        style={{
          background: isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(15, 23, 42, 0.9)',
          borderRadius: '16px',
          padding: '14px 18px',
          border: isLight ? '1px solid rgba(0, 102, 255, 0.18)' : '1px solid rgba(255, 255, 255, 0.12)',
          backdropFilter: 'blur(16px)',
          zIndex: 3,
          boxShadow: isLight ? '0 8px 24px rgba(0, 102, 255, 0.08)' : '0 10px 30px rgba(0, 0, 0, 0.4)',
          transform: `translate3d(0, ${(1 - gaugeSpring) * 70}px, 0)`,
          opacity: gaugeSpring,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.8rem' }}>
          <span style={{ color: isLight ? '#1e293b' : '#cbd5e1', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ color: isLight ? '#0066ff' : '#38bdf8' }}>★</span> Client Satisfaction Score
          </span>
          <span style={{ color: isLight ? '#0066ff' : '#38bdf8', fontWeight: 900, fontFamily: 'monospace' }}>
            {gaugePercent.toFixed(0)}%
          </span>
        </div>
        <div
          style={{
            height: '11px',
            background: isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(0, 0, 0, 0.65)',
            borderRadius: '12px',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <div
            style={{
              width: `${gaugePercent}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #0066ff, #38bdf8, #10b981)',
              borderRadius: '12px',
              boxShadow: '0 0 16px rgba(56, 189, 248, 0.8)',
              position: 'relative',
            }}
          >
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 0,
                bottom: 0,
                width: '8px',
                background: '#ffffff',
                boxShadow: '0 0 10px #ffffff',
                borderRadius: '50%',
              }}
            />
          </div>
        </div>
      </div>

      {/* 4. BOTTOM BADGES */}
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
            background: isLight ? 'rgba(0, 102, 255, 0.1)' : 'rgba(0, 102, 255, 0.22)',
            border: isLight ? '1px solid rgba(0, 102, 255, 0.3)' : '1px solid rgba(0, 102, 255, 0.45)',
            padding: '8px 14px',
            borderRadius: '24px',
            fontSize: '0.74rem',
            fontWeight: 800,
            color: isLight ? '#0066ff' : '#93c5fd',
            boxShadow: '0 2px 12px rgba(0, 102, 255, 0.16)',
          }}
        >
          <span style={{ fontSize: '0.95rem' }}>🛡️</span>
          <span>ISO 27001 Certified Security</span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: isLight ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.22)',
            border: isLight ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(16, 185, 129, 0.45)',
            padding: '8px 14px',
            borderRadius: '24px',
            fontSize: '0.74rem',
            fontWeight: 800,
            color: isLight ? '#047857' : '#6ee7b7',
            boxShadow: '0 2px 12px rgba(16, 185, 129, 0.16)',
          }}
        >
          <span style={{ fontSize: '0.95rem' }}>🔒</span>
          <span>GDPR Compliant Architecture</span>
        </div>
      </div>
    </div>
  );
};
