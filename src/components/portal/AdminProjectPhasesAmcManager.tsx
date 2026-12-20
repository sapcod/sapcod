'use client';

import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  MessageSquare,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import { parseNoteLog } from '@/lib/note-utils';
import MultiNotesBox from '@/components/portal/MultiNotesBox';
import type {
  AmcBillingModel,
  AmcPlan,
  PhaseStatus,
  ProjectLifecycleRecord,
} from '@/lib/project-phases';

interface ProjectRow {
  id: string;
  projectCode: string;
  title: string;
  serviceCategory: string;
  progressPct: number;
  budget?: number | null;
  currency?: string;
  clientUser?: {
    id: string;
    fullName: string;
    email: string;
    clientProfile?: { companyName?: string | null } | null;
  };
  lifecycle?: ProjectLifecycleRecord;
}

function fmtDateTime(iso: string | null): string {
  if (!iso) return 'Not set';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not set';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export default function AdminProjectPhasesAmcManager({
  onRefreshParent,
}: {
  onRefreshParent?: () => void;
}) {
  const [subTab, setSubTab] = useState<'phases' | 'amc-plans'>('phases');
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [plans, setPlans] = useState<AmcPlan[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [expandedPhase, setExpandedPhase] = useState<number | null>(null);
  const [showNewPlanForm, setShowNewPlanForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string>('');
  const [notice, setNotice] = useState('');
  const [phaseNotes, setPhaseNotes] = useState<Record<string, string>>({});
  const [warrantyInput, setWarrantyInput] = useState('');

  const [newPlan, setNewPlan] = useState({
    name: '',
    billingModel: 'TIERED' as AmcBillingModel,
    badge: 'TIERED PLAN',
    summary: '',
    priceInr: 24000,
    percentageRate: 18,
    billingCycle: 'ANNUAL' as 'ANNUAL' | 'QUARTERLY' | 'MONTHLY' | 'HOURLY',
    includedHoursPerMonth: 4,
    backupFrequency: 'Daily Automated Cloud Backup',
    slaResponse: '4-Hour Priority SLA',
    features:
      'Framework, Plugin & SSL Security Patches\nDaily Cloud Backup & Instant Restore\n4 Hours/Month Minor Content & UI Updates',
  });

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    const [prjRes, amcRes] = await Promise.all([
      fetchJsonSafe<{ projects?: ProjectRow[] }>('/api/portal/projects'),
      fetchJsonSafe<{ plans?: AmcPlan[] }>('/api/portal/amc'),
    ]);
    if (prjRes.ok && Array.isArray(prjRes.data?.projects)) {
      setProjects(prjRes.data.projects);
      if (!selectedProjectId && prjRes.data.projects.length > 0) {
        setSelectedProjectId(prjRes.data.projects[0].id);
      }
      const noteMap: Record<string, string> = {};
      for (const p of prjRes.data.projects) {
        for (const ph of p.lifecycle?.phases || []) {
          noteMap[`${p.id}:${ph.phaseNumber}`] = ph.note || '';
        }
      }
      setPhaseNotes(noteMap);
    }
    if (amcRes.ok && Array.isArray(amcRes.data?.plans)) {
      setPlans(amcRes.data.plans);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const activeProject = projects.find((p) => p.id === selectedProjectId) || projects[0] || null;

  useEffect(() => {
    if (activeProject?.lifecycle?.amc?.warrantyEndsAt) {
      setWarrantyInput(activeProject.lifecycle.amc.warrantyEndsAt.slice(0, 10));
    } else {
      setWarrantyInput('');
    }
    const inProg = activeProject?.lifecycle?.phases?.find((ph) => ph.status === 'IN_PROGRESS');
    setExpandedPhase(inProg ? inProg.phaseNumber : null);
  }, [activeProject?.id]);

  const handleUpdatePhase = async (
    projectId: string,
    phaseNumber: number,
    status: PhaseStatus,
    note?: string
  ) => {
    const key = `${projectId}:${phaseNumber}`;
    setSavingKey(key);
    const res = await fetchJsonSafe<{ success?: boolean; lifecycle?: ProjectLifecycleRecord; error?: string }>(
      '/api/portal/project-phases',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          phaseNumber,
          status,
          note: note !== undefined ? note : phaseNotes[key] ?? '',
        }),
      }
    );
    setSavingKey('');
    if (res.ok && res.data?.success) {
      flash(`Phase ${phaseNumber} updated & synced to Client Portal.`);
      await loadData();
      onRefreshParent?.();
    } else {
      flash(res.data?.error || 'Could not update phase.');
    }
  };

  const handleUpdateWarrantyOrAmc = async (patch: Record<string, unknown>) => {
    if (!activeProject) return;
    setSavingKey('amc-override');
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/portal/project-phases', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId: activeProject.id,
        amcPatch: patch,
      }),
    });
    setSavingKey('');
    if (res.ok && res.data?.success) {
      flash('Warranty & AMC settings updated.');
      await loadData();
      onRefreshParent?.();
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingKey('create-plan');
    const res = await fetchJsonSafe<{ success?: boolean; plans?: AmcPlan[] }>('/api/portal/amc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create_plan', ...newPlan }),
    });
    setSavingKey('');
    if (res.ok && res.data?.success) {
      flash('New AMC Plan published to Client Portal.');
      setNewPlan({ ...newPlan, name: '', summary: '' });
      setShowNewPlanForm(false);
      if (res.data.plans) setPlans(res.data.plans);
    }
  };

  const handleTogglePlan = async (plan: AmcPlan) => {
    const res = await fetchJsonSafe<{ success?: boolean; plans?: AmcPlan[] }>('/api/portal/amc', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: plan.id, active: !plan.active }),
    });
    if (res.ok && res.data?.plans) {
      setPlans(res.data.plans);
      flash(`${plan.name} ${!plan.active ? 'activated' : 'paused'}.`);
    }
  };

  const handleDeletePlan = async (id: string) => {
    const res = await fetchJsonSafe<{ success?: boolean; plans?: AmcPlan[] }>(
      `/api/portal/amc?id=${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    if (res.ok && res.data?.plans) {
      setPlans(res.data.plans);
      flash('AMC Plan removed.');
    }
  };

  const phases = activeProject?.lifecycle?.phases || [];
  const completedCount = phases.filter((ph) => ph.status === 'COMPLETED').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {notice && (
        <div
          style={{
            padding: '11px 16px',
            borderRadius: '12px',
            background: '#ECFDF5',
            border: '1px solid #A7F3D0',
            color: '#047857',
            fontWeight: 700,
            fontSize: '0.84rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}

      {/* Clean Segmented Switcher */}
      <div
        style={{
          display: 'inline-flex',
          alignSelf: 'flex-start',
          padding: '4px',
          borderRadius: '12px',
          background: 'var(--portal-card)',
          border: '1px solid var(--portal-border, #E2E8F0)',
          gap: '4px',
        }}
      >
        <button
          type="button"
          onClick={() => setSubTab('phases')}
          style={{
            padding: '8px 16px',
            borderRadius: '9px',
            border: 'none',
            background: subTab === 'phases' ? '#0B5D6B' : 'transparent',
            color: subTab === 'phases' ? '#FFFFFF' : 'var(--portal-text-muted)',
            fontWeight: 800,
            fontSize: '0.82rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Layers size={15} /> Project Phases ({projects.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('amc-plans')}
          style={{
            padding: '8px 16px',
            borderRadius: '9px',
            border: 'none',
            background: subTab === 'amc-plans' ? '#0B5D6B' : 'transparent',
            color: subTab === 'amc-plans' ? '#FFFFFF' : 'var(--portal-text-muted)',
            fontWeight: 800,
            fontSize: '0.82rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <ShieldCheck size={15} /> AMC Plans ({plans.length})
        </button>
      </div>

      {loading ? (
        <div className="portal-card" style={{ padding: '28px', borderRadius: '16px', textAlign: 'center', color: 'var(--portal-text-muted)' }}>
          Loading projects &amp; AMC plans...
        </div>
      ) : subTab === 'phases' ? (
        !activeProject ? (
          <div
            className="portal-card"
            style={{
              padding: '36px 24px',
              borderRadius: '16px',
              textAlign: 'center',
              display: 'grid',
              gap: '8px',
              justifyItems: 'center',
            }}
          >
            <Layers size={28} color="#0B5D6B" />
            <strong style={{ fontSize: '1rem' }}>No Active Projects Yet</strong>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--portal-text-muted)', maxWidth: '420px' }}>
              When a client completes checkout or you create a project, its delivery phases and AMC controls will appear here.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '16px' }}>
            {/* Premium Project Summary & Stepper */}
            <div
              className="portal-card"
              style={{
                padding: '20px',
                borderRadius: '16px',
                display: 'grid',
                gap: '16px',
                background: 'linear-gradient(135deg, rgba(11,93,107,0.05) 0%, rgba(255,255,255,0) 65%)',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <select
                    value={activeProject.id}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid #CBD5E1',
                      minWidth: '280px',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      background: 'var(--portal-card)',
                    }}
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.projectCode} — {p.title} ({p.clientUser?.fullName || 'Client'})
                      </option>
                    ))}
                  </select>
                  <span
                    style={{
                      padding: '5px 11px',
                      borderRadius: '999px',
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      background: '#E6F7FA',
                      color: '#0B5D6B',
                    }}
                  >
                    {completedCount}/8 Done • {activeProject.progressPct}%
                  </span>
                </div>

                {/* Compact Warranty & AMC Control */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', fontWeight: 700, color: 'var(--portal-text-muted)' }}>
                    <Calendar size={14} color="#0B5D6B" /> Warranty:
                    <input
                      type="date"
                      value={warrantyInput}
                      onChange={(e) => setWarrantyInput(e.target.value)}
                      style={{ padding: '6px 9px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.78rem' }}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={savingKey === 'amc-override'}
                    onClick={() =>
                      handleUpdateWarrantyOrAmc({
                        warrantyEndsAt: warrantyInput ? new Date(warrantyInput).toISOString() : null,
                      })
                    }
                    style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                  >
                    Save Date
                  </button>
                  <button
                    type="button"
                    disabled={savingKey === 'amc-override'}
                    onClick={() =>
                      handleUpdateWarrantyOrAmc({
                        status: activeProject.lifecycle?.amc?.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                        startDate: new Date().toISOString(),
                        endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                        planName: activeProject.lifecycle?.amc?.planName || 'Annual Care Plan',
                      })
                    }
                    style={{
                      padding: '7px 12px',
                      borderRadius: '8px',
                      border: 'none',
                      background: activeProject.lifecycle?.amc?.status === 'ACTIVE' ? '#059669' : '#0B5D6B',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '0.76rem',
                      cursor: 'pointer',
                    }}
                  >
                    {activeProject.lifecycle?.amc?.status === 'ACTIVE' ? 'AMC: Active (Click to Pause)' : 'Activate AMC'}
                  </button>
                </div>
              </div>

              {/* Visual 8-Step Progress Bar */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, minmax(0, 1fr))', gap: '6px' }}>
                {phases.map((ph) => {
                  const done = ph.status === 'COMPLETED';
                  const active = ph.status === 'IN_PROGRESS';
                  return (
                    <button
                      key={ph.phaseNumber}
                      type="button"
                      onClick={() => setExpandedPhase(ph.phaseNumber)}
                      title={`${ph.phaseNumber}. ${ph.title} (${ph.status})`}
                      style={{
                        padding: '8px 6px',
                        borderRadius: '10px',
                        border: expandedPhase === ph.phaseNumber ? '1.5px solid #0B5D6B' : '1px solid transparent',
                        background: done ? '#ECFDF5' : active ? '#E6F7FA' : 'rgba(148,163,184,0.12)',
                        cursor: 'pointer',
                        display: 'grid',
                        gap: '4px',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span
                          style={{
                            width: '20px',
                            height: '20px',
                            borderRadius: '999px',
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: done ? '#059669' : active ? '#0B5D6B' : '#94A3B8',
                            color: '#FFFFFF',
                          }}
                        >
                          {ph.phaseNumber}
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          color: done ? '#047857' : active ? '#0B5D6B' : 'var(--portal-text-muted)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {ph.localTitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clean Phase List (Expandable Details) */}
            <div className="portal-card" style={{ borderRadius: '16px', overflow: 'hidden' }}>
              {phases.map((ph, idx) => {
                const key = `${activeProject.id}:${ph.phaseNumber}`;
                const isDone = ph.status === 'COMPLETED';
                const isActive = ph.status === 'IN_PROGRESS';
                const isOpen = expandedPhase === ph.phaseNumber;

                return (
                  <div
                    key={ph.phaseNumber}
                    style={{
                      borderBottom: idx < phases.length - 1 ? '1px solid var(--portal-border, #E2E8F0)' : 'none',
                      background: isOpen ? 'rgba(11,93,107,0.03)' : 'transparent',
                    }}
                  >
                    <div
                      style={{
                        padding: '14px 18px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedPhase(isOpen ? null : ph.phaseNumber)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          textAlign: 'left',
                          flex: '1 1 260px',
                        }}
                      >
                        <span
                          style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '10px',
                            fontSize: '0.82rem',
                            fontWeight: 800,
                            flexShrink: 0,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: isDone ? '#ECFDF5' : isActive ? '#E6F7FA' : '#F1F5F9',
                            color: isDone ? '#059669' : isActive ? '#0B5D6B' : '#64748B',
                          }}
                        >
                          {ph.phaseNumber}
                        </span>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: '0.92rem', color: 'var(--portal-text)' }}>{ph.title}</strong>
                            <span
                              style={{
                                padding: '2px 8px',
                                borderRadius: '999px',
                                fontSize: '0.68rem',
                                fontWeight: 800,
                                background: isDone ? '#ECFDF5' : isActive ? '#E6F7FA' : '#F1F5F9',
                                color: isDone ? '#059669' : isActive ? '#0B5D6B' : '#64748B',
                              }}
                            >
                              {isDone ? 'Completed' : isActive ? 'In Progress' : 'Pending'}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--portal-text-muted)', marginTop: '2px' }}>
                            {ph.description}
                          </div>
                        </div>
                      </button>

                      {/* 1-Click Status Actions */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        {!isActive && !isDone && (
                          <button
                            type="button"
                            disabled={savingKey === key}
                            onClick={() => handleUpdatePhase(activeProject.id, ph.phaseNumber, 'IN_PROGRESS')}
                            style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #0B5D6B', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.74rem', fontWeight: 800, cursor: 'pointer' }}
                          >
                            Start
                          </button>
                        )}
                        {!isDone && (
                          <button
                            type="button"
                            disabled={savingKey === key}
                            onClick={() => handleUpdatePhase(activeProject.id, ph.phaseNumber, 'COMPLETED')}
                            style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: '#059669', color: '#FFFFFF', fontSize: '0.74rem', fontWeight: 800, cursor: 'pointer' }}
                          >
                            Mark Done
                          </button>
                        )}
                        {isDone && (
                          <button
                            type="button"
                            disabled={savingKey === key}
                            onClick={() => handleUpdatePhase(activeProject.id, ph.phaseNumber, 'IN_PROGRESS')}
                            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            Reopen
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setExpandedPhase(isOpen ? null : ph.phaseNumber)}
                          aria-label="Toggle phase details"
                          style={{ padding: '6px', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#FFFFFF', color: '#475569', cursor: 'pointer', display: 'inline-flex' }}
                        >
                          {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div style={{ padding: '0 18px 16px 60px', display: 'grid', gap: '10px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '0.75rem', color: 'var(--portal-text-muted)' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <Clock size={13} color="#0B5D6B" /> <strong>Started:</strong> {fmtDateTime(ph.startedAt)}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <CheckCircle2 size={13} color="#059669" /> <strong>Completed:</strong> {fmtDateTime(ph.endedAt)}
                          </span>
                          {ph.updatedBy && (
                            <span>
                              <strong>Updated by:</strong> {ph.updatedBy}
                            </span>
                          )}
                        </div>
                        <MultiNotesBox
                          title="Phase Notes (Synced to Client)"
                          notes={parseNoteLog(ph.notes, ph.note, ph.updatedBy || undefined, ph.updatedAt || undefined)}
                          busy={savingKey === key}
                          placeholder="Add a clear progress update for the client..."
                          onAddNote={async (text) => {
                            setSavingKey(key);
                            const res = await fetchJsonSafe<{ success?: boolean; error?: string }>(
                              '/api/portal/project-phases',
                              {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  projectId: activeProject.id,
                                  phaseNumber: ph.phaseNumber,
                                  addNote: text,
                                }),
                              }
                            );
                            setSavingKey('');
                            if (res.ok && res.data?.success) {
                              flash(`Note added to Phase ${ph.phaseNumber} & synced to Client Portal.`);
                              await loadData();
                              onRefreshParent?.();
                            } else {
                              flash(res.data?.error || 'Could not add note.');
                            }
                          }}
                          onDeleteNote={async (noteId) => {
                            setSavingKey(key);
                            const res = await fetchJsonSafe<{ success?: boolean; error?: string }>(
                              '/api/portal/project-phases',
                              {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  projectId: activeProject.id,
                                  phaseNumber: ph.phaseNumber,
                                  deleteNoteId: noteId,
                                }),
                              }
                            );
                            setSavingKey('');
                            if (res.ok && res.data?.success) {
                              flash(`Note removed from Phase ${ph.phaseNumber}.`);
                              await loadData();
                              onRefreshParent?.();
                            }
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ fontSize: '0.84rem', color: 'var(--portal-text-muted)' }}>
              Manage Annual Maintenance &amp; Support plans visible in the Client Portal.
            </div>
            <button
              type="button"
              onClick={() => setShowNewPlanForm((v) => !v)}
              style={{
                padding: '9px 16px',
                borderRadius: '10px',
                border: 'none',
                background: '#0B5D6B',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.8rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {showNewPlanForm ? <X size={15} /> : <Plus size={15} />}
              {showNewPlanForm ? 'Close Form' : 'New AMC Plan'}
            </button>
          </div>

          {showNewPlanForm && (
            <form onSubmit={handleCreatePlan} className="portal-card" style={{ padding: '18px', borderRadius: '16px', display: 'grid', gap: '12px' }}>
              <strong style={{ fontSize: '0.96rem' }}>Create AMC Plan</strong>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                <input
                  type="text"
                  value={newPlan.name}
                  onChange={(e) => setNewPlan({ ...newPlan, name: e.target.value })}
                  placeholder="Plan Name (e.g. Growth Shield Pro)"
                  required
                  style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                />
                <select
                  value={newPlan.billingModel}
                  onChange={(e) => setNewPlan({ ...newPlan, billingModel: e.target.value as AmcBillingModel })}
                  style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                >
                  <option value="TIERED">Tiered Package</option>
                  <option value="PERCENTAGE">Percentage (% of Build)</option>
                  <option value="HOURLY">Hourly Retainer</option>
                </select>
                {newPlan.billingModel === 'PERCENTAGE' ? (
                  <input
                    type="number"
                    value={newPlan.percentageRate}
                    onChange={(e) => setNewPlan({ ...newPlan, percentageRate: Number(e.target.value) })}
                    placeholder="Percentage % (e.g. 18)"
                    style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                  />
                ) : (
                  <input
                    type="number"
                    value={newPlan.priceInr}
                    onChange={(e) => setNewPlan({ ...newPlan, priceInr: Number(e.target.value) })}
                    placeholder="Price (INR)"
                    style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                  />
                )}
                <input
                  type="number"
                  value={newPlan.includedHoursPerMonth}
                  onChange={(e) => setNewPlan({ ...newPlan, includedHoursPerMonth: Number(e.target.value) })}
                  placeholder="Included Hours / Month"
                  style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                />
              </div>
              <input
                type="text"
                value={newPlan.summary}
                onChange={(e) => setNewPlan({ ...newPlan, summary: e.target.value })}
                placeholder="Short 1-line description for clients..."
                style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
              />
              <textarea
                rows={3}
                value={newPlan.features}
                onChange={(e) => setNewPlan({ ...newPlan, features: e.target.value })}
                placeholder="One feature per line..."
                style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
              />
              <button
                type="submit"
                disabled={savingKey === 'create-plan'}
                style={{ justifySelf: 'start', padding: '9px 18px', borderRadius: '10px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
              >
                {savingKey === 'create-plan' ? 'Publishing...' : 'Publish AMC Plan'}
              </button>
            </form>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '14px' }}>
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="portal-card"
                style={{
                  padding: '18px',
                  borderRadius: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  opacity: plan.active ? 1 : 0.65,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.68rem', fontWeight: 800 }}>
                    {plan.billingModel}
                  </span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: plan.active ? '#059669' : '#E11D48' }}>
                    {plan.active ? 'ACTIVE' : 'PAUSED'}
                  </span>
                </div>
                <strong style={{ fontSize: '1.02rem' }}>{plan.name}</strong>
                <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0B5D6B' }}>
                  {plan.billingModel === 'PERCENTAGE'
                    ? `${plan.percentageRate}% of Project Value / yr`
                    : `₹${plan.priceInr.toLocaleString('en-IN')} / ${plan.billingCycle.toLowerCase()}`}
                </div>
                <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>{plan.summary}</p>
                <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
                  • {plan.includedHoursPerMonth} hrs/mo updates • {plan.backupFrequency}
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', paddingTop: '6px' }}>
                  <button
                    type="button"
                    onClick={() => handleTogglePlan(plan)}
                    style={{ flex: 1, padding: '7px', borderRadius: '8px', border: '1px solid #0B5D6B', background: '#E6F7FA', color: '#0B5D6B', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                  >
                    {plan.active ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePlan(plan.id)}
                    style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #FECDD3', background: '#FFF1F2', color: '#E11D48', cursor: 'pointer' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
