'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { fetchJsonSafe } from '@/lib/fetch-safe';

interface ProposalItem {
  id: string;
  proposalCustomId: string;
  clientOrCompany: string;
  projectName: string;
  service: string;
  scopeSummary?: string;
  quotedAmount: number;
  currency: string;
  sentDate: string;
  validUntil?: string;
  status: string;
  nextFollowUp?: string;
  notes?: string;
  lead?: {
    id: string;
    leadCustomId: string;
    name: string;
    email?: string;
    phone?: string;
  };
  author?: {
    id: string;
    fullName: string;
  };
}

export default function ProposalsPage() {
  const [proposals, setProposals] = useState<ProposalItem[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [leads, setLeads] = useState<any[]>([]);
  const [servicesList, setServicesList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    leadId: '',
    clientOrCompany: '',
    projectName: '',
    service: 'Web & SaaS MVP',
    scopeSummary: '',
    quotedAmount: 45000,
    currency: 'INR',
    validUntil: '',
    status: 'SENT',
    nextFollowUp: '',
    notes: '',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      setErrorMessage(null);
      const [pRes, lRes, sRes] = await Promise.all([
        fetchJsonSafe<{ success?: boolean; proposals?: ProposalItem[]; metrics?: any; error?: string }>('/api/acquisition/proposals'),
        fetchJsonSafe<{ success?: boolean; leads?: any[]; error?: string }>('/api/acquisition/leads?limit=100'),
        fetchJsonSafe<{ success?: boolean; services?: any[]; error?: string }>('/api/acquisition/services?active=true'),
      ]);

      const errors: string[] = [];
      if (pRes.ok && pRes.data?.success) {
        setProposals(pRes.data.proposals || []);
        setMetrics(pRes.data.metrics);
      } else {
        errors.push(pRes.error || 'Failed to load proposals');
      }

      if (lRes.ok && lRes.data?.success) {
        setLeads(lRes.data.leads || []);
      } else {
        errors.push(lRes.error || 'Failed to load leads directory');
      }

      if (sRes.ok && sRes.data?.success && sRes.data.services) {
        setServicesList(sRes.data.services);
        if (sRes.data.services.length > 0 && !form.service) {
          setForm((prev) => ({
            ...prev,
            service: sRes.data!.services![0].name,
            quotedAmount: sRes.data!.services![0].typicalPriceInr || 45000,
          }));
        }
      } else if (!sRes.ok) {
        errors.push(sRes.error || 'Failed to load services catalog');
      }

      if (errors.length > 0) {
        setErrorMessage(errors[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/acquisition/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setModalOpen(false);
        setForm({
          leadId: '',
          clientOrCompany: '',
          projectName: '',
          service: 'Pine Script / TradingView',
          scopeSummary: '',
          quotedAmount: 25000,
          currency: 'INR',
          validUntil: '',
          status: 'SENT',
          nextFollowUp: '',
          notes: '',
        });
        loadData();
      } else {
        alert(data.error || 'Failed to create proposal');
      }
    } catch (err) {
      alert('Network error creating proposal');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACCEPTED':
        return <span className="acq-badge acq-badge-green"><i className="fas fa-check-circle"></i> Accepted / Won</span>;
      case 'NEGOTIATION':
        return <span className="acq-badge acq-badge-purple"><i className="fas fa-comments-dollar"></i> In Negotiation</span>;
      case 'REJECTED':
        return <span className="acq-badge acq-badge-red"><i className="fas fa-circle-xmark"></i> Lost / Rejected</span>;
      case 'UNDER_REVIEW':
        return <span className="acq-badge acq-badge-amber"><i className="fas fa-eye"></i> Under Review</span>;
      default:
        return <span className="acq-badge acq-badge-blue"><i className="fas fa-paper-plane"></i> Sent</span>;
    }
  };

  return (
    <div className="acq-main">
      <header className="acq-header">
        <div className="acq-header-title">
          <h1>Proposal &amp; Commercial Bids Tracker</h1>
          <p>Monitor project quotes, scope milestones, closing rates, and contract conversions</p>
        </div>
        <div>
          <button
            type="button"
            className="acq-btn-primary"
            onClick={() => setModalOpen(true)}
          >
            <i className="fas fa-plus"></i> + Create Proposal
          </button>
        </div>
      </header>

      <div className="acq-content">
        {errorMessage && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.14)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#fca5a5',
              padding: '12px 16px',
              borderRadius: '10px',
              marginBottom: '16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.84rem',
              fontWeight: 600,
            }}
          >
            <span><i className="fas fa-triangle-exclamation" style={{ marginRight: '8px' }}></i>{errorMessage}</span>
            <button type="button" onClick={loadData} className="acq-btn-secondary" style={{ fontSize: '0.76rem', padding: '5px 10px' }}>
              Retry
            </button>
          </div>
        )}
        {/* KPI Metrics Grid */}
        <div className="acq-grid-4">
          <div className="acq-card">
            <div className="acq-stat-lbl">Proposals Created</div>
            <div className="acq-stat-val" style={{ color: '#38bdf8' }}>
              {metrics?.total || 0}
            </div>
            <div className="acq-stat-sub">
              <span className="acq-badge acq-badge-blue">30-Day Goal: 4+</span>
            </div>
          </div>

          <div className="acq-card">
            <div className="acq-stat-lbl">Total Pipeline Quoted</div>
            <div className="acq-stat-val" style={{ color: '#fbbf24' }}>
              ₹{(metrics?.totalQuotedValue || 0).toLocaleString()}
            </div>
            <div className="acq-stat-sub">
              <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                Active pending discussions
              </span>
            </div>
          </div>

          <div className="acq-card">
            <div className="acq-stat-lbl">Won / Closed Deals</div>
            <div className="acq-stat-val" style={{ color: '#10b981' }}>
              {metrics?.accepted || 0}
            </div>
            <div className="acq-stat-sub">
              <span className="acq-badge acq-badge-green">Target: 2 Paying Clients</span>
            </div>
          </div>

          <div className="acq-card">
            <div className="acq-stat-lbl">Won Contract Value</div>
            <div className="acq-stat-val" style={{ color: '#34d399' }}>
              ₹{(metrics?.wonValue || 0).toLocaleString()}
            </div>
            <div className="acq-stat-sub">
              <span className="acq-badge acq-badge-green">Closed revenue</span>
            </div>
          </div>
        </div>

        {/* Proposals Table */}
        <div className="acq-card">
          <div className="acq-card-header">
            <h3 className="acq-card-title">
              <i className="fas fa-file-invoice-dollar" style={{ color: '#38bdf8' }}></i> All Proposals
            </h3>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              {proposals.length} total records
            </span>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
              <i className="fas fa-spinner fa-spin fa-2x"></i>
              <p style={{ marginTop: '10px' }}>Loading proposals...</p>
            </div>
          ) : proposals.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
              <i className="fas fa-file-signature fa-2x" style={{ opacity: 0.5 }}></i>
              <p style={{ marginTop: '10px' }}>No proposals drafted or sent yet.</p>
              <button
                type="button"
                className="acq-btn-primary"
                style={{ marginTop: '10px' }}
                onClick={() => setModalOpen(true)}
              >
                Send First Proposal
              </button>
            </div>
          ) : (
            <div className="acq-table-wrap">
              <table className="acq-table">
                <thead>
                  <tr>
                    <th>Ref ID</th>
                    <th>Client / Company</th>
                    <th>Project Name</th>
                    <th>Service Domain</th>
                    <th>Quoted Value</th>
                    <th>Status</th>
                    <th>Date Sent</th>
                    <th>Follow-up</th>
                    <th>Author</th>
                  </tr>
                </thead>
                <tbody>
                  {proposals.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 800, color: '#38bdf8' }}>
                        {p.proposalCustomId}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#fff' }}>
                          {p.clientOrCompany}
                        </div>
                        {p.lead && (
                          <Link
                            href={`/acquisition/leads/${p.lead.id}`}
                            style={{ fontSize: '0.74rem', color: '#38bdf8', textDecoration: 'none' }}
                          >
                            <i className="fas fa-link"></i> {p.lead.leadCustomId}
                          </Link>
                        )}
                      </td>
                      <td>{p.projectName}</td>
                      <td>
                        <span className="acq-badge acq-badge-blue">{p.service}</span>
                      </td>
                      <td style={{ fontWeight: 800, color: '#34d399' }}>
                        {p.currency === 'USD' ? '$' : '₹'}
                        {p.quotedAmount.toLocaleString()}
                      </td>
                      <td>{getStatusBadge(p.status)}</td>
                      <td>{new Date(p.sentDate).toLocaleDateString()}</td>
                      <td>
                        {p.nextFollowUp ? (
                          <span style={{ color: '#fbbf24', fontSize: '0.8rem' }}>
                            <i className="fas fa-clock"></i>{' '}
                            {new Date(p.nextFollowUp).toLocaleDateString()}
                          </span>
                        ) : (
                          <span style={{ color: '#64748b' }}>None</span>
                        )}
                      </td>
                      <td>{p.author?.fullName || 'Founder'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create Proposal Modal */}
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
              maxWidth: '620px',
              background: '#0e172e',
              border: '1px solid var(--acq-border-hover)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div className="acq-card-header">
              <h3 className="acq-card-title">
                <i className="fas fa-file-circle-plus" style={{ color: '#38bdf8' }}></i> Create Proposal / Quote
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
              {/* Optional Link to Existing Lead */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                  Link to Existing Lead (Optional)
                </label>
                <select
                  value={form.leadId}
                  onChange={(e) => {
                    const selId = e.target.value;
                    const matched = leads.find((l) => l.id === selId);
                    setForm({
                      ...form,
                      leadId: selId,
                      clientOrCompany: matched ? (matched.company || matched.name) : form.clientOrCompany,
                    });
                  }}
                  style={{
                    width: '100%',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid var(--acq-border)',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                >
                  <option value="" style={{ background: '#0e172e' }}>-- No Lead Linked --</option>
                  {leads.map((l) => (
                    <option key={l.id} value={l.id} style={{ background: '#0e172e' }}>
                      {l.leadCustomId} - {l.name} {l.company ? `(${l.company})` : ''} [{l.status}]
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Client / Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.clientOrCompany}
                    onChange={(e) => setForm({ ...form, clientOrCompany: e.target.value })}
                    placeholder="e.g. Apex Quant Labs"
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
                    Project Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.projectName}
                    onChange={(e) => setForm({ ...form, projectName: e.target.value })}
                    placeholder="e.g. Multi-Timeframe Strategy Script"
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
                    Service Category
                  </label>
                  <select
                    value={form.service}
                    onChange={(e) => {
                      const selectedVal = e.target.value;
                      const matched = servicesList.find((s) => s.name === selectedVal);
                      setForm({
                        ...form,
                        service: selectedVal,
                        quotedAmount: matched?.typicalPriceInr || form.quotedAmount,
                      });
                    }}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  >
                    {servicesList.length > 0 ? (
                      servicesList.map((s) => (
                        <option key={s.id} value={s.name} style={{ background: '#0e172e' }}>
                          {s.name} {s.badge ? `(${s.badge})` : ''} — ₹{(s.typicalPriceInr || 0).toLocaleString()}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="Web & SaaS MVP" style={{ background: '#0e172e' }}>Web &amp; SaaS MVP (NEXT.JS 15)</option>
                        <option value="Custom Core Software" style={{ background: '#0e172e' }}>Custom Core Software (ERP / CRM)</option>
                        <option value="Applied AI & Agents" style={{ background: '#0e172e' }}>Applied AI &amp; Agents (AI / RAG)</option>
                        <option value="FinTech & Auto Trading" style={{ background: '#0e172e' }}>FinTech &amp; Auto Trading (SUB-80MS)</option>
                        <option value="Workflow Automation" style={{ background: '#0e172e' }}>Workflow Automation (N8N)</option>
                        <option value="AI Marketing & GEO" style={{ background: '#0e172e' }}>AI Marketing &amp; GEO (GEO SEARCH)</option>
                      </>
                    )}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '8px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                      Quoted Amount *
                    </label>
                    <input
                      type="number"
                      required
                      value={form.quotedAmount}
                      onChange={(e) => setForm({ ...form, quotedAmount: parseFloat(e.target.value) || 0 })}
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
                      Currency *
                    </label>
                    <select
                      value={form.currency}
                      onChange={(e) => setForm({ ...form, currency: e.target.value })}
                      style={{
                        width: '100%',
                        background: 'rgba(255,255,255,0.06)',
                        border: '1px solid var(--acq-border)',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        color: '#fff',
                      }}
                    >
                      <option value="INR" style={{ background: '#0e172e' }}>INR (₹)</option>
                      <option value="USD" style={{ background: '#0e172e' }}>USD ($)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Proposal Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  >
                    <option value="SENT" style={{ background: '#0e172e' }}>SENT</option>
                    <option value="UNDER_REVIEW" style={{ background: '#0e172e' }}>UNDER_REVIEW</option>
                    <option value="NEGOTIATION" style={{ background: '#0e172e' }}>NEGOTIATION</option>
                    <option value="ACCEPTED" style={{ background: '#0e172e' }}>ACCEPTED (Won)</option>
                    <option value="REJECTED" style={{ background: '#0e172e' }}>REJECTED (Lost)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Next Scheduled Follow-up
                  </label>
                  <input
                    type="date"
                    value={form.nextFollowUp}
                    onChange={(e) => setForm({ ...form, nextFollowUp: e.target.value })}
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

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                  Scope Summary &amp; Milestones
                </label>
                <textarea
                  rows={3}
                  value={form.scopeSummary}
                  onChange={(e) => setForm({ ...form, scopeSummary: e.target.value })}
                  placeholder="Outline core deliverables, timelines, milestone breakdown (e.g. 50% upfront, 50% on UAT delivery)."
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
                  {submitting ? 'Creating...' : 'Create Proposal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

