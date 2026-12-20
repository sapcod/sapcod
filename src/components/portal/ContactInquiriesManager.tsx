'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  IndianRupee,
  Mail,
  MessageCircle,
  Phone,
  Search,
  UserCheck,
} from 'lucide-react';
import { TeamMemberLite } from './BookedMeetingsManager';
import { cleanReadableNote, NoteEntry, parseNoteLog } from '@/lib/note-utils';
import MultiNotesBox from '@/components/portal/MultiNotesBox';

interface InquiryMeta {
  assignedToId?: string;
  assignedToName?: string;
  dealValue?: number;
  followUpDate?: string;
  notes?: string;
  notesList?: NoteEntry[];
  lastUpdatedAt?: string;
  lastUpdatedBy?: string;
  history?: Array<{ at: string; by: string; action: string }>;
}

function parseInquiryMeta(adminNotes?: string | null): InquiryMeta {
  if (!adminNotes) return { history: [], notesList: [] };
  try {
    const parsed = JSON.parse(adminNotes);
    if (parsed && typeof parsed === 'object') {
      const notesList = parseNoteLog(parsed.notesList, parsed.notes, parsed.lastUpdatedBy, parsed.lastUpdatedAt);
      return {
        assignedToId: parsed.assignedToId || '',
        assignedToName: parsed.assignedToName || '',
        dealValue: typeof parsed.dealValue === 'number' ? parsed.dealValue : Number(parsed.dealValue) || 0,
        followUpDate: parsed.followUpDate || '',
        notes: notesList[0]?.text || cleanReadableNote(parsed.notes),
        notesList,
        lastUpdatedAt: parsed.lastUpdatedAt,
        lastUpdatedBy: parsed.lastUpdatedBy,
        history: Array.isArray(parsed.history) ? parsed.history : [],
      };
    }
  } catch {
    const clean = cleanReadableNote(adminNotes);
    return {
      notes: clean,
      notesList: clean ? [{ id: 'note-legacy-0', text: clean, by: 'Team', at: new Date().toISOString() }] : [],
      history: [],
    };
  }
  return { history: [], notesList: [] };
}

interface ContactInquiriesManagerProps {
  inquiries: any[];
  teamMembers: TeamMemberLite[];
  onRefresh: () => Promise<void> | void;
  onFlash: (msg: string) => void;
}

export default function ContactInquiriesManager({
  inquiries,
  teamMembers,
  onRefresh,
  onFlash,
}: ContactInquiriesManagerProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<
    Record<
      string,
      {
        status: string;
        assignedToId: string;
        dealValue: string;
        followUpDate: string;
        notes: string;
      }
    >
  >({});

  const enriched = useMemo(
    () => inquiries.map((inq) => ({ ...inq, meta: parseInquiryMeta(inq.adminNotes) })),
    [inquiries]
  );

  const metrics = useMemo(() => {
    let newCount = 0;
    let unassigned = 0;
    let qualified = 0;
    let converted = 0;
    for (const i of enriched) {
      if (i.status === 'NEW') newCount++;
      if (!i.meta.assignedToId) unassigned++;
      if (['QUALIFIED', 'PROPOSAL_SENT'].includes(i.status)) qualified++;
      if (i.status === 'CONVERTED') converted++;
    }
    return { newCount, unassigned, qualified, converted };
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter((i) => {
      if (statusFilter !== 'ALL' && i.status !== statusFilter) return false;
      if (assigneeFilter === 'UNASSIGNED' && i.meta.assignedToId) return false;
      if (assigneeFilter !== 'ALL' && assigneeFilter !== 'UNASSIGNED' && i.meta.assignedToId !== assigneeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(i.name || '').toLowerCase().includes(q) ||
        String(i.email || '').toLowerCase().includes(q) ||
        String(i.phone || '').toLowerCase().includes(q) ||
        String(i.subject || i.serviceType || '').toLowerCase().includes(q) ||
        String(i.message || '').toLowerCase().includes(q) ||
        String(i.meta.assignedToName || '').toLowerCase().includes(q)
      );
    });
  }, [enriched, search, statusFilter, assigneeFilter]);

  const toggleEditor = (inq: any) => {
    if (expandedId === inq.id) {
      setExpandedId(null);
      return;
    }
    setDrafts((prev) => ({
      ...prev,
      [inq.id]: {
        status: inq.status || 'NEW',
        assignedToId: inq.meta.assignedToId || '',
        dealValue: inq.meta.dealValue ? String(inq.meta.dealValue) : '',
        followUpDate: inq.meta.followUpDate || '',
        notes: inq.meta.notes || '',
      },
    }));
    setExpandedId(inq.id);
  };

  const updateDraft = (id: string, patch: Partial<(typeof drafts)[string]>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), ...patch } as any,
    }));
  };

  const saveInquiryCrm = async (inq: any) => {
    const d = drafts[inq.id];
    if (!d) return;
    setSavingId(inq.id);
    const assignee = teamMembers.find((m) => m.id === d.assignedToId);
    const changes: string[] = [];
    if (d.status !== inq.status) changes.push(`Status → ${d.status}`);
    if ((d.assignedToId || '') !== (inq.meta.assignedToId || '')) {
      changes.push(assignee ? `Assigned to ${assignee.fullName}` : 'Unassigned');
    }
    if (Number(d.dealValue || 0) !== Number(inq.meta.dealValue || 0)) {
      changes.push(`Est. Value → ₹${Number(d.dealValue || 0).toLocaleString('en-IN')}`);
    }
    if ((d.followUpDate || '') !== (inq.meta.followUpDate || '')) {
      changes.push(d.followUpDate ? `Follow-up → ${d.followUpDate}` : 'Cleared follow-up');
    }
    if ((d.notes || '').trim() !== (inq.meta.notes || '').trim()) {
      changes.push('Updated inquiry notes');
    }

    try {
      const res = await fetch('/api/contact', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryId: inq.id,
          status: d.status,
          crmMeta: {
            assignedToId: d.assignedToId || '',
            assignedToName: assignee ? assignee.fullName : '',
            dealValue: Number(d.dealValue || 0),
            followUpDate: d.followUpDate || '',
            notes: d.notes.trim(),
            notesList: inq.meta.notesList || [],
            historyEntry: changes.length > 0 ? changes.join(' • ') : 'Inquiry CRM saved',
          },
        }),
      });
      if (res.ok) {
        onFlash(`Saved CRM & assignment for ${inq.name}`);
        await onRefresh();
      } else {
        onFlash('Failed to save inquiry CRM update.');
      }
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '12px' }}>
        <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '12px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>
            New Inquiries
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0B5D6B', marginTop: '4px' }}>{metrics.newCount}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>Awaiting first reply</div>
        </div>
        <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '12px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>
            Unassigned
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 900, color: metrics.unassigned > 0 ? '#D97706' : '#059669', marginTop: '4px' }}>
            {metrics.unassigned}
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>Needs team owner</div>
        </div>
        <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '12px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>
            Qualified / Proposal
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#1D4ED8', marginTop: '4px' }}>{metrics.qualified}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>Active discussions</div>
        </div>
        <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '12px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>
            Converted
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#059669', marginTop: '4px' }}>{metrics.converted}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>Won inquiries</div>
        </div>
      </div>

      <div className="portal-card" style={{ padding: '22px', borderRadius: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
              Website Contact &amp; &ldquo;Send Us a Message&rdquo; Inquiries
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>
              Assign incoming contact leads to team members, log call outcomes, and track follow-ups.
            </p>
          </div>
          <span style={{ padding: '4px 10px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.74rem', fontWeight: 800 }}>
            Showing {filtered.length} of {inquiries.length}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: '10px',
            marginBottom: '16px',
            padding: '12px',
            borderRadius: '12px',
            background: 'var(--portal-bg, #F8FAFC)',
            border: '1px solid var(--portal-border, #E2ECEF)',
          }}
        >
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, message..."
              style={{ width: '100%', padding: '8px 10px 8px 30px', borderRadius: '8px', border: '1px solid var(--portal-border, #CBD5E1)', fontSize: '0.8rem', boxSizing: 'border-box' }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--portal-border, #CBD5E1)', fontSize: '0.8rem', fontWeight: 600 }}
          >
            <option value="ALL">All Statuses</option>
            {['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL_SENT', 'CONVERTED', 'REJECTED'].map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--portal-border, #CBD5E1)', fontSize: '0.8rem', fontWeight: 600 }}
          >
            <option value="ALL">All Team Members</option>
            <option value="UNASSIGNED">Unassigned Only</option>
            {teamMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.fullName} ({m.role})
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.9rem' }}>No contact inquiries match your filter.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filtered.map((inq: any, idx: number) => {
              const inqNo = `INQ-${String(filtered.length - idx).padStart(3, '0')}`;
              const isExpanded = expandedId === inq.id;
              const draft = drafts[inq.id];
              const waPhone = String(inq.phone || '').replace(/\D/g, '');
              return (
                <div
                  key={inq.id}
                  style={{
                    padding: '16px',
                    borderRadius: '14px',
                    border: isExpanded ? '1.5px solid #0B5D6B' : '1px solid var(--portal-border, #E2ECEF)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                    <div style={{ display: 'grid', gap: '4px', flex: '1 1 360px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 800, background: '#0B5D6B', color: '#FFFFFF', letterSpacing: '0.02em' }}>
                          {inqNo}
                        </span>
                        <strong style={{ fontSize: '0.96rem' }}>{inq.name}</strong>
                        <span style={{ fontSize: '0.76rem', color: '#0B5D6B', fontWeight: 700 }}>
                          • {inq.subject || inq.serviceType || 'General Inquiry'}
                        </span>
                        <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 800, background: inq.status === 'CONVERTED' ? '#ECFDF5' : inq.status === 'REJECTED' ? '#FFF1F2' : '#E6F7FA', color: inq.status === 'CONVERTED' ? '#047857' : inq.status === 'REJECTED' ? '#BE123C' : '#0B5D6B' }}>
                          {inq.status}
                        </span>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '2px 9px',
                            borderRadius: '999px',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            background: inq.meta.assignedToName ? '#F0FDF4' : '#FEF3C7',
                            color: inq.meta.assignedToName ? '#166534' : '#92400E',
                          }}
                        >
                          <UserCheck size={11} />
                          {inq.meta.assignedToName ? `Owner: ${inq.meta.assignedToName}` : 'Unassigned'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Mail size={12} /> {inq.email}</span>
                        {inq.phone && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Phone size={12} /> {inq.phone}</span>}
                        <span>• {new Date(inq.createdAt).toLocaleString('en-IN')}</span>
                        {Number(inq.meta.dealValue || 0) > 0 && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', color: '#059669', fontWeight: 800 }}>
                            <IndianRupee size={12} /> {Number(inq.meta.dealValue).toLocaleString('en-IN')}
                          </span>
                        )}
                        {inq.meta.followUpDate && <span style={{ color: '#B45309', fontWeight: 700 }}>Follow-up: {inq.meta.followUpDate}</span>}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <a href={`mailto:${inq.email}`} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0B5D6B', fontWeight: 700, fontSize: '0.74rem', textDecoration: 'none' }}>
                        Email
                      </a>
                      {waPhone.length >= 10 && (
                        <a
                          href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`Hi ${inq.name}, thank you for contacting SapCod Innovation Lab.`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 10px', borderRadius: '8px', border: '1px solid #BBF7D0', background: '#F0FDF4', color: '#15803D', fontWeight: 700, fontSize: '0.74rem', textDecoration: 'none' }}
                        >
                          <MessageCircle size={13} /> WhatsApp
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleEditor(inq)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: '1px solid #0B5D6B',
                          background: isExpanded ? '#0B5D6B' : '#FFFFFF',
                          color: isExpanded ? '#FFFFFF' : '#0B5D6B',
                          fontWeight: 800,
                          fontSize: '0.74rem',
                          cursor: 'pointer',
                        }}
                      >
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        {isExpanded ? 'Close CRM' : 'Manage & Assign'}
                      </button>
                    </div>
                  </div>

                  <p style={{ margin: '0 0 8px', fontSize: '0.84rem', color: 'var(--portal-text)', background: 'var(--portal-bg, #F8FAFC)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--portal-border, #E2ECEF)', lineHeight: 1.5 }}>
                    {inq.message}
                  </p>

                  {inq.meta.notes && !isExpanded && (
                    <div
                      style={{
                        fontSize: '0.78rem',
                        color: 'var(--portal-text)',
                        background: 'var(--portal-bg, #F8FAFC)',
                        padding: '8px 12px',
                        borderRadius: '10px',
                        border: '1px solid var(--portal-border, #E2E8F0)',
                        borderLeft: '3px solid #0B5D6B',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '3px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#0B5D6B' }}>
                          Latest Note
                        </span>
                        {(inq.meta.lastUpdatedBy || inq.meta.lastUpdatedAt) && (
                          <span style={{ fontSize: '0.68rem', color: 'var(--portal-text-muted)' }}>
                            {inq.meta.lastUpdatedBy ? `By ${inq.meta.lastUpdatedBy}` : ''}
                            {inq.meta.lastUpdatedAt ? ` • ${new Date(inq.meta.lastUpdatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}` : ''}
                          </span>
                        )}
                      </div>
                      <div style={{ color: 'var(--portal-text-muted)', lineHeight: 1.45 }}>
                        {inq.meta.notes.length > 220 ? `${inq.meta.notes.slice(0, 220)}...` : inq.meta.notes}
                      </div>
                    </div>
                  )}

                  {isExpanded && draft && (
                    <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed var(--portal-border, #CBD5E1)', display: 'grid', gap: '12px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                            ASSIGN TO TEAM MEMBER
                          </label>
                          <select
                            value={draft.assignedToId}
                            onChange={(e) => updateDraft(inq.id, { assignedToId: e.target.value })}
                            style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--portal-border, #CBD5E1)', fontSize: '0.82rem', fontWeight: 600 }}
                          >
                            <option value="">-- Unassigned --</option>
                            {teamMembers.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.fullName} ({m.role})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                            INQUIRY STAGE
                          </label>
                          <select
                            value={draft.status}
                            onChange={(e) => updateDraft(inq.id, { status: e.target.value })}
                            style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--portal-border, #CBD5E1)', fontSize: '0.82rem', fontWeight: 600 }}
                          >
                            {['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL_SENT', 'CONVERTED', 'REJECTED'].map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                            ESTIMATED DEAL VALUE (₹)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={draft.dealValue}
                            onChange={(e) => updateDraft(inq.id, { dealValue: e.target.value })}
                            placeholder="e.g. 95000"
                            style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--portal-border, #CBD5E1)', fontSize: '0.82rem', boxSizing: 'border-box' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                            NEXT FOLLOW-UP DATE
                          </label>
                          <input
                            type="date"
                            value={draft.followUpDate}
                            onChange={(e) => updateDraft(inq.id, { followUpDate: e.target.value })}
                            style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--portal-border, #CBD5E1)', fontSize: '0.82rem', boxSizing: 'border-box' }}
                          />
                        </div>
                      </div>

                      <MultiNotesBox
                        title="Inquiry Discussion Notes"
                        notes={inq.meta.notesList || []}
                        busy={savingId === inq.id}
                        placeholder="Add a clear note about client requirement, call outcome, or next step..."
                        onAddNote={async (text) => {
                          setSavingId(inq.id);
                          const nextEntry: NoteEntry = {
                            id: `note-${Date.now()}`,
                            text,
                            by: 'Team',
                            at: new Date().toISOString(),
                          };
                          const nextList = [nextEntry, ...(inq.meta.notesList || [])];
                          await fetch('/api/contact', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              inquiryId: inq.id,
                              crmMeta: {
                                notes: text,
                                notesList: nextList,
                                historyEntry: `Added note: "${text.slice(0, 40)}"`,
                              },
                            }),
                          });
                          updateDraft(inq.id, { notes: text });
                          await onRefresh();
                          setSavingId(null);
                          onFlash('Note added to inquiry!');
                        }}
                        onDeleteNote={async (noteId) => {
                          setSavingId(inq.id);
                          const nextList = (inq.meta.notesList || []).filter((n: NoteEntry) => n.id !== noteId);
                          const latestText = nextList[0]?.text || '';
                          await fetch('/api/contact', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              inquiryId: inq.id,
                              crmMeta: {
                                notes: latestText,
                                notesList: nextList,
                                historyEntry: 'Removed an inquiry note',
                              },
                            }),
                          });
                          updateDraft(inq.id, { notes: latestText });
                          await onRefresh();
                          setSavingId(null);
                          onFlash('Note removed from inquiry.');
                        }}
                      />

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <span style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>
                          {inq.meta.lastUpdatedAt
                            ? `Updated ${new Date(inq.meta.lastUpdatedAt).toLocaleString('en-IN')} by ${inq.meta.lastUpdatedBy || 'Admin'}`
                            : `Received ${new Date(inq.createdAt).toLocaleString('en-IN')}`}
                        </span>
                        <button
                          type="button"
                          disabled={savingId === inq.id}
                          onClick={() => saveInquiryCrm(inq)}
                          style={{ padding: '8px 18px', borderRadius: '9px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer' }}
                        >
                          {savingId === inq.id ? 'Saving...' : 'Save CRM & Assignment'}
                        </button>
                      </div>

                      {Array.isArray(inq.meta.history) && inq.meta.history.length > 0 && (
                        <div style={{ background: 'var(--portal-bg, #F8FAFC)', border: '1px solid var(--portal-border, #E2ECEF)', borderRadius: '10px', padding: '10px 12px' }}>
                          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '6px', textTransform: 'uppercase' }}>
                            Inquiry Activity &amp; Audit History
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '130px', overflowY: 'auto' }}>
                            {inq.meta.history.map((h: any, idx: number) => (
                              <div key={idx} style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
                                <strong style={{ color: 'var(--portal-text)' }}>
                                  {new Date(h.at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                                </strong>{' '}
                                — {h.action} <span style={{ opacity: 0.75 }}>({h.by})</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
