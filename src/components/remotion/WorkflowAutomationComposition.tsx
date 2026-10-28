'use client';

import React from 'react';
import { interpolate, spring } from 'remotion';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

export const WorkflowAutomationComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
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

  const node1Spring = spring({
    frame: Math.max(0, loopFrame - 10),
    fps: 60,
    config: { damping: 14, stiffness: 70 },
  });

  const node2Spring = spring({
    frame: Math.max(0, loopFrame - 22),
    fps: 60,
    config: { damping: 14, stiffness: 70 },
  });

  const node3Spring = spring({
    frame: Math.max(0, loopFrame - 34),
    fps: 60,
    config: { damping: 14, stiffness: 70 },
  });

  const node4Spring = spring({
    frame: Math.max(0, loopFrame - 46),
    fps: 60,
    config: { damping: 14, stiffness: 70 },
  });

  const footerSpring = spring({
    frame: Math.max(0, loopFrame - 58),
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

  // Slower Sweeping Laser Scanner
  const laserY = interpolate(loopFrame % 240, [0, 240], [-20, 460]);

  // Slower Energy Packet Position along 4 nodes (cycles every 120 frames = 2 seconds)
  const packetCycle = (loopFrame % 120) / 120;
  const packetX = 50 + packetCycle * 360;

  // Active Stage Detection
  const activeNodeIndex = Math.min(3, Math.floor(packetCycle * 4));

  // Live Execution Counter
  const dailyRuns = Math.floor(14290 + Math.sin(loopRad * 2.5) * 60).toLocaleString();

  const nodes = [
    { name: '1. Webhook', sub: 'Lead Captured', icon: 'fas fa-bolt', color: '#0066ff' },
    { name: '2. AI Scorer', sub: 'Intent > 85%', icon: 'fas fa-brain', color: '#8b5cf6' },
    { name: '3. CRM Sync', sub: 'HubSpot / DB', icon: 'fas fa-arrows-rotate', color: '#10b981' },
    { name: '4. Calendar', sub: 'Instant Booking', icon: 'fas fa-calendar-check', color: '#f59e0b' },
  ];

  const nodeSprings = [node1Spring, node2Spring, node3Spring, node4Spring];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: isLight
          ? 'radial-gradient(circle at 50% 20%, #ffffff 0%, #f0fdf4 60%, #e0f2fe 100%)'
          : 'radial-gradient(circle at 50% 20%, #082436 0%, #030d14 75%, #010408 100%)',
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
      {/* Cyan/Blue Matrix Grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: isLight
            ? 'linear-gradient(rgba(0, 102, 255, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 102, 255, 0.08) 1px, transparent 1px)'
            : 'linear-gradient(rgba(56, 189, 248, 0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(56, 189, 248, 0.12) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
          opacity: 0.75,
          transform: `translateY(${((frame * 0.4) % 26)}px)`,
          pointerEvents: 'none',
        }}
      />

      {/* Sweeping Cyan Laser Scanner */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${laserY}px`,
          height: '2px',
          background: isLight
            ? 'linear-gradient(90deg, transparent, #0284c7 30%, #38bdf8 50%, #0284c7 70%, transparent)'
            : 'linear-gradient(90deg, transparent, #38bdf8 30%, #ffffff 50%, #38bdf8 70%, transparent)',
          boxShadow: isLight
            ? '0 0 14px 2px rgba(2, 132, 199, 0.6)'
            : '0 0 20px 4px rgba(56, 189, 248, 0.9)',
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
          background: isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(8, 24, 34, 0.92)',
          borderRadius: '14px',
          border: isLight ? '1.5px solid rgba(2, 132, 199, 0.28)' : '1px solid rgba(56, 189, 248, 0.35)',
          backdropFilter: 'blur(16px)',
          zIndex: 3,
          boxShadow: isLight ? '0 6px 20px rgba(2, 132, 199, 0.1)' : '0 10px 25px rgba(0, 0, 0, 0.5)',
          transform: `translate3d(0, ${(1 - headerSpring) * -70}px, 0)`,
          opacity: headerSpring,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#38bdf8', boxShadow: '0 0 8px #38bdf8' }} />
          <span style={{ fontSize: '0.74rem', fontWeight: 800, color: isLight ? '#0369a1' : '#7dd3fc', letterSpacing: '0.6px' }}>
            // N8N &amp; ZAPIER ENTERPRISE PIPELINE
          </span>
        </div>

        <div
          style={{
            fontSize: '0.72rem',
            fontWeight: 800,
            color: isLight ? '#0284c7' : '#38bdf8',
            background: isLight ? 'rgba(2, 132, 199, 0.1)' : 'rgba(56, 189, 248, 0.15)',
            padding: '4px 12px',
            borderRadius: '16px',
            border: isLight ? '1px solid rgba(2, 132, 199, 0.3)' : '1px solid rgba(56, 189, 248, 0.35)',
            fontFamily: 'monospace',
          }}
        >
          {dailyRuns} RUNS/DAY
        </div>
      </div>

      {/* 2. 4-STAGE PIPELINE CANVAS */}
      <div
        style={{
          background: isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(8, 20, 30, 0.88)',
          borderRadius: '16px',
          padding: '16px 14px',
          border: isLight ? '1.5px solid rgba(2, 132, 199, 0.28)' : '1px solid rgba(56, 189, 248, 0.35)',
          boxShadow: isLight ? '0 10px 25px rgba(2, 132, 199, 0.1)' : '0 12px 30px rgba(0, 0, 0, 0.5)',
          zIndex: 3,
          position: 'relative',
          transform: `translate3d(0, ${floatY}px, 0)`,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 800, color: isLight ? '#0369a1' : '#7dd3fc' }}>
            // REAL-TIME MULTI-APP DISPATCH
          </span>
          <span style={{ fontSize: '0.7rem', color: '#10b981', fontWeight: 700 }}>
            ● Zero Drop Guarantee
          </span>
        </div>

        <div style={{ position: 'relative', height: '115px' }}>
          <div
            style={{
              position: 'absolute',
              top: '35px',
              left: '40px',
              right: '40px',
              height: '4px',
              background: isLight ? 'rgba(2, 132, 199, 0.2)' : 'rgba(56, 189, 248, 0.25)',
              borderRadius: '2px',
            }}
          />

          <div
            style={{
              position: 'absolute',
              top: '31px',
              left: `${packetX}px`,
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              background: '#ffffff',
              boxShadow: '0 0 14px 4px #38bdf8',
              transform: 'translateX(-50%)',
              zIndex: 4,
            }}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', zIndex: 3 }}>
            {nodes.map((node, i) => {
              const springVal = nodeSprings[i];
              const isActive = activeNodeIndex === i;

              return (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    transform: `translate3d(${(1 - springVal) * -80}px, 0, 0) scale(${0.7 + springVal * 0.3})`,
                    opacity: springVal,
                  }}
                >
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '50%',
                      background: isActive
                        ? node.color
                        : isLight
                        ? '#ffffff'
                        : '#0b1926',
                      border: `2px solid ${node.color}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.2rem',
                      boxShadow: isActive
                        ? `0 0 20px ${node.color}`
                        : '0 4px 12px rgba(0,0,0,0.1)',
                      transition: 'all 0.3s ease',
                      position: 'relative',
                    }}
                  >
                    <i className={node.icon} style={{ fontSize: '1rem', color: isActive ? '#ffffff' : node.color }}></i>
                    {isActive && (
                      <div
                        style={{
                          position: 'absolute',
                          inset: '-8px',
                          borderRadius: '50%',
                          border: `2px solid ${node.color}`,
                          opacity: 0.6,
                        }}
                      />
                    )}
                  </div>

                  <div style={{ textAlign: 'center', marginTop: '8px' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 800, color: isLight ? '#0f172a' : '#f8fafc' }}>
                      {node.name}
                    </div>
                    <div style={{ fontSize: '0.64rem', color: isLight ? '#475569' : '#94a3b8', marginTop: '2px' }}>
                      {node.sub}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. BOTTOM STATS */}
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
            background: isLight ? 'rgba(2, 132, 199, 0.1)' : 'rgba(56, 189, 248, 0.2)',
            border: isLight ? '1px solid rgba(2, 132, 199, 0.3)' : '1px solid rgba(56, 189, 248, 0.4)',
            padding: '7px 14px',
            borderRadius: '24px',
            fontSize: '0.74rem',
            fontWeight: 800,
            color: isLight ? '#0284c7' : '#7dd3fc',
          }}
        >
          <span style={{ fontSize: '0.95rem' }}>⏱️</span>
          <span>85% Manual Hours Saved</span>
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          {['n8n Cloud', 'Zapier', 'Webhooks', 'REST APIs'].map((tech) => (
            <span
              key={tech}
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: isLight ? '#0284c7' : '#7dd3fc',
                background: isLight ? 'rgba(2, 132, 199, 0.08)' : 'rgba(56, 189, 248, 0.15)',
                padding: '4px 10px',
                borderRadius: '16px',
                border: isLight ? '1px solid rgba(2, 132, 199, 0.25)' : '1px solid rgba(56, 189, 248, 0.3)',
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
