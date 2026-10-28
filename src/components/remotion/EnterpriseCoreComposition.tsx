'use client';

import React from 'react';
import { interpolate, spring } from 'remotion';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

export const EnterpriseCoreComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
  const isLight = theme === 'light';

  // 480-frame loop (8.0s at 60fps - slower, relaxed)
  const loopFrame = frame % 480;
  const loopProgress = loopFrame / 480;
  const loopRad = loopProgress * Math.PI * 2;

  // ==========================================
  // 1. FLY-IN CHOREOGRAPHY (Slower, relaxed springs)
  // ==========================================
  const terminalSpring = spring({
    frame: loopFrame,
    fps: 60,
    config: { damping: 15, mass: 1.0, stiffness: 65 },
  });

  const clusterSpring = spring({
    frame: Math.max(0, loopFrame - 20),
    fps: 60,
    config: { damping: 14, mass: 1.0, stiffness: 70 },
  });

  const footerSpring = spring({
    frame: Math.max(0, loopFrame - 45),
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
  const floatY = Math.sin(loopRad) * 4;

  // Slower sweeping laser scan line
  const laserY = interpolate(loopFrame % 240, [0, 240], [-20, 460]);

  // Slower Terminal Typewriter Effect
  const fullCommand = 'erp.sync("fintech_core")';
  const charsShown = Math.min(
    fullCommand.length,
    Math.floor(interpolate(loopFrame, [20, 90], [0, fullCommand.length], { extrapolateRight: 'clamp' }))
  );
  const currentCommand = fullCommand.slice(0, charsShown);
  const cursorBlink = Math.floor(frame / 26) % 2 === 0;

  // Step reveals in terminal
  const l2Opacity = interpolate(loopFrame, [90, 115], [0, 1], { extrapolateRight: 'clamp' });
  const l3Opacity = interpolate(loopFrame, [115, 140], [0, 1], { extrapolateRight: 'clamp' });
  const l4Opacity = interpolate(loopFrame, [140, 165], [0, 1], { extrapolateRight: 'clamp' });
  const checkScale = interpolate(loopFrame, [165, 185], [0, 1], { extrapolateRight: 'clamp' });

  // Latency Jitter
  const latency = (11.6 + Math.sin(loopRad * 3) * 0.5).toFixed(1);

  // Slower 8 Orbiting Nodes Math (was 1.8 -> now 0.9 deg per frame)
  const nodeCount = 8;
  const orbitRadius = 60;
  const centerX = 230;
  const centerY = 65;
  const orbitBaseAngle = (frame * 0.9) * (Math.PI / 180);

  // Data packet traveling from center to node 3
  const packetDist = (loopFrame % 100) / 100;
  const targetNodeAngle = orbitBaseAngle + (3 * (Math.PI * 2) / nodeCount);
  const pX = centerX + Math.cos(targetNodeAngle) * (orbitRadius * packetDist);
  const pY = centerY + Math.sin(targetNodeAngle) * (orbitRadius * packetDist);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: isLight
          ? 'radial-gradient(circle at 50% 20%, #ffffff 0%, #f0fdf4 60%, #dcfce7 100%)'
          : 'radial-gradient(circle at 50% 20%, #06241a 0%, #030d09 75%, #010503 100%)',
        padding: '22px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: 'JetBrains Mono, Menlo, Courier, monospace',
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
            ? 'linear-gradient(rgba(16, 185, 129, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(16, 185, 129, 0.08) 1px, transparent 1px)'
            : 'linear-gradient(rgba(16, 185, 129, 0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(16, 185, 129, 0.12) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          opacity: 0.75,
          transform: `translateY(${((frame * 0.4) % 24)}px)`,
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

      {/* 1. ENTERPRISE TERMINAL WINDOW */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          zIndex: 3,
          transform: `translate3d(0, ${(1 - terminalSpring) * -80}px, 0) scale(${0.7 + terminalSpring * 0.3})`,
          opacity: terminalSpring,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 16px',
            background: isLight ? 'rgba(255, 255, 255, 0.98)' : 'rgba(6, 16, 12, 0.92)',
            borderRadius: '14px 14px 0 0',
            border: isLight ? '1.5px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(16, 185, 129, 0.35)',
            borderBottom: 'none',
            backdropFilter: 'blur(16px)',
            boxShadow: isLight ? '0 6px 20px rgba(16, 185, 129, 0.1)' : '0 10px 25px rgba(0, 0, 0, 0.5)',
          }}
        >
          <div style={{ display: 'flex', gap: '7px' }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444', boxShadow: '0 0 6px #ef4444' }} />
            <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b', boxShadow: '0 0 6px #f59e0b' }} />
            <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 6px #10b981' }} />
          </div>

          <div
            style={{
              fontSize: '0.74rem',
              color: isLight ? '#065f46' : '#a7f3d0',
              background: isLight ? 'rgba(16, 185, 129, 0.12)' : 'rgba(0, 0, 0, 0.6)',
              padding: '4px 16px',
              borderRadius: '20px',
              border: isLight ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(16, 185, 129, 0.35)',
              fontWeight: 700,
            }}
          >
            cluster@enterprise-erp
          </div>

          <div style={{ fontSize: '0.7rem', color: isLight ? '#059669' : '#10b981', fontWeight: 800 }}>
            ● HIGH-AVAILABILITY CLUSTER
          </div>
        </div>

        <div
          style={{
            background: isLight ? '#0f172a' : 'rgba(3, 10, 7, 0.96)',
            borderRadius: '0 0 16px 16px',
            border: isLight ? '1.5px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(16, 185, 129, 0.35)',
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            boxShadow: isLight
              ? '0 16px 36px rgba(0, 0, 0, 0.2)'
              : 'inset 0 0 40px rgba(0, 0, 0, 0.85), 0 15px 35px rgba(0, 0, 0, 0.5)',
          }}
        >
          <div style={{ fontSize: '0.88rem', color: '#f8fafc', display: 'flex', alignItems: 'center' }}>
            <span style={{ color: '#10b981', marginRight: '8px', fontWeight: 800 }}>$</span>
            <span>{currentCommand}</span>
            {cursorBlink && <span style={{ color: '#10b981', marginLeft: '2px' }}>▋</span>}
          </div>

          <div style={{ fontSize: '0.74rem', color: '#6ee7b7', opacity: l2Opacity }}>
            Connecting multi-tenant database pool...
          </div>

          <div
            style={{
              fontSize: '0.74rem',
              color: '#94a3b8',
              opacity: l3Opacity,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            Status: <strong style={{ color: '#10b981' }}>ONLINE</strong> | Latency:{' '}
            <strong style={{ color: '#38bdf8' }}>{latency}ms</strong> | SLA:{' '}
            <strong style={{ color: '#10b981' }}>99.99%</strong>
          </div>

          <div
            style={{
              fontSize: '0.78rem',
              color: '#f8fafc',
              opacity: l4Opacity,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span style={{ color: '#10b981', fontWeight: 800 }}>&gt;</span>
            <span>Middleware API connectors synchronized</span>
            <span
              style={{
                color: '#10b981',
                fontWeight: 900,
                transform: `scale(${checkScale})`,
                display: 'inline-block',
                textShadow: '0 0 8px #10b981',
              }}
            >
              ✓
            </span>
          </div>
        </div>
      </div>

      {/* 2. 8-NODE ORBITING CLUSTER */}
      <div
        style={{
          background: isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(15, 23, 42, 0.85)',
          borderRadius: '16px',
          padding: '12px 16px',
          border: isLight ? '1.5px solid rgba(16, 185, 129, 0.28)' : '1px solid rgba(16, 185, 129, 0.35)',
          boxShadow: isLight ? '0 10px 25px rgba(16, 185, 129, 0.1)' : '0 12px 30px rgba(0, 0, 0, 0.45)',
          zIndex: 3,
          position: 'relative',
          transform: `translate3d(0, ${(1 - clusterSpring) * 80}px, 0)`,
          opacity: clusterSpring,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 800, color: isLight ? '#047857' : '#34d399' }}>
            // 8-NODE FAULT-TOLERANT TOPOLOGY
          </span>
          <span style={{ fontSize: '0.7rem', color: isLight ? '#475569' : '#94a3b8' }}>
            Consensus: Raft v3.2
          </span>
        </div>

        <svg width="100%" height="130" viewBox="0 0 460 130" style={{ overflow: 'visible' }}>
          <circle
            cx={centerX}
            cy={centerY}
            r={orbitRadius}
            fill="none"
            stroke={isLight ? 'rgba(16, 185, 129, 0.2)' : 'rgba(16, 185, 129, 0.3)'}
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />

          <circle
            cx={centerX}
            cy={centerY}
            r="16"
            fill={isLight ? '#059669' : '#10b981'}
            style={{ filter: 'drop-shadow(0 0 12px rgba(16, 185, 129, 0.8))' }}
          />
          <text
            x={centerX}
            y={centerY + 4}
            textAnchor="middle"
            fill="#ffffff"
            fontSize="10"
            fontWeight="bold"
            fontFamily="monospace"
          >
            CORE
          </text>

          {Array.from({ length: nodeCount }).map((_, i) => {
            const angle = orbitBaseAngle + (i * (Math.PI * 2) / nodeCount);
            const r = orbitRadius * clusterSpring;
            const nx = centerX + Math.cos(angle) * r;
            const ny = centerY + Math.sin(angle) * r;

            return (
              <g key={i}>
                <line
                  x1={centerX}
                  y1={centerY}
                  x2={nx}
                  y2={ny}
                  stroke={isLight ? 'rgba(16, 185, 129, 0.25)' : 'rgba(16, 185, 129, 0.35)'}
                  strokeWidth="1"
                />
                <circle
                  cx={nx}
                  cy={ny}
                  r="7.5"
                  fill={isLight ? '#ffffff' : '#03120b'}
                  stroke="#10b981"
                  strokeWidth="2.5"
                  style={{ filter: 'drop-shadow(0 0 6px #10b981)' }}
                />
              </g>
            );
          })}

          <circle
            cx={pX}
            cy={pY}
            r="5"
            fill="#ffffff"
            style={{ filter: 'drop-shadow(0 0 8px #ffffff)' }}
          />
        </svg>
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
            background: isLight ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.2)',
            border: isLight ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(16, 185, 129, 0.45)',
            padding: '7px 14px',
            borderRadius: '24px',
            fontSize: '0.74rem',
            fontWeight: 800,
            color: isLight ? '#047857' : '#6ee7b7',
            boxShadow: '0 2px 10px rgba(16, 185, 129, 0.15)',
          }}
        >
          <span style={{ fontSize: '0.95rem' }}>🛡️</span>
          <span>ACID Safety Verified</span>
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          {['Node.js', 'Go', 'Redis', 'Docker'].map((tech) => (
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
