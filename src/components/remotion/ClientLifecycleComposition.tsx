'use client';

import React from 'react';
import { spring, interpolate } from 'remotion';

interface LifecycleStage {
  id: string;
  name: string;
  tag: string;
  icon: string;
  doneAt: number;
  startAt: number;
}

const BASE_STAGES: LifecycleStage[] = [
  { id: '1', name: 'Discovery & PRD', tag: 'Requirements & Scope', icon: 'fas fa-file-contract', startAt: 1, doneAt: 20 },
  { id: '2', name: 'System Architecture', tag: 'Schema & Tech Stack', icon: 'fas fa-cubes', startAt: 20, doneAt: 40 },
  { id: '3', name: 'Sprint Execution', tag: 'Core Engineering', icon: 'fas fa-code', startAt: 40, doneAt: 65 },
  { id: '4', name: 'QA & Security Audit', tag: 'Verification & UAT', icon: 'fas fa-shield-check', startAt: 65, doneAt: 90 },
  { id: '5', name: 'Live Deployment', tag: 'Production Launch', icon: 'fas fa-rocket', startAt: 90, doneAt: 100 },
];

export interface ClientLifecycleCompositionProps {
  frame?: number;
  theme?: 'dark' | 'light';
  projectCode?: string;
  status?: string;
  progressPct?: number;
  sprintLabel?: string | null;
  buildStatus?: string | null;
  stagingUrl?: string | null;
  productionUrl?: string | null;
  targetDeliveryDate?: string | null;
}

function formatDeliveryLabel(targetDeliveryDate?: string | null, status?: string): string {
  if (status === 'DELIVERED') return 'Delivered';
  if (!targetDeliveryDate) return 'To Be Scheduled';
  const target = new Date(targetDeliveryDate);
  if (Number.isNaN(target.getTime())) return 'To Be Scheduled';
  const diffDays = Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return target.toLocaleDateString();
  if (diffDays === 0) return 'Today';
  return `${target.toLocaleDateString()} (${diffDays}d)`;
}

function formatLinkLabel(url?: string | null): string {
  if (!url) return 'Pending Dept Publish';
  try {
    return new URL(url).hostname;
  } catch {
    return url.replace(/^https?:\/\//i, '').slice(0, 28);
  }
}

export const ClientLifecycleComposition: React.FC<ClientLifecycleCompositionProps> = ({
  frame = 0,
  theme = 'dark',
  status = 'ONBOARDING',
  progressPct = 0,
  sprintLabel,
  buildStatus,
  stagingUrl,
  productionUrl,
  targetDeliveryDate,
}) => {
  const fps = 60;
  const durationInFrames = 480;
  const isLight = theme === 'light';
  const pct = Math.max(0, Math.min(100, Number(progressPct) || 0));

  const loopFrame = frame % durationInFrames;
  const loopRad = (loopFrame / durationInFrames) * 2 * Math.PI;
  const pulseScale = 1 + Math.sin(loopRad * 3) * 0.05;
  const headerSpring = spring({ frame: loopFrame, fps, config: { damping: 14, stiffness: 90 } });

  const headerTitle = sprintLabel
    ? `PROJECT TELEMETRY • ${sprintLabel.toUpperCase()}`
    : `PROJECT TELEMETRY • ${status.replace(/_/g, ' ')}`;

  const previewUrl = stagingUrl || productionUrl;
  const deliveryText = formatDeliveryLabel(targetDeliveryDate, status);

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
              background: pct > 0 ? '#10b981' : '#64748b',
              boxShadow: pct > 0 ? '0 0 10px #10b981' : 'none',
            }}
          />
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: isLight ? '#0066ff' : '#38bdf8' }}>
              {headerTitle}
            </div>
            <div style={{ fontSize: '0.7rem', color: isLight ? '#64748b' : '#94a3b8' }}>
              {pct > 0 ? 'Synced with Assigned Engineering Department' : 'Awaiting Department Update'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <span
            style={{
              fontSize: '0.7rem',
              fontFamily: 'monospace',
              background: buildStatus
                ? 'rgba(16, 185, 129, 0.12)'
                : isLight
                  ? 'rgba(100, 116, 139, 0.12)'
                  : 'rgba(148, 163, 184, 0.12)',
              color: buildStatus ? '#10b981' : isLight ? '#475569' : '#94a3b8',
              padding: '4px 10px',
              borderRadius: '6px',
              border: buildStatus
                ? '1px solid rgba(16, 185, 129, 0.3)'
                : isLight
                  ? '1px solid rgba(100, 116, 139, 0.25)'
                  : '1px solid rgba(148, 163, 184, 0.2)',
            }}
          >
            {buildStatus ? `BUILD: ${buildStatus.toUpperCase()}` : `STATUS: ${status.replace(/_/g, ' ')}`}
          </span>
          <span
            style={{
              fontSize: '0.7rem',
              fontFamily: 'monospace',
              background: previewUrl
                ? 'rgba(0, 102, 255, 0.12)'
                : isLight
                  ? 'rgba(100, 116, 139, 0.12)'
                  : 'rgba(148, 163, 184, 0.12)',
              color: previewUrl ? (isLight ? '#0066ff' : '#38bdf8') : isLight ? '#475569' : '#94a3b8',
              padding: '4px 10px',
              borderRadius: '6px',
              border: previewUrl
                ? '1px solid rgba(0, 102, 255, 0.3)'
                : isLight
                  ? '1px solid rgba(100, 116, 139, 0.25)'
                  : '1px solid rgba(148, 163, 184, 0.2)',
            }}
          >
            {previewUrl ? 'STAGING: ACTIVE' : 'STAGING: PENDING'}
          </span>
        </div>
      </div>

      {/* 2. DYNAMIC PIPELINE STEPPER */}
      <div style={{ position: 'relative', padding: '16px 8px' }}>
        <div
          style={{
            position: 'absolute',
            top: '44px',
            left: '40px',
            right: '40px',
            height: '4px',
            background: isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)',
            borderRadius: '4px',
            zIndex: 1,
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${pct}%`,
              background: 'linear-gradient(90deg, #38bdf8, #0066ff, #10b981)',
              borderRadius: '4px',
              boxShadow: pct > 0 ? '0 0 12px rgba(0, 102, 255, 0.6)' : 'none',
              transition: 'width 0.3s ease',
            }}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: '8px',
            position: 'relative',
            zIndex: 2,
          }}
        >
          {BASE_STAGES.map((stg, idx) => {
            const delay = idx * 8;
            const itemSpring = spring({
              frame: Math.max(0, loopFrame - delay),
              fps,
              config: { damping: 14, stiffness: 110 },
            });
            const isCompleted = pct >= stg.doneAt || status === 'DELIVERED';
            const isActive = !isCompleted && pct >= stg.startAt && pct < stg.doneAt;

            return (
              <div
                key={stg.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  opacity: interpolate(itemSpring, [0, 1], [0, 1]),
                  transform: `translateY(${(1 - itemSpring) * 15}px)`,
                }}
              >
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
                      ? '0 0 20px rgba(0, 102, 255, 0.7)'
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

      {/* 3. REAL TELEMETRY FOOTER */}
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
          <div style={{ fontSize: '0.68rem', color: isLight ? '#64748b' : '#94a3b8', fontWeight: 600 }}>OVERALL PROGRESS</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: pct > 0 ? '#10b981' : isLight ? '#475569' : '#94a3b8' }}>
            {pct}% COMPLETE
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.68rem', color: isLight ? '#64748b' : '#94a3b8', fontWeight: 600 }}>ACTIVE STAGING</div>
          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: previewUrl ? '#0066ff' : isLight ? '#64748b' : '#94a3b8' }}>
            {formatLinkLabel(previewUrl)}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.68rem', color: isLight ? '#64748b' : '#94a3b8', fontWeight: 600 }}>TARGET DELIVERY</div>
          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: isLight ? '#0f172a' : '#f8fafc' }}>
            {deliveryText}
          </div>
        </div>
      </div>
    </div>
  );
};
