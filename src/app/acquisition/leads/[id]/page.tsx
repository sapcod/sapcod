'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import '@/styles/acquisition.css';

export default function AcquisitionLeadDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [lead, setLead] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Quick Action Forms
  const [newNote, setNewNote] = useState('');
  const [activityType, setActivityType] = useState('NOTE');
  const [addingNote, setAddingNote] = useState(false);

  // New Follow-up
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [schedulingFollowUp, setSchedulingFollowUp] = useState(false);

  // Active sub-tab in details
  const [activeTab, setActiveTab] = useState<'timeline' | 'followups' | 'proposals' | 'ai-proposal' | 'edit'>('ai-proposal');

  // Strategic Proposal Generator State
  const [proposalNotes, setProposalNotes] = useState('');
  const [proposalAmount, setProposalAmount] = useState<number>(75000);
  const [proposalCurrency, setProposalCurrency] = useState('INR');
  const [generatingProposal, setGeneratingProposal] = useState(false);
  const [proposalResult, setProposalResult] = useState<any>(null);
  const [proposalHtmlPreview, setProposalHtmlPreview] = useState<string | null>(null);

  const handleGenerateAndSendProposal = async (sendLiveEmail: boolean) => {
    if (!lead) return;
    setGeneratingProposal(true);
    setProposalResult(null);

    try {
      const res = await fetch('/api/acquisition/proposals/generate-and-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: lead.id,
          sendLiveEmail,
          customNotes: proposalNotes,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setProposalResult({
          success: true,
          message: data.message,
          proposal: data.proposal,
        });
        setProposalHtmlPreview(data.proposalHtml);
        fetchLead();
      } else {
        setProposalResult({
          success: false,
          message: data.error || 'Failed to generate proposal',
        });
      }
    } catch (err: any) {
      setProposalResult({
        success: false,
        message: err.message,
      });
    } finally {
      setGeneratingProposal(false);
    }
  };

  // Edit form state
  const [editData, setEditData] = useState<any>({});
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchLead = () => {
    setLoading(true);
    fetch(`/api/acquisition/leads/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error('Lead not found or inaccessible');
        return res.json();
      })
      .then((data) => {
        if (data.success && data.lead) {
          setLead(data.lead);
          setEditData(data.lead);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (id) fetchLead();
  }, [id]);

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    setAddingNote(true);

    try {
      const res = await fetch(`/api/acquisition/leads/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activityType,
          activityTitle: `${activityType.replace('_', ' ')} logged`,
          activityNote: newNote,
        }),
      });

      if (res.ok) {
        setNewNote('');
        fetchLead();
      }
    } finally {
      setAddingNote(false);
    }
  };

  const handleScheduleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpDate) return;
    setSchedulingFollowUp(true);

    try {
      const res = await fetch('/api/acquisition/follow-ups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: lead.id,
          scheduledDate: followUpDate,
          notes: followUpNotes,
          priority: 'HIGH',
        }),
      });

      if (res.ok) {
        setFollowUpDate('');
        setFollowUpNotes('');
        fetchLead();
      }
    } finally {
      setSchedulingFollowUp(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEdit(true);

    try {
      const res = await fetch(`/api/acquisition/leads/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editData),
      });

      if (res.ok) {
        alert('Lead details saved successfully!');
        fetchLead();
        setActiveTab('timeline');
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteLead = async () => {
    if (!window.confirm(`Are you sure you want to delete lead ${lead.leadCustomId} (${lead.name})?`)) return;

    const res = await fetch(`/api/acquisition/leads/${id}`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/acquisition/leads');
    } else {
      alert('Failed to delete lead.');
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 0', color: '#38bdf8' }}>
        <i className="fas fa-spinner fa-spin fa-2x"></i>
        <p style={{ marginTop: '12px', fontSize: '0.86rem', color: '#94a3b8' }}>Loading lead profile...</p>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div style={{ padding: '24px', background: 'rgba(239, 68, 68, 0.1)', color: '#f87171', borderRadius: '12px' }}>
        <h3>Error loading lead</h3>
        <p>{error || 'Prospect not found'}</p>
        <Link href="/acquisition/leads" className="acq-btn-secondary" style={{ marginTop: '12px' }}>
          &larr; Back to Leads Directory
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Top Breadcrumb & Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link href="/acquisition/leads" style={{ color: '#38bdf8', textDecoration: 'none', fontSize: '0.86rem' }}>
            &larr; All Leads
          </Link>
          <span style={{ color: '#475569' }}>/</span>
          <span style={{ fontFamily: 'monospace', color: '#38bdf8', fontWeight: 800 }}>{lead.leadCustomId}</span>
          <span style={{ color: '#94a3b8' }}>{lead.name}</span>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="button" onClick={() => setActiveTab('edit')} className="acq-btn-secondary">
            <i className="fas fa-pen-to-square"></i> Edit Details
          </button>
          <button type="button" onClick={handleDeleteLead} style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', padding: '8px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.82rem' }}>
            <i className="fas fa-trash-can"></i> Delete
          </button>
        </div>
      </div>

      {/* Main Grid: Overview Profile + Right Action Deck */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px', marginBottom: '28px' }}>
        {/* Core Summary Card */}
        <div className="acq-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span className="acq-badge acq-badge-blue" style={{ marginBottom: '8px' }}>{lead.leadCustomId}</span>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: '4px 0 0', color: '#fff' }}>{lead.name}</h2>
              <div style={{ fontSize: '0.86rem', color: '#38bdf8', fontWeight: 600 }}>{lead.companyOrChannel || 'Individual Trader'}</div>
            </div>
            <span className="acq-badge acq-badge-purple" style={{ fontSize: '0.8rem', padding: '6px 12px' }}>
              {lead.status.replace('_', ' ')}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>Service Target</div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f8fafc', marginTop: '2px' }}>{lead.serviceInterest}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>Est. Budget</div>
              <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#34d399', marginTop: '2px' }}>
                {lead.estimatedBudget
                  ? `${lead.currency === 'USD' ? '$' : '₹'}${lead.estimatedBudget.toLocaleString(lead.currency === 'USD' ? 'en-US' : 'en-IN')}`
                  : 'Not Specified'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>Prospect Type</div>
              <div style={{ fontSize: '0.86rem', color: '#cbd5e1', marginTop: '2px' }}>{lead.prospectType || '—'}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>Country</div>
              <div style={{ fontSize: '0.86rem', color: '#cbd5e1', marginTop: '2px' }}>{lead.country || 'India'}</div>
            </div>
          </div>

          {/* Contact Details */}
          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '8px' }}>Direct Coordinates</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.82rem' }}>
              {lead.email && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <i className="fas fa-envelope" style={{ color: '#38bdf8', width: '16px' }}></i>
                  <a href={`mailto:${lead.email}`} style={{ color: '#cbd5e1', textDecoration: 'none' }}>{lead.email}</a>
                </div>
              )}
              {lead.phone && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <i className="fas fa-phone" style={{ color: '#10b981', width: '16px' }}></i>
                  <a href={`tel:${lead.phone}`} style={{ color: '#cbd5e1', textDecoration: 'none' }}>{lead.phone}</a>
                </div>
              )}
              {lead.profileUrl && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <i className="fas fa-link" style={{ color: '#a855f7', width: '16px' }}></i>
                  <a href={lead.profileUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#38bdf8', textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {lead.profileUrl}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Deep Intelligence Dossier & Strategic Research */}
          {lead.notes && (
            <div style={{ marginTop: '16px', padding: '16px', background: 'rgba(2, 132, 199, 0.05)', borderRadius: '10px', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <span style={{ fontSize: '0.9rem', color: '#38bdf8' }}><i className="fas fa-brain"></i></span>
                <span style={{ fontSize: '0.76rem', color: '#38bdf8', textTransform: 'uppercase', fontWeight: 800 }}>Deep Intelligence Dossier</span>
              </div>
              <div style={{ fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.6, whiteSpace: 'pre-wrap', maxHeight: '340px', overflowY: 'auto' }}>
                {lead.notes}
              </div>
            </div>
          )}
        </div>

        {/* Quick Log Action Box */}
        <div className="acq-card">
          <h3 className="acq-card-title" style={{ marginBottom: '14px' }}>
            <i className="fas fa-bolt" style={{ color: '#fbbf24' }}></i>
            Quick Outreach &amp; Activity Log
          </h3>

          <form onSubmit={handleAddActivity} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              {['NOTE', 'CALL', 'EMAIL', 'LINKEDIN', 'WHATSAPP'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setActivityType(t)}
                  style={{
                    flex: 1,
                    background: activityType === t ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255,255,255,0.04)',
                    border: activityType === t ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.08)',
                    color: activityType === t ? '#38bdf8' : '#94a3b8',
                    padding: '6px 4px',
                    borderRadius: '6px',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              required
              placeholder="Log outreach discussion, client objection, or next step..."
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '10px 12px', color: '#fff', fontSize: '0.84rem' }}
            />

            <button type="submit" disabled={addingNote} className="acq-btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
              {addingNote ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-paper-plane"></i>}
              Save Activity Note
            </button>
          </form>

          {/* Quick Schedule Follow-up */}
          <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#f8fafc', marginBottom: '8px' }}>
              <i className="fas fa-calendar-plus" style={{ color: '#10b981', marginRight: '6px' }}></i>
              Schedule Next Follow-up
            </div>
            <form onSubmit={handleScheduleFollowUp} style={{ display: 'flex', gap: '8px' }}>
              <input
                type="date"
                required
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                style={{ flex: 1, background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '8px 10px', color: '#fff', fontSize: '0.82rem' }}
              />
              <button type="submit" disabled={schedulingFollowUp} className="acq-btn-secondary" style={{ flexShrink: 0, padding: '8px 12px' }}>
                Set
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Tabs Menu */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--acq-border)', marginBottom: '20px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setActiveTab('ai-proposal')}
          style={{
            background: activeTab === 'ai-proposal' ? 'rgba(16, 185, 129, 0.15)' : 'none',
            border: 'none',
            borderBottom: activeTab === 'ai-proposal' ? '2px solid #10b981' : '2px solid transparent',
            color: activeTab === 'ai-proposal' ? '#34d399' : '#94a3b8',
            padding: '10px 16px',
            fontSize: '0.88rem',
            fontWeight: 800,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <i className="fas fa-wand-magic-sparkles"></i>
          AI Strategic Proposal &amp; Pitch
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('timeline')}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'timeline' ? '2px solid #38bdf8' : '2px solid transparent',
            color: activeTab === 'timeline' ? '#fff' : '#94a3b8',
            padding: '10px 16px',
            fontSize: '0.88rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Activity Timeline ({lead.activities?.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('followups')}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'followups' ? '2px solid #38bdf8' : '2px solid transparent',
            color: activeTab === 'followups' ? '#fff' : '#94a3b8',
            padding: '10px 16px',
            fontSize: '0.88rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Follow-ups ({lead.followUps?.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('proposals')}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'proposals' ? '2px solid #38bdf8' : '2px solid transparent',
            color: activeTab === 'proposals' ? '#fff' : '#94a3b8',
            padding: '10px 16px',
            fontSize: '0.88rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Proposals ({lead.proposals?.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('edit')}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'edit' ? '2px solid #38bdf8' : '2px solid transparent',
            color: activeTab === 'edit' ? '#fff' : '#94a3b8',
            padding: '10px 16px',
            fontSize: '0.88rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Edit Record
        </button>
      </div>

      {/* Tab: AI Strategic Proposal & Pitch */}
      {activeTab === 'ai-proposal' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            className="acq-card"
            style={{
              background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.9) 0%, rgba(30, 41, 59, 0.7) 100%)',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              borderRadius: '16px',
              padding: '24px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '20px' }}>
              <div>
                <span className="acq-badge acq-badge-green" style={{ marginBottom: '6px' }}>
                  AI Proposal Engine &bull; Ref: SapCod Innovation Lab
                </span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#fff', margin: '4px 0 0 0' }}>
                  Strategic Growth Proposal &amp; Technology Blueprint
                </h3>
                <p style={{ fontSize: '0.84rem', color: '#94a3b8', margin: '4px 0 0 0' }}>
                  Custom-tailored for <strong>{lead.companyOrChannel || lead.name}</strong> ({lead.country || 'Global'}). Highlight core deliverables and high-value additional services.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={generatingProposal}
                  onClick={() => handleGenerateAndSendProposal(false)}
                  className="acq-btn-secondary"
                  style={{ fontSize: '0.84rem', padding: '10px 16px' }}
                >
                  {generatingProposal ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-file-lines"></i>}
                  <span>Generate / Refresh Draft</span>
                </button>

                <button
                  type="button"
                  disabled={generatingProposal || !lead.email}
                  onClick={() => handleGenerateAndSendProposal(true)}
                  className="acq-btn-primary"
                  style={{
                    fontSize: '0.84rem',
                    padding: '10px 18px',
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    border: 'none',
                    boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)',
                  }}
                  title={!lead.email ? 'No verified email on file' : `Send to ${lead.email}`}
                >
                  {generatingProposal ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-paper-plane"></i>}
                  <span>✉️ Dispatch Proposal to Client Email</span>
                </button>
              </div>
            </div>

            {/* Notification alert */}
            {proposalResult && (
              <div
                style={{
                  background: proposalResult.success ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                  border: proposalResult.success ? '1px solid #10b981' : '1px solid #ef4444',
                  borderRadius: '10px',
                  padding: '14px 18px',
                  marginBottom: '20px',
                  color: proposalResult.success ? '#34d399' : '#f87171',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                }}
              >
                {proposalResult.message}
              </div>
            )}

            {/* Key Value Pillars Highlight Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px', marginBottom: '24px' }}>
              <div style={{ background: 'rgba(2, 132, 199, 0.1)', border: '1px solid rgba(56, 189, 248, 0.25)', borderRadius: '10px', padding: '14px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#38bdf8', marginBottom: '4px' }}>
                  🎯 Core Proposed Architecture
                </div>
                <div style={{ fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                  {lead.serviceInterest} delivered on modern Next.js 15, sub-second load times, and custom self-service client dashboard.
                </div>
              </div>

              <div style={{ background: 'rgba(168, 85, 247, 0.1)', border: '1px solid rgba(168, 85, 247, 0.25)', borderRadius: '10px', padding: '14px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#c084fc', marginBottom: '4px' }}>
                  ⚡ Additional High-Value Services
                </div>
                <div style={{ fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                  Native iOS &amp; Android Mobile Apps, Autonomous 24/7 AI Customer Routing, and Automated Accounting &amp; CRM Sync.
                </div>
              </div>

              <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '10px', padding: '14px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#34d399', marginBottom: '4px' }}>
                  📈 Projected Business Impact
                </div>
                <div style={{ fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                  Tripled lead capture conversion, 70% decrease in manual administrative triage, and enterprise-grade data security.
                </div>
              </div>

              <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.25)', borderRadius: '10px', padding: '14px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#fbbf24', marginBottom: '4px' }}>
                  💎 Desirable Milestone Pricing
                </div>
                <div style={{ fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                  Pay-per-stage deliverables, 100% IP &amp; code ownership, zero vendor lock-in, and rapid 14–30 day go-live.
                </div>
              </div>
            </div>

            {/* Proposal Email Preview or Empty Blueprint */}
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#fff' }}>
                  📄 Live Proposal Document Preview
                </span>
                <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                  Target Recipient: <strong>{lead.email || 'No email specified'}</strong>
                </span>
              </div>

              {proposalHtmlPreview ? (
                <div
                  style={{
                    background: '#ffffff',
                    borderRadius: '10px',
                    padding: '20px',
                    color: '#1e293b',
                    boxShadow: '0 4px 18px rgba(0,0,0,0.4)',
                    maxHeight: '480px',
                    overflowY: 'auto',
                  }}
                  dangerouslySetInnerHTML={{ __html: proposalHtmlPreview }}
                />
              ) : (
                <div
                  style={{
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px dashed rgba(255,255,255,0.15)',
                    borderRadius: '10px',
                    padding: '40px 20px',
                    textAlign: 'center',
                    color: '#94a3b8',
                  }}
                >
                  <i className="fas fa-file-signature fa-2x" style={{ marginBottom: '12px', display: 'block', opacity: 0.5 }}></i>
                  Click <strong>&quot;Generate / Refresh Draft&quot;</strong> or <strong>&quot;Dispatch Proposal to Client Email&quot;</strong> above to compile the customized blueprint for {lead.name}.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Timeline */}
      {activeTab === 'timeline' && (
        <div className="acq-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {(!lead.activities || lead.activities.length === 0) ? (
              <div style={{ textAlign: 'center', padding: '24px 0', color: '#64748b' }}>
                No recorded timeline events yet. Log the first outreach note above.
              </div>
            ) : (
              lead.activities.map((act: any) => (
                <div
                  key={act.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    padding: '12px 14px',
                    background: 'rgba(255,255,255,0.02)',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.04)',
                  }}
                >
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      background: 'rgba(2, 132, 199, 0.15)',
                      color: '#38bdf8',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '0.84rem',
                      flexShrink: 0,
                    }}
                  >
                    <i className="fas fa-timeline"></i>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.86rem', fontWeight: 700, color: '#f8fafc' }}>{act.title}</span>
                      <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                        {new Date(act.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {act.description && (
                      <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginTop: '4px', lineHeight: 1.5 }}>
                        {act.description}
                      </div>
                    )}
                    {act.user && (
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '4px' }}>
                        Logged by: {act.user.fullName}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab: Follow-ups */}
      {activeTab === 'followups' && (
        <div className="acq-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {(!lead.followUps || lead.followUps.length === 0) ? (
              <div style={{ textAlign: 'center', padding: '24px 0', color: '#64748b' }}>
                No scheduled follow-ups for this lead.
              </div>
            ) : (
              lead.followUps.map((f: any) => (
                <div
                  key={f.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 16px',
                    background: 'rgba(255,255,255,0.02)',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.04)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#f8fafc' }}>
                      {new Date(f.scheduledDate).toLocaleDateString()} &bull; Priority: {f.priority}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '2px' }}>{f.notes || 'Routine follow-up'}</div>
                  </div>
                  <span className={`acq-badge ${f.status === 'COMPLETED' ? 'acq-badge-green' : 'acq-badge-amber'}`}>
                    {f.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab: Proposals */}
      {activeTab === 'proposals' && (
        <div className="acq-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0 }}>Commercial Proposals</h3>
            <Link href={`/acquisition/proposals?leadId=${lead.id}`} className="acq-btn-primary" style={{ fontSize: '0.78rem' }}>
              + Create Proposal
            </Link>
          </div>

          {(!lead.proposals || lead.proposals.length === 0) ? (
            <div style={{ textAlign: 'center', padding: '24px 0', color: '#64748b' }}>
              No proposals submitted for this prospect yet.
            </div>
          ) : (
            lead.proposals.map((p: any) => (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '14px 16px',
                  background: 'rgba(255,255,255,0.02)',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.04)',
                  marginBottom: '10px',
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, color: '#38bdf8' }}>{p.proposalCustomId} &bull; {p.projectName}</div>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '3px' }}>{p.scopeSummary}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#34d399' }}>
                    {p.currency} {p.quotedAmount.toLocaleString('en-IN')}
                  </div>
                  <span className="acq-badge acq-badge-purple" style={{ marginTop: '4px' }}>{p.status}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: Edit Record */}
      {activeTab === 'edit' && (
        <div className="acq-card">
          <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>Full Name</label>
                <input
                  type="text"
                  value={editData.name || ''}
                  onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                  style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>Company / Channel</label>
                <input
                  type="text"
                  value={editData.companyOrChannel || ''}
                  onChange={(e) => setEditData({ ...editData, companyOrChannel: e.target.value })}
                  style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>Pipeline Status</label>
                <select
                  value={editData.status || 'NEW_LEAD'}
                  onChange={(e) => setEditData({ ...editData, status: e.target.value })}
                  style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                >
                  <option value="NEW_LEAD">New Lead</option>
                  <option value="RESEARCHED">Researched</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="FOLLOW_UP">Follow-up</option>
                  <option value="INTERESTED">Interested</option>
                  <option value="QUALIFIED">Qualified</option>
                  <option value="MEETING_SCHEDULED">Meeting Scheduled</option>
                  <option value="PROPOSAL_SENT">Proposal Sent</option>
                  <option value="NEGOTIATION">Negotiation</option>
                  <option value="WON">Won (Paid)</option>
                  <option value="LOST">Lost</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>Estimated Budget (₹)</label>
                <input
                  type="number"
                  value={editData.estimatedBudget || ''}
                  onChange={(e) => setEditData({ ...editData, estimatedBudget: e.target.value })}
                  style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>Service Interest</label>
                <input
                  type="text"
                  value={editData.serviceInterest || ''}
                  onChange={(e) => setEditData({ ...editData, serviceInterest: e.target.value })}
                  style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '4px' }}>Notes</label>
              <textarea
                rows={3}
                value={editData.notes || ''}
                onChange={(e) => setEditData({ ...editData, notes: e.target.value })}
                style={{ width: '100%', background: '#070c18', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.86rem' }}
              />
            </div>

            <button type="submit" disabled={savingEdit} className="acq-btn-primary" style={{ alignSelf: 'flex-start' }}>
              {savingEdit ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-save"></i>}
              Save Changes
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

