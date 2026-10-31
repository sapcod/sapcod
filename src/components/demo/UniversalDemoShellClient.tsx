'use client';

import React, { useState } from 'react';
import { PortfolioProject } from '@/lib/portfolio-data';
import DemoHud from './DemoHud';
import SessionEndedModal from './SessionEndedModal';
import SimulatedOutboxModal from './SimulatedOutboxModal';
import ApexCrmApp from './apps/ApexCrmApp';
import { ApexCrmState, generateInitialApexCrmState } from '@/lib/demo-runtime/apex-crm-fixtures';
import QuantflowTradingApp from './apps/QuantflowTradingApp';
import { QuantflowState, generateInitialQuantflowState } from '@/lib/demo-runtime/quantflow-fixtures';
import InteractiveAppRenderer from './apps/InteractiveAppRenderer';
import '@/styles/demo-shell.css';

interface UniversalDemoShellClientProps {
  project: PortfolioProject;
  initialRemainingSeconds: number;
  initialOutbox: Array<{
    id: string;
    type: 'email' | 'payment' | 'trade' | 'whatsapp';
    recipient?: string;
    title: string;
    payload: Record<string, unknown>;
    timestamp: number;
  }>;
  initialCrmState?: ApexCrmState;
  initialQuantflowState?: QuantflowState;
}

export default function UniversalDemoShellClient({
  project,
  initialRemainingSeconds,
  initialOutbox,
  initialCrmState,
  initialQuantflowState,
}: UniversalDemoShellClientProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'features' | 'architecture' | 'simulations'>('overview');
  const [isSessionEnded, setIsSessionEnded] = useState(false);
  const [sessionEndReason, setSessionEndReason] = useState<string | undefined>(undefined);
  const [isOutboxOpen, setIsOutboxOpen] = useState(false);
  const [outbox, setOutbox] = useState(initialOutbox);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  const handleExpire = () => {
    setIsSessionEnded(true);
  };

  const handleRestartTour = async () => {
    try {
      await fetch('/api/demo/session', { method: 'DELETE' });
      const res = await fetch('/api/demo/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectSlug: project.slug }),
      });
      if (res.ok) {
        window.location.reload();
      } else {
        const data = await res.json();
        setSessionEndReason(data.error || 'Capacity reached. Please wait a moment.');
      }
    } catch {
      window.location.reload();
    }
  };

  const handleSimulateAction = (type: 'email' | 'trade' | 'payment' | 'whatsapp', title: string) => {
    const newEntry = {
      id: `sim_${Date.now()}`,
      type,
      recipient: type === 'email' ? 'demo.client@sapcod.com' : undefined,
      title,
      payload: { simulatedAt: new Date().toISOString() },
      timestamp: Date.now(),
    };

    setOutbox((prev) => [newEntry, ...prev]);
    setActionSuccessMsg(`Action Simulated: "${title}". Real networks were air-gapped.`);
    setTimeout(() => setActionSuccessMsg(null), 4000);
  };

  return (
    <div className="demo-shell-container">
      {/* 1. TOP HUD BAR */}
      <DemoHud
        projectTitle={project.title}
        projectSlug={project.slug}
        category={project.category}
        initialRemainingSeconds={initialRemainingSeconds}
        onExpire={handleExpire}
        onOpenOutbox={() => setIsOutboxOpen(true)}
        outboxCount={outbox.length}
        onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
      />

      {/* 2. BODY: SIDEBAR + WORKSPACE */}
      <div className="demo-shell-body">
        {/* Navigation Sidebar */}
        <aside className={`demo-sidebar ${mobileNavOpen ? 'mobile-open' : ''}`}>
          <div className="demo-sidebar-nav">
            <div className="sidebar-nav-title">Sandbox Navigation</div>

            <button
              type="button"
              className={`sidebar-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('overview');
                setMobileNavOpen(false);
              }}
            >
              <i className="fas fa-chart-pie"></i>
              <span>Live Overview</span>
            </button>

            <button
              type="button"
              className={`sidebar-nav-item ${activeTab === 'features' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('features');
                setMobileNavOpen(false);
              }}
            >
              <i className="fas fa-layer-group"></i>
              <span>Functional Modules</span>
            </button>

            <button
              type="button"
              className={`sidebar-nav-item ${activeTab === 'architecture' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('architecture');
                setMobileNavOpen(false);
              }}
            >
              <i className="fas fa-microchip"></i>
              <span>Tech &amp; Blueprints</span>
            </button>

            <button
              type="button"
              className={`sidebar-nav-item ${activeTab === 'simulations' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('simulations');
                setMobileNavOpen(false);
              }}
            >
              <i className="fas fa-vial"></i>
              <span>Simulated Actions</span>
            </button>
          </div>

          <div className="demo-sidebar-footer">
            <div style={{ fontSize: '0.72rem', color: '#64748b', textAlign: 'center' }}>
              SapCod Sandbox Runtime v3.2<br />
              Zero Real Data Contamination
            </div>
          </div>
        </aside>

        {/* Main Interactive Workspace Canvas */}
        <main className="demo-workspace">
          {/* Action Notification Toast */}
          {actionSuccessMsg && (
            <div
              style={{
                background: 'rgba(56, 189, 248, 0.15)',
                border: '1px solid rgba(56, 189, 248, 0.4)',
                color: '#38bdf8',
                padding: '10px 16px',
                borderRadius: '8px',
                fontSize: '0.85rem',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <i className="fas fa-circle-check"></i>
              <span>{actionSuccessMsg}</span>
            </div>
          )}

          {/* FinTech Statutory Notice */}
          {project.category === 'fintech' && (
            <div className="demo-statutory-banner">
              <i className="fas fa-shield-halved" style={{ fontSize: '1.2rem', marginTop: '2px' }}></i>
              <div>
                <strong>Statutory Risk Disclosure:</strong> This interactive sandbox runs against simulated market fixtures and paper-broker execution adapters. No real capital or live financial orders are placed. Past simulated performance is not indicative of future market results.
              </div>
            </div>
          )}

          <div className="demo-workspace-header">
            <h1 className="demo-workspace-title">{project.title}</h1>
            <p className="demo-workspace-subtitle">{project.tagline}</p>
          </div>

          {/* FLAGSHIP APPLICATION: ApexFlow CRM Workspace */}
          {project.slug === 'apex-revenue-crm' ? (
            <ApexCrmApp
              initialCrmState={initialCrmState || generateInitialApexCrmState()}
              onSimulateOutboxUpdate={async () => {
                try {
                  const res = await fetch('/api/demo/session');
                  if (res.ok) {
                    const data = await res.json();
                    if (data.simulatedOutboxCount !== undefined) {
                      // refresh outbox
                    }
                  }
                } catch {}
              }}
            />
          ) : project.slug === 'quantflow-algo-bridge' ? (
            <QuantflowTradingApp
              initialQuantflowState={initialQuantflowState || generateInitialQuantflowState()}
              onSimulateOutboxUpdate={async () => {
                try {
                  const res = await fetch('/api/demo/session');
                  if (res.ok) {
                    const data = await res.json();
                    if (data.simulatedOutboxCount !== undefined) {
                      // refresh outbox
                    }
                  }
                } catch {}
              }}
            />
          ) : (
            <>
              {/* TAB 1: OVERVIEW & INTERACTIVE APPLICATION */}
              {activeTab === 'overview' && (
                <div>
                  {/* Interactive Application Canvas */}
                  <div style={{ marginBottom: '28px' }}>
                    <InteractiveAppRenderer
                      project={project}
                      onSimulateOutboxUpdate={async () => {
                        try {
                          const res = await fetch('/api/demo/session');
                          if (res.ok) {
                            const data = await res.json();
                            if (data.simulatedOutboxCount !== undefined) {
                              setOutbox((prev) => [
                                {
                                  id: `sim_${Date.now()}`,
                                  type: 'email',
                                  title: 'Interactive Application Action Dispatched',
                                  payload: { timestamp: new Date().toISOString() },
                                  timestamp: Date.now(),
                                },
                                ...prev,
                              ]);
                            }
                          }
                        } catch {}
                      }}
                    />
                  </div>

                  {/* Highlight KPI metrics */}
              <div className="demo-overview-grid">
                <div className="demo-kpi-card">
                  <div className="demo-kpi-card-header">
                    <span>Performance SLA</span>
                    <i className="fas fa-bolt" style={{ color: '#38bdf8' }}></i>
                  </div>
                  <div className="demo-kpi-val">{project.highlightStat?.value || '99.9%'}</div>
                  <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '4px' }}>
                    {project.highlightStat?.label || 'Target Availability'}
                  </div>
                </div>

                <div className="demo-kpi-card">
                  <div className="demo-kpi-card-header">
                    <span>Deployment Status</span>
                    <i className="fas fa-circle-check" style={{ color: '#10b981' }}></i>
                  </div>
                  <div className="demo-kpi-val" style={{ color: '#10b981', fontSize: '1.3rem' }}>
                    Sandbox Active
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '4px' }}>
                    Ephemeral isolated partition
                  </div>
                </div>

                <div className="demo-kpi-card">
                  <div className="demo-kpi-card-header">
                    <span>Code Ownership</span>
                    <i className="fas fa-code" style={{ color: '#c084fc' }}></i>
                  </div>
                  <div className="demo-kpi-val" style={{ color: '#c084fc', fontSize: '1.3rem' }}>
                    100% Unrestricted
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '4px' }}>
                    Full rights on turnkey delivery
                  </div>
                </div>
              </div>

              {/* Problem & Solution Card */}
              <div
                style={{
                  background: 'var(--demo-card-bg)',
                  border: '1px solid var(--demo-border)',
                  borderRadius: '12px',
                  padding: '24px',
                  marginBottom: '24px',
                }}
              >
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '12px', color: '#38bdf8' }}>
                  Engineered Value Proposition
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                  <div style={{ background: 'rgba(239, 68, 68, 0.06)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                    <h4 style={{ color: '#f87171', fontSize: '0.9rem', marginBottom: '8px' }}>
                      <i className="fas fa-triangle-exclamation" style={{ marginRight: '6px' }}></i>
                      Industry Problem
                    </h4>
                    <p style={{ fontSize: '0.85rem', color: '#cbd5e1', lineHeight: 1.5, margin: 0 }}>
                      {project.problem}
                    </p>
                  </div>

                  <div style={{ background: 'rgba(16, 185, 129, 0.06)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                    <h4 style={{ color: '#34d399', fontSize: '0.9rem', marginBottom: '8px' }}>
                      <i className="fas fa-lightbulb" style={{ marginRight: '6px' }}></i>
                      SapCod Solution
                    </h4>
                    <p style={{ fontSize: '0.85rem', color: '#cbd5e1', lineHeight: 1.5, margin: 0 }}>
                      {project.solution}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FEATURES */}
          {activeTab === 'features' && (
            <div
              style={{
                background: 'var(--demo-card-bg)',
                border: '1px solid var(--demo-border)',
                borderRadius: '12px',
                padding: '24px',
              }}
            >
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '16px' }}>
                Key Functional Capabilities
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                {project.keyFeatures.map((feat, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      background: 'rgba(255, 255, 255, 0.02)',
                      padding: '14px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                    }}
                  >
                    <i className="fas fa-check-circle" style={{ color: '#10b981', marginTop: '3px' }}></i>
                    <span style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: 1.5 }}>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: ARCHITECTURE */}
          {activeTab === 'architecture' && (
            <div
              style={{
                background: 'var(--demo-card-bg)',
                border: '1px solid var(--demo-border)',
                borderRadius: '12px',
                padding: '24px',
              }}
            >
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '16px' }}>
                Production Technology Stack
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '24px' }}>
                {project.techStack.map((tech) => (
                  <span
                    key={tech}
                    style={{
                      background: 'rgba(56, 189, 248, 0.1)',
                      border: '1px solid rgba(56, 189, 248, 0.3)',
                      color: '#38bdf8',
                      padding: '6px 14px',
                      borderRadius: '8px',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                    }}
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '8px', color: '#94a3b8' }}>
                Target Enterprise Segment
              </h4>
              <p style={{ fontSize: '0.9rem', color: '#cbd5e1', lineHeight: 1.6 }}>
                {project.targetAudience}
              </p>
            </div>
          )}

          {/* TAB 4: SIMULATED ACTIONS */}
          {activeTab === 'simulations' && (
            <div
              style={{
                background: 'var(--demo-card-bg)',
                border: '1px solid var(--demo-border)',
                borderRadius: '12px',
                padding: '24px',
              }}
            >
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '8px' }}>
                Interactive Action Simulator
              </h3>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '20px' }}>
                Trigger simulated workflows to verify that the sandbox logs and handles actions safely without executing real network calls:
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                <button
                  type="button"
                  onClick={() => handleSimulateAction('email', `Simulated Hostinger SMTP Dispatch for ${project.title}`)}
                  className="sidebar-nav-item"
                  style={{ background: 'rgba(56, 189, 248, 0.08)', border: '1px solid rgba(56, 189, 248, 0.3)', padding: '14px' }}
                >
                  <i className="fas fa-envelope" style={{ color: '#38bdf8' }}></i>
                  <span>Simulate Email Notification</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSimulateAction('payment', `Simulated 3D-Secure Payment Authorization ($${project.packages[0]?.priceUsd || 'Turnkey'})`)}
                  className="sidebar-nav-item"
                  style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '14px' }}
                >
                  <i className="fas fa-credit-card" style={{ color: '#10b981' }}></i>
                  <span>Simulate Payment Intent</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSimulateAction('whatsapp', `Simulated WhatsApp Lead Alert to Team Lead`)}
                  className="sidebar-nav-item"
                  style={{ background: 'rgba(37, 211, 102, 0.08)', border: '1px solid rgba(37, 211, 102, 0.3)', padding: '14px' }}
                >
                  <i className="fab fa-whatsapp" style={{ color: '#25d366' }}></i>
                  <span>Simulate WhatsApp Webhook</span>
                </button>

                {project.category === 'fintech' && (
                  <button
                    type="button"
                    onClick={() => handleSimulateAction('trade', `Simulated Paper Order: Buy NIFTY FUT at 24,180.50 (Slippage: 0.02%)`)}
                    className="sidebar-nav-item"
                    style={{ background: 'rgba(234, 179, 8, 0.08)', border: '1px solid rgba(234, 179, 8, 0.3)', padding: '14px' }}
                  >
                    <i className="fas fa-bolt" style={{ color: '#facc15' }}></i>
                    <span>Simulate Broker Fill</span>
                  </button>
                )}
              </div>
            </div>
          )}
            </>
          )}
        </main>
      </div>

      {/* 3. MODALS */}
      <SessionEndedModal
        isOpen={isSessionEnded}
        projectTitle={project.title}
        category={project.category}
        slug={project.slug}
        onRestart={handleRestartTour}
        reason={sessionEndReason}
      />

      <SimulatedOutboxModal
        isOpen={isOutboxOpen}
        onClose={() => setIsOutboxOpen(false)}
        outbox={outbox}
      />
    </div>
  );
}

