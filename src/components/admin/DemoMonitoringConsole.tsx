'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import '@/styles/admin-monitoring.css';

interface StoreMetrics {
  totalActiveSessions: number;
  maxCapacity: number;
  evictedCount: number;
  expiredPurgedCount: number;
  approximateMemoryBytes: number;
  isPaused: boolean;
  totalCreatedCount: number;
}

interface AdminSessionSummary {
  maskedId: string;
  rawSessionId: string;
  projectSlug: string;
  createdAt: number;
  lastAccessedAt: number;
  expiresAt: number;
  remainingSeconds: number;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  outboxCount: number;
  estimatedMemoryKb: number;
}

interface AdminAuditEvent {
  id: string;
  action: string;
  details: string;
  timestamp: number;
}

interface AdminUser {
  userId: string;
  email: string;
  role: string;
  fullName: string;
}

export default function DemoMonitoringConsole({ embedded = false }: { embedded?: boolean }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [metrics, setMetrics] = useState<StoreMetrics | null>(null);
  const [sessions, setSessions] = useState<AdminSessionSummary[]>([]);
  const [projectDistribution, setProjectDistribution] = useState<Record<string, number>>({});
  const [auditEvents, setAuditEvents] = useState<AdminAuditEvent[]>([]);
  const [isActionPending, setIsActionPending] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/demo-monitoring');
      if (res.status === 401 || res.status === 403) {
        setUnauthorized(true);
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (!data.success) {
        setError(data.message || 'Failed to load monitoring data');
        setLoading(false);
        return;
      }

      setUser(data.user);
      setMetrics(data.metrics);
      setSessions(data.sessions);
      setProjectDistribution(data.projectDistribution || {});
      setAuditEvents(data.auditEvents || []);
      setError(null);
      setUnauthorized(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchData();
    }, 5000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchData]);

  const handleAction = async (action: string, payload?: Record<string, unknown>) => {
    setIsActionPending(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/admin/demo-monitoring', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage(data.message || `Action ${action} completed successfully.`);
        await fetchData();
      } else {
        setError(data.message || `Action ${action} failed.`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Action request failed');
    } finally {
      setIsActionPending(false);
    }
  };

  if (unauthorized) {
    return (
      <div className="adm-monitoring-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="adm-panel" style={{ maxWidth: 480, textAlign: 'center', padding: 40 }}>
          <div style={{ color: '#ef4444', fontSize: 48, marginBottom: 16 }}>🔒</div>
          <h2 style={{ color: '#ffffff', margin: '0 0 12px 0' }}>Access Restricted</h2>
          <p style={{ color: '#94a3b8', fontSize: 14, marginBottom: 24 }}>
            The Sandbox Demo Monitoring & Control Console requires authenticated <strong>SUPER_ADMIN</strong> or <strong>MANAGER</strong> credentials.
          </p>
          <Link href="/portal/login" className="adm-btn adm-btn-primary">
            Sign In to Enterprise Portal
          </Link>
        </div>
      </div>
    );
  }

  const capacityPct = metrics ? Math.round((metrics.totalActiveSessions / metrics.maxCapacity) * 100) : 0;
  const memoryKb = metrics ? Math.round(metrics.approximateMemoryBytes / 1024) : 0;

  return (
    <div className="adm-monitoring-container">
      {/* Top Header */}
      <header className="adm-header">
        <div className="adm-header-title">
          <h1>
            <span>🛡️</span> Sandbox Demo Monitoring & Control
            {metrics?.isPaused ? (
              <span className="adm-badge adm-badge-paused">PROVISIONING PAUSED</span>
            ) : (
              <span className="adm-badge adm-badge-active">SYSTEM OPERATIONAL</span>
            )}
          </h1>
          <p>
            Real-time memory store telemetry, tenant isolation controls, and guest session lifecycle management.
          </p>
        </div>
        <div className="adm-header-actions">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`adm-btn ${autoRefresh ? 'adm-btn-secondary' : 'adm-btn-secondary'}`}
            title="Toggle 5-second automatic telemetry polling"
          >
            {autoRefresh ? '⚡ Live Refresh: ON' : '⏸️ Live Refresh: OFF'}
          </button>
          <button
            onClick={() => fetchData()}
            disabled={isActionPending}
            className="adm-btn adm-btn-secondary"
          >
            🔄 Refresh Now
          </button>
          {!embedded && (
            <Link href="/portal/super-admin" className="adm-btn adm-btn-secondary">
              ← Back to Portal
            </Link>
          )}
        </div>
      </header>

      {/* Status or Alert Banners */}
      {statusMessage && (
        <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#34d399', padding: '10px 16px', borderRadius: 6, marginBottom: 20, fontSize: 13, display: 'flex', justifyContent: 'space-between' }}>
          <span>✓ {statusMessage}</span>
          <button onClick={() => setStatusMessage(null)} style={{ background: 'none', border: 'none', color: '#34d399', cursor: 'pointer' }}>✕</button>
        </div>
      )}
      {error && (
        <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', padding: '10px 16px', borderRadius: 6, marginBottom: 20, fontSize: 13, display: 'flex', justifyContent: 'space-between' }}>
          <span>⚠ {error}</span>
          <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer' }}>✕</button>
        </div>
      )}

      {/* KPI Metrics */}
      <section className="adm-kpi-grid">
        <div className="adm-kpi-card">
          <div className="adm-kpi-label">
            <span>Active Sessions</span>
            <span>{capacityPct}%</span>
          </div>
          <div className="adm-kpi-value">
            {metrics ? `${metrics.totalActiveSessions} / ${metrics.maxCapacity}` : '—'}
          </div>
          <div className="adm-progress-bar-bg">
            <div
              className="adm-progress-bar-fill"
              style={{
                width: `${Math.min(capacityPct, 100)}%`,
                background: capacityPct > 80 ? '#ef4444' : capacityPct > 50 ? '#f59e0b' : '#3b82f6',
              }}
            />
          </div>
          <div className="adm-kpi-sub">
            {metrics?.totalCreatedCount || 0} total sessions provisioned
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-label">Estimated Memory</div>
          <div className="adm-kpi-value">
            {memoryKb < 1024 ? `${memoryKb} KB` : `${(memoryKb / 1024).toFixed(2)} MB`}
          </div>
          <div className="adm-progress-bar-bg">
            <div
              className="adm-progress-bar-fill"
              style={{
                width: `${Math.min((memoryKb / (50 * 1024)) * 100, 100)}%`,
                background: '#10b981',
              }}
            />
          </div>
          <div className="adm-kpi-sub">Soft Ceiling: 50.0 MB</div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-label">Evicted / Purged</div>
          <div className="adm-kpi-value">
            {metrics ? `${metrics.evictedCount} / ${metrics.expiredPurgedCount}` : '—'}
          </div>
          <div className="adm-kpi-sub">
            LRU Evictions: {metrics?.evictedCount || 0} | Expired: {metrics?.expiredPurgedCount || 0}
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-label">Admin Operator</div>
          <div className="adm-kpi-value" style={{ fontSize: 18, color: '#38bdf8' }}>
            {user ? user.fullName || user.email : 'Verifying...'}
          </div>
          <div className="adm-kpi-sub">
            Role: <strong>{user?.role || '—'}</strong>
          </div>
        </div>
      </section>

      {/* Global Control Bar */}
      <section className="adm-panel" style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8' }}>PLATFORM ACTIONS:</span>
          {metrics?.isPaused ? (
            <button
              onClick={() => handleAction('RESUME_PLATFORM')}
              disabled={isActionPending}
              className="adm-btn adm-btn-primary"
            >
              ▶ Resume Guest Provisioning
            </button>
          ) : (
            <button
              onClick={() => handleAction('PAUSE_PLATFORM')}
              disabled={isActionPending}
              className="adm-btn adm-btn-warning"
            >
              ⏸ Pause Guest Provisioning
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={() => handleAction('PURGE_EXPIRED')}
            disabled={isActionPending}
            className="adm-btn adm-btn-secondary"
            title="Clean out all expired and revoked records"
          >
            🧹 Purge Expired
          </button>
          <button
            onClick={() => handleAction('CLEANUP_INACTIVE')}
            disabled={isActionPending}
            className="adm-btn adm-btn-secondary"
            title="Evict sessions idle past 20 minutes"
          >
            ⏱ Prune Inactive (&gt;20m)
          </button>
        </div>
      </section>

      {/* Main Grid: Active Sessions & Telemetry Sidebar */}
      <div className="adm-content-grid">
        {/* Left Column: Active Sessions Table */}
        <div className="adm-panel">
          <div className="adm-panel-header">
            <h2 className="adm-panel-title">
              Active Ephemeral Guest Sessions ({sessions.length})
            </h2>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Isolated in-memory tenants
            </span>
          </div>

          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Loading session store...</div>
          ) : sessions.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
              No active guest sessions running. Visitors exploring portfolio applications will appear here.
            </div>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Masked ID</th>
                    <th>Application</th>
                    <th>Remaining TTL</th>
                    <th>Outbox</th>
                    <th>Est. Size</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s) => (
                    <tr key={s.rawSessionId}>
                      <td>
                        <span className="adm-code">{s.maskedId}</span>
                      </td>
                      <td>
                        <strong style={{ color: '#f8fafc' }}>{s.projectSlug}</strong>
                      </td>
                      <td>
                        {s.remainingSeconds > 0 ? (
                          <span style={{ color: s.remainingSeconds < 300 ? '#f87171' : '#34d399', fontFamily: 'monospace' }}>
                            {Math.floor(s.remainingSeconds / 60)}m {s.remainingSeconds % 60}s
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>Expired</span>
                        )}
                      </td>
                      <td>
                        {s.outboxCount > 0 ? (
                          <span style={{ color: '#38bdf8', fontWeight: 600 }}>{s.outboxCount} event{s.outboxCount > 1 ? 's' : ''}</span>
                        ) : (
                          <span style={{ color: '#64748b' }}>0</span>
                        )}
                      </td>
                      <td>{s.estimatedMemoryKb} KB</td>
                      <td>
                        <span
                          className={`adm-badge ${
                            s.status === 'ACTIVE'
                              ? 'adm-badge-active'
                              : s.status === 'REVOKED'
                              ? 'adm-badge-revoked'
                              : 'adm-badge-expired'
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td>
                        {s.status === 'ACTIVE' && (
                          <button
                            onClick={() => handleAction('REVOKE_SESSION', { sessionId: s.rawSessionId })}
                            disabled={isActionPending}
                            className="adm-btn adm-btn-danger adm-btn-sm"
                            title="Instantly revoke this guest session and discard volatile state"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Column: Project Distribution & Audit Log */}
        <div>
          {/* Project Distribution */}
          <div className="adm-panel">
            <div className="adm-panel-header">
              <h2 className="adm-panel-title">Active Projects Breakdown</h2>
            </div>
            {Object.keys(projectDistribution).length === 0 ? (
              <p style={{ color: '#64748b', fontSize: 13, margin: 0 }}>No active session distribution.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {Object.entries(projectDistribution).map(([slug, count]) => (
                  <div key={slug} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                    <span style={{ color: '#cbd5e1' }}>{slug}</span>
                    <span style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', padding: '2px 8px', borderRadius: 4, fontWeight: 600, fontSize: 12 }}>
                      {count} session{count > 1 ? 's' : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Real-time Audit Feed */}
          <div className="adm-panel">
            <div className="adm-panel-header">
              <h2 className="adm-panel-title">Audit Trail</h2>
              <span style={{ fontSize: 11, color: '#64748b' }}>Last 50 events</span>
            </div>
            <div className="adm-audit-list">
              {auditEvents.length === 0 ? (
                <p style={{ color: '#64748b', fontSize: 13, margin: 0 }}>No audit events logged yet.</p>
              ) : (
                auditEvents.map((evt) => (
                  <div key={evt.id} className="adm-audit-item">
                    <div className="adm-audit-action">
                      <span>{evt.action}</span>
                      <span className="adm-audit-time">
                        {new Date(evt.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="adm-audit-details">{evt.details}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
