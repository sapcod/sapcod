'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import ClientAccountPicker, { ClientCandidateOption, PortalClientOption } from './ClientAccountPicker';

type ClientOption = PortalClientOption;

interface MilestoneItem {
  id: string;
  title: string;
  description?: string | null;
  orderIndex: number;
  isCompleted: boolean;
  dueDate?: string | null;
}

interface ProjectRecord {
  id: string;
  projectCode: string;
  title: string;
  description: string;
  serviceCategory: string;
  department: string;
  status: string;
  progressPct: number;
  budget?: number | null;
  currency?: string;
  sprintLabel?: string | null;
  buildStatus?: string | null;
  stagingUrl?: string | null;
  productionUrl?: string | null;
  docsUrl?: string | null;
  clientUpdateNote?: string | null;
  warrantyStatus?: string | null;
  ndaRequired?: boolean;
  ndaSigned?: boolean;
  ndaSignerName?: string | null;
  ndaHash?: string | null;
  targetDeliveryDate?: string | null;
  clientUserId: string;
  clientUser?: { id: string; fullName: string; email: string } | null;
  quotation?: { id: string; quoteRef: string; status: string } | null;
  milestones: MilestoneItem[];
}

interface QuotationRecord {
  id: string;
  quoteRef: string;
  fullName: string;
  companyName?: string | null;
  email: string;
  serviceCategory: string;
  budgetRange?: string | null;
  currency: string;
  status: string;
  proposalUrl?: string | null;
  clientProposalSummary?: string | null;
  projectDetails: string;
  clientUserId?: string | null;
  project?: { id: string; projectCode: string; status: string; progressPct: number } | null;
  createdAt: string;
}

interface ProjectDeliveryManagerProps {
  currentUserRole?: string;
  currentUserDepartment?: string | null;
  onDataChanged?: () => void;
}

const DEPARTMENTS = ['DEVELOPER', 'AI_TRADING', 'OPERATIONS', 'MARKETING', 'SALES', 'ACCOUNTS', 'MANAGEMENT'];
const PROJECT_STATUSES = ['ONBOARDING', 'IN_PROGRESS', 'QA_REVIEW', 'MANAGER_REVIEW', 'DELIVERED', 'MAINTENANCE', 'ON_HOLD'];

export default function ProjectDeliveryManager({
  currentUserRole = 'ADMIN',
  currentUserDepartment,
  onDataChanged,
}: ProjectDeliveryManagerProps) {
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [clientCandidates, setClientCandidates] = useState<ClientCandidateOption[]>([]);
  const [clientsError, setClientsError] = useState<string | null>(null);
  const [refreshingClients, setRefreshingClients] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [deptFilter, setDeptFilter] = useState<string>(
    currentUserRole === 'STAFF' && currentUserDepartment && !['MANAGEMENT', 'SALES', 'ACCOUNTS'].includes(currentUserDepartment)
      ? currentUserDepartment
      : 'ALL'
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Active Project Editor modal
  const [editingProject, setEditingProject] = useState<ProjectRecord | null>(null);
  const [projForm, setProjForm] = useState({
    title: '',
    department: 'DEVELOPER',
    status: 'ONBOARDING',
    progressPct: 0,
    budget: '',
    currency: 'INR',
    sprintLabel: '',
    buildStatus: '',
    stagingUrl: '',
    productionUrl: '',
    docsUrl: '',
    warrantyStatus: '',
    clientUpdateNote: '',
    targetDeliveryDate: '',
    ndaRequired: false,
  });
  const [savingProj, setSavingProj] = useState(false);

  // Milestone add inside editor
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDueDate, setNewMilestoneDueDate] = useState('');
  const [autoRecalcProgress, setAutoRecalcProgress] = useState(true);

  // Create New Project modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    clientUserId: '',
    quotationId: '',
    title: '',
    serviceCategory: 'Full-Stack Web Engineering',
    department: currentUserDepartment || 'DEVELOPER',
    description: '',
    status: 'ONBOARDING',
    progressPct: 0,
    budget: '',
    currency: 'INR',
    sprintLabel: '',
    stagingUrl: '',
    clientUpdateNote: '',
    ndaRequired: false,
  });

  // Proposal Publisher modal (for Quotes without Project or awaiting proposal)
  const [publishingQuote, setPublishingQuote] = useState<QuotationRecord | null>(null);
  const [proposalForm, setProposalForm] = useState({
    status: 'PROPOSAL_SENT',
    proposalUrl: '',
    clientProposalSummary: '',
  });
  const [savingQuote, setSavingQuote] = useState(false);

  const canPublishQuotes =
    currentUserRole === 'SUPER_ADMIN' ||
    currentUserRole === 'MANAGER' ||
    (currentUserRole === 'STAFF' && ['SALES', 'MANAGEMENT'].includes(currentUserDepartment || ''));

  const refreshClients = async () => {
    setRefreshingClients(true);
    try {
      const usersRes = await fetchJsonSafe<{
        success?: boolean;
        users?: ClientOption[];
        candidates?: ClientCandidateOption[];
        error?: string;
      }>('/api/portal/users?role=CLIENT&includeCandidates=true');
      if (usersRes.ok && usersRes.data?.success) {
        setClients((usersRes.data.users || []).filter((u) => !u.role || u.role === 'CLIENT'));
        setClientCandidates(usersRes.data.candidates || []);
        setClientsError(null);
      } else {
        setClientsError(usersRes.error || 'Could not load client accounts.');
      }
    } finally {
      setRefreshingClients(false);
    }
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [projRes, quoteRes, usersRes] = await Promise.all([
        fetchJsonSafe<{ success?: boolean; projects?: ProjectRecord[]; error?: string }>('/api/portal/projects'),
        fetchJsonSafe<{ success?: boolean; quotations?: QuotationRecord[]; error?: string }>('/api/quote'),
        fetchJsonSafe<{
          success?: boolean;
          users?: ClientOption[];
          candidates?: ClientCandidateOption[];
          error?: string;
        }>('/api/portal/users?role=CLIENT&includeCandidates=true'),
      ]);

      const errors: string[] = [];
      if (projRes.ok && projRes.data?.success) {
        const list: ProjectRecord[] = projRes.data.projects || [];
        setProjects(list);
        if (editingProject) {
          const refreshed = list.find((p) => p.id === editingProject.id);
          if (refreshed) syncEditorForm(refreshed);
        }
      } else {
        errors.push(projRes.error || 'Failed to load projects.');
      }

      if (quoteRes.ok && quoteRes.data?.success) {
        setQuotations(quoteRes.data.quotations || []);
      } else if (quoteRes.status !== 403) {
        errors.push(quoteRes.error || 'Failed to load quotations.');
      }

      if (usersRes.ok && usersRes.data?.success) {
        setClients((usersRes.data.users || []).filter((u) => !u.role || u.role === 'CLIENT'));
        setClientCandidates(usersRes.data.candidates || []);
        setClientsError(null);
      } else {
        const msg = usersRes.error || 'Could not load client accounts.';
        setClientsError(msg);
        errors.push(msg);
      }

      if (errors.length > 0) {
        setNotice((prev) => prev || { type: 'error', text: errors[0] });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncEditorForm = (p: ProjectRecord) => {
    setEditingProject(p);
    setProjForm({
      title: p.title || '',
      department: p.department || 'DEVELOPER',
      status: p.status || 'ONBOARDING',
      progressPct: p.progressPct ?? 0,
      budget: p.budget !== undefined && p.budget !== null ? String(p.budget) : '',
      currency: p.currency || 'INR',
      sprintLabel: p.sprintLabel || '',
      buildStatus: p.buildStatus || '',
      stagingUrl: p.stagingUrl || '',
      productionUrl: p.productionUrl || '',
      docsUrl: p.docsUrl || '',
      warrantyStatus: p.warrantyStatus || '',
      clientUpdateNote: p.clientUpdateNote || '',
      targetDeliveryDate: p.targetDeliveryDate ? p.targetDeliveryDate.slice(0, 10) : '',
      ndaRequired: Boolean(p.ndaRequired),
    });
  };

  const pendingQuotes = useMemo(() => {
    return quotations.filter((q) => !q.project && q.status !== 'REJECTED');
  }, [quotations]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (deptFilter !== 'ALL' && p.department !== deptFilter) return false;
      if (!q) return true;
      return (
        p.projectCode.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        (p.clientUser?.fullName || '').toLowerCase().includes(q) ||
        (p.clientUser?.email || '').toLowerCase().includes(q)
      );
    });
  }, [projects, deptFilter, searchQuery]);

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    setSavingProj(true);
    setNotice(null);
    try {
      const res = await fetch('/api/portal/projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: editingProject.id,
          ...projForm,
          progressPct: Number(projForm.progressPct) || 0,
          targetDeliveryDate: projForm.targetDeliveryDate || null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotice({ type: 'success', text: `Published update for ${editingProject.projectCode} to Client Portal!` });
        if (data.project) syncEditorForm(data.project);
        loadAll();
        onDataChanged?.();
      } else {
        setNotice({ type: 'error', text: data.error || 'Failed to update project.' });
      }
    } finally {
      setSavingProj(false);
    }
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject || !newMilestoneTitle.trim()) return;
    setNotice(null);
    const res = await fetch('/api/portal/projects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId: editingProject.id,
        action: 'ADD_MILESTONE',
        title: newMilestoneTitle.trim(),
        dueDate: newMilestoneDueDate || null,
        recalculateProgress: autoRecalcProgress,
      }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setNewMilestoneTitle('');
      setNewMilestoneDueDate('');
      if (data.project) syncEditorForm(data.project);
      setNotice({ type: 'success', text: 'Milestone added & synced with client view.' });
      loadAll();
      onDataChanged?.();
    } else {
      setNotice({ type: 'error', text: data.error || 'Could not add milestone.' });
    }
  };

  const handleToggleMilestone = async (m: MilestoneItem) => {
    if (!editingProject) return;
    const res = await fetch('/api/portal/projects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId: editingProject.id,
        action: 'UPDATE_MILESTONE',
        milestoneId: m.id,
        isCompleted: !m.isCompleted,
        recalculateProgress: autoRecalcProgress,
      }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      if (data.project) syncEditorForm(data.project);
      loadAll();
      onDataChanged?.();
    }
  };

  const handleDeleteMilestone = async (milestoneId: string) => {
    if (!editingProject) return;
    const res = await fetch('/api/portal/projects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId: editingProject.id,
        action: 'DELETE_MILESTONE',
        milestoneId,
        recalculateProgress: autoRecalcProgress,
      }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      if (data.project) syncEditorForm(data.project);
      loadAll();
      onDataChanged?.();
    }
  };

  const handleApproveQuoteToProject = async (q: QuotationRecord) => {
    setNotice(null);
    if (canPublishQuotes) {
      const res = await fetch('/api/quote', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteId: q.id,
          status: 'APPROVED',
          createProjectOnApprove: true,
          createDefaultMilestones: false,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotice({
          type: 'success',
          text: `Approved ${q.quoteRef} & initialized blank project ${data.project?.projectCode || ''} (0% progress — add milestones & details to publish).`,
        });
        loadAll();
        onDataChanged?.();
      } else {
        setNotice({ type: 'error', text: data.error || 'Could not approve quote.' });
      }
    } else {
      let targetClientUserId = q.clientUserId;
      if (!targetClientUserId) {
        const provisionRes = await fetchJsonSafe<{ success?: boolean; user?: { id: string }; error?: string }>(
          '/api/portal/users',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fullName: q.fullName,
              email: q.email,
              companyName: q.companyName || 'Private Client',
              role: 'CLIENT',
              returnExistingIfClient: true,
            }),
          }
        );
        if (!provisionRes.ok || !provisionRes.data?.success || !provisionRes.data.user?.id) {
          setNotice({
            type: 'error',
            text: provisionRes.error || 'Could not auto-link client account for this quotation.',
          });
          return;
        }
        targetClientUserId = provisionRes.data.user.id;
      }

      const res = await fetch('/api/portal/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientUserId: targetClientUserId,
          quotationId: q.id,
          title: `${q.companyName || q.fullName} - ${q.serviceCategory}`,
          serviceCategory: q.serviceCategory,
          description: q.projectDetails,
          department: currentUserDepartment || 'DEVELOPER',
          status: 'ONBOARDING',
          progressPct: 0,
          currency: q.currency || 'INR',
          budget: q.budgetRange ? Number(q.budgetRange.replace(/[^0-9.]/g, '')) || null : null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotice({ type: 'success', text: `Project ${data.project.projectCode} created from ${q.quoteRef}!` });
        loadAll();
        onDataChanged?.();
      } else {
        setNotice({ type: 'error', text: data.error || 'Could not create project.' });
      }
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.clientUserId || !createForm.title.trim()) return;
    setNotice(null);
    const res = await fetch('/api/portal/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...createForm,
        progressPct: Number(createForm.progressPct) || 0,
        quotationId: createForm.quotationId || null,
      }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setCreateModalOpen(false);
      setCreateForm({
        clientUserId: '',
        quotationId: '',
        title: '',
        serviceCategory: 'Full-Stack Web Engineering',
        department: currentUserDepartment || 'DEVELOPER',
        description: '',
        status: 'ONBOARDING',
        progressPct: 0,
        budget: '',
        currency: 'INR',
        sprintLabel: '',
        stagingUrl: '',
        clientUpdateNote: '',
        ndaRequired: false,
      });
      setNotice({ type: 'success', text: `Created project ${data.project.projectCode} for client!` });
      loadAll();
      onDataChanged?.();
    } else {
      setNotice({ type: 'error', text: data.error || 'Failed to create project.' });
    }
  };

  const handleSaveQuoteProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publishingQuote) return;
    setSavingQuote(true);
    setNotice(null);
    try {
      const res = await fetch('/api/quote', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteId: publishingQuote.id,
          status: proposalForm.status,
          proposalUrl: proposalForm.proposalUrl || null,
          clientProposalSummary: proposalForm.clientProposalSummary || null,
          createProjectOnApprove: false,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPublishingQuote(null);
        setNotice({ type: 'success', text: `Published proposal update for ${publishingQuote.quoteRef} to Client Portal!` });
        loadAll();
        onDataChanged?.();
      } else {
        setNotice({ type: 'error', text: data.error || 'Could not publish proposal.' });
      }
    } finally {
      setSavingQuote(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {notice && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '10px',
            background: notice.type === 'success' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
            border: `1px solid ${notice.type === 'success' ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`,
            color: notice.type === 'success' ? '#10b981' : '#ef4444',
            fontWeight: 600,
            fontSize: '0.86rem',
          }}
        >
          {notice.text}
        </div>
      )}

      {/* Pending Quotations Waiting for Team Review / Project Provisioning */}
      {pendingQuotes.length > 0 && (
        <div className="portal-card">
          <div className="portal-card-header">
            <div>
              <h3 className="portal-card-title">
                <i className="fas fa-inbox" style={{ color: '#fbbf24' }}></i>
                Submitted Quotes Awaiting Project Provisioning ({pendingQuotes.length})
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--portal-text-muted)' }}>
                New client quotes start with a clean empty dashboard. Publish an official proposal or initialize a project here when ready.
              </p>
            </div>
          </div>

          <div className="portal-table-wrap">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Quote Ref</th>
                  <th>Client</th>
                  <th>Service</th>
                  <th>Budget</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingQuotes.map((q) => (
                  <tr key={q.id}>
                    <td style={{ fontFamily: 'var(--font-code)', color: '#0066ff', fontWeight: 700 }}>{q.quoteRef}</td>
                    <td>
                      <div style={{ color: 'var(--portal-text-main)', fontWeight: 600 }}>{q.fullName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--portal-text-muted)' }}>
                        {q.companyName ? `${q.companyName} • ` : ''}
                        {q.email}
                      </div>
                    </td>
                    <td style={{ color: 'var(--portal-text-main)' }}>{q.serviceCategory}</td>
                    <td style={{ color: 'var(--portal-text-muted)' }}>
                      {q.budgetRange || 'Flexible'} ({q.currency})
                    </td>
                    <td>
                      <span className={`pbadge ${q.status === 'PROPOSAL_SENT' ? 'pb-purple' : q.status === 'APPROVED' ? 'pb-green' : 'pb-amber'}`}>
                        {q.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {canPublishQuotes && (
                          <button
                            type="button"
                            className="btn-portal-secondary"
                            style={{ padding: '5px 10px', fontSize: '0.74rem' }}
                            onClick={() => {
                              setPublishingQuote(q);
                              setProposalForm({
                                status: q.status === 'SUBMITTED' || q.status === 'AI_ANALYZED' || q.status === 'QUALIFIED' ? 'PROPOSAL_SENT' : q.status,
                                proposalUrl: q.proposalUrl || '',
                                clientProposalSummary: q.clientProposalSummary || '',
                              });
                            }}
                          >
                            <i className="fas fa-paper-plane"></i> Publish Proposal
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-portal-primary"
                          style={{ padding: '5px 10px', fontSize: '0.74rem' }}
                          onClick={() => handleApproveQuoteToProject(q)}
                        >
                          <i className="fas fa-folder-plus"></i> Start Project (0%)
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Client-Facing Projects Directory & Editor */}
      <div className="portal-card">
        <div className="portal-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 className="portal-card-title">
              <i className="fas fa-diagram-project" style={{ color: '#0066ff' }}></i>
              Client Project Delivery &amp; Portal Publisher
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--portal-text-muted)' }}>
              Only details saved here (progress, milestones, staging/live links, client notes, NDA) are displayed in the Client Panel.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Search code, client, title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                background: 'var(--portal-surface-hover)',
                border: '1px solid var(--portal-border)',
                color: 'var(--portal-text-main)',
                fontSize: '0.82rem',
              }}
            />
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              style={{
                padding: '7px 10px',
                borderRadius: '8px',
                background: 'var(--portal-surface-hover)',
                border: '1px solid var(--portal-border)',
                color: 'var(--portal-text-main)',
                fontSize: '0.82rem',
              }}
            >
              <option value="ALL">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <button
              type="button"
              className="btn-portal-primary"
              style={{ padding: '8px 14px', fontSize: '0.82rem' }}
              onClick={() => {
                refreshClients();
                setCreateModalOpen(true);
              }}
            >
              <i className="fas fa-plus"></i> New Client Project
            </button>
          </div>
        </div>

        <div className="portal-table-wrap">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Client</th>
                <th>Dept</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Milestones</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: 'var(--portal-text-muted)' }}>
                    Loading client projects...
                  </td>
                </tr>
              ) : filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: 'var(--portal-text-muted)' }}>
                    No projects found. Approve a pending quotation above or click &quot;+ New Client Project&quot;.
                  </td>
                </tr>
              ) : (
                filteredProjects.map((p) => {
                  const doneCount = p.milestones?.filter((m) => m.isCompleted).length || 0;
                  const totalMilestones = p.milestones?.length || 0;
                  return (
                    <tr key={p.id}>
                      <td>
                        <div style={{ fontFamily: 'var(--font-code)', color: '#0066ff', fontWeight: 700, fontSize: '0.82rem' }}>{p.projectCode}</div>
                        <div style={{ color: 'var(--portal-text-main)', fontWeight: 600, fontSize: '0.86rem' }}>{p.title}</div>
                      </td>
                      <td>
                        <div style={{ color: 'var(--portal-text-main)', fontWeight: 600 }}>{p.clientUser?.fullName || 'Client'}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--portal-text-muted)' }}>{p.clientUser?.email}</div>
                      </td>
                      <td>
                        <span className="pbadge pb-purple">{p.department || 'DEVELOPER'}</span>
                      </td>
                      <td>
                        <span className={`pbadge ${p.status === 'DELIVERED' ? 'pb-green' : 'pb-blue'}`}>{p.status}</span>
                      </td>
                      <td style={{ fontWeight: 700, color: p.progressPct >= 100 ? '#10b981' : '#38bdf8' }}>
                        {p.progressPct}%
                      </td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--portal-text-muted)' }}>
                        {doneCount}/{totalMilestones} completed
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-portal-primary"
                          style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                          onClick={() => syncEditorForm(p)}
                        >
                          <i className="fas fa-pen-to-square"></i> Update &amp; Milestones
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal 1: Project Delivery & Milestones Editor */}
      {editingProject && (
        <div className="portal-modal-backdrop" onClick={() => setEditingProject(null)}>
          <div className="portal-modal-card" style={{ maxWidth: '820px', maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div className="portal-modal-header">
              <div>
                <span className="pbadge pb-blue">{editingProject.projectCode}</span>
                <h3 style={{ margin: '6px 0 0', fontSize: '1.2rem', color: 'var(--portal-text-main)' }}>
                  Publish Updates &amp; Milestones — {editingProject.clientUser?.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingProject(null)}
                style={{ background: 'none', border: 'none', color: 'var(--portal-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <form onSubmit={handleSaveProject} style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Project Title</label>
                  <input
                    type="text"
                    value={projForm.title}
                    onChange={(e) => setProjForm({ ...projForm, title: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Concerned Department</label>
                  <select
                    value={projForm.department}
                    onChange={(e) => setProjForm({ ...projForm, department: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  >
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Project Status</label>
                  <select
                    value={projForm.status}
                    onChange={(e) => setProjForm({ ...projForm, status: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  >
                    {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Project Currency *</label>
                  <select
                    value={projForm.currency}
                    onChange={(e) => setProjForm({ ...projForm, currency: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)', fontWeight: 700 }}
                  >
                    <option value="INR">INR (₹) — Indian Rupee</option>
                    <option value="USD">USD ($) — US Dollar</option>
                    <option value="EUR">EUR (€) — Euro</option>
                    <option value="GBP">GBP (£) — British Pound</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Contract Budget (Optional)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="e.g. 50000"
                    value={projForm.budget}
                    onChange={(e) => setProjForm({ ...projForm, budget: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Progress % ({projForm.progressPct}%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={projForm.progressPct}
                    onChange={(e) => setProjForm({ ...projForm, progressPct: Number(e.target.value) })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Sprint Label (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Sprint 1 • Auth API"
                    value={projForm.sprintLabel}
                    onChange={(e) => setProjForm({ ...projForm, sprintLabel: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Build Status (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. PASSING"
                    value={projForm.buildStatus}
                    onChange={(e) => setProjForm({ ...projForm, buildStatus: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Target Delivery Date</label>
                  <input
                    type="date"
                    value={projForm.targetDeliveryDate}
                    onChange={(e) => setProjForm({ ...projForm, targetDeliveryDate: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Testing / Staging URL</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={projForm.stagingUrl}
                    onChange={(e) => setProjForm({ ...projForm, stagingUrl: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Live Production URL</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={projForm.productionUrl}
                    onChange={(e) => setProjForm({ ...projForm, productionUrl: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>API / Docs URL</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={projForm.docsUrl}
                    onChange={(e) => setProjForm({ ...projForm, docsUrl: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Support / Warranty Badge</label>
                  <input
                    type="text"
                    placeholder="e.g. 99.9% Uptime SLA"
                    value={projForm.warrantyStatus}
                    onChange={(e) => setProjForm({ ...projForm, warrantyStatus: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Client-Visible Update Note</label>
                  <input
                    type="text"
                    placeholder="Short status update visible on client project card..."
                    value={projForm.clientUpdateNote}
                    onChange={(e) => setProjForm({ ...projForm, clientUpdateNote: e.target.value })}
                    style={{ width: '100%', padding: '9px 11px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--portal-text-main)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={projForm.ndaRequired}
                    onChange={(e) => setProjForm({ ...projForm, ndaRequired: e.target.checked })}
                  />
                  Enable Mutual NDA Signature Button in Client Portal
                  {editingProject.ndaSigned && <span className="pbadge pb-green">NDA Signed by {editingProject.ndaSignerName}</span>}
                </label>

                <button type="submit" className="btn-portal-primary" disabled={savingProj}>
                  <i className="fas fa-cloud-arrow-up"></i> {savingProj ? 'Publishing...' : 'Save & Publish Client View'}
                </button>
              </div>
            </form>

            {/* Milestones Management Section */}
            <div style={{ borderTop: '1px solid var(--portal-border)', paddingTop: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
                <h4 style={{ margin: 0, fontSize: '0.95rem', color: 'var(--portal-text-main)', fontWeight: 700 }}>
                  <i className="fas fa-flag-checkered" style={{ color: '#10b981', marginRight: '8px' }}></i>
                  Client Project Milestones ({editingProject.milestones?.length || 0})
                </h4>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--portal-text-muted)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={autoRecalcProgress}
                    onChange={(e) => setAutoRecalcProgress(e.target.checked)}
                  />
                  Auto-sync Progress % when toggling milestones
                </label>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
                {(!editingProject.milestones || editingProject.milestones.length === 0) ? (
                  <div style={{ padding: '12px', borderRadius: '8px', border: '1px dashed var(--portal-border)', color: 'var(--portal-text-muted)', fontSize: '0.82rem' }}>
                    No milestones added yet. Client sees empty milestone notice until you add milestones below.
                  </div>
                ) : (
                  editingProject.milestones.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        background: 'var(--portal-surface-hover)',
                        border: '1px solid var(--portal-border)',
                      }}
                    >
                      <label style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, cursor: 'pointer', color: 'var(--portal-text-main)', fontSize: '0.85rem', fontWeight: 600 }}>
                        <input
                          type="checkbox"
                          checked={m.isCompleted}
                          onChange={() => handleToggleMilestone(m)}
                        />
                        <span style={{ textDecoration: m.isCompleted ? 'line-through' : 'none', opacity: m.isCompleted ? 0.75 : 1 }}>
                          {m.orderIndex}. {m.title}
                        </span>
                        {m.dueDate && (
                          <span style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)', fontWeight: 500 }}>
                            (Target: {new Date(m.dueDate).toLocaleDateString()})
                          </span>
                        )}
                      </label>
                      <button
                        type="button"
                        onClick={() => handleDeleteMilestone(m.id)}
                        style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.25)', color: '#ef4444', borderRadius: '6px', padding: '4px 8px', cursor: 'pointer', fontSize: '0.74rem' }}
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddMilestone} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="New milestone title (e.g. Phase 1: API Authentication)"
                  value={newMilestoneTitle}
                  onChange={(e) => setNewMilestoneTitle(e.target.value)}
                  style={{ flex: 2, minWidth: '220px', padding: '9px 12px', borderRadius: '8px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)', fontSize: '0.84rem' }}
                  required
                />
                <input
                  type="date"
                  value={newMilestoneDueDate}
                  onChange={(e) => setNewMilestoneDueDate(e.target.value)}
                  style={{ flex: 1, minWidth: '140px', padding: '9px 10px', borderRadius: '8px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)', fontSize: '0.84rem' }}
                />
                <button type="submit" className="btn-portal-secondary" style={{ padding: '9px 14px', fontSize: '0.82rem' }}>
                  <i className="fas fa-plus"></i> Add Milestone
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Create New Client Project */}
      {createModalOpen && (
        <div className="portal-modal-backdrop" onClick={() => setCreateModalOpen(false)}>
          <div className="portal-modal-card" style={{ maxWidth: '620px' }} onClick={(e) => e.stopPropagation()}>
            <div className="portal-modal-header">
              <h3 style={{ margin: 0, color: 'var(--portal-text-main)' }}>Provision New Client Project</h3>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--portal-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <form onSubmit={handleCreateProject} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <ClientAccountPicker
                label="Select Client Account *"
                value={createForm.clientUserId}
                onChange={(clientUserId) => setCreateForm({ ...createForm, clientUserId })}
                clients={clients}
                candidates={clientCandidates}
                errorMessage={clientsError}
                refreshing={refreshingClients}
                onRefresh={refreshClients}
                onClientCreated={(client, tempPassword) => {
                  setClients((prev) => (prev.some((c) => c.id === client.id) ? prev : [...prev, client]));
                  setClientCandidates((prev) => prev.filter((cand) => cand.email !== client.email));
                  if (tempPassword) {
                    setNotice({
                      type: 'success',
                      text: `Client account created for ${client.email} (Temporary password: ${tempPassword}).`,
                    });
                  }
                }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Project Title *</label>
                  <input
                    type="text"
                    value={createForm.title}
                    onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                    placeholder="e.g. FinTech SaaS Platform"
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Department *</label>
                  <select
                    value={createForm.department}
                    onChange={(e) => setCreateForm({ ...createForm, department: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  >
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Project Currency *</label>
                  <select
                    value={createForm.currency}
                    onChange={(e) => setCreateForm({ ...createForm, currency: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)', fontWeight: 700 }}
                  >
                    <option value="INR">INR (₹) — Indian Rupee</option>
                    <option value="USD">USD ($) — US Dollar</option>
                    <option value="EUR">EUR (€) — Euro</option>
                    <option value="GBP">GBP (£) — British Pound</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Contract Budget (Optional)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="e.g. 50000"
                    value={createForm.budget}
                    onChange={(e) => setCreateForm({ ...createForm, budget: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Service Category</label>
                  <input
                    type="text"
                    value={createForm.serviceCategory}
                    onChange={(e) => setCreateForm({ ...createForm, serviceCategory: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Initial Progress %</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={createForm.progressPct}
                    onChange={(e) => setCreateForm({ ...createForm, progressPct: Number(e.target.value) })}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Scope Description</label>
                <textarea
                  rows={3}
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn-portal-secondary" onClick={() => setCreateModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-portal-primary">Create &amp; Link Project</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Publish Client-Safe Proposal */}
      {publishingQuote && (
        <div className="portal-modal-backdrop" onClick={() => setPublishingQuote(null)}>
          <div className="portal-modal-card" style={{ maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
            <div className="portal-modal-header">
              <div>
                <span className="pbadge pb-purple">{publishingQuote.quoteRef}</span>
                <h3 style={{ margin: '6px 0 0', color: 'var(--portal-text-main)' }}>
                  Publish Proposal to {publishingQuote.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPublishingQuote(null)}
                style={{ background: 'none', border: 'none', color: 'var(--portal-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <form onSubmit={handleSaveQuoteProposal} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Quote Status</label>
                <select
                  value={proposalForm.status}
                  onChange={(e) => setProposalForm({ ...proposalForm, status: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                >
                  <option value="SUBMITTED">SUBMITTED</option>
                  <option value="PROPOSAL_SENT">PROPOSAL_SENT (Visible to Client)</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="REJECTED">REJECTED</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Official Proposal Document URL</label>
                <input
                  type="url"
                  placeholder="https://docs.google.com/... or PDF URL"
                  value={proposalForm.proposalUrl}
                  onChange={(e) => setProposalForm({ ...proposalForm, proposalUrl: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Client-Facing Proposal Summary</label>
                <textarea
                  rows={4}
                  placeholder="Write official scope summary, pricing breakdown, and deliverables shown to the client..."
                  value={proposalForm.clientProposalSummary}
                  onChange={(e) => setProposalForm({ ...proposalForm, clientProposalSummary: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', color: 'var(--portal-text-main)' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn-portal-secondary" onClick={() => setPublishingQuote(null)}>Cancel</button>
                <button type="submit" className="btn-portal-primary" disabled={savingQuote}>
                  {savingQuote ? 'Publishing...' : 'Save & Publish Proposal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

