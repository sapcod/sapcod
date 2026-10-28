'use client';

import React from 'react';
import { spring, interpolate } from 'remotion';

interface LifecycleStage {
  id: string;
  name: string;
  tag: string;
  icon: string;
  color: string;
  progress: number;
}

const STAGES: LifecycleStage[] = [
  { id: '1', name: 'Discovery & PRD', tag: 'Scope Locked', icon: 'fas fa-file-contract', color: '#38bdf8', progress: 100 },
  { id: '2', name: 'System Architecture', tag: 'Schema & Tech Stack', icon: 'fas fa-cubes', color: '#818cf8', progress: 100 },
  { id: '3', name: 'Sprint Execution', tag: 'Sprint 3/4 Active', icon: 'fas fa-code', color: '#0066ff', progress: 78 },
  { id: '4', name: 'QA & Security Audit', tag: 'Pen-Test & Load Tests', icon: 'fas fa-shield-check', color: '#10b981', progress: 40 },
  { id: '5', name: 'Live Deployment', tag: 'Edge Cluster Rollout', icon: 'fas fa-rocket', color: '#f59e0b', progress: 0 },
];

interface CompositionProps {
  frame?: number;
  theme?: 'dark' | 'light';
}

export const ClientLifecycleComposition: React.FC<CompositionProps> = ({ frame = 0, theme = 'dark' }) => {
  const fps = 60;
  const durationInFrames = 480;

  const isLight = theme === 'light';

  // Looping frame and radian
  const loopFrame = frame % durationInFrames;
  const loopRad = (loopFrame / durationInFrames) * 2 * Math.PI;
  const pulseScale = 1 + Math.sin(loopRad * 3) * 0.05;

  const headerSpring = spring({ frame: loopFrame, fps, config: { damping: 14, stiffness: 90 } });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '24px 20px',
        boxSizing: 'border-box',
        background: isLight
          ? 'linear-gradient(145deg, #f8fafc 0%, #edf2f7 100%)'
          : 'linear-gradient(145deg, #070d18 0%, #0d1629 100%)',
        color: isLight ? '#0f172a' : '#f8fafc',
        fontFamily: "'Inter', sans-serif",
        overflow: 'hidden',
        borderRadius: '16px',
      }}
    >
      {/* 1. TOP HEADER & HUD METRICS */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          background: isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(15, 23, 42, 0.75)',
          borderRadius: '12px',
          border: isLight ? '1px solid #e2e8f0' : '1px solid rgba(0, 102, 255, 0.25)',
          backdropFilter: 'blur(12px)',
          transform: `translateY(${(1 - headerSpring) * -30}px)`,
          opacity: headerSpring,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              background: '#10b981',
              boxShadow: '0 0 10px #10b981',
            }}
          />
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: isLight ? '#0066ff' : '#38bdf8' }}>
              PROJECT TELEMETRY • LIVE SPRINT 3
            </div>
            <div style={{ fontSize: '0.7rem', color: isLight ? '#64748b' : '#94a3b8' }}>
              Auto-Synced with Staff Engineering Board
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <span
            style={{
              fontSize: '0.72rem',
              fontFamily: 'monospace',
              padding: '3px 8px',
              borderRadius: '6px',
              background: 'rgba(16, 185, 129, 0.15)',
              color: '#10b981',
              fontWeight: 700,
            }}
          >
            BUILD: PASSING (94.8% TEST)
          </span>
          <span
            style={{
              fontSize: '0.72rem',
              fontFamily: 'monospace',
              padding: '3px 8px',
              borderRadius: '6px',
              background: 'rgba(0, 102, 255, 0.15)',
              color: '#0066ff',
              fontWeight: 700,
            }}
          >
            STAGING: ACTIVE
          </span>
        </div>
      </div>

      {/* 2. 5-STAGE LIFECYCLE PROGRESS PIPELINE */}
      <div style={{ position: 'relative', margin: '20px 0' }}>
        {/* Connecting Progress Bar */}
        <div
          style={{
            position: 'absolute',
            top: '24px',
            left: '30px',
            right: '30px',
            height: '4px',
            background: isLight ? '#e2e8f0' : 'rgba(255, 255, 255, 0.1)',
            zIndex: 1,
            borderRadius: '2px',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${interpolate(loopFrame, [0, 60], [0, 68], { extrapolateRight: 'clamp' })}%`,
              background: 'linear-gradient(90deg, #38bdf8, #0066ff, #10b981)',
              borderRadius: '2px',
              boxShadow: '0 0 12px rgba(0, 102, 255, 0.6)',
            }}
          />
        </div>

        {/* Stages Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', zIndex: 2 }}>
          {STAGES.map((stg, i) => {
            const stgSpring = spring({ frame: Math.max(0, loopFrame - i * 12), fps, config: { damping: 12, stiffness: 100 } });
            const isCompleted = stg.progress === 100;
            const isActive = stg.progress > 0 && stg.progress < 100;

            return (
              <div
                key={stg.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  transform: `scale(${stgSpring})`,
                  opacity: stgSpring,
                  width: '90px',
                  textAlign: 'center',
                }}
              >
                {/* Node Icon Circle */}
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    background: isCompleted
                      ? '#10b981'
                      : isActive
                      ? '#0066ff'
                      : isLight
                      ? '#f1f5f9'
                      : '#1e293b',
                    color: isCompleted || isActive ? '#ffffff' : '#64748b',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '1.1rem',
                    boxShadow: isActive
                      ? `0 0 20px rgba(0, 102, 255, 0.7)`
                      : isCompleted
                      ? '0 0 12px rgba(16, 185, 129, 0.4)'
                      : 'none',
                    transform: isActive ? `scale(${pulseScale})` : 'none',
                    border: isCompleted
                      ? '2px solid #34d399'
                      : isActive
                      ? '2px solid #38bdf8'
                      : `2px solid ${isLight ? '#cbd5e1' : 'rgba(255,255,255,0.1)'}`,
                    marginBottom: '8px',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {isCompleted ? <i className="fas fa-check"></i> : <i className={stg.icon}></i>}
                </div>

                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: isLight ? '#0f172a' : '#f8fafc', lineHeight: 1.2 }}>
                  {stg.name}
                </div>
                <div style={{ fontSize: '0.66rem', color: isLight ? '#64748b' : '#94a3b8', marginTop: '2px' }}>
                  {stg.tag}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. CURRENT SPRINT TELEMETRY CARD */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: '10px',
          background: isLight ? 'rgba(255, 255, 255, 0.9)' : 'rgba(11, 19, 35, 0.85)',
          padding: '12px 16px',
          borderRadius: '12px',
          border: isLight ? '1px solid #e2e8f0' : '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        <div>
          <div style={{ fontSize: '0.68rem', color: isLight ? '#64748b' : '#94a3b8', fontWeight: 600 }}>OVERALL VELOCITY</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#10b981' }}>78.4% COMPLETE</div>
        </div>

        <div>
          <div style={{ fontSize: '0.68rem', color: isLight ? '#64748b' : '#94a3b8', fontWeight: 600 }}>ACTIVE STAGING</div>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0066ff' }}>preview.sapcod.com</div>
        </div>

        <div>
          <div style={{ fontSize: '0.68rem', color: isLight ? '#64748b' : '#94a3b8', fontWeight: 600 }}>TARGET DELIVERY</div>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isLight ? '#0f172a' : '#f8fafc' }}>Within 12 Days</div>
        </div>
      </div>
    </div>
  );
};
