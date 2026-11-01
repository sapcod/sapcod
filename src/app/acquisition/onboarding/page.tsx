'use client';

import React, { useState, useEffect } from 'react';

interface OnboardingItem {
  id: string;
  stage: string;
  questionOrChecklist: string;
  question?: string;
  clientAnswer?: string;
  isDone: boolean;
  notes?: string;
  assignedStaff?: string;
  completedAt?: string;
  stepOrder: number;
}

export default function OnboardingPage() {
  const [items, setItems] = useState<OnboardingItem[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedStage, setSelectedStage] = useState('ALL');
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadChecklist = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/acquisition/onboarding');
      const data = await res.json();
      if (data.success) {
        setItems(data.items || []);
        setMetrics(data.metrics);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChecklist();
  }, []);

  const toggleDone = async (item: OnboardingItem) => {
    const nextDone = !item.isDone;
    try {
      setSavingId(item.id);
      const res = await fetch('/api/acquisition/onboarding', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, isDone: nextDone }),
      });
      const data = await res.json();
      if (data.success) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === item.id
              ? { ...it, isDone: nextDone, completedAt: nextDone ? new Date().toISOString() : undefined }
              : it
          )
        );
        const completedCount = items.filter((it) => (it.id === item.id ? nextDone : it.isDone)).length;
        setMetrics((prev: any) => ({
          ...prev,
          completedCount,
          completionPct: Math.round((completedCount / (items.length || 17)) * 100),
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingId(null);
    }
  };

  const handleUpdateAnswer = async (id: string, newAnswer: string) => {
    try {
      setSavingId(id);
      await fetch('/api/acquisition/onboarding', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, clientAnswer: newAnswer }),
      });
    } catch (err) {
      console.error(err);
    } finally {
      setSavingId(null);
    }
  };

  const stages = ['ALL', 'Discovery', 'Technical', 'Proposal', 'Commercial', 'Kickoff', 'Delivery', 'Closing'];

  const filteredItems = items.filter((it) => {
    if (selectedStage === 'ALL') return true;
    return it.stage.toLowerCase() === selectedStage.toLowerCase();
  });

  return (
    <div className="acq-main">
      <header className="acq-header">
        <div className="acq-header-title">
          <h1>Discovery Call &amp; Client Onboarding Master</h1>
          <p>17-step operational framework to qualify, specify, build, and deliver high-satisfaction projects</p>
        </div>
      </header>

      <div className="acq-content">
        {/* Progress Card */}
        <div
          className="acq-card"
          style={{
            marginBottom: '24px',
            borderLeft: '4px solid #10b981',
            background: 'rgba(16, 185, 129, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                Standard Framework Adherence: {metrics?.completionPct || 0}%
              </h3>
              <p style={{ margin: '4px 0 10px', fontSize: '0.84rem', color: '#94a3b8' }}>
                {metrics?.completedCount || 0} of {metrics?.totalCount || 17} discovery &amp; onboarding criteria validated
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
                    width: `${metrics?.completionPct || 0}%`,
                    background: 'linear-gradient(90deg, #10b981, #0284c7)',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <div className="acq-card" style={{ padding: '12px 20px', background: 'rgba(0,0,0,0.3)', margin: 0 }}>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>Scope Lock</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#38bdf8' }}>100% Strict</div>
              </div>
              <div className="acq-card" style={{ padding: '12px 20px', background: 'rgba(0,0,0,0.3)', margin: 0 }}>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>NDA &amp; IP</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#34d399' }}>Protected</div>
              </div>
            </div>
          </div>
        </div>

        {/* Stage Filter Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
          {stages.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setSelectedStage(st)}
              className={selectedStage === st ? 'acq-btn-primary' : 'acq-btn-secondary'}
              style={{ fontSize: '0.78rem', padding: '6px 14px' }}
            >
              {st}
            </button>
          ))}
        </div>

        {/* 17-Item Checklist List */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
            <i className="fas fa-spinner fa-spin fa-2x"></i>
            <p style={{ marginTop: '10px' }}>Loading onboarding checklist...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
            <p>No items found for this stage.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="acq-card"
                style={{
                  borderLeft: `4px solid ${item.isDone ? '#10b981' : '#38bdf8'}`,
                  opacity: item.isDone ? 0.9 : 1,
                  padding: '18px 22px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', flex: 1 }}>
                    {/* Checkbox */}
                    <button
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => toggleDone(item)}
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '6px',
                        border: `2px solid ${item.isDone ? '#10b981' : '#64748b'}`,
                        background: item.isDone ? '#10b981' : 'transparent',
                        color: '#fff',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                        marginTop: '2px',
                        flexShrink: 0,
                      }}
                    >
                      {item.isDone && <i className="fas fa-check" style={{ fontSize: '0.8rem' }}></i>}
                    </button>

                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                        <span className="acq-badge acq-badge-blue">Step {item.stepOrder}</span>
                        <span className="acq-badge acq-badge-purple">{item.stage}</span>
                        {item.isDone && (
                          <span className="acq-badge acq-badge-green">
                            <i className="fas fa-circle-check"></i> Completed
                          </span>
                        )}
                      </div>

                      <h4
                        style={{
                          margin: '0 0 10px',
                          fontSize: '1rem',
                          fontWeight: 700,
                          color: item.isDone ? '#94a3b8' : '#fff',
                          textDecoration: item.isDone ? 'line-through' : 'none',
                        }}
                      >
                        {item.questionOrChecklist || item.question}
                      </h4>

                      {/* Client Answer / Evidence input */}
                      <div>
                        <label style={{ display: 'block', fontSize: '0.74rem', color: '#94a3b8', marginBottom: '4px' }}>
                          Client Response / Verification Note:
                        </label>
                        <input
                          type="text"
                          defaultValue={item.clientAnswer || ''}
                          onBlur={(e) => handleUpdateAnswer(item.id, e.target.value)}
                          placeholder="Type or paste customer's response or specification detail..."
                          style={{
                            width: '100%',
                            background: 'rgba(0,0,0,0.3)',
                            border: '1px solid var(--acq-border)',
                            padding: '8px 12px',
                            borderRadius: '6px',
                            color: '#fff',
                            fontSize: '0.84rem',
                          }}
                        />
                      </div>

                      {item.completedAt && (
                        <div style={{ marginTop: '8px', fontSize: '0.72rem', color: '#64748b' }}>
                          <i className="fas fa-clock"></i> Signed off on{' '}
                          {new Date(item.completedAt).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
