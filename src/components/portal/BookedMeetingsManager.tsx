'use client';

import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  IndianRupee,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Search,
  UserCheck,
  Video,
  XCircle,
} from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import InPanelMeetingModal from '@/components/portal/InPanelMeetingModal';
import { cleanReadableNote, NoteEntry, parseNoteLog } from '@/lib/note-utils';
import MultiNotesBox from '@/components/portal/MultiNotesBox';

export interface TeamMemberLite {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

export interface AppointmentCrmMeta {
  assignedToId?: string;
  assignedToName?: string;
  leadOutcome?: string;
  dealValue?: number;
  followUpDate?: string;
  notes?: string;
  notesList?: NoteEntry[];
  lastUpdatedAt?: string;
  lastUpdatedBy?: string;
  history?: Array<{ at: string; by: string; action: string }>;
}

const LEAD_STAGES: Array<{
  value: string;
  label: string;
  bg: string;
  color: string;
}> = [
  { value: 'NEW_CALL', label: 'New / Scheduled', bg: '#E6F7FA', color: '#0B5D6B' },
  { value: 'QUALIFIED', label: 'Qualified Lead', bg: '#EFF6FF', color: '#1D4ED8' },
  { value: 'PROPOSAL_SENT', label: 'Proposal / Quote Sent', bg: '#F5F3FF', color: '#6D28D9' },
  { value: 'NEGOTIATION', label: 'In Negotiation', bg: '#FFFBEB', color: '#B45309' },
  { value: 'WON_CONVERTED', label: 'Won / Converted', bg: '#ECFDF5', color: '#047857' },
  { value: 'NO_SHOW', label: 'Client No-Show', bg: '#FFF1F2', color: '#BE123C' },
  { value: 'NOT_INTERESTED', label: 'Not Interested', bg: '#F1F5F9', color: '#475569' },
];

export function parseAppointmentMeta(adminNotes?: string | null): AppointmentCrmMeta {
  if (!adminNotes) return { leadOutcome: 'NEW_CALL', history: [] };
  try {
    const parsed = JSON.parse(adminNotes);
    if (parsed && typeof parsed === 'object') {
      const notesList = parseNoteLog(parsed.notesList, parsed.notes, parsed.lastUpdatedBy, parsed.lastUpdatedAt);
      return {
        assignedToId: parsed.assignedToId || '',
        assignedToName: parsed.assignedToName || '',
        leadOutcome: parsed.leadOutcome || 'NEW_CALL',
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
      leadOutcome: 'NEW_CALL',
      notes: clean,
      notesList: clean ? [{ id: 'note-legacy-0', text: clean, by: 'Team', at: new Date().toISOString() }] : [],
      history: [],
    };
  }
  return { leadOutcome: 'NEW_CALL', history: [], notesList: [] };
}

interface BookedMeetingsManagerProps {
  appointments: any[];
  teamMembers: TeamMemberLite[];
  onRefresh: () => Promise<void> | void;
  onFlash: (msg: string) => void;
}

export default function BookedMeetingsManager({
  appointments,
  teamMembers,
  onRefresh,
  onFlash,
}: BookedMeetingsManagerProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'BOOKED' | 'COMPLETED' | 'CANCELLED'>('ALL');
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [activeMeeting, setActiveMeeting] = useState<{ title: string; link: string } | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creatingMeeting, setCreatingMeeting] = useState(false);
  const [newMeeting, setNewMeeting] = useState({
    clientName: '',
    email: '',
    phone: '',
    serviceInterest: 'Project Strategy & Live Review',
    scheduledDate: new Date().toISOString().split('T')[0],
    istTimeSlot: '04:00 PM - 04:30 PM IST',
    assignedToId: '',
    meetingLink: '',
    notes: '',
  });

  // Per-card local edit state
  const [drafts, setDrafts] = useState<
    Record<
      string,
      {
        status: string;
        assignedToId: string;
        leadOutcome: string;
        dealValue: string;
        followUpDate: string;
        meetingLink: string;
        notes: string;
      }
    >
  >({});

  const enriched = useMemo(() => {
    return appointments.map((a) => ({
      ...a,
      meta: parseAppointmentMeta(a.adminNotes),
    }));
  }, [appointments]);

  const metrics = useMemo(() => {
    let unassigned = 0;
    let qualifiedOrProposal = 0;
    let wonCount = 0;
    let totalPipelineInr = 0;
    let wonInr = 0;

    for (const item of enriched) {
      if (!item.meta.assignedToId) unassigned++;
      if (['QUALIFIED', 'PROPOSAL_SENT', 'NEGOTIATION'].includes(item.meta.leadOutcome || '')) {
        qualifiedOrProposal++;
      }
      const val = Number(item.meta.dealValue || 0);
      if (item.meta.leadOutcome === 'WON_CONVERTED') {
        wonCount++;
        wonInr += val;
      } else if (!['NO_SHOW', 'NOT_INTERESTED'].includes(item.meta.leadOutcome || '')) {
        totalPipelineInr += val;
      }
    }
    return { unassigned, qualifiedOrProposal, wonCount, totalPipelineInr, wonInr };
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter((a) => {
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (stageFilter !== 'ALL' && (a.meta.leadOutcome || 'NEW_CALL') !== stageFilter) return false;
      if (assigneeFilter === 'UNASSIGNED' && a.meta.assignedToId) return false;
      if (assigneeFilter !== 'ALL' && assigneeFilter !== 'UNASSIGNED' && a.meta.assignedToId !== assigneeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(a.appointmentRef || '').toLowerCase().includes(q) ||
        String(a.clientName || '').toLowerCase().includes(q) ||
        String(a.email || '').toLowerCase().includes(q) ||
        String(a.phone || '').toLowerCase().includes(q) ||
        String(a.companyName || '').toLowerCase().includes(q) ||
        String(a.serviceInterest || '').toLowerCase().includes(q) ||
        String(a.meta.assignedToName || '').toLowerCase().includes(q)
      );
    });
  }, [enriched, search, statusFilter, stageFilter, assigneeFilter]);

  const openEditor = (item: any) => {
    if (expandedId === item.id) {
      setExpandedId(null);
      return;
    }
    setDrafts((prev) => ({
      ...prev,
      [item.id]: {
        status: item.status || 'BOOKED',
        assignedToId: item.meta.assignedToId || '',
        leadOutcome: item.meta.leadOutcome || 'NEW_CALL',
        dealValue: item.meta.dealValue ? String(item.meta.dealValue) : '',
        followUpDate: item.meta.followUpDate || '',
        meetingLink: item.meetingLink || '',
        notes: item.meta.notes || '',
      },
    }));
    setExpandedId(item.id);
  };

  const updateDraft = (id: string, patch: Partial<(typeof drafts)[string]>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), ...patch } as any,
    }));
  };

  const quickStatusUpdate = async (item: any, newStatus: string) => {
    setSavingId(item.id);
    try {
      const res = await fetch('/api/appointment', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointmentId: item.id,
          status: newStatus,
          crmMeta: {
            historyEntry: `Booking status changed to ${newStatus}`,
          },
        }),
      });
      if (res.ok) {
        onFlash(`Meeting #${item.appointmentRef} marked as ${newStatus}`);
        await onRefresh();
      } else {
        onFlash('Failed to update meeting status');
      }
    } finally {
      setSavingId(null);
    }
  };

  const saveFullCrm = async (item: any) => {
    const d = drafts[item.id];
    if (!d) return;
    setSavingId(item.id);

    const assignee = teamMembers.find((m) => m.id === d.assignedToId);
    const stageObj = LEAD_STAGES.find((s) => s.value === d.leadOutcome);

    const changes: string[] = [];
    if (d.status !== item.status) changes.push(`Status → ${d.status}`);
    if ((d.assignedToId || '') !== (item.meta.assignedToId || '')) {
      changes.push(assignee ? `Assigned to ${assignee.fullName}` : 'Unassigned');
    }
    if ((d.leadOutcome || 'NEW_CALL') !== (item.meta.leadOutcome || 'NEW_CALL')) {
      changes.push(`Stage → ${stageObj?.label || d.leadOutcome}`);
    }
    if (Number(d.dealValue || 0) !== Number(item.meta.dealValue || 0)) {
      changes.push(`Deal Value → ₹${Number(d.dealValue || 0).toLocaleString('en-IN')}`);
    }
    if ((d.followUpDate || '') !== (item.meta.followUpDate || '')) {
      changes.push(d.followUpDate ? `Follow-up → ${d.followUpDate}` : 'Cleared follow-up');
    }
    if ((d.notes || '').trim() !== (item.meta.notes || '').trim()) {
      changes.push('Updated call notes');
    }

    try {
      const res = await fetch('/api/appointment', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointmentId: item.id,
          status: d.status,
          meetingLink: d.meetingLink.trim(),
          crmMeta: {
            assignedToId: d.assignedToId || '',
            assignedToName: assignee ? assignee.fullName : '',
            leadOutcome: d.leadOutcome,
            dealValue: Number(d.dealValue || 0),
            followUpDate: d.followUpDate || '',
            notes: d.notes.trim(),
            notesList: item.meta.notesList || [],
            historyEntry: changes.length > 0 ? changes.join(' • ') : 'CRM record saved',
          },
        }),
      });
      if (res.ok) {
        onFlash(`Saved CRM & assignment for #${item.appointmentRef}`);
        await onRefresh();
      } else {
        onFlash('Could not save meeting CRM update');
      }
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Pipeline & Assignment Summary Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: '12px',
        }}
      >
        <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '12px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>
            Unassigned Leads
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
          <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#1D4ED8', marginTop: '4px' }}>
            {metrics.qualifiedOrProposal}
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>Active sales follow-ups</div>
        </div>

        <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '12px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>
            Open Pipeline Value
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0B5D6B', marginTop: '4px' }}>
            ₹{metrics.totalPipelineInr.toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>Estimated call deals</div>
        </div>

        <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '12px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>
            Won From Calls
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#059669', marginTop: '4px' }}>
            {metrics.wonCount} (₹{metrics.wonInr.toLocaleString('en-IN')})
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>Converted clients</div>
        </div>
      </div>

      {/* Main Card Container */}
      <div className="portal-card" style={{ padding: '20px', borderRadius: '14px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>
              Booked Strategy Meetings &amp; Lead Tracker
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>
              Schedule &amp; share meetings to Client &amp; Staff panels, assign calls, and join inside the portal.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              style={{
                padding: '7px 13px',
                borderRadius: '9px',
                border: 'none',
                background: '#0B5D6B',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.76rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Plus size={14} /> {showCreateForm ? 'Close Scheduler' : 'Schedule & Share Meeting'}
            </button>
            <span
              style={{
                padding: '5px 11px',
                borderRadius: '999px',
                background: '#E6F7FA',
                color: '#0B5D6B',
                fontSize: '0.74rem',
                fontWeight: 800,
              }}
            >
              Showing {filtered.length} of {appointments.length}
            </span>
          </div>
        </div>

        {showCreateForm && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setCreatingMeeting(true);
              const assignee = teamMembers.find((m) => m.id === newMeeting.assignedToId);
              const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/appointment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  createDirect: true,
                  ...newMeeting,
                  assignedToName: assignee?.fullName || '',
                }),
              });
              setCreatingMeeting(false);
              if (res.ok && res.data?.success) {
                onFlash('Meeting created & shared to Client and Staff panels!');
                setShowCreateForm(false);
                setNewMeeting({
                  clientName: '',
                  email: '',
                  phone: '',
                  serviceInterest: 'Project Strategy & Live Review',
                  scheduledDate: new Date().toISOString().split('T')[0],
                  istTimeSlot: '04:00 PM - 04:30 PM IST',
                  assignedToId: '',
                  meetingLink: '',
                  notes: '',
                });
                await onRefresh();
              } else {
                onFlash(res.data?.error || res.error || 'Could not create meeting.');
              }
            }}
            style={{
              padding: '16px',
              borderRadius: '12px',
              border: '1.5px solid #45C4D6',
              background: 'var(--portal-bg, #F8FAFC)',
              marginBottom: '16px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '10px',
            }}
          >
            <input
              type="text"
              required
              placeholder="Client Full Name *"
              value={newMeeting.clientName}
              onChange={(e) => setNewMeeting({ ...newMeeting, clientName: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
            />
            <input
              type="email"
              required
              placeholder="Client Email (links to Client Panel) *"
              value={newMeeting.email}
              onChange={(e) => setNewMeeting({ ...newMeeting, email: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
            />
            <input
              type="text"
              placeholder="Client Phone"
              value={newMeeting.phone}
              onChange={(e) => setNewMeeting({ ...newMeeting, phone: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
            />
            <input
              type="text"
              required
              placeholder="Meeting Topic *"
              value={newMeeting.serviceInterest}
              onChange={(e) => setNewMeeting({ ...newMeeting, serviceInterest: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
            />
            <input
              type="date"
              required
              value={newMeeting.scheduledDate}
              onChange={(e) => setNewMeeting({ ...newMeeting, scheduledDate: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
            />
            <input
              type="text"
              placeholder="Time Slot (e.g. 04:00 PM IST)"
              value={newMeeting.istTimeSlot}
              onChange={(e) => setNewMeeting({ ...newMeeting, istTimeSlot: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
            />
            <select
              value={newMeeting.assignedToId}
              onChange={(e) => setNewMeeting({ ...newMeeting, assignedToId: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
            >
              <option value="">Assign Staff (Optional)</option>
              {teamMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.role})
                </option>
              ))}
            </select>
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                type="url"
                placeholder="Optional: Paste Google Meet link (leave blank to auto-generate In-Panel Video Room)"
                value={newMeeting.meetingLink}
                onChange={(e) => setNewMeeting({ ...newMeeting, meetingLink: e.target.value })}
                style={{ flex: 1, minWidth: '240px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
              />
              <a
                href="https://meet.google.com/new"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #0B5D6B',
                  background: '#E6F7FA',
                  color: '#0B5D6B',
                  fontWeight: 700,
                  fontSize: '0.76rem',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <ExternalLink size={13} /> New Google Meet
              </a>
              <button
                type="submit"
                disabled={creatingMeeting}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#059669',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                {creatingMeeting ? 'Sharing...' : 'Create & Share to Panels'}
              </button>
            </div>
          </form>
        )}

        {/* Search & Filters */}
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
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748B',
              }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ref, email, phone..."
              style={{
                width: '100%',
                padding: '8px 10px 8px 30px',
                borderRadius: '8px',
                border: '1px solid var(--portal-border, #CBD5E1)',
                fontSize: '0.8rem',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            style={{
              padding: '8px 10px',
              borderRadius: '8px',
              border: '1px solid var(--portal-border, #CBD5E1)',
              fontSize: '0.8rem',
              fontWeight: 600,
            }}
          >
            <option value="ALL">All Call Statuses</option>
            <option value="BOOKED">Booked / Upcoming</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            style={{
              padding: '8px 10px',
              borderRadius: '8px',
              border: '1px solid var(--portal-border, #CBD5E1)',
              fontSize: '0.8rem',
              fontWeight: 600,
            }}
          >
            <option value="ALL">All Lead Stages</option>
            {LEAD_STAGES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            style={{
              padding: '8px 10px',
              borderRadius: '8px',
              border: '1px solid var(--portal-border, #CBD5E1)',
              fontSize: '0.8rem',
              fontWeight: 600,
            }}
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

        {/* Meetings List */}
        {filtered.length === 0 ? (
          <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.9rem', margin: '12px 0' }}>
            No strategy meetings match your current filter.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filtered.map((a) => {
              const stage =
                LEAD_STAGES.find((s) => s.value === (a.meta.leadOutcome || 'NEW_CALL')) || LEAD_STAGES[0];
              const isExpanded = expandedId === a.id;
              const draft = drafts[a.id];
              const waPhone = String(a.phone || '').replace(/\D/g, '');

              return (
                <div
                  key={a.id}
                  style={{
                    borderRadius: '14px',
                    border: isExpanded ? '1.5px solid #0B5D6B' : '1px solid var(--portal-border, #E2ECEF)',
                    padding: '16px',
                    transition: 'border-color 0.2s',
                  }}
                >
                  {/* Top Summary Row */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'grid', gap: '6px', flex: '1 1 360px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <strong style={{ color: '#0B5D6B', fontSize: '0.88rem' }}>#{a.appointmentRef}</strong>
                        <strong style={{ fontSize: '0.96rem' }}>{a.clientName}</strong>
                        {a.companyName && (
                          <span style={{ fontSize: '0.76rem', color: 'var(--portal-text-muted)' }}>
                            ({a.companyName})
                          </span>
                        )}
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '999px',
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            background:
                              a.status === 'COMPLETED'
                                ? '#ECFDF5'
                                : a.status === 'CANCELLED'
                                  ? '#FFF1F2'
                                  : '#E6F7FA',
                            color:
                              a.status === 'COMPLETED'
                                ? '#059669'
                                : a.status === 'CANCELLED'
                                  ? '#E11D48'
                                  : '#0B5D6B',
                          }}
                        >
                          {a.status}
                        </span>
                        <span
                          style={{
                            padding: '2px 9px',
                            borderRadius: '999px',
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            background: stage.bg,
                            color: stage.color,
                          }}
                        >
                          {stage.label}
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
                            background: a.meta.assignedToName ? '#F0FDF4' : '#FEF3C7',
                            color: a.meta.assignedToName ? '#166534' : '#92400E',
                          }}
                        >
                          <UserCheck size={11} />
                          {a.meta.assignedToName ? `Owner: ${a.meta.assignedToName}` : 'Unassigned'}
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '12px',
                          fontSize: '0.78rem',
                          color: 'var(--portal-text-muted)',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <CalendarClock size={13} color="#0B5D6B" />
                          <strong style={{ color: 'var(--portal-text)' }}>{a.scheduledDate}</strong> ({a.istTimeSlot})
                        </span>
                        <span>• {a.serviceInterest || 'Architecture Call'}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Mail size={12} /> {a.email}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Phone size={12} /> {a.phone}
                        </span>
                        {Number(a.meta.dealValue || 0) > 0 && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', color: '#059669', fontWeight: 800 }}>
                            <IndianRupee size={12} /> {Number(a.meta.dealValue).toLocaleString('en-IN')}
                          </span>
                        )}
                        {a.meta.followUpDate && (
                          <span style={{ color: '#B45309', fontWeight: 700 }}>
                            Next Follow-up: {a.meta.followUpDate}
                          </span>
                        )}
                      </div>

                      {a.meta.notes && !isExpanded && (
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
                            {(a.meta.lastUpdatedBy || a.meta.lastUpdatedAt) && (
                              <span style={{ fontSize: '0.68rem', color: 'var(--portal-text-muted)' }}>
                                {a.meta.lastUpdatedBy ? `By ${a.meta.lastUpdatedBy}` : ''}
                                {a.meta.lastUpdatedAt ? ` • ${new Date(a.meta.lastUpdatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}` : ''}
                              </span>
                            )}
                          </div>
                          <div style={{ color: 'var(--portal-text-muted)', lineHeight: 1.45 }}>
                            {(() => {
                              const clean = cleanReadableNote(a.meta.notes);
                              return clean.length > 220 ? `${clean.slice(0, 220)}...` : clean;
                            })()}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      {a.meetingLink && (
                        <button
                          type="button"
                          onClick={() => setActiveMeeting({ title: `${a.clientName} — ${a.serviceInterest}`, link: a.meetingLink })}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 10px',
                            borderRadius: '8px',
                            border: '1px solid #C5ECF2',
                            background: '#E6F7FA',
                            color: '#0B5D6B',
                            fontWeight: 700,
                            fontSize: '0.74rem',
                            cursor: 'pointer',
                          }}
                        >
                          <Video size={13} /> Join Inside Panel
                        </button>
                      )}

                      {waPhone.length >= 10 && (
                        <a
                          href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                            `Hi ${a.clientName}, regarding your SapCod 15-Min Architecture Call on ${a.scheduledDate} (${a.istTimeSlot}) — Ref #${a.appointmentRef}.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 10px',
                            borderRadius: '8px',
                            border: '1px solid #BBF7D0',
                            background: '#F0FDF4',
                            color: '#15803D',
                            fontWeight: 700,
                            fontSize: '0.74rem',
                            textDecoration: 'none',
                          }}
                        >
                          <MessageCircle size={13} /> WhatsApp
                        </a>
                      )}

                      {a.status !== 'COMPLETED' && (
                        <button
                          type="button"
                          disabled={savingId === a.id}
                          onClick={() => quickStatusUpdate(a, 'COMPLETED')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 10px',
                            borderRadius: '8px',
                            border: 'none',
                            background: '#059669',
                            color: '#FFFFFF',
                            fontWeight: 700,
                            fontSize: '0.74rem',
                            cursor: 'pointer',
                          }}
                        >
                          <CheckCircle2 size={13} /> Complete
                        </button>
                      )}

                      {a.status !== 'CANCELLED' && (
                        <button
                          type="button"
                          disabled={savingId === a.id}
                          onClick={() => quickStatusUpdate(a, 'CANCELLED')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 10px',
                            borderRadius: '8px',
                            border: '1px solid #FECDD3',
                            background: '#FFF1F2',
                            color: '#E11D48',
                            fontWeight: 700,
                            fontSize: '0.74rem',
                            cursor: 'pointer',
                          }}
                        >
                          <XCircle size={13} /> Cancel
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditor(a)}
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

                  {/* Expanded Full CRM & Assignment Panel */}
                  {isExpanded && draft && (
                    <div
                      style={{
                        marginTop: '14px',
                        paddingTop: '14px',
                        borderTop: '1px dashed var(--portal-border, #CBD5E1)',
                        display: 'grid',
                        gap: '14px',
                      }}
                    >
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                          gap: '12px',
                        }}
                      >
                        {/* Assign Team Member */}
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                            ASSIGN TO TEAM MEMBER
                          </label>
                          <select
                            value={draft.assignedToId}
                            onChange={(e) => updateDraft(a.id, { assignedToId: e.target.value })}
                            style={{
                              width: '100%',
                              padding: '8px 10px',
                              borderRadius: '8px',
                              border: '1px solid var(--portal-border, #CBD5E1)',
                              fontSize: '0.82rem',
                              fontWeight: 600,
                            }}
                          >
                            <option value="">-- Unassigned --</option>
                            {teamMembers.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.fullName} ({m.role})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Lead Outcome / Stage */}
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                            LEAD OUTCOME / STAGE
                          </label>
                          <select
                            value={draft.leadOutcome}
                            onChange={(e) => updateDraft(a.id, { leadOutcome: e.target.value })}
                            style={{
                              width: '100%',
                              padding: '8px 10px',
                              borderRadius: '8px',
                              border: '1px solid var(--portal-border, #CBD5E1)',
                              fontSize: '0.82rem',
                              fontWeight: 600,
                            }}
                          >
                            {LEAD_STAGES.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Booking Status */}
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                            MEETING STATUS
                          </label>
                          <select
                            value={draft.status}
                            onChange={(e) => updateDraft(a.id, { status: e.target.value })}
                            style={{
                              width: '100%',
                              padding: '8px 10px',
                              borderRadius: '8px',
                              border: '1px solid var(--portal-border, #CBD5E1)',
                              fontSize: '0.82rem',
                              fontWeight: 600,
                            }}
                          >
                            <option value="BOOKED">BOOKED</option>
                            <option value="COMPLETED">COMPLETED</option>
                            <option value="CANCELLED">CANCELLED</option>
                          </select>
                        </div>

                        {/* Deal Value */}
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                            ESTIMATED DEAL VALUE (₹)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={draft.dealValue}
                            onChange={(e) => updateDraft(a.id, { dealValue: e.target.value })}
                            placeholder="e.g. 150000"
                            style={{
                              width: '100%',
                              padding: '8px 10px',
                              borderRadius: '8px',
                              border: '1px solid var(--portal-border, #CBD5E1)',
                              fontSize: '0.82rem',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>

                        {/* Next Follow-up Date */}
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                            NEXT FOLLOW-UP DATE
                          </label>
                          <input
                            type="date"
                            value={draft.followUpDate}
                            onChange={(e) => updateDraft(a.id, { followUpDate: e.target.value })}
                            style={{
                              width: '100%',
                              padding: '8px 10px',
                              borderRadius: '8px',
                              border: '1px solid var(--portal-border, #CBD5E1)',
                              fontSize: '0.82rem',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>

                        {/* Meeting Link */}
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                            MEETING URL (GOOGLE MEET / ZOOM)
                          </label>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <input
                              type="url"
                              value={draft.meetingLink}
                              onChange={(e) => updateDraft(a.id, { meetingLink: e.target.value })}
                              placeholder="https://meet.google.com/..."
                              style={{
                                width: '100%',
                                padding: '8px 10px',
                                borderRadius: '8px',
                                border: '1px solid var(--portal-border, #CBD5E1)',
                                fontSize: '0.8rem',
                                boxSizing: 'border-box',
                              }}
                            />
                            <button
                              type="button"
                              title="Copy Meet Link"
                              onClick={() => {
                                if (draft.meetingLink) {
                                  navigator.clipboard?.writeText(draft.meetingLink);
                                  onFlash('Meeting link copied!');
                                }
                              }}
                              style={{
                                padding: '0 10px',
                                borderRadius: '8px',
                                border: '1px solid var(--portal-border, #CBD5E1)',
                                background: '#FFFFFF',
                                cursor: 'pointer',
                              }}
                            >
                              <Copy size={13} />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Call Summary & Multiple Notes */}
                      <MultiNotesBox
                        title="Call Summary & Discussion Notes"
                        notes={a.meta.notesList || []}
                        busy={savingId === a.id}
                        placeholder="Add a clear note about the call discussion, client requirements, or next steps..."
                        onAddNote={async (text) => {
                          setSavingId(a.id);
                          const nextEntry: NoteEntry = {
                            id: `note-${Date.now()}`,
                            text,
                            by: 'Team',
                            at: new Date().toISOString(),
                          };
                          const nextList = [nextEntry, ...(a.meta.notesList || [])];
                          await fetchJsonSafe('/api/appointment', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              appointmentId: a.id,
                              crmMeta: {
                                notes: text,
                                notesList: nextList,
                                historyEntry: `Added note: "${text.slice(0, 40)}"`,
                              },
                            }),
                          });
                          updateDraft(a.id, { notes: text });
                          await onRefresh();
                          setSavingId(null);
                          onFlash('Note added to meeting!');
                        }}
                        onDeleteNote={async (noteId) => {
                          setSavingId(a.id);
                          const nextList = (a.meta.notesList || []).filter((n: NoteEntry) => n.id !== noteId);
                          const latestText = nextList[0]?.text || '';
                          await fetchJsonSafe('/api/appointment', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              appointmentId: a.id,
                              crmMeta: {
                                notes: latestText,
                                notesList: nextList,
                                historyEntry: 'Removed a call note',
                              },
                            }),
                          });
                          updateDraft(a.id, { notes: latestText });
                          await onRefresh();
                          setSavingId(null);
                          onFlash('Note removed from meeting.');
                        }}
                      />

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <span style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>
                          {a.meta.lastUpdatedAt
                            ? `Last updated ${new Date(a.meta.lastUpdatedAt).toLocaleString('en-IN')} by ${a.meta.lastUpdatedBy || 'Admin'}`
                            : `Booked on ${new Date(a.createdAt).toLocaleString('en-IN')}`}
                        </span>

                        <button
                          type="button"
                          disabled={savingId === a.id}
                          onClick={() => saveFullCrm(a)}
                          style={{
                            padding: '9px 18px',
                            borderRadius: '9px',
                            border: 'none',
                            background: '#0B5D6B',
                            color: '#FFFFFF',
                            fontWeight: 800,
                            fontSize: '0.82rem',
                            cursor: 'pointer',
                          }}
                        >
                          {savingId === a.id ? 'Saving...' : 'Save CRM & Assignment'}
                        </button>
                      </div>

                      {/* Activity / Audit Trail */}
                      {Array.isArray(a.meta.history) && a.meta.history.length > 0 && (
                        <div
                          style={{
                            background: 'var(--portal-bg, #F8FAFC)',
                            border: '1px solid var(--portal-border, #E2ECEF)',
                            borderRadius: '10px',
                            padding: '10px 12px',
                          }}
                        >
                          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '6px', textTransform: 'uppercase' }}>
                            Lead Activity &amp; Audit History
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '140px', overflowY: 'auto' }}>
                            {a.meta.history.map((h: any, idx: number) => (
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

      <InPanelMeetingModal
        isOpen={Boolean(activeMeeting)}
        onClose={() => setActiveMeeting(null)}
        title={activeMeeting?.title || 'SapCod Live Meeting'}
        meetingLink={activeMeeting?.link || ''}
        participantName="SapCod Admin"
      />
    </div>
  );
}
