'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface ActivityItem {
  id: string;
  date: string;
  prospectsResearched: number;
  personalizedMessages: number;
  followUps: number;
  replies: number;
  qualifiedConversations: number;
  callsMeetings: number;
  proposalsSent: number;
  demosContentTasks: number;
  hoursSpent: number;
  notes?: string;
  user?: {
    fullName: string;
    username: string;
  };
}

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [totals, setTotals] = useState<any>(null);
  const [baseline, setBaseline] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    date: todayStr,
    prospectsResearched: 20,
    personalizedMessages: 10,
    followUps: 5,
    replies: 1,
    qualifiedConversations: 1,
    callsMeetings: 0,
    proposalsSent: 0,
    demosContentTasks: 1,
    hoursSpent: 5.0,
    notes: '',
  });

  const loadActivities = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/acquisition/activities');
      const data = await res.json();
      if (data.success) {
        setActivities(data.activities || []);
        setTotals(data.totals);
        setBaseline(data.baseline);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/acquisition/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setModalOpen(false);
        loadActivities();
      } else {
        alert(data.error || 'Failed to save activity');
      }
    } catch (err) {
      alert('Error saving activity');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="acq-main">
      <header className="acq-header">
        <div className="acq-header-title">
          <h1>Daily Activity Tracker</h1>
          <p>Solo Founder / Fleet daily activity tracking against target baselines</p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            type="button"
            className="acq-btn-primary"
            onClick={() => setModalOpen(true)}
          >
            <i className="fas fa-plus"></i> Log Today's Work
          </button>
        </div>
      </header>

      <div className="acq-content">
        {/* Baseline Guideline Banner */}
        <div
          className="acq-card"
          style={{
            marginBottom: '24px',
            borderLeft: '4px solid #0284c7',
            background: 'rgba(2, 132, 199, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                background: '#0284c7',
                display: 'grid',
                placeItems: 'center',
                color: '#fff',
                flexShrink: 0,
              }}
            >
              <i className="fas fa-bullseye"></i>
            </div>
            <div>
              <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>
                Founder Rule: Daily Disciplined Baseline (₹0 to ₹5,000 Budget)
              </h4>
              <p
                style={{
                  margin: '4px 0 0',
                  fontSize: '0.82rem',
                  color: '#94a3b8',
                  lineHeight: 1.5,
                }}
              >
                Minimum targets per active day: <strong>20 Prospects Researched</strong>,{' '}
                <strong>10 Personalized Outreach Messages</strong>,{' '}
                <strong>5 Follow-ups</strong>, and <strong>1 Public Proof / Demo Artifact</strong>.
                Total expected effort: <strong>~5 hours daily</strong>.
              </p>
            </div>
          </div>
        </div>

        {/* Aggregated Totals Grid */}
        <div className="acq-grid-4">
          <div className="acq-card">
            <div className="acq-stat-lbl">Total Researched</div>
            <div className="acq-stat-val" style={{ color: '#38bdf8' }}>
              {totals?.prospectsResearched || 0}
            </div>
            <div className="acq-stat-sub">
              <span className="acq-badge acq-badge-blue">Target: 300+</span>
            </div>
          </div>

          <div className="acq-card">
            <div className="acq-stat-lbl">Messages Sent</div>
            <div className="acq-stat-val" style={{ color: '#10b981' }}>
              {totals?.personalizedMessages || 0}
            </div>
            <div className="acq-stat-sub">
              <span className="acq-badge acq-badge-green">Target: 100+</span>
            </div>
          </div>

          <div className="acq-card">
            <div className="acq-stat-lbl">Follow-ups Executed</div>
            <div className="acq-stat-val" style={{ color: '#fbbf24' }}>
              {totals?.followUps || 0}
            </div>
            <div className="acq-stat-sub">
              <span className="acq-badge acq-badge-amber">Minimum 3 per lead</span>
            </div>
          </div>

          <div className="acq-card">
            <div className="acq-stat-lbl">Hours Invested</div>
            <div className="acq-stat-val" style={{ color: '#a855f7' }}>
              {totals?.hoursSpent ? totals.hoursSpent.toFixed(1) : '0.0'} hrs
            </div>
            <div className="acq-stat-sub">
              <span className="acq-badge acq-badge-purple">Founder effort</span>
            </div>
          </div>
        </div>

        {/* Activity Logs Table */}
        <div className="acq-card">
          <div className="acq-card-header">
            <h3 className="acq-card-title">
              <i className="fas fa-history" style={{ color: '#38bdf8' }}></i> Past Daily Logs
            </h3>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              {activities.length} recorded entries
            </span>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
              <i className="fas fa-spinner fa-spin fa-2x"></i>
              <p style={{ marginTop: '10px' }}>Loading activities...</p>
            </div>
          ) : activities.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
              <i className="fas fa-calendar-xmark fa-2x" style={{ opacity: 0.5 }}></i>
              <p style={{ marginTop: '10px' }}>No daily activities logged yet.</p>
              <button
                type="button"
                className="acq-btn-primary"
                style={{ marginTop: '10px' }}
                onClick={() => setModalOpen(true)}
              >
                Log Your First Day
              </button>
            </div>
          ) : (
            <div className="acq-table-wrap">
              <table className="acq-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>User</th>
                    <th>Researched</th>
                    <th>Outreach Sent</th>
                    <th>Follow-ups</th>
                    <th>Replies</th>
                    <th>Qual. Convs</th>
                    <th>Calls</th>
                    <th>Demos</th>
                    <th>Hours</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {activities.map((act) => {
                    const isTargetMet = act.personalizedMessages >= 10;
                    return (
                      <tr key={act.id}>
                        <td style={{ fontWeight: 700, color: '#fff' }}>{act.date}</td>
                        <td>{act.user?.fullName || 'Founder'}</td>
                        <td>{act.prospectsResearched}</td>
                        <td style={{ fontWeight: 700, color: isTargetMet ? '#34d399' : '#fbbf24' }}>
                          {act.personalizedMessages}
                        </td>
                        <td>{act.followUps}</td>
                        <td>{act.replies}</td>
                        <td>{act.qualifiedConversations}</td>
                        <td>{act.callsMeetings}</td>
                        <td>{act.demosContentTasks}</td>
                        <td>{act.hoursSpent}h</td>
                        <td>
                          {isTargetMet ? (
                            <span className="acq-badge acq-badge-green">
                              <i className="fas fa-check"></i> Target Met
                            </span>
                          ) : (
                            <span className="acq-badge acq-badge-amber">
                              <i className="fas fa-arrow-down"></i> Under 10
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Log Activity Modal */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(6px)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 999,
            padding: '20px',
          }}
        >
          <div
            className="acq-card"
            style={{
              width: '100%',
              maxWidth: '560px',
              background: '#0e172e',
              border: '1px solid var(--acq-border-hover)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div className="acq-card-header">
              <h3 className="acq-card-title">
                <i className="fas fa-edit" style={{ color: '#38bdf8' }}></i> Log Daily Sales Work
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: '1.2rem',
                  cursor: 'pointer',
                }}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Date
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Hours Dedicated
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={form.hoursSpent}
                    onChange={(e) => setForm({ ...form, hoursSpent: parseFloat(e.target.value) || 0 })}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Prospects Researched
                  </label>
                  <input
                    type="number"
                    value={form.prospectsResearched}
                    onChange={(e) => setForm({ ...form, prospectsResearched: parseInt(e.target.value, 10) || 0 })}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Outreach Messages Sent
                  </label>
                  <input
                    type="number"
                    value={form.personalizedMessages}
                    onChange={(e) => setForm({ ...form, personalizedMessages: parseInt(e.target.value, 10) || 0 })}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Follow-ups Sent
                  </label>
                  <input
                    type="number"
                    value={form.followUps}
                    onChange={(e) => setForm({ ...form, followUps: parseInt(e.target.value, 10) || 0 })}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Replies Received
                  </label>
                  <input
                    type="number"
                    value={form.replies}
                    onChange={(e) => setForm({ ...form, replies: parseInt(e.target.value, 10) || 0 })}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Qualified Conversations
                  </label>
                  <input
                    type="number"
                    value={form.qualifiedConversations}
                    onChange={(e) => setForm({ ...form, qualifiedConversations: parseInt(e.target.value, 10) || 0 })}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Calls / Meetings
                  </label>
                  <input
                    type="number"
                    value={form.callsMeetings}
                    onChange={(e) => setForm({ ...form, callsMeetings: parseInt(e.target.value, 10) || 0 })}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Proposals Sent
                  </label>
                  <input
                    type="number"
                    value={form.proposalsSent}
                    onChange={(e) => setForm({ ...form, proposalsSent: parseInt(e.target.value, 10) || 0 })}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Demos / Content Artifacts
                  </label>
                  <input
                    type="number"
                    value={form.demosContentTasks}
                    onChange={(e) => setForm({ ...form, demosContentTasks: parseInt(e.target.value, 10) || 0 })}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                  Notes, Learnings or Blockers
                </label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="e.g. Sent 10 DMs to TradingView Pine script community. 2 expressed interest in webhook multi-broker execution."
                  style={{
                    width: '100%',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid var(--acq-border)',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    color: '#fff',
                    resize: 'vertical',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  className="acq-btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="acq-btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : 'Save Activity Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

