'use client';

import React from 'react';
import { interpolate, spring } from 'remotion';

interface CompositionProps {
  frame: number;
  theme: 'dark' | 'light';
}

export const AiAgentsComposition: React.FC<CompositionProps> = ({ frame, theme }) => {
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
    frame: Math.max(0, loopFrame - 12),
    fps: 60,
    config: { damping: 14, stiffness: 70 },
  });

  const node2Spring = spring({
    frame: Math.max(0, loopFrame - 24),
    fps: 60,
    config: { damping: 14, stiffness: 70 },
  });

  const node3Spring = spring({
    frame: Math.max(0, loopFrame - 36),
    fps: 60,
    config: { damping: 14, stiffness: 70 },
  });

  const voiceSpring = spring({
    frame: Math.max(0, loopFrame - 46),
    fps: 60,
    config: { damping: 15, stiffness: 65 },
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
  const floatY = Math.sin(loopRad) * 4.5;

  // Slower Radar Sweep Beam (was 2.5 -> now 1.2 degrees per frame)
  const radarAngle = (frame * 1.2) % 360;

  // Slower Sweeping Laser Scan Line
  const laserY = interpolate(loopFrame % 240, [0, 240], [-20, 460]);

  // Jittering Inference Time
  const inferenceMs = Math.floor(142 + Math.sin(loopRad * 3) * 12);

  // Cosine Similarity Score (0.95 -> 0.98)
  const vectorScore = (0.95 + Math.sin(loopRad * 2) * 0.025).toFixed(2);

  // 20 Voice Spectrum Audio Bars (smooth dancing rhythm)
  const audioBars = Array.from({ length: 20 }).map((_, i) => {
    const raw = Math.sin(loopRad * 4 + i * 0.5) * 0.4 + Math.cos(loopRad * 2.5 + i * 0.9) * 0.3 + 0.45;
    return Math.max(15, Math.min(100, Math.floor(raw * 100)));
  });

  // Slower Energy packet travel between agents (cycles every 80 frames)
  const packetT = (loopFrame % 80) / 80;
  const p1X = 230 + (350 - 230) * packetT;
  const p1Y = 35 + (95 - 35) * packetT;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: isLight
          ? 'radial-gradient(circle at 50% 20%, #ffffff 0%, #faf5ff 60%, #f3e8ff 100%)'
          : 'radial-gradient(circle at 50% 20%, #22083a 0%, #0c0218 75%, #05010a 100%)',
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
      {/* Dynamic Matrix Grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: isLight
            ? 'linear-gradient(rgba(147, 51, 234, 0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(147, 51, 234, 0.07) 1px, transparent 1px)'
            : 'linear-gradient(rgba(192, 132, 252, 0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(192, 132, 252, 0.12) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
          opacity: 0.75,
          transform: `translateY(${((frame * 0.4) % 26)}px)`,
          pointerEvents: 'none',
        }}
      />

      {/* Sweeping Purple Laser Scanner */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${laserY}px`,
          height: '2px',
          background: isLight
            ? 'linear-gradient(90deg, transparent, #7c3aed 30%, #c084fc 50%, #7c3aed 70%, transparent)'
            : 'linear-gradient(90deg, transparent, #c084fc 30%, #ffffff 50%, #c084fc 70%, transparent)',
          boxShadow: isLight
            ? '0 0 14px 2px rgba(124, 58, 237, 0.6)'
            : '0 0 20px 4px rgba(192, 132, 252, 0.9)',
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
          background: isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(18, 9, 32, 0.9)',
          borderRadius: '14px',
          border: isLight ? '1.5px solid rgba(147, 51, 234, 0.28)' : '1px solid rgba(192, 132, 252, 0.35)',
          backdropFilter: 'blur(16px)',
          zIndex: 3,
          boxShadow: isLight ? '0 6px 20px rgba(147, 51, 234, 0.1)' : '0 10px 25px rgba(0, 0, 0, 0.5)',
          transform: `translate3d(0, ${(1 - headerSpring) * -70}px, 0)`,
          opacity: headerSpring,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#a855f7', boxShadow: '0 0 8px #a855f7' }} />
          <span style={{ fontSize: '0.74rem', fontWeight: 800, color: isLight ? '#7e22ce' : '#d8b4fe', letterSpacing: '0.8px' }}>
            // LANGGRAPH AUTONOMOUS MESH
          </span>
        </div>

        <div
          style={{
            fontSize: '0.72rem',
            fontWeight: 800,
            color: isLight ? '#0066ff' : '#38bdf8',
            background: isLight ? 'rgba(0, 102, 255, 0.08)' : 'rgba(0, 102, 255, 0.2)',
            padding: '4px 12px',
            borderRadius: '16px',
            border: isLight ? '1px solid rgba(0, 102, 255, 0.25)' : '1px solid rgba(0, 102, 255, 0.4)',
            fontFamily: 'monospace',
          }}
        >
          <i className="fas fa-bolt" style={{ marginRight: '5px', color: '#0066ff' }}></i>
          {inferenceMs}ms INFERENCE
        </div>
      </div>

      {/* 2. AGENT GRAPH & AUDIO SPECTRUM */}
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
            background: isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(18, 9, 32, 0.85)',
            borderRadius: '16px',
            padding: '12px 16px',
            border: isLight ? '1.5px solid rgba(147, 51, 234, 0.28)' : '1px solid rgba(192, 132, 252, 0.35)',
            boxShadow: isLight ? '0 10px 25px rgba(147, 51, 234, 0.1)' : '0 12px 30px rgba(0, 0, 0, 0.5)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: '180px',
              height: '180px',
              borderRadius: '50%',
              transform: `translate(-50%, -50%) rotate(${radarAngle}deg)`,
              background: 'conic-gradient(from 0deg, transparent 0deg, transparent 310deg, rgba(168, 85, 247, 0.35) 360deg)',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />

          <svg width="100%" height="110" viewBox="0 0 460 110" style={{ overflow: 'visible', zIndex: 2 }}>
            <line x1="230" y1="35" x2="110" y2="85" stroke={isLight ? 'rgba(147, 51, 234, 0.3)' : 'rgba(192, 132, 252, 0.4)'} strokeWidth="1.5" strokeDasharray="4 4" />
            <line x1="230" y1="35" x2="350" y2="85" stroke={isLight ? 'rgba(147, 51, 234, 0.3)' : 'rgba(192, 132, 252, 0.4)'} strokeWidth="1.5" strokeDasharray="4 4" />
            <line x1="110" y1="85" x2="350" y2="85" stroke={isLight ? 'rgba(147, 51, 234, 0.3)' : 'rgba(192, 132, 252, 0.4)'} strokeWidth="1.5" strokeDasharray="4 4" />

            <circle cx={p1X} cy={p1Y} r="5" fill="#38bdf8" style={{ filter: 'drop-shadow(0 0 8px #38bdf8)' }} />

            <g transform={`translate(${230}, ${35}) scale(${node1Spring}) translate(${-230}, ${-35})`}>
              <circle cx="230" cy="35" r="22" fill={isLight ? '#7e22ce' : '#9333ea'} style={{ filter: 'drop-shadow(0 0 12px rgba(147, 51, 234, 0.8))' }} />
              <text x="230" y="38" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">ORCHESTRATOR</text>
            </g>

            <g transform={`translate(${110}, ${85}) scale(${node2Spring}) translate(${-110}, ${-85})`}>
              <circle cx="110" cy="85" r="20" fill={isLight ? '#0284c7' : '#0ea5e9'} style={{ filter: 'drop-shadow(0 0 12px rgba(14, 165, 233, 0.8))' }} />
              <text x="110" y="88" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">RAG RETRIEVAL</text>
            </g>

            <g transform={`translate(${350}, ${85}) scale(${node3Spring}) translate(${-350}, ${-85})`}>
              <circle cx="350" cy="85" r="20" fill={isLight ? '#059669' : '#10b981'} style={{ filter: 'drop-shadow(0 0 12px rgba(16, 185, 129, 0.8))' }} />
              <text x="350" y="88" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="bold">TOOL EXECUTER</text>
            </g>
          </svg>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.4fr 1fr',
            gap: '10px',
            transform: `translate3d(0, ${(1 - voiceSpring) * 60}px, 0)`,
            opacity: voiceSpring,
          }}
        >
          <div
            style={{
              background: isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(18, 9, 32, 0.85)',
              borderRadius: '14px',
              padding: '12px 14px',
              border: isLight ? '1.5px solid rgba(147, 51, 234, 0.25)' : '1px solid rgba(192, 132, 252, 0.35)',
              boxShadow: isLight ? '0 8px 20px rgba(147, 51, 234, 0.08)' : '0 10px 25px rgba(0, 0, 0, 0.4)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.68rem', fontWeight: 800, color: isLight ? '#7e22ce' : '#d8b4fe' }}>
                // VOICE AI SPECTRUM
              </span>
              <span style={{ fontSize: '0.68rem', color: '#10b981', fontWeight: 700 }}>● Active Stream</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: '36px', gap: '3px' }}>
              {audioBars.map((h, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: `${h}%`,
                    borderRadius: '2px',
                    background: 'linear-gradient(180deg, #c084fc, #7c3aed, #38bdf8)',
                    transition: 'height 0.1s ease',
                  }}
                />
              ))}
            </div>
          </div>

          <div
            style={{
              background: isLight
                ? 'linear-gradient(145deg, #ffffff, #faf5ff)'
                : 'linear-gradient(145deg, rgba(147, 51, 234, 0.3), rgba(18, 9, 32, 0.9))',
              borderRadius: '14px',
              padding: '12px 14px',
              border: isLight ? '1.5px solid rgba(147, 51, 234, 0.35)' : '1.5px solid rgba(192, 132, 252, 0.5)',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              boxShadow: isLight ? '0 8px 20px rgba(147, 51, 234, 0.12)' : '0 10px 25px rgba(147, 51, 234, 0.35)',
            }}
          >
            <div style={{ fontSize: '0.66rem', color: isLight ? '#7e22ce' : '#c084fc', fontWeight: 800 }}>
              VECTOR COSINE
            </div>
            <div style={{ fontSize: '1.7rem', fontWeight: 900, color: isLight ? '#7e22ce' : '#f3e8ff', lineHeight: 1.1 }}>
              {vectorScore}
            </div>
            <div style={{ fontSize: '0.64rem', color: '#10b981', fontWeight: 700 }}>✓ High Relevance</div>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM BADGES */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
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
            background: isLight ? 'rgba(147, 51, 234, 0.1)' : 'rgba(147, 51, 234, 0.22)',
            border: isLight ? '1px solid rgba(147, 51, 234, 0.3)' : '1px solid rgba(147, 51, 234, 0.45)',
            padding: '7px 14px',
            borderRadius: '24px',
            fontSize: '0.74rem',
            fontWeight: 800,
            color: isLight ? '#7e22ce' : '#d8b4fe',
          }}
        >
          <i className="fas fa-robot" style={{ fontSize: '0.88rem' }}></i>
          <span>Autonomous Loop Guard</span>
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          {['LangGraph', 'Pinecone', 'Llama 3', 'Whisper'].map((tech) => (
            <span
              key={tech}
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: isLight ? '#7e22ce' : '#d8b4fe',
                background: isLight ? 'rgba(147, 51, 234, 0.08)' : 'rgba(147, 51, 234, 0.16)',
                padding: '4px 10px',
                borderRadius: '16px',
                border: isLight ? '1px solid rgba(147, 51, 234, 0.25)' : '1px solid rgba(147, 51, 234, 0.35)',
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
