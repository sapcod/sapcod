'use client';

import React, { useState, useEffect } from 'react';

interface TeamMember {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: string;
  phone?: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
  team?: {
    id: string;
    name: string;
  };
  _count?: {
    assignedLeads: number;
    proposals: number;
    dailyActivities: number;
  };
}

export default function TeamPage() {
  const [users, setUsers] = useState<TeamMember[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<TeamMember | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
    role: 'SALES_EXECUTIVE',
    phone: '',
    teamId: '',
  });

  const loadTeam = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/acquisition/team');
      const data = await res.json();
      if (data.success) {
        setUsers(data.users || []);
        setTeams(data.teams || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeam();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/acquisition/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setCreateModalOpen(false);
        setForm({
          fullName: '',
          username: '',
          email: '',
          password: '',
          role: 'SALES_EXECUTIVE',
          phone: '',
          teamId: '',
        });
        loadTeam();
      } else {
        alert(data.error || 'Failed to create team member');
      }
    } catch (err) {
      alert('Network error creating team member');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (user: TeamMember) => {
    const nextStatus = !user.isActive;
    if (!confirm(`Are you sure you want to ${nextStatus ? 'activate' : 'suspend'} ${user.fullName}?`)) {
      return;
    }
    try {
      const res = await fetch('/api/acquisition/team', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: user.id, isActive: nextStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setUsers((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, isActive: nextStatus } : u))
        );
      } else {
        alert(data.error || 'Failed to update user status');
      }
    } catch (err) {
      alert('Error updating user');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/acquisition/team', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedUser.id, newPassword }),
      });
      const data = await res.json();
      if (data.success) {
        alert(`Password reset successfully for ${selectedUser.fullName}`);
        setResetModalOpen(false);
        setNewPassword('');
      } else {
        alert(data.error || 'Failed to reset password');
      }
    } catch (err) {
      alert('Error resetting password');
    } finally {
      setSubmitting(false);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return <span className="acq-badge acq-badge-red"><i className="fas fa-crown"></i> Super Admin</span>;
      case 'ACQUISITION_ADMIN':
        return <span className="acq-badge acq-badge-purple"><i className="fas fa-user-shield"></i> Acq Admin</span>;
      case 'SALES_MANAGER':
        return <span className="acq-badge acq-badge-blue"><i className="fas fa-user-tie"></i> Sales Manager</span>;
      case 'SALES_EXECUTIVE':
        return <span className="acq-badge acq-badge-green"><i className="fas fa-user-check"></i> Sales Executive</span>;
      default:
        return <span className="acq-badge acq-badge-amber"><i className="fas fa-eye"></i> Viewer</span>;
    }
  };

  return (
    <div className="acq-main">
      <header className="acq-header">
        <div className="acq-header-title">
          <h1>Acquisition Fleet &amp; User Credentials</h1>
          <p>Super Admin control: Provision, suspend, and configure multi-user access</p>
        </div>
        <div>
          <button
            type="button"
            className="acq-btn-primary"
            onClick={() => setCreateModalOpen(true)}
          >
            <i className="fas fa-user-plus"></i> + Add Team Member
          </button>
        </div>
      </header>

      <div className="acq-content">
        {/* KPI Cards */}
        <div className="acq-grid-4">
          <div className="acq-card">
            <div className="acq-stat-lbl">Total Provisioned Users</div>
            <div className="acq-stat-val" style={{ color: '#38bdf8' }}>
              {users.length}
            </div>
            <div className="acq-stat-sub">
              <span className="acq-badge acq-badge-blue">Multi-role enabled</span>
            </div>
          </div>

          <div className="acq-card">
            <div className="acq-stat-lbl">Active Fleet Members</div>
            <div className="acq-stat-val" style={{ color: '#10b981' }}>
              {users.filter((u) => u.isActive).length}
            </div>
            <div className="acq-stat-sub">
              <span className="acq-badge acq-badge-green">Operational</span>
            </div>
          </div>

          <div className="acq-card">
            <div className="acq-stat-lbl">Sales Executives</div>
            <div className="acq-stat-val" style={{ color: '#fbbf24' }}>
              {users.filter((u) => u.role === 'SALES_EXECUTIVE').length}
            </div>
            <div className="acq-stat-sub">
              <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Outreach reps</span>
            </div>
          </div>

          <div className="acq-card">
            <div className="acq-stat-lbl">Registered Fleets</div>
            <div className="acq-stat-val" style={{ color: '#a855f7' }}>
              {teams.length}
            </div>
            <div className="acq-stat-sub">
              <span className="acq-badge acq-badge-purple">Alpha Fleet</span>
            </div>
          </div>
        </div>

        {/* Team Members Table */}
        <div className="acq-card">
          <div className="acq-card-header">
            <h3 className="acq-card-title">
              <i className="fas fa-users-gear" style={{ color: '#38bdf8' }}></i> Fleet Members
            </h3>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              {users.length} registered accounts
            </span>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
              <i className="fas fa-spinner fa-spin fa-2x"></i>
              <p style={{ marginTop: '10px' }}>Loading team members...</p>
            </div>
          ) : (
            <div className="acq-table-wrap">
              <table className="acq-table">
                <thead>
                  <tr>
                    <th>Member Details</th>
                    <th>Username</th>
                    <th>Role</th>
                    <th>Fleet / Team</th>
                    <th>Assigned Leads</th>
                    <th>Proposals Sent</th>
                    <th>Status</th>
                    <th>Last Active</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div style={{ fontWeight: 800, color: '#fff' }}>{u.fullName}</div>
                        <div style={{ fontSize: '0.76rem', color: '#94a3b8' }}>{u.email}</div>
                        {u.phone && <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{u.phone}</div>}
                      </td>
                      <td style={{ fontFamily: 'monospace', color: '#38bdf8' }}>
                        @{u.username}
                      </td>
                      <td>{getRoleBadge(u.role)}</td>
                      <td>{u.team?.name || 'Unassigned'}</td>
                      <td style={{ fontWeight: 700, color: '#fff' }}>
                        {u._count?.assignedLeads || 0}
                      </td>
                      <td style={{ fontWeight: 700, color: '#34d399' }}>
                        {u._count?.proposals || 0}
                      </td>
                      <td>
                        {u.isActive ? (
                          <span className="acq-badge acq-badge-green">
                            <i className="fas fa-check-circle"></i> Active
                          </span>
                        ) : (
                          <span className="acq-badge acq-badge-red">
                            <i className="fas fa-ban"></i> Suspended
                          </span>
                        )}
                      </td>
                      <td style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
                        {u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : 'Never'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="acq-btn-secondary"
                            style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                            title="Reset Password"
                            onClick={() => {
                              setSelectedUser(u);
                              setResetModalOpen(true);
                            }}
                          >
                            <i className="fas fa-key"></i> Reset
                          </button>
                          <button
                            type="button"
                            className="acq-btn-secondary"
                            style={{
                              padding: '4px 8px',
                              fontSize: '0.72rem',
                              color: u.isActive ? '#f87171' : '#34d399',
                            }}
                            title={u.isActive ? 'Suspend User' : 'Activate User'}
                            onClick={() => handleToggleActive(u)}
                          >
                            <i className={`fas ${u.isActive ? 'fa-pause' : 'fa-play'}`}></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create Team Member Modal */}
      {createModalOpen && (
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
              maxWidth: '560px',
              background: '#0e172e',
              border: '1px solid var(--acq-border-hover)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div className="acq-card-header">
              <h3 className="acq-card-title">
                <i className="fas fa-user-plus" style={{ color: '#38bdf8' }}></i> Provision New Team Member
              </h3>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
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
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="e.g. John Doe"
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
                    Username (Unique) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="e.g. jdoe"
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
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="e.g. john@sapcod.com"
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
                    Password (Min. 6 chars) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="••••••••"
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
                    System Role *
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  >
                    <option value="SUPER_ADMIN" style={{ background: '#0e172e' }}>Super Admin</option>
                    <option value="ACQUISITION_ADMIN" style={{ background: '#0e172e' }}>Acquisition Admin</option>
                    <option value="SALES_MANAGER" style={{ background: '#0e172e' }}>Sales Manager</option>
                    <option value="SALES_EXECUTIVE" style={{ background: '#0e172e' }}>Sales Executive</option>
                    <option value="VIEWER" style={{ background: '#0e172e' }}>Viewer (Read-Only)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Assign to Fleet
                  </label>
                  <select
                    value={form.teamId}
                    onChange={(e) => setForm({ ...form, teamId: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--acq-border)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  >
                    <option value="" style={{ background: '#0e172e' }}>-- No Team Assigned --</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id} style={{ background: '#0e172e' }}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                  Phone / WhatsApp (Optional)
                </label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 78380 20709"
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

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  className="acq-btn-secondary"
                  onClick={() => setCreateModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="acq-btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Provision Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {resetModalOpen && selectedUser && (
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
              maxWidth: '440px',
              background: '#0e172e',
              border: '1px solid var(--acq-border-hover)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
            }}
          >
            <div className="acq-card-header">
              <h3 className="acq-card-title">
                <i className="fas fa-key" style={{ color: '#fbbf24' }}></i> Reset Password: {selectedUser.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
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

            <form onSubmit={handleResetPassword}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                  New Password (Min. 6 chars) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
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

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  className="acq-btn-secondary"
                  onClick={() => setResetModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="acq-btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Resetting...' : 'Save New Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

