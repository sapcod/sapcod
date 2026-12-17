'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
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
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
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
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string>('');
  const [notice, setNotice] = useState('');
  const [phaseNotes, setPhaseNotes] = useState<Record<string, string>>({});
  const [warrantyInput, setWarrantyInput] = useState('');

  // New AMC plan form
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
      flash(`Phase ${phaseNumber} updated with automatic timestamp & synced to Client Portal!`);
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
      flash('Project Warranty / AMC Contract updated!');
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
      body: JSON.stringify({
        action: 'create_plan',
        ...newPlan,
      }),
    });
    setSavingKey('');
    if (res.ok && res.data?.success) {
      flash('New AMC Plan published to Client Portal!');
      setNewPlan({ ...newPlan, name: '', summary: '' });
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {notice && (
        <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.84rem' }}>
          {notice}
        </div>
      )}

      {/* Sub-tab Switcher */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setSubTab('phases')}
          style={{
            padding: '9px 16px',
            borderRadius: '10px',
            border: 'none',
            background: subTab === 'phases' ? '#0B5D6B' : 'var(--portal-card)',
            color: subTab === 'phases' ? '#FFFFFF' : 'var(--portal-text)',
            fontWeight: 800,
            fontSize: '0.84rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Layers size={15} /> 8-Phase Project Lifecycle ({projects.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('amc-plans')}
          style={{
            padding: '9px 16px',
            borderRadius: '10px',
            border: 'none',
            background: subTab === 'amc-plans' ? '#0B5D6B' : 'var(--portal-card)',
            color: subTab === 'amc-plans' ? '#FFFFFF' : 'var(--portal-text)',
            fontWeight: 800,
            fontSize: '0.84rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <ShieldCheck size={15} /> AMC Plans &amp; Pricing Models ({plans.length})
        </button>
      </div>

      {loading ? (
        <div className="portal-card" style={{ padding: '24px', borderRadius: '14px' }}>
          Loading 8-Phase projects &amp; AMC plans...
        </div>
      ) : subTab === 'phases' ? (
        <div style={{ display: 'grid', gap: '16px' }}>
          {/* Project Picker */}
          <div className="portal-card" style={{ padding: '16px', borderRadius: '14px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '0.9rem' }}>Select Client Project:</strong>
              <select
                value={activeProject?.id || ''}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', minWidth: '280px', fontWeight: 700 }}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.projectCode} — {p.title} ({p.clientUser?.fullName || 'Client'})
                  </option>
                ))}
              </select>
            </div>
            {activeProject && (
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0B5D6B' }}>
                Overall Progress: {activeProject.progressPct}% • AMC Status: {activeProject.lifecycle?.amc?.status || 'INACTIVE'}
              </div>
            )}
          </div>

          {!activeProject ? (
            <div className="portal-card" style={{ padding: '24px', borderRadius: '14px' }}>
              No client projects found yet.
            </div>
          ) : (
            <>
              {/* Warranty & AMC Quick Control */}
              <div className="portal-card" style={{ padding: '16px', borderRadius: '14px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <strong style={{ fontSize: '0.92rem' }}>Warranty &amp; Phase 8 (Paid AMC) Controls</strong>
                  <div style={{ fontSize: '0.76rem', color: 'var(--portal-text-muted)' }}>
                    Active AMC: {activeProject.lifecycle?.amc?.planName || 'None'} • Hours Used: {activeProject.lifecycle?.amc?.hoursUsed || 0} / {activeProject.lifecycle?.amc?.hoursIncluded || 0} hrs/mo
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    type="date"
                    value={warrantyInput}
                    onChange={(e) => setWarrantyInput(e.target.value)}
                    style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateWarrantyOrAmc({
                        warrantyEndsAt: warrantyInput ? new Date(warrantyInput).toISOString() : null,
                      })
                    }
                    style={{ padding: '8px 12px', borderRadius: '8px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
                  >
                    Save Warranty End Date
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateWarrantyOrAmc({
                        status: activeProject.lifecycle?.amc?.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                        startDate: new Date().toISOString(),
                        endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                        planName: activeProject.lifecycle?.amc?.planName || 'Admin Activated AMC',
                      })
                    }
                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #059669', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
                  >
                    {activeProject.lifecycle?.amc?.status === 'ACTIVE' ? 'Deactivate AMC' : 'Activate Paid AMC'}
                  </button>
                </div>
              </div>

              {/* 8 Phases List */}
              <div style={{ display: 'grid', gap: '12px' }}>
                {(activeProject.lifecycle?.phases || []).map((ph) => {
                  const key = `${activeProject.id}:${ph.phaseNumber}`;
                  const isCompleted = ph.status === 'COMPLETED';
                  const isInProgress = ph.status === 'IN_PROGRESS';

                  return (
                    <div
                      key={ph.phaseNumber}
                      className="portal-card"
                      style={{
                        padding: '16px 18px',
                        borderRadius: '14px',
                        borderLeft: `4px solid ${isCompleted ? '#059669' : isInProgress ? '#0B5D6B' : '#CBD5E1'}`,
                        display: 'grid',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span
                              style={{
                                padding: '3px 9px',
                                borderRadius: '999px',
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                background: isCompleted ? '#ECFDF5' : isInProgress ? '#E6F7FA' : '#F1F5F9',
                                color: isCompleted ? '#059669' : isInProgress ? '#0B5D6B' : '#64748B',
                              }}
                            >
                              {ph.status}
                            </span>
                            <strong style={{ fontSize: '0.96rem' }}>{ph.title}</strong>
                            <span style={{ fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>({ph.localTitle})</span>
                          </div>
                          <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--portal-text-muted)' }}>{ph.description}</p>
                        </div>

                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {(['PENDING', 'IN_PROGRESS', 'COMPLETED'] as PhaseStatus[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={savingKey === key}
                              onClick={() => handleUpdatePhase(activeProject.id, ph.phaseNumber, st)}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '8px',
                                border: ph.status === st ? 'none' : '1px solid #CBD5E1',
                                background:
                                  ph.status === st
                                    ? st === 'COMPLETED'
                                      ? '#059669'
                                      : st === 'IN_PROGRESS'
                                        ? '#0B5D6B'
                                        : '#475569'
                                    : '#FFFFFF',
                                color: ph.status === st ? '#FFFFFF' : '#0F172A',
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {st === 'PENDING' ? 'Pending' : st === 'IN_PROGRESS' ? 'Start Phase' : 'Complete'}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Automatic Start & End Timestamps */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '0.76rem', color: 'var(--portal-text-muted)' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <Clock size={13} color="#0B5D6B" /> <strong>Start:</strong> {fmtDateTime(ph.startedAt)}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <CheckCircle2 size={13} color="#059669" /> <strong>End:</strong> {fmtDateTime(ph.endedAt)}
                        </span>
                        {ph.updatedBy && (
                          <span>
                            <strong>Last Updated By:</strong> {ph.updatedBy}
                          </span>
                        )}
                      </div>

                      {/* Admin Note to Client */}
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <input
                          type="text"
                          value={phaseNotes[key] ?? ''}
                          onChange={(e) => setPhaseNotes((prev) => ({ ...prev, [key]: e.target.value }))}
                          placeholder="Enter live update note for client (shown in Client Portal)..."
                          style={{ flex: '1 1 260px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                        />
                        <button
                          type="button"
                          disabled={savingKey === key}
                          onClick={() => handleUpdatePhase(activeProject.id, ph.phaseNumber, ph.status, phaseNotes[key] ?? '')}
                          style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
                        >
                          {savingKey === key ? 'Saving...' : 'Save Note'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {/* Create AMC Plan Form */}
          <form onSubmit={handleCreatePlan} className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'grid', gap: '12px' }}>
            <strong style={{ fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={16} color="#0B5D6B" /> Create New AMC Plan (3 Billing Models Supported)
            </strong>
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
                <option value="TIERED">Tiered Plan (Fixed Package)</option>
                <option value="PERCENTAGE">Percentage Model (% of Project Cost)</option>
                <option value="HOURLY">Hourly Retainer Model</option>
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
                placeholder="Minor Changes Hrs / Month"
                style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
              />
            </div>
            <input
              type="text"
              value={newPlan.summary}
              onChange={(e) => setNewPlan({ ...newPlan, summary: e.target.value })}
              placeholder="Short summary for clients..."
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
              style={{ justifySelf: 'start', padding: '10px 18px', borderRadius: '10px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
            >
              {savingKey === 'create-plan' ? 'Publishing...' : '+ Add AMC Plan'}
            </button>
          </form>

          {/* Existing AMC Plans */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
            {plans.map((plan) => (
              <div key={plan.id} className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '10px', opacity: plan.active ? 1 : 0.65 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.68rem', fontWeight: 800 }}>
                    {plan.billingModel}
                  </span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: plan.active ? '#059669' : '#E11D48' }}>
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
                  • {plan.includedHoursPerMonth} hrs/mo minor updates • {plan.backupFrequency}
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
