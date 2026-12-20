'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  HardDrive,
  Lock,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import type { AmcPlan, ProjectLifecycleRecord } from '@/lib/project-phases';

interface ClientProjectItem {
  id: string;
  projectCode: string;
  title: string;
  serviceCategory: string;
  status: string;
  progressPct: number;
  budget?: number | null;
  clientUpdateNote?: string | null;
  stagingUrl?: string | null;
  productionUrl?: string | null;
  milestones?: Array<{ id: string; title: string; isCompleted: boolean; dueDate?: string | null }>;
  lifecycle?: ProjectLifecycleRecord;
}

function fmtDateTime(iso: string | null): string {
  if (!iso) return 'Not started';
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

export default function ClientProjectsPhasesAndAmc({
  projects,
}: {
  projects: ClientProjectItem[];
}) {
  const router = useRouter();
  const [amcPlans, setAmcPlans] = useState<AmcPlan[]>([]);
  const [selectedProjectForAmc, setSelectedProjectForAmc] = useState<string>(projects[0]?.id || '');
  const [buyingPlanId, setBuyingPlanId] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchJsonSafe<{ plans?: AmcPlan[] }>('/api/portal/amc').then((res) => {
      if (res.ok && Array.isArray(res.data?.plans)) {
        setAmcPlans(res.data.plans);
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedProjectForAmc && projects.length > 0) {
      setSelectedProjectForAmc(projects[0].id);
    }
  }, [projects, selectedProjectForAmc]);

  const handleBuyAmc = async (plan: AmcPlan) => {
    const targetProjectId = selectedProjectForAmc || projects[0]?.id;
    if (!targetProjectId) {
      setErrorMsg('Please ensure you have an active project before purchasing AMC.');
      return;
    }
    setErrorMsg('');
    setBuyingPlanId(plan.id);
    const res = await fetchJsonSafe<{ success?: boolean; checkoutUrl?: string; error?: string }>(
      '/api/portal/amc',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'purchase_amc',
          projectId: targetProjectId,
          planId: plan.id,
        }),
      }
    );
    setBuyingPlanId('');
    if (res.ok && res.data?.checkoutUrl) {
      router.push(res.data.checkoutUrl);
    } else {
      setErrorMsg(res.data?.error || 'Could not initiate AMC checkout.');
    }
  };

  const targetProject = projects.find((p) => p.id === selectedProjectForAmc) || projects[0];
  const baseBudget = targetProject?.budget && targetProject.budget > 0 ? targetProject.budget : 100000;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {projects.length === 0 ? (
        <div className="portal-card" style={{ padding: '36px', textAlign: 'center', borderRadius: '14px' }}>
          <h3 style={{ margin: '0 0 6px' }}>No Active Projects Yet</h3>
          <p style={{ margin: 0, color: 'var(--portal-text-muted)', fontSize: '0.9rem' }}>
            Your 8-Phase project workspace appears here as soon as our team kicks off your build.
          </p>
        </div>
      ) : (
        projects.map((p) => {
          const phases = p.lifecycle?.phases || [];
          const amc = p.lifecycle?.amc;
          const completedCount = phases.filter((ph) => ph.status === 'COMPLETED').length;

          return (
            <div key={p.id} className="portal-card" style={{ padding: '22px', borderRadius: '16px', display: 'grid', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B' }}>
                    {p.projectCode} • {p.serviceCategory}
                  </span>
                  <h3 style={{ margin: '4px 0 0', fontSize: '1.25rem', fontWeight: 800 }}>{p.title}</h3>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      padding: '5px 12px',
                      borderRadius: '999px',
                      background: amc?.status === 'ACTIVE' ? '#ECFDF5' : '#E6F7FA',
                      color: amc?.status === 'ACTIVE' ? '#059669' : '#0B5D6B',
                      fontWeight: 800,
                      fontSize: '0.75rem',
                    }}
                  >
                    AMC: {amc?.status || 'INACTIVE'}
                  </span>
                  <span style={{ padding: '5px 12px', borderRadius: '999px', background: '#ECFDF5', color: '#059669', fontWeight: 800, fontSize: '0.78rem' }}>
                    {completedCount}/8 Phases • {p.progressPct}%
                  </span>
                </div>
              </div>

              <div style={{ height: '10px', borderRadius: '999px', background: '#E2ECEF', overflow: 'hidden' }}>
                <div style={{ width: `${p.progressPct}%`, height: '100%', background: 'linear-gradient(90deg, #0B5D6B, #45C4D6)', transition: 'width 0.3s ease' }} />
              </div>

              {p.clientUpdateNote && (
                <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.84rem', fontWeight: 600 }}>
                  Latest Team Update: {p.clientUpdateNote}
                </div>
              )}

              {/* 8-Phase Timeline */}
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  8-Phase Software Engineering &amp; AMC Lifecycle (Live Admin Updates)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px' }}>
                  {phases.map((ph) => {
                    const isDone = ph.status === 'COMPLETED';
                    const isActive = ph.status === 'IN_PROGRESS';
                    return (
                      <div
                        key={ph.phaseNumber}
                        style={{
                          padding: '13px 14px',
                          borderRadius: '12px',
                          border: `1px solid ${isDone ? '#A7F3D0' : isActive ? '#45C4D6' : 'var(--portal-border, #E2ECEF)'}`,
                          background: isDone ? 'rgba(5, 150, 105, 0.04)' : isActive ? 'rgba(69, 196, 214, 0.07)' : 'transparent',
                          display: 'grid',
                          gap: '6px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '999px',
                              fontSize: '0.66rem',
                              fontWeight: 800,
                              background: isDone ? '#ECFDF5' : isActive ? '#E6F7FA' : '#F1F5F9',
                              color: isDone ? '#059669' : isActive ? '#0B5D6B' : '#64748B',
                            }}
                          >
                            {ph.status}
                          </span>
                          <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748B' }}>
                            Phase {ph.phaseNumber}/8
                          </span>
                        </div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 800 }}>{ph.title}</div>
                        <div style={{ fontSize: '0.74rem', color: '#0B5D6B', fontWeight: 600 }}>{ph.localTitle}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)', lineHeight: 1.45 }}>{ph.description}</div>

                        <div style={{ borderTop: '1px dashed var(--portal-border, #E2ECEF)', paddingTop: '6px', marginTop: '2px', fontSize: '0.7rem', color: 'var(--portal-text-muted)', display: 'grid', gap: '2px' }}>
                          <span>
                            <Clock size={11} style={{ display: 'inline', marginRight: '4px' }} />
                            <strong>Start:</strong> {fmtDateTime(ph.startedAt)}
                          </span>
                          <span>
                            <CheckCircle2 size={11} style={{ display: 'inline', marginRight: '4px', color: isDone ? '#059669' : '#94A3B8' }} />
                            <strong>End:</strong> {ph.endedAt ? fmtDateTime(ph.endedAt) : isActive ? 'In Progress' : '—'}
                          </span>
                        </div>

                        {((ph.notes && ph.notes.length > 0) || ph.note) && (
                          <div style={{ display: 'grid', gap: '4px', marginTop: '2px' }}>
                            {(ph.notes && ph.notes.length > 0
                              ? ph.notes.slice(0, 3)
                              : [{ id: 'single', text: ph.note, by: ph.updatedBy || 'Team', at: ph.updatedAt || '' }]
                            ).map((n, idx) => (
                              <div
                                key={n.id}
                                style={{
                                  padding: '6px 8px',
                                  borderRadius: '8px',
                                  background: idx === 0 ? '#E6F7FA' : 'var(--portal-bg, #F8FAFC)',
                                  color: idx === 0 ? '#0B5D6B' : 'var(--portal-text-muted)',
                                  fontSize: '0.72rem',
                                  fontWeight: idx === 0 ? 700 : 500,
                                  borderLeft: idx === 0 ? '2.5px solid #0B5D6B' : '2.5px solid #CBD5E1',
                                }}
                              >
                                {idx === 0 ? `Latest Note: ${n.text}` : n.text}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                {p.stagingUrl && (
                  <a href={p.stagingUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#0B5D6B', fontWeight: 700, fontSize: '0.84rem' }}>
                    Preview Staging Link <ExternalLink size={14} />
                  </a>
                )}
                {p.productionUrl && (
                  <a href={p.productionUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#059669', fontWeight: 700, fontSize: '0.84rem' }}>
                    Live Production Link <ExternalLink size={14} />
                  </a>
                )}
              </div>
            </div>
          );
        })
      )}

      {/* AMC Benefits & Self-Serve Purchase Section */}
      <div className="portal-card" style={{ padding: '22px', borderRadius: '16px', display: 'grid', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 10px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.7rem', fontWeight: 800 }}>
              <ShieldCheck size={13} /> PHASE 8 • ANNUAL MAINTENANCE CONTRACT (AMC)
            </span>
            <h3 style={{ margin: '6px 0 2px', fontSize: '1.2rem', fontWeight: 800 }}>
              Protect &amp; Scale Your Software With Official SapCod AMC
            </h3>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--portal-text-muted)' }}>
              Once your free warranty period ends, activate an AMC plan to keep your software fast, backed up, and secure 24/7.
            </p>
          </div>
          {projects.length > 0 && (
            <select
              value={selectedProjectForAmc}
              onChange={(e) => setSelectedProjectForAmc(e.target.value)}
              style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid #0B5D6B', fontWeight: 700, fontSize: '0.82rem' }}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  For: {p.projectCode} — {p.title}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* 3 AMC Benefit Categories */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
          {[
            {
              icon: Lock,
              title: '1. Technical Maintenance & Security',
              sub: 'Security & Uptime',
              items: [
                'Regular framework, plugin & server updates',
                'Malware protection, SSL & security patches',
                '24/7 downtime monitoring & rapid crash recovery',
              ],
            },
            {
              icon: HardDrive,
              title: '2. Backup & Data Management',
              sub: 'Cloud Backups',
              items: [
                'Automated Daily or Weekly encrypted cloud backups',
                'Instant disaster recovery in case of failure',
                'Database health & restore verification',
              ],
            },
            {
              icon: Wrench,
              title: '3. Minor Changes & Content Updates',
              sub: 'Monthly Updates',
              items: [
                '2 to 10+ dedicated engineering hours/month',
                'Fast text, image, banner & small form updates',
                'Priority portal ticket resolution',
              ],
            },
          ].map((cat) => (
            <div key={cat.title} style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--portal-border, #E2ECEF)', background: 'var(--portal-bg, #F8FAFC)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 800, fontSize: '0.88rem', color: '#0B5D6B' }}>
                <cat.icon size={15} /> {cat.title}
              </div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--portal-text-muted)', marginBottom: '8px' }}>{cat.sub}</div>
              <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '0.76rem', color: 'var(--portal-text-muted)', display: 'grid', gap: '4px' }}>
                {cat.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {errorMsg && (
          <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#FFF1F2', color: '#E11D48', fontWeight: 700, fontSize: '0.82rem' }}>
            {errorMsg}
          </div>
        )}

        {/* Buyable AMC Plans */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '14px' }}>
          {amcPlans.map((plan) => {
            const calculatedPrice =
              plan.billingModel === 'PERCENTAGE'
                ? Math.max(5000, Math.round((baseBudget * (plan.percentageRate || 15)) / 100))
                : plan.priceInr;
            return (
              <div
                key={plan.id}
                style={{
                  padding: '18px',
                  borderRadius: '14px',
                  border: plan.popular ? '2px solid #0B5D6B' : '1px solid var(--portal-border, #E2ECEF)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <span style={{ alignSelf: 'start', padding: '3px 9px', borderRadius: '999px', background: plan.popular ? '#0B5D6B' : '#E6F7FA', color: plan.popular ? '#FFFFFF' : '#0B5D6B', fontSize: '0.68rem', fontWeight: 800 }}>
                  {plan.badge || plan.billingModel}
                </span>
                <strong style={{ fontSize: '1rem' }}>{plan.name}</strong>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0B5D6B' }}>
                  ₹{calculatedPrice.toLocaleString('en-IN')}
                  <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--portal-text-muted)' }}>
                    {' '}
                    / {plan.billingCycle.toLowerCase()}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>{plan.summary}</p>
                <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '0.76rem', color: 'var(--portal-text-muted)', display: 'grid', gap: '4px' }}>
                  {plan.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={buyingPlanId === plan.id || projects.length === 0}
                  onClick={() => handleBuyAmc(plan)}
                  style={{
                    marginTop: 'auto',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#059669',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  {buyingPlanId === plan.id ? 'Preparing Checkout...' : 'Buy AMC & Pay Now →'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
