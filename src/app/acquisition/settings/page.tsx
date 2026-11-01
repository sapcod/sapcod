'use client';

import React, { useState, useEffect } from 'react';

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [newPassword, setNewPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/acquisition/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.user) {
          setUser(data.user);
          setPhone(data.user.phone || '');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setMessage('');
    try {
      const res = await fetch('/api/acquisition/team', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: user.userId,
          phone,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage('Profile updated successfully!');
        setNewPassword('');
      } else {
        setMessage(data.error || 'Failed to update profile');
      }
    } catch (err) {
      setMessage('Network error updating profile');
    } finally {
      setSubmitting(false);
    }
  };

  const pipelineStages = [
    { stage: '1. New Lead', desc: 'Identified prospect from TradingView, LinkedIn, Upwork, or AI Chatbot.' },
    { stage: '2. Researched', desc: 'Profile, trading strategy, or workflow analyzed. Personalized hook drafted.' },
    { stage: '3. Contacted', desc: 'First personalized message dispatched (via DM, email, or proposal bid).' },
    { stage: '4. Followed Up (1st-3rd)', desc: 'Multi-touch follow-ups executed with proof demos and case studies.' },
    { stage: '5. Replied', desc: 'Prospect responded with interest or preliminary inquiry.' },
    { stage: '6. Qualified', desc: 'Budget, technical scope, and decision-maker status confirmed.' },
    { stage: '7. Meeting / Demo', desc: 'Architecture walkthrough, live indicator demo, or discovery call.' },
    { stage: '8. Proposal Sent', desc: 'Fixed milestone scope, commercial quote, and timeline delivered.' },
    { stage: '9. Negotiation', desc: 'Milestone structure, deliverables fine-tuning, and SLA agreement.' },
    { stage: '10. Won', desc: 'Contract signed, 50% upfront milestone paid, project in active build.' },
    { stage: '11. Lost / Nurture', desc: 'Deal lost or deferred. Re-nurture scheduled after 30-60 days.' },
  ];

  return (
    <div className="acq-main">
      <header className="acq-header">
        <div className="acq-header-title">
          <h1>Acquisition System Settings &amp; Rules</h1>
          <p>User preferences, pipeline stage configuration, and founder operational guidelines</p>
        </div>
      </header>

      <div className="acq-content">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '24px' }}>
          {/* User Profile & Security */}
          <div className="acq-card">
            <div className="acq-card-header">
              <h3 className="acq-card-title">
                <i className="fas fa-user-circle" style={{ color: '#38bdf8' }}></i> Current User Profile
              </h3>
            </div>

            {loading ? (
              <div style={{ padding: '20px', color: '#94a3b8' }}>Loading profile...</div>
            ) : user ? (
              <form onSubmit={handleUpdateProfile}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px' }}>
                  <div
                    style={{
                      width: '54px',
                      height: '54px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #0284c7, #2563eb)',
                      color: '#fff',
                      fontSize: '1.2rem',
                      fontWeight: 900,
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    {user.fullName?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#fff' }}>
                      {user.fullName}
                    </h4>
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                      @{user.username} &bull; {user.email}
                    </span>
                    <div style={{ marginTop: '4px' }}>
                      <span className="acq-badge acq-badge-blue">{user.role}</span>
                    </div>
                  </div>
                </div>

                {message && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: '6px',
                      marginBottom: '16px',
                      background: message.includes('success') ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                      border: `1px solid ${message.includes('success') ? '#10b981' : '#ef4444'}`,
                      color: message.includes('success') ? '#34d399' : '#f87171',
                      fontSize: '0.82rem',
                    }}
                  >
                    {message}
                  </div>
                )}

                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Contact Phone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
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

                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Change Password (leave empty to keep current)
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password (min. 6 characters)"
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

                <button
                  type="submit"
                  className="acq-btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Save Profile Changes'}
                </button>
              </form>
            ) : null}
          </div>

          {/* Operating Principles & Compliance Rules */}
          <div className="acq-card">
            <div className="acq-card-header">
              <h3 className="acq-card-title">
                <i className="fas fa-scale-balanced" style={{ color: '#10b981' }}></i> Core Operating Rules
              </h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div
                style={{
                  padding: '12px',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid var(--acq-border)',
                  borderRadius: '8px',
                }}
              >
                <div style={{ fontWeight: 800, color: '#38bdf8', fontSize: '0.88rem' }}>
                  1. Zero Profit Guarantees (Legal &amp; Trust Compliance)
                </div>
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.5 }}>
                  Never guarantee trading profits, win-rates, or investment returns. Market SapCod strictly as engineering architects providing execution speed, backtest code, and multi-broker bridge reliability.
                </p>
              </div>

              <div
                style={{
                  padding: '12px',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid var(--acq-border)',
                  borderRadius: '8px',
                }}
              >
                <div style={{ fontWeight: 800, color: '#fbbf24', fontSize: '0.88rem' }}>
                  2. First 15 Days Focus: Pine Script / TradingView
                </div>
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.5 }}>
                  Days 1 to 15 focus solely on Pine Script custom indicators and strategies where project cycles are fast (2-5 days) and cash flow turns quickly into paying testimonials.
                </p>
              </div>

              <div
                style={{
                  padding: '12px',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid var(--acq-border)',
                  borderRadius: '8px',
                }}
              >
                <div style={{ fontWeight: 800, color: '#10b981', fontSize: '0.88rem' }}>
                  3. Out-of-Pocket Cap: &le; ₹5,000 / Month
                </div>
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.5 }}>
                  All client acquisition relies on personal direct outreach, community participation, and high-quality code samples rather than paid advertising or bloated sales tooling.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 11 Pipeline Stages Architecture */}
        <div className="acq-card" style={{ marginTop: '24px' }}>
          <div className="acq-card-header">
            <h3 className="acq-card-title">
              <i className="fas fa-sitemap" style={{ color: '#a855f7' }}></i> 11-Stage Sales Pipeline Blueprint
            </h3>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              Standard operating conversion steps
            </span>
          </div>

          <div className="acq-table-wrap">
            <table className="acq-table">
              <thead>
                <tr>
                  <th style={{ width: '220px' }}>Stage Name</th>
                  <th>Operational Definition &amp; Exit Criteria</th>
                </tr>
              </thead>
              <tbody>
                {pipelineStages.map((ps) => (
                  <tr key={ps.stage}>
                    <td style={{ fontWeight: 800, color: '#fff' }}>{ps.stage}</td>
                    <td style={{ color: '#cbd5e1', fontSize: '0.84rem' }}>{ps.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

