'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FolderPlus,
  IndianRupee,
  Mail,
  MessageCircle,
  Phone,
  Printer,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import { cleanReadableNote, NoteEntry, parseNoteLog } from '@/lib/note-utils';
import MultiNotesBox from '@/components/portal/MultiNotesBox';

interface QuoteCrmMeta {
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

function parseQuoteCrmMeta(proposalNotes?: string | null): QuoteCrmMeta {
  if (!proposalNotes) return { history: [], notesList: [] };
  try {
    let parsed: unknown = JSON.parse(proposalNotes);
    for (let depth = 0; depth < 3; depth++) {
      if (typeof parsed === 'string') {
        parsed = JSON.parse(parsed);
      } else {
        break;
      }
    }
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      const lastUpdatedAt = typeof obj.lastUpdatedAt === 'string' ? obj.lastUpdatedAt : undefined;
      const lastUpdatedBy = typeof obj.lastUpdatedBy === 'string' ? obj.lastUpdatedBy : undefined;
      const notesList = parseNoteLog(obj.notesList, obj.notes, lastUpdatedBy, lastUpdatedAt);
      const latestText = notesList[0]?.text || cleanReadableNote(obj.notes);
      return {
        assignedToId: typeof obj.assignedToId === 'string' ? obj.assignedToId : '',
        assignedToName: typeof obj.assignedToName === 'string' ? obj.assignedToName : '',
        dealValue: typeof obj.dealValue === 'number' ? obj.dealValue : Number(obj.dealValue) || 0,
        followUpDate: typeof obj.followUpDate === 'string' ? obj.followUpDate : '',
        notes: latestText,
        notesList,
        lastUpdatedAt,
        lastUpdatedBy,
        history: Array.isArray(obj.history) ? (obj.history as Array<{ at: string; by: string; action: string }>) : [],
      };
    }
  } catch {
    const clean = cleanReadableNote(proposalNotes);
    return {
      notes: clean,
      notesList: clean ? [{ id: 'note-legacy-0', text: clean, by: 'System', at: new Date().toISOString() }] : [],
      history: [],
    };
  }
  return { history: [], notesList: [] };
}

interface QuoteItem {
  id: string;
  quoteRef: string;
  fullName: string;
  email: string;
  phone: string;
  companyName?: string;
  serviceCategory: string;
  budgetRange: string;
  currency: string;
  status: string;
  proposalUrl?: string | null;
  proposalNotes?: string | null;
  clientProposalSummary?: string | null;
  clientUserId?: string | null;
  project?: { id: string; projectCode: string; title: string } | null;
  createdAt: string;
}

interface ProjectItem {
  id: string;
  projectCode: string;
  title: string;
  serviceCategory: string;
  status: string;
  progressPct: number;
  sprintLabel?: string | null;
  clientUpdateNote?: string | null;
  clientUser?: { id: string; fullName: string; email: string };
}

interface InvoiceItem {
  id: string;
  invoiceRef: string;
  description: string;
  amount: number;
  currency: string;
  status: string;
  paymentRail?: string | null;
  transactionRef?: string | null;
  paidAt?: string | null;
  createdAt: string;
  clientUser?: { id: string; fullName: string; email: string };
  project?: { title: string; projectCode: string } | null;
}

export function openPrintableInvoice(inv: InvoiceItem) {
  const symbol = inv.currency === 'USD' ? '$' : inv.currency === 'EUR' ? '€' : inv.currency === 'GBP' ? '£' : '₹';
  const win = window.open('', '_blank', 'width=820,height=900');
  if (!win) return;
  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Invoice ${inv.invoiceRef} — SapCod Innovation Lab</title>
        <style>
          body { font-family: Inter, system-ui, sans-serif; padding: 40px; color: #0F172A; background: #FFFFFF; }
          .top { display: flex; justify-content: space-between; align-items: start; border-bottom: 2px solid #0B5D6B; padding-bottom: 20px; margin-bottom: 28px; }
          .brand { font-size: 22px; font-weight: 800; color: #0B5D6B; }
          .pill { display: inline-block; padding: 5px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; background: ${inv.status === 'PAID' ? '#ECFDF5' : '#FFF1F2'}; color: ${inv.status === 'PAID' ? '#059669' : '#E11D48'}; }
          table { width: 100%; border-collapse: collapse; margin: 24px 0; }
          th, td { padding: 12px; border-bottom: 1px solid #E2ECEF; text-align: left; }
          th { background: #F4FAFB; color: #0B5D6B; font-size: 12px; text-transform: uppercase; }
          .total { text-align: right; font-size: 22px; font-weight: 800; color: #0B5D6B; margin-top: 20px; }
          @media print { button { display: none; } }
        </style>
      </head>
      <body>
        <div class="top">
          <div style="display:flex;align-items:center;gap:12px;">
            <img src="${window.location.origin}/assets/sapcod_logo.png" alt="SapCod Innovation Lab" style="height:44px;width:auto;object-fit:contain;" />
            <div>
              <div class="brand">SapCod Innovation Lab</div>
              <div style="font-size:13px;color:#475569;margin-top:2px;">New Delhi, India • info@sapcod.com</div>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:20px;font-weight:800;">INVOICE #${inv.invoiceRef}</div>
            <div style="font-size:12px;color:#475569;margin:4px 0;">Date: ${new Date(inv.createdAt).toLocaleDateString()}</div>
            <span class="pill">${inv.status}</span>
          </div>
        </div>
        <div style="margin-bottom:20px;">
          <div style="font-size:12px;color:#475569;font-weight:700;">BILLED TO</div>
          <div style="font-size:16px;font-weight:700;">${inv.clientUser?.fullName || 'Valued Client'}</div>
          <div style="font-size:13px;color:#475569;">${inv.clientUser?.email || ''}</div>
        </div>
        <table>
          <thead>
            <tr><th>Description</th><th>Project</th><th>Payment Ref</th><th style="text-align:right;">Amount</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>${inv.description}</td>
              <td>${inv.project?.title || 'Engineering Services'}</td>
              <td>${inv.transactionRef || inv.paymentRail || '—'}</td>
              <td style="text-align:right;font-weight:700;">${symbol}${Number(inv.amount).toLocaleString('en-IN')} ${inv.currency}</td>
            </tr>
          </tbody>
        </table>
        <div class="total">Total: ${symbol}${Number(inv.amount).toLocaleString('en-IN')} (${inv.currency})</div>
        <button onclick="window.print()" style="margin-top:24px;padding:10px 20px;background:#0B5D6B;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">Print / Save as PDF</button>
      </body>
    </html>
  `);
  win.document.close();
}

export default function AdminCrmWorkspace({
  initialSection = 'crm',
  onRefreshParent,
}: {
  initialSection?: 'crm' | 'work' | 'payments';
  onRefreshParent?: () => void;
}) {
  const [section, setSection] = useState<'crm' | 'work' | 'payments'>(initialSection);
  const [quotes, setQuotes] = useState<QuoteItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [staffList, setStaffList] = useState<Array<{ id: string; fullName: string; role?: string; department?: string }>>([]);
  const [notice, setNotice] = useState('');

  // Advanced CRM & Lead Tracking state
  const [leadSearch, setLeadSearch] = useState('');
  const [leadStatusFilter, setLeadStatusFilter] = useState('ALL');
  const [leadAssigneeFilter, setLeadAssigneeFilter] = useState('ALL');
  const [expandedQuoteId, setExpandedQuoteId] = useState<string | null>(null);
  const [savingQuoteId, setSavingQuoteId] = useState<string | null>(null);
  const [quoteDrafts, setQuoteDrafts] = useState<
    Record<
      string,
      {
        status: string;
        assignedToId: string;
        dealValue: string;
        followUpDate: string;
        proposalUrl: string;
        clientProposalSummary: string;
        notes: string;
      }
    >
  >({});

  // Quick work sync edit state
  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [projProgress, setProjProgress] = useState(0);
  const [projStatus, setProjStatus] = useState('IN_PROGRESS');
  const [projNote, setProjNote] = useState('');

  // Quick assign task form
  const [taskForm, setTaskForm] = useState({ projectId: '', assignedStaffId: '', title: '', priority: 'MEDIUM' });

  // Quick new invoice form
  const [invForm, setInvForm] = useState({ clientUserId: '', projectId: '', description: '', amount: '', currency: 'INR' });

  const loadAll = async () => {
    const [qRes, pRes, iRes, uRes] = await Promise.all([
      fetchJsonSafe<{ quotations?: QuoteItem[] }>('/api/quote'),
      fetchJsonSafe<{ projects?: ProjectItem[] }>('/api/portal/projects'),
      fetchJsonSafe<{ invoices?: InvoiceItem[] }>('/api/portal/invoices'),
      fetchJsonSafe<{ users?: Array<{ id: string; fullName: string; role: string; department?: string }> }>('/api/portal/users'),
    ]);
    if (qRes.ok && qRes.data?.quotations) setQuotes(qRes.data.quotations);
    if (pRes.ok && pRes.data?.projects) setProjects(pRes.data.projects);
    if (iRes.ok && iRes.data?.invoices) setInvoices(iRes.data.invoices);
    if (uRes.ok && uRes.data?.users) {
      setStaffList(uRes.data.users.filter((u) => u.role === 'STAFF' || u.role === 'MANAGER' || u.role === 'SUPER_ADMIN'));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const updateQuoteStage = async (quoteId: string, status: string) => {
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/quote', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quoteId,
        status,
        crmMeta: { historyEntry: `Stage updated to ${status}` },
      }),
    });
    if (res.ok && res.data?.success) {
      flash(`Quote updated to ${status}`);
      await loadAll();
      onRefreshParent?.();
    } else {
      flash(res.data?.error || res.error || 'Could not update quote stage.');
    }
  };

  const enrichedQuotes = useMemo(
    () => quotes.map((q) => ({ ...q, meta: parseQuoteCrmMeta(q.proposalNotes) })),
    [quotes]
  );

  const crmMetrics = useMemo(() => {
    let unassigned = 0;
    let activePipeline = 0;
    let pipelineValue = 0;
    let wonCount = 0;
    let wonValue = 0;
    for (const q of enrichedQuotes) {
      if (!q.meta.assignedToId) unassigned++;
      const val = Number(q.meta.dealValue || 0);
      if (q.status === 'APPROVED') {
        wonCount++;
        wonValue += val;
      } else if (q.status !== 'REJECTED') {
        activePipeline++;
        pipelineValue += val;
      }
    }
    return { unassigned, activePipeline, pipelineValue, wonCount, wonValue };
  }, [enrichedQuotes]);

  const filteredQuotes = useMemo(() => {
    const qStr = leadSearch.trim().toLowerCase();
    return enrichedQuotes.filter((q) => {
      if (leadStatusFilter !== 'ALL' && q.status !== leadStatusFilter) return false;
      if (leadAssigneeFilter === 'UNASSIGNED' && q.meta.assignedToId) return false;
      if (
        leadAssigneeFilter !== 'ALL' &&
        leadAssigneeFilter !== 'UNASSIGNED' &&
        q.meta.assignedToId !== leadAssigneeFilter
      ) {
        return false;
      }
      if (!qStr) return true;
      return (
        String(q.quoteRef || '').toLowerCase().includes(qStr) ||
        String(q.fullName || '').toLowerCase().includes(qStr) ||
        String(q.email || '').toLowerCase().includes(qStr) ||
        String(q.phone || '').toLowerCase().includes(qStr) ||
        String(q.companyName || '').toLowerCase().includes(qStr) ||
        String(q.serviceCategory || '').toLowerCase().includes(qStr) ||
        String(q.meta.assignedToName || '').toLowerCase().includes(qStr)
      );
    });
  }, [enrichedQuotes, leadSearch, leadStatusFilter, leadAssigneeFilter]);

  const toggleQuoteEditor = (q: QuoteItem & { meta: QuoteCrmMeta }) => {
    if (expandedQuoteId === q.id) {
      setExpandedQuoteId(null);
      return;
    }
    setQuoteDrafts((prev) => ({
      ...prev,
      [q.id]: {
        status: q.status || 'SUBMITTED',
        assignedToId: q.meta.assignedToId || '',
        dealValue: q.meta.dealValue ? String(q.meta.dealValue) : '',
        followUpDate: q.meta.followUpDate || '',
        proposalUrl: q.proposalUrl || '',
        clientProposalSummary: q.clientProposalSummary || '',
        notes: q.meta.notes || '',
      },
    }));
    setExpandedQuoteId(q.id);
  };

  const updateQuoteDraft = (id: string, patch: Partial<(typeof quoteDrafts)[string]>) => {
    setQuoteDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), ...patch } as any,
    }));
  };

  const saveQuoteCrm = async (q: QuoteItem & { meta: QuoteCrmMeta }) => {
    const d = quoteDrafts[q.id];
    if (!d) return;
    setSavingQuoteId(q.id);
    const assignee = staffList.find((s) => s.id === d.assignedToId);
    const changes: string[] = [];
    if (d.status !== q.status) changes.push(`Stage → ${d.status}`);
    if ((d.assignedToId || '') !== (q.meta.assignedToId || '')) {
      changes.push(assignee ? `Assigned to ${assignee.fullName}` : 'Unassigned');
    }
    if (Number(d.dealValue || 0) !== Number(q.meta.dealValue || 0)) {
      changes.push(`Deal Value → ₹${Number(d.dealValue || 0).toLocaleString('en-IN')}`);
    }
    if ((d.followUpDate || '') !== (q.meta.followUpDate || '')) {
      changes.push(d.followUpDate ? `Follow-up → ${d.followUpDate}` : 'Cleared follow-up');
    }
    if ((d.notes || '').trim() !== (q.meta.notes || '').trim()) {
      changes.push('Updated lead notes');
    }
    try {
      const res = await fetchJsonSafe<{ success?: boolean }>('/api/quote', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteId: q.id,
          status: d.status,
          proposalUrl: d.proposalUrl.trim(),
          clientProposalSummary: d.clientProposalSummary.trim(),
          crmMeta: {
            assignedToId: d.assignedToId || '',
            assignedToName: assignee ? assignee.fullName : '',
            dealValue: Number(d.dealValue || 0),
            followUpDate: d.followUpDate || '',
            notes: d.notes.trim(),
            notesList: q.meta.notesList || [],
            historyEntry: changes.length > 0 ? changes.join(' • ') : 'CRM lead updated',
          },
        }),
      });
      if (res.ok && res.data?.success) {
        flash(`Saved CRM & assignment for #${q.quoteRef}`);
        await loadAll();
        onRefreshParent?.();
      } else {
        flash('Could not save CRM lead update.');
      }
    } finally {
      setSavingQuoteId(null);
    }
  };

  const convertQuoteToProject = async (q: QuoteItem) => {
    if (!q.clientUserId) {
      flash('This quote does not have a linked client account.');
      return;
    }
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/portal/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: `${q.serviceCategory} — ${q.companyName || q.fullName}`,
        serviceCategory: q.serviceCategory,
        clientUserId: q.clientUserId,
        quotationId: q.id,
        currency: q.currency || 'INR',
        description: `Project initiated from Quote #${q.quoteRef}`,
      }),
    });
    if (res.ok && res.data?.success) {
      await updateQuoteStage(q.id, 'APPROVED');
      flash(`Project created from #${q.quoteRef} and synced to Client Dashboard!`);
      setSection('work');
    } else {
      flash(res.data?.error || 'Could not create project.');
    }
  };

  const saveProjectSync = async (projectId: string) => {
    const res = await fetchJsonSafe<{ success?: boolean }>('/api/portal/projects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        progressPct: Number(projProgress),
        status: projStatus,
        clientUpdateNote: projNote,
      }),
    });
    if (res.ok && res.data?.success) {
      setEditingProjId(null);
      flash('Project progress synced directly to Client Dashboard!');
      loadAll();
    }
  };

  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.projectId || !taskForm.title.trim()) return;
    const res = await fetchJsonSafe<{ success?: boolean }>('/api/portal/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...taskForm,
        description: `Assigned via Admin Work Distribution`,
      }),
    });
    if (res.ok && res.data?.success) {
      setTaskForm({ projectId: '', assignedStaffId: '', title: '', priority: 'MEDIUM' });
      flash('Work task assigned to team member!');
    }
  };

  const approvePayment = async (inv: InvoiceItem) => {
    const res = await fetchJsonSafe<{ success?: boolean }>('/api/portal/invoices', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invoiceId: inv.id, status: 'PAID' }),
    });
    if (res.ok && res.data?.success) {
      flash(`Payment approved for #${inv.invoiceRef} & receipt emailed to client + sapcod.com@gmail.com!`);
      loadAll();
    }
  };

  const handleIssueInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invForm.clientUserId || !invForm.description.trim() || !invForm.amount) return;
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/portal/invoices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...invForm,
        amount: Number(invForm.amount),
      }),
    });
    if (res.ok && res.data?.success) {
      setInvForm({ clientUserId: '', projectId: '', description: '', amount: '', currency: 'INR' });
      flash('Invoice generated & emailed to Client + sapcod.com@gmail.com!');
      loadAll();
    } else {
      flash(res.data?.error || 'Could not generate invoice.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Simple Navigation Pills */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setSection('crm')}
          style={{
            padding: '9px 16px',
            borderRadius: '10px',
            border: section === 'crm' ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
            background: section === 'crm' ? '#E6F7FA' : '#FFFFFF',
            color: section === 'crm' ? '#0B5D6B' : '#475569',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
          }}
        >
          <Users size={15} /> CRM &amp; Leads ({quotes.length})
        </button>

        <button
          type="button"
          onClick={() => setSection('work')}
          style={{
            padding: '9px 16px',
            borderRadius: '10px',
            border: section === 'work' ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
            background: section === 'work' ? '#E6F7FA' : '#FFFFFF',
            color: section === 'work' ? '#0B5D6B' : '#475569',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
          }}
        >
          <FolderPlus size={15} /> Work Distribution &amp; Client Sync ({projects.length})
        </button>

        <button
          type="button"
          onClick={() => setSection('payments')}
          style={{
            padding: '9px 16px',
            borderRadius: '10px',
            border: section === 'payments' ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
            background: section === 'payments' ? '#E6F7FA' : '#FFFFFF',
            color: section === 'payments' ? '#0B5D6B' : '#475569',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
          }}
        >
          <FileText size={15} /> Payment History &amp; Invoices ({invoices.length})
        </button>
      </div>

      {notice && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            background: '#ECFDF5',
            color: '#059669',
            fontWeight: 700,
            fontSize: '0.85rem',
          }}
        >
          {notice}
        </div>
      )}

      {/* 1. ADVANCED CRM & LEAD PIPELINE */}
      {section === 'crm' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Pipeline Summary Strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
            <div className="portal-card" style={{ padding: '16px 18px', borderRadius: '14px', borderTop: `3px solid ${crmMetrics.unassigned > 0 ? '#D97706' : '#059669'}` }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--portal-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Unassigned Leads
              </div>
              <div style={{ fontSize: '1.55rem', fontWeight: 900, color: crmMetrics.unassigned > 0 ? '#D97706' : '#059669', marginTop: '4px' }}>
                {crmMetrics.unassigned}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)', marginTop: '2px' }}>Needs team owner</div>
            </div>
            <div className="portal-card" style={{ padding: '16px 18px', borderRadius: '14px', borderTop: '3px solid #1D4ED8' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--portal-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Active Pipeline
              </div>
              <div style={{ fontSize: '1.55rem', fontWeight: 900, color: '#1D4ED8', marginTop: '4px' }}>
                {crmMetrics.activePipeline}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)', marginTop: '2px' }}>In review / proposal</div>
            </div>
            <div className="portal-card" style={{ padding: '16px 18px', borderRadius: '14px', borderTop: '3px solid #0B5D6B' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--portal-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Open Deal Value
              </div>
              <div style={{ fontSize: '1.55rem', fontWeight: 900, color: '#0B5D6B', marginTop: '4px' }}>
                ₹{crmMetrics.pipelineValue.toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)', marginTop: '2px' }}>Estimated quotes</div>
            </div>
            <div className="portal-card" style={{ padding: '16px 18px', borderRadius: '14px', borderTop: '3px solid #059669' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--portal-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Converted / Won
              </div>
              <div style={{ fontSize: '1.55rem', fontWeight: 900, color: '#059669', marginTop: '4px' }}>
                {crmMetrics.wonCount} <span style={{ fontSize: '0.95rem', fontWeight: 700 }}>(₹{crmMetrics.wonValue.toLocaleString('en-IN')})</span>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)', marginTop: '2px' }}>Approved projects</div>
            </div>
          </div>

          <div className="portal-card" style={{ padding: '20px', borderRadius: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
                  Client Inquiries &amp; CRM Lead Tracker
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>
                  Assign quote leads to staff, track follow-ups, log deal values, and convert leads into live client projects.
                </p>
              </div>
              <span style={{ padding: '4px 11px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.74rem', fontWeight: 800 }}>
                Showing {filteredQuotes.length} of {quotes.length}
              </span>
            </div>

            {/* Quick Pipeline Stage Pills */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
              {[
                { key: 'ALL', label: 'All Leads' },
                { key: 'SUBMITTED', label: 'New' },
                { key: 'AI_ANALYZED', label: 'AI Analyzed' },
                { key: 'QUALIFIED', label: 'Qualified' },
                { key: 'PROPOSAL_SENT', label: 'Proposal Sent' },
                { key: 'APPROVED', label: 'Converted' },
              ].map((st) => {
                const count = st.key === 'ALL' ? quotes.length : quotes.filter((q) => q.status === st.key).length;
                const active = leadStatusFilter === st.key;
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setLeadStatusFilter(st.key)}
                    style={{
                      padding: '5px 11px',
                      borderRadius: '999px',
                      border: active ? 'none' : '1px solid var(--portal-border, #CBD5E1)',
                      background: active ? '#0B5D6B' : 'transparent',
                      color: active ? '#FFFFFF' : 'var(--portal-text-muted)',
                      fontSize: '0.73rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    {st.label}
                    <span style={{ opacity: active ? 0.9 : 0.7 }}>({count})</span>
                  </button>
                );
              })}
            </div>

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
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                <input
                  type="text"
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  placeholder="Search ref, name, email, phone..."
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
                value={leadStatusFilter}
                onChange={(e) => setLeadStatusFilter(e.target.value)}
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--portal-border, #CBD5E1)', fontSize: '0.8rem', fontWeight: 600 }}
              >
                <option value="ALL">All Lead Stages</option>
                <option value="SUBMITTED">New Inquiry</option>
                <option value="AI_ANALYZED">AI Analyzed</option>
                <option value="QUALIFIED">In Review / Qualified</option>
                <option value="PROPOSAL_SENT">Proposal Sent</option>
                <option value="APPROVED">Converted / Approved</option>
                <option value="REJECTED">Closed / Lost</option>
                <option value="ARCHIVED">Archived</option>
              </select>

              <select
                value={leadAssigneeFilter}
                onChange={(e) => setLeadAssigneeFilter(e.target.value)}
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--portal-border, #CBD5E1)', fontSize: '0.8rem', fontWeight: 600 }}
              >
                <option value="ALL">All Team Members</option>
                <option value="UNASSIGNED">Unassigned Only</option>
                {staffList.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} {m.role ? `(${m.role})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {filteredQuotes.length === 0 ? (
              <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.9rem' }}>No quote inquiries match your filter.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {filteredQuotes.map((q) => {
                  const isExpanded = expandedQuoteId === q.id;
                  const draft = quoteDrafts[q.id];
                  const waPhone = String(q.phone || '').replace(/\D/g, '');
                  const statusColor =
                    q.status === 'APPROVED'
                      ? { bg: '#ECFDF5', text: '#047857' }
                      : q.status === 'PROPOSAL_SENT'
                        ? { bg: '#F5F3FF', text: '#6D28D9' }
                        : q.status === 'QUALIFIED' || q.status === 'AI_ANALYZED'
                          ? { bg: '#EFF6FF', text: '#1D4ED8' }
                          : q.status === 'REJECTED' || q.status === 'ARCHIVED'
                            ? { bg: '#FFF1F2', text: '#BE123C' }
                            : { bg: '#E6F7FA', text: '#0B5D6B' };

                  return (
                    <div
                      key={q.id}
                      style={{
                        padding: '16px 18px',
                        borderRadius: '14px',
                        border: isExpanded ? '1.5px solid #0B5D6B' : '1px solid var(--portal-border, #E2ECEF)',
                        borderLeft: `4px solid ${statusColor.text}`,
                        background: isExpanded ? 'rgba(11,93,107,0.02)' : 'transparent',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'grid', gap: '5px', flex: '1 1 360px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 800, color: '#0B5D6B', fontSize: '0.86rem' }}>#{q.quoteRef}</span>
                            <strong style={{ fontSize: '0.96rem' }}>{q.fullName}</strong>
                            {q.companyName && <span style={{ color: 'var(--portal-text-muted)', fontSize: '0.8rem' }}>({q.companyName})</span>}
                            <span style={{ padding: '2px 9px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 800, background: statusColor.bg, color: statusColor.text }}>
                              {q.status.replace('_', ' ')}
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
                                background: q.meta.assignedToName ? '#F0FDF4' : '#FEF3C7',
                                color: q.meta.assignedToName ? '#166534' : '#92400E',
                              }}
                            >
                              <UserCheck size={11} />
                              {q.meta.assignedToName ? `Owner: ${q.meta.assignedToName}` : 'Unassigned'}
                            </span>
                            {q.project && (
                              <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 800, background: '#ECFDF5', color: '#047857' }}>
                                Project #{q.project.projectCode}
                              </span>
                            )}
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>
                            <span><strong style={{ color: 'var(--portal-text)' }}>{q.serviceCategory}</strong> • {q.budgetRange}</span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Mail size={12} /> {q.email}</span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Phone size={12} /> {q.phone}</span>
                            {Number(q.meta.dealValue || 0) > 0 && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', color: '#059669', fontWeight: 800 }}>
                                <IndianRupee size={12} /> {Number(q.meta.dealValue).toLocaleString('en-IN')}
                              </span>
                            )}
                            {q.meta.followUpDate && (
                              <span style={{ color: '#B45309', fontWeight: 700 }}>Follow-up: {q.meta.followUpDate}</span>
                            )}
                          </div>

                          {q.meta.notes && !isExpanded && (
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
                                <span style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#0B5D6B', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                  <FileText size={11} /> Latest Note
                                </span>
                                {(q.meta.lastUpdatedBy || q.meta.lastUpdatedAt) && (
                                  <span style={{ fontSize: '0.68rem', color: 'var(--portal-text-muted)' }}>
                                    {q.meta.lastUpdatedBy ? `By ${q.meta.lastUpdatedBy}` : ''}
                                    {q.meta.lastUpdatedAt ? ` • ${new Date(q.meta.lastUpdatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}` : ''}
                                  </span>
                                )}
                              </div>
                              <div style={{ color: 'var(--portal-text-muted)', lineHeight: 1.45 }}>
                                {q.meta.notes.length > 220 ? `${q.meta.notes.slice(0, 220)}...` : q.meta.notes}
                              </div>
                            </div>
                          )}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          {waPhone.length >= 10 && (
                            <a
                              href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                                `Hi ${q.fullName}, regarding your SapCod project quote #${q.quoteRef} for ${q.serviceCategory}.`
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

                          <select
                            value={q.status}
                            onChange={(e) => updateQuoteStage(q.id, e.target.value)}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '8px',
                              border: '1px solid var(--portal-border, #CBD5E1)',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                            }}
                          >
                            <option value="SUBMITTED">New Inquiry</option>
                            <option value="AI_ANALYZED">AI Analyzed</option>
                            <option value="QUALIFIED">In Review / Qualified</option>
                            <option value="PROPOSAL_SENT">Proposal Sent</option>
                            <option value="APPROVED">Converted / Approved</option>
                            <option value="REJECTED">Closed / Lost</option>
                            <option value="ARCHIVED">Archived</option>
                          </select>

                          {q.status !== 'APPROVED' && q.clientUserId && (
                            <button
                              type="button"
                              onClick={() => convertQuoteToProject(q)}
                              style={{
                                padding: '6px 12px',
                                borderRadius: '8px',
                                border: 'none',
                                background: '#059669',
                                color: '#FFFFFF',
                                fontWeight: 700,
                                fontSize: '0.74rem',
                                cursor: 'pointer',
                              }}
                            >
                              Start Project →
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => toggleQuoteEditor(q)}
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

                      {isExpanded && draft && (
                        <div
                          style={{
                            marginTop: '14px',
                            paddingTop: '14px',
                            borderTop: '1px dashed var(--portal-border, #CBD5E1)',
                            display: 'grid',
                            gap: '12px',
                          }}
                        >
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                                ASSIGN TO TEAM MEMBER
                              </label>
                              <select
                                value={draft.assignedToId}
                                onChange={(e) => updateQuoteDraft(q.id, { assignedToId: e.target.value })}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--portal-border, #CBD5E1)', fontSize: '0.82rem', fontWeight: 600 }}
                              >
                                <option value="">-- Unassigned --</option>
                                {staffList.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.fullName} {m.role ? `(${m.role})` : ''}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                                LEAD STAGE / OUTCOME
                              </label>
                              <select
                                value={draft.status}
                                onChange={(e) => updateQuoteDraft(q.id, { status: e.target.value })}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--portal-border, #CBD5E1)', fontSize: '0.82rem', fontWeight: 600 }}
                              >
                                <option value="SUBMITTED">New Inquiry</option>
                                <option value="AI_ANALYZED">AI Analyzed</option>
                                <option value="QUALIFIED">In Review / Qualified</option>
                                <option value="PROPOSAL_SENT">Proposal Sent</option>
                                <option value="APPROVED">Converted / Approved</option>
                                <option value="REJECTED">Closed / Lost</option>
                                <option value="ARCHIVED">Archived</option>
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
                                onChange={(e) => updateQuoteDraft(q.id, { dealValue: e.target.value })}
                                placeholder="e.g. 250000"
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
                                onChange={(e) => updateQuoteDraft(q.id, { followUpDate: e.target.value })}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--portal-border, #CBD5E1)', fontSize: '0.82rem', boxSizing: 'border-box' }}
                              />
                            </div>

                            <div>
                              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '4px' }}>
                                PROPOSAL DOCUMENT URL
                              </label>
                              <input
                                type="url"
                                value={draft.proposalUrl}
                                onChange={(e) => updateQuoteDraft(q.id, { proposalUrl: e.target.value })}
                                placeholder="https://..."
                                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--portal-border, #CBD5E1)', fontSize: '0.82rem', boxSizing: 'border-box' }}
                              />
                            </div>
                          </div>

                          <MultiNotesBox
                            title="Lead Discussion Notes"
                            notes={q.meta.notesList || []}
                            busy={savingQuoteId === q.id}
                            placeholder="Add a clear note (client requirement, call summary, next step)..."
                            onAddNote={async (text) => {
                              setSavingQuoteId(q.id);
                              const nextEntry: NoteEntry = {
                                id: `note-${Date.now()}`,
                                text,
                                by: 'Team',
                                at: new Date().toISOString(),
                              };
                              const nextList = [nextEntry, ...(q.meta.notesList || [])];
                              await fetchJsonSafe('/api/quote', {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  quoteId: q.id,
                                  crmMeta: {
                                    notes: text,
                                    notesList: nextList,
                                    historyEntry: `Added note: "${text.slice(0, 40)}"`,
                                  },
                                }),
                              });
                              updateQuoteDraft(q.id, { notes: text });
                              await loadAll();
                              setSavingQuoteId(null);
                              flash(`Note added to #${q.quoteRef}`);
                            }}
                            onDeleteNote={async (noteId) => {
                              setSavingQuoteId(q.id);
                              const nextList = (q.meta.notesList || []).filter((n) => n.id !== noteId);
                              const latestText = nextList[0]?.text || '';
                              await fetchJsonSafe('/api/quote', {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  quoteId: q.id,
                                  crmMeta: {
                                    notes: latestText,
                                    notesList: nextList,
                                    historyEntry: 'Removed a lead note',
                                  },
                                }),
                              });
                              updateQuoteDraft(q.id, { notes: latestText });
                              await loadAll();
                              setSavingQuoteId(null);
                              flash(`Note removed from #${q.quoteRef}`);
                            }}
                          />

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                            <span style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>
                              {q.meta.lastUpdatedAt
                                ? `Last updated ${new Date(q.meta.lastUpdatedAt).toLocaleString('en-IN')} by ${q.meta.lastUpdatedBy || 'Admin'}`
                                : `Submitted on ${new Date(q.createdAt).toLocaleString('en-IN')}`}
                            </span>
                            <button
                              type="button"
                              disabled={savingQuoteId === q.id}
                              onClick={() => saveQuoteCrm(q)}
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
                              {savingQuoteId === q.id ? 'Saving...' : 'Save CRM & Assignment'}
                            </button>
                          </div>

                          {Array.isArray(q.meta.history) && q.meta.history.length > 0 && (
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
                                {q.meta.history.map((h: any, idx: number) => (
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
      )}

      {/* 2. WORK DISTRIBUTION & LIVE CLIENT SYNC */}
      {section === 'work' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Quick Assign Work Form */}
          <form
            onSubmit={handleAssignTask}
            className="portal-card"
            style={{
              padding: '18px',
              borderRadius: '14px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '10px',
              alignItems: 'end',
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>
                Select Project
              </label>
              <select
                value={taskForm.projectId}
                onChange={(e) => setTaskForm({ ...taskForm, projectId: e.target.value })}
                required
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
              >
                <option value="">Choose project...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>
                Assign Team Member
              </label>
              <select
                value={taskForm.assignedStaffId}
                onChange={(e) => setTaskForm({ ...taskForm, assignedStaffId: e.target.value })}
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
              >
                <option value="">Auto-assign / Unassigned</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.department || 'Team'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>
                Task Name
              </label>
              <input
                type="text"
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                placeholder="e.g. Build Payment API"
                required
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
              />
            </div>
            <button
              type="submit"
              style={{
                padding: '10px 14px',
                borderRadius: '8px',
                border: 'none',
                background: '#0B5D6B',
                color: '#FFFFFF',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              + Assign Work
            </button>
          </form>

          {/* Live Project Progress Sync Cards */}
          <div className="portal-card" style={{ padding: '20px', borderRadius: '14px' }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.05rem', fontWeight: 800 }}>
              Active Projects (Updates Sync Live to Client Dashboard)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {projects.map((p) => {
                const isEd = editingProjId === p.id;
                return (
                  <div
                    key={p.id}
                    style={{
                      padding: '14px 16px',
                      borderRadius: '12px',
                      border: '1px solid #E2ECEF',
                      background: '#FFFFFF',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <strong style={{ color: '#0F172A' }}>{p.title}</strong>
                        <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                          Client: {p.clientUser?.fullName || 'Unassigned'} • Progress: <strong>{p.progressPct}%</strong> • Status: {p.status}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProjId(isEd ? null : p.id);
                          setProjProgress(p.progressPct || 0);
                          setProjStatus(p.status || 'IN_PROGRESS');
                          setProjNote(p.clientUpdateNote || '');
                        }}
                        style={{
                          padding: '7px 12px',
                          borderRadius: '8px',
                          border: '1px solid #45C4D6',
                          background: '#E6F7FA',
                          color: '#0B5D6B',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        {isEd ? 'Close' : 'Update Progress for Client'}
                      </button>
                    </div>

                    {isEd && (
                      <div
                        style={{
                          marginTop: '12px',
                          paddingTop: '12px',
                          borderTop: '1px solid #E2ECEF',
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                          gap: '10px',
                          alignItems: 'end',
                        }}
                      >
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '4px' }}>
                            Progress ({projProgress}%)
                          </label>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={projProgress}
                            onChange={(e) => setProjProgress(Number(e.target.value))}
                            style={{ width: '100%' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '4px' }}>
                            Project Status
                          </label>
                          <select
                            value={projStatus}
                            onChange={(e) => setProjStatus(e.target.value)}
                            style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                          >
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="TESTING">Testing / QA</option>
                            <option value="COMPLETED">Completed</option>
                          </select>
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '4px' }}>
                            Live Update Note for Client
                          </label>
                          <input
                            type="text"
                            value={projNote}
                            onChange={(e) => setProjNote(e.target.value)}
                            placeholder="e.g. API integration done, testing live..."
                            style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => saveProjectSync(p.id)}
                          style={{
                            padding: '9px 14px',
                            borderRadius: '8px',
                            border: 'none',
                            background: '#059669',
                            color: '#FFFFFF',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Sync to Client
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 3. PAYMENT HISTORY, APPROVAL & INVOICE GENERATION */}
      {section === 'payments' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <form
            onSubmit={handleIssueInvoice}
            className="portal-card"
            style={{
              padding: '18px',
              borderRadius: '14px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '10px',
              alignItems: 'end',
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>
                Select Project / Client
              </label>
              <select
                value={invForm.projectId}
                onChange={(e) => {
                  const p = projects.find((x) => x.id === e.target.value);
                  setInvForm({
                    ...invForm,
                    projectId: e.target.value,
                    clientUserId: p?.clientUser?.id || invForm.clientUserId,
                  });
                }}
                required
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
              >
                <option value="">Choose project...</option>
                {projects
                  .filter((p) => p.clientUser?.id)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.clientUser?.fullName} — {p.title}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>
                Invoice Description
              </label>
              <input
                type="text"
                value={invForm.description}
                onChange={(e) => setInvForm({ ...invForm, description: e.target.value })}
                placeholder="e.g. Milestone 1 Payment"
                required
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>
                Amount (INR)
              </label>
              <input
                type="number"
                value={invForm.amount}
                onChange={(e) => setInvForm({ ...invForm, amount: e.target.value })}
                placeholder="50000"
                required
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
              />
            </div>
            <button
              type="submit"
              style={{
                padding: '10px 14px',
                borderRadius: '8px',
                border: 'none',
                background: '#0B5D6B',
                color: '#FFFFFF',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              + Generate &amp; Email Invoice
            </button>
          </form>

          <div className="portal-card" style={{ padding: '20px', borderRadius: '14px' }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '1.05rem', fontWeight: 800 }}>
              Payment History &amp; Approvals
            </h3>
            {invoices.length === 0 ? (
              <p style={{ color: '#475569', fontSize: '0.9rem' }}>No invoices or payments recorded yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {invoices.map((inv) => {
                  const isPaid = inv.status === 'PAID';
                  return (
                    <div
                      key={inv.id}
                      style={{
                        padding: '14px 16px',
                        borderRadius: '12px',
                        border: '1px solid #E2ECEF',
                        background: '#FFFFFF',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <strong style={{ color: '#0B5D6B' }}>#{inv.invoiceRef}</strong>
                          <strong style={{ color: '#0F172A' }}>{inv.description}</strong>
                          <span
                            style={{
                              padding: '2px 9px',
                              borderRadius: '999px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              background: isPaid ? '#ECFDF5' : '#FFF1F2',
                              color: isPaid ? '#059669' : '#E11D48',
                            }}
                          >
                            {inv.status}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '3px' }}>
                          Client: {inv.clientUser?.fullName || 'Client'} • Amount:{' '}
                          <strong>
                            {inv.currency} {Number(inv.amount).toLocaleString('en-IN')}
                          </strong>
                          {inv.transactionRef ? ` • Ref: ${inv.transactionRef}` : ''}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        {!isPaid && (
                          <button
                            type="button"
                            onClick={() => approvePayment(inv)}
                            style={{
                              padding: '7px 12px',
                              borderRadius: '8px',
                              border: 'none',
                              background: '#059669',
                              color: '#FFFFFF',
                              fontWeight: 700,
                              fontSize: '0.76rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              cursor: 'pointer',
                            }}
                          >
                            <CheckCircle2 size={14} /> Approve Payment
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openPrintableInvoice(inv)}
                          style={{
                            padding: '7px 12px',
                            borderRadius: '8px',
                            border: '1px solid #E2ECEF',
                            background: '#F4FAFB',
                            color: '#0B5D6B',
                            fontWeight: 700,
                            fontSize: '0.76rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            cursor: 'pointer',
                          }}
                        >
                          <Printer size={14} /> Invoice PDF
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
