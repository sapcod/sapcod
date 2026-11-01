'use client';

import React, { useState, useEffect } from 'react';

interface TemplateItem {
  id: string;
  useCase: string;
  channel: string;
  content: string;
  personalizationReminder?: string;
  category: string;
  isDefault: boolean;
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    useCase: '',
    channel: 'LinkedIn / Email',
    category: 'OUTREACH',
    content: '',
    personalizationReminder: '',
  });

  const loadTemplates = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/acquisition/templates');
      const data = await res.json();
      if (data.success) {
        setTemplates(data.templates || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/acquisition/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setModalOpen(false);
        setForm({
          useCase: '',
          channel: 'LinkedIn / Email',
          category: 'OUTREACH',
          content: '',
          personalizationReminder: '',
        });
        loadTemplates();
      } else {
        alert(data.error || 'Failed to save template');
      }
    } catch (err) {
      alert('Network error saving template');
    } finally {
      setSubmitting(false);
    }
  };

  const categories = ['ALL', 'OUTREACH', 'FOLLOW_UP', 'CLOSING', 'BREAKUP'];

  const filtered = templates.filter((t) => {
    if (selectedCategory === 'ALL') return true;
    return t.category.toUpperCase() === selectedCategory;
  });

  return (
    <div className="acq-main">
      <header className="acq-header">
        <div className="acq-header-title">
          <h1>Sales Outreach &amp; Follow-up Templates</h1>
          <p>Battle-tested message frameworks with personalization rules (₹0 - ₹5k budget stack)</p>
        </div>
        <div>
          <button
            type="button"
            className="acq-btn-primary"
            onClick={() => setModalOpen(true)}
          >
            <i className="fas fa-plus"></i> + Add Custom Template
          </button>
        </div>
      </header>

      <div className="acq-content">
        {/* Operating Warning Rule */}
        <div
          className="acq-card"
          style={{
            marginBottom: '24px',
            borderLeft: '4px solid #10b981',
            background: 'rgba(16, 185, 129, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                background: '#10b981',
                display: 'grid',
                placeItems: 'center',
                color: '#fff',
                flexShrink: 0,
              }}
            >
              <i className="fas fa-shield-halved"></i>
            </div>
            <div>
              <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>
                Strict Outreach Rule: Zero Unrealistic Profit Claims &bull; 100% Technical Execution
              </h4>
              <p
                style={{
                  margin: '4px 0 0',
                  fontSize: '0.82rem',
                  color: '#94a3b8',
                  lineHeight: 1.5,
                }}
              >
                Never guarantee trading returns, win-rates, or profits in any message. Always position SapCod as an{' '}
                <strong>institutional-grade engineering partner</strong> who automates and backtests the client's own strategy with sub-80ms precision, zero repainting, and robust webhook execution.
              </p>
            </div>
          </div>
        </div>

        {/* Filter Pills */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={selectedCategory === cat ? 'acq-btn-primary' : 'acq-btn-secondary'}
              style={{ fontSize: '0.78rem', padding: '6px 14px' }}
            >
              {cat.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Templates Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
            <i className="fas fa-spinner fa-spin fa-2x"></i>
            <p style={{ marginTop: '10px' }}>Loading templates...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
            <p>No templates found for this filter category.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
            {filtered.map((tmpl) => (
              <div
                key={tmpl.id}
                className="acq-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  border: '1px solid var(--acq-border)',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: '12px',
                    }}
                  >
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#fff' }}>
                        {tmpl.useCase}
                      </h3>
                      <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                        <span className="acq-badge acq-badge-blue">{tmpl.channel}</span>
                        <span className="acq-badge acq-badge-purple">{tmpl.category}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(tmpl.id, tmpl.content)}
                      className={copiedId === tmpl.id ? 'acq-btn-primary' : 'acq-btn-secondary'}
                      style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                    >
                      {copiedId === tmpl.id ? (
                        <>
                          <i className="fas fa-check"></i> Copied!
                        </>
                      ) : (
                        <>
                          <i className="fas fa-copy"></i> Copy
                        </>
                      )}
                    </button>
                  </div>

                  {/* Template Content Box */}
                  <div
                    style={{
                      background: 'rgba(0,0,0,0.3)',
                      border: '1px solid rgba(255,255,255,0.06)',
                      borderRadius: '8px',
                      padding: '14px',
                      fontSize: '0.84rem',
                      lineHeight: 1.6,
                      color: '#cbd5e1',
                      whiteSpace: 'pre-wrap',
                      fontFamily: 'monospace',
                      maxHeight: '220px',
                      overflowY: 'auto',
                    }}
                  >
                    {tmpl.content}
                  </div>
                </div>

                {/* Personalization Reminder */}
                {tmpl.personalizationReminder && (
                  <div
                    style={{
                      marginTop: '14px',
                      padding: '10px 12px',
                      background: 'rgba(245, 158, 11, 0.08)',
                      border: '1px solid rgba(245, 158, 11, 0.2)',
                      borderRadius: '6px',
                      fontSize: '0.76rem',
                      color: '#fbbf24',
                    }}
                  >
                    <i className="fas fa-lightbulb" style={{ marginRight: '6px' }}></i>
                    <strong>Personalization Note:</strong> {tmpl.personalizationReminder}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Custom Template Modal */}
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
                <i className="fas fa-plus-circle" style={{ color: '#38bdf8' }}></i> Create Outreach Template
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

            <form onSubmit={handleCreate}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                  Use Case / Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.useCase}
                  onChange={(e) => setForm({ ...form, useCase: e.target.value })}
                  placeholder="e.g. Upwork Pine Script Proposal Opening"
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

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Channel
                  </label>
                  <input
                    type="text"
                    value={form.channel}
                    onChange={(e) => setForm({ ...form, channel: e.target.value })}
                    placeholder="e.g. TradingView DM, LinkedIn, Upwork"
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
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  >
                    <option value="OUTREACH" style={{ background: '#0e172e' }}>OUTREACH</option>
                    <option value="FOLLOW_UP" style={{ background: '#0e172e' }}>FOLLOW_UP</option>
                    <option value="CLOSING" style={{ background: '#0e172e' }}>CLOSING</option>
                    <option value="BREAKUP" style={{ background: '#0e172e' }}>BREAKUP</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                  Template Content *
                </label>
                <textarea
                  rows={6}
                  required
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="Hi {{name}}, I noticed your post regarding {{topic}}..."
                  style={{
                    width: '100%',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid var(--acq-border)',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    color: '#fff',
                    fontFamily: 'monospace',
                  }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                  Personalization Checklist Hint
                </label>
                <input
                  type="text"
                  value={form.personalizationReminder}
                  onChange={(e) => setForm({ ...form, personalizationReminder: e.target.value })}
                  placeholder="e.g. Always check if they use Pine v4 or v5 before sending"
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
                  {submitting ? 'Saving...' : 'Save Template'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

