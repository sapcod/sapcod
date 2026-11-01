'use client';

import React, { useState, useEffect } from 'react';

interface PlanDay {
  id: string;
  day: number;
  phase: string;
  action: string;
  deliverable: string;
  targetMetric: string;
  status: string;
  notes?: string;
  completedDate?: string;
  assignedUser?: {
    fullName: string;
  };
}

export default function PlanPage() {
  const [plan, setPlan] = useState<PlanDay[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPhase, setSelectedPhase] = useState('ALL');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadPlan = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/acquisition/plan');
      const data = await res.json();
      if (data.success) {
        setPlan(data.plan || []);
        setMetrics(data.metrics);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlan();
  }, []);

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      setUpdatingId(id);
      const res = await fetch('/api/acquisition/plan', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setPlan((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
        );
        // Refresh metrics
        const completedDays = plan.filter((p) => (p.id === id ? newStatus === 'DONE' : p.status === 'DONE')).length;
        setMetrics((prev: any) => ({
          ...prev,
          completedDays,
          progressPct: Math.round((completedDays / (plan.length || 30)) * 100),
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  const phases = [
    { key: 'ALL', label: 'All 30 Days' },
    { key: 'Phase 1', label: 'Phase 1: Setup & Proof (Days 1-5)' },
    { key: 'Phase 2', label: 'Phase 2: Outreach Sprints (Days 6-15)' },
    { key: 'Phase 3', label: 'Phase 3: Conversions & Proposals (Days 16-25)' },
    { key: 'Phase 4', label: 'Phase 4: Closing & Scale (Days 26-30)' },
  ];

  const filteredPlan = plan.filter((p) => {
    if (selectedPhase === 'ALL') return true;
    return p.phase.toLowerCase().includes(selectedPhase.toLowerCase());
  });

  return (
    <div className="acq-main">
      <header className="acq-header">
        <div className="acq-header-title">
          <h1>30-Day Client Acquisition Execution Plan</h1>
          <p>Founder-led structured daily roadmap from day 1 setup to first 2 closed paying clients</p>
        </div>
      </header>

      <div className="acq-content">
        {/* Progress Overview Card */}
        <div
          className="acq-card"
          style={{
            marginBottom: '24px',
            borderLeft: '4px solid #0284c7',
            background: 'rgba(2, 132, 199, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                Sprint Completion Progress: {metrics?.progressPct || 0}%
              </h3>
              <p style={{ margin: '4px 0 12px', fontSize: '0.84rem', color: '#94a3b8' }}>
                {metrics?.completedDays || 0} of {metrics?.totalDays || 30} days completed &bull; Goal: 2 Won Clients &bull; Budget: &le;₹5,000
              </p>
              <div
                style={{
                  width: '320px',
                  maxWidth: '100%',
                  height: '10px',
                  background: 'rgba(255,255,255,0.08)',
                  borderRadius: '10px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${metrics?.progressPct || 0}%`,
                    background: 'linear-gradient(90deg, #0284c7, #10b981)',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '14px' }}>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>Done</span>
                <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#10b981' }}>
                  {metrics?.completedDays || 0}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>In Progress</span>
                <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#fbbf24' }}>
                  {metrics?.inProgressDays || 0}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>Remaining</span>
                <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#94a3b8' }}>
                  {metrics?.notStartedDays || 30}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Phase Filter Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
          {phases.map((ph) => (
            <button
              key={ph.key}
              type="button"
              onClick={() => setSelectedPhase(ph.key)}
              className={selectedPhase === ph.key ? 'acq-btn-primary' : 'acq-btn-secondary'}
              style={{ fontSize: '0.78rem', padding: '6px 14px' }}
            >
              {ph.label}
            </button>
          ))}
        </div>

        {/* Plan Tasks List */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
            <i className="fas fa-spinner fa-spin fa-2x"></i>
            <p style={{ marginTop: '10px' }}>Loading 30-day plan...</p>
          </div>
        ) : filteredPlan.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
            <p>No plan items for this phase filter.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filteredPlan.map((p) => {
              const isDone = p.status === 'DONE';
              const isInProgress = p.status === 'IN_PROGRESS';

              return (
                <div
                  key={p.id}
                  className="acq-card"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '16px 20px',
                    borderLeft: `4px solid ${isDone ? '#10b981' : isInProgress ? '#fbbf24' : '#64748b'}`,
                    gap: '20px',
                    opacity: isDone ? 0.85 : 1,
                  }}
                >
                  {/* Left: Day Badge & Content */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', flex: 1 }}>
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '10px',
                        background: isDone ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255,255,255,0.06)',
                        border: `1px solid ${isDone ? 'rgba(16, 185, 129, 0.3)' : 'var(--acq-border)'}`,
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <span style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>Day</span>
                      <strong style={{ fontSize: '1.2rem', color: isDone ? '#34d399' : '#fff', lineHeight: 1 }}>
                        {p.day}
                      </strong>
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span className="acq-badge acq-badge-blue">{p.phase}</span>
                        <h4
                          style={{
                            margin: 0,
                            fontSize: '0.98rem',
                            fontWeight: 800,
                            color: isDone ? '#94a3b8' : '#fff',
                            textDecoration: isDone ? 'line-through' : 'none',
                          }}
                        >
                          {p.action}
                        </h4>
                      </div>

                      <p style={{ margin: '3px 0 6px', fontSize: '0.84rem', color: '#cbd5e1' }}>
                        <strong>Deliverable:</strong> {p.deliverable}
                      </p>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.76rem', color: '#38bdf8' }}>
                          <i className="fas fa-bullseye" style={{ marginRight: '4px' }}></i> Target: {p.targetMetric}
                        </span>
                        {p.completedDate && (
                          <span style={{ fontSize: '0.74rem', color: '#10b981' }}>
                            <i className="fas fa-check-double"></i> Completed {new Date(p.completedDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Quick Status Toggles */}
                  <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                    <button
                      type="button"
                      disabled={updatingId === p.id}
                      onClick={() => updateStatus(p.id, 'NOT_STARTED')}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '6px',
                        border: '1px solid rgba(255,255,255,0.1)',
                        background: p.status === 'NOT_STARTED' ? 'rgba(255,255,255,0.12)' : 'transparent',
                        color: p.status === 'NOT_STARTED' ? '#fff' : '#64748b',
                        fontSize: '0.74rem',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                      title="Set to Not Started"
                    >
                      Pending
                    </button>

                    <button
                      type="button"
                      disabled={updatingId === p.id}
                      onClick={() => updateStatus(p.id, 'IN_PROGRESS')}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '6px',
                        border: '1px solid rgba(245, 158, 11, 0.3)',
                        background: isInProgress ? 'rgba(245, 158, 11, 0.2)' : 'transparent',
                        color: isInProgress ? '#fbbf24' : '#94a3b8',
                        fontSize: '0.74rem',
                        cursor: 'pointer',
                        fontWeight: 700,
                      }}
                      title="Set to In Progress"
                    >
                      <i className="fas fa-spinner fa-spin" style={{ display: isInProgress ? 'inline' : 'none', marginRight: '4px' }}></i>
                      In Progress
                    </button>

                    <button
                      type="button"
                      disabled={updatingId === p.id}
                      onClick={() => updateStatus(p.id, isDone ? 'NOT_STARTED' : 'DONE')}
                      className={isDone ? 'acq-btn-primary' : 'acq-btn-secondary'}
                      style={{
                        padding: '6px 14px',
                        fontSize: '0.76rem',
                        background: isDone ? '#10b981' : undefined,
                        borderColor: isDone ? '#10b981' : undefined,
                      }}
                    >
                      <i className={`fas ${isDone ? 'fa-check-circle' : 'fa-circle'}`}></i>{' '}
                      {isDone ? 'Done' : 'Mark Done'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

