'use client';

import React, { useEffect, useState } from 'react';
import { Check, Shield, UserCheck, Users } from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import type { StaffPermissionKey } from '@/lib/team-permissions-store';

interface TeamMember {
  id: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  staffProfile?: {
    department?: string;
    designation?: string;
    escalationLevel?: string;
  } | null;
  permissions?: StaffPermissionKey[];
}

interface CrmLead {
  key: string;
  leadType: 'QUOTE' | 'INQUIRY' | 'APPOINTMENT';
  ref: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  meta: string;
  assignedToUserId: string;
  assignedToName: string;
  status: string;
  notes: string;
  createdAt: string;
}

const LEAD_STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL_SENT', 'CONVERTED', 'LOST'];

export default function TeamBuilderManager() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [allPerms, setAllPerms] = useState<{ key: StaffPermissionKey; label: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [subTab, setSubTab] = useState<'team' | 'leads'>('team');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'STAFF',
    department: 'DEVELOPER',
    designation: 'Software Engineer',
  });

  const loadData = async () => {
    setLoading(true);
    const [usersRes, crmRes] = await Promise.all([
      fetchJsonSafe<{ users?: TeamMember[] }>('/api/portal/users'),
      fetchJsonSafe<{
        staffMembers?: TeamMember[];
        leads?: CrmLead[];
        allPermissions?: { key: StaffPermissionKey; label: string }[];
      }>('/api/portal/team-crm'),
    ]);

    if (crmRes.ok && crmRes.data) {
      if (crmRes.data.allPermissions) setAllPerms(crmRes.data.allPermissions);
      if (crmRes.data.leads) setLeads(crmRes.data.leads);
    }

    if (usersRes.ok && usersRes.data?.users) {
      const staffMap = new Map<string, TeamMember>();
      (crmRes.data?.staffMembers || []).forEach((s) => staffMap.set(s.id, s));
      const nonClients = usersRes.data.users
        .filter((u) => u.role !== 'CLIENT')
        .map((u) => ({
          ...u,
          permissions: staffMap.get(u.id)?.permissions || ['leads', 'projects', 'tickets', 'chat'],
        }));
      setMembers(nonClients);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/portal/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok && res.data?.success) {
      setForm({ fullName: '', email: '', password: '', role: 'STAFF', department: 'DEVELOPER', designation: 'Software Engineer' });
      setNotice('Team member created & ready to log in!');
      loadData();
    } else {
      setNotice(res.data?.error || 'Could not create team member.');
    }
  };

  const toggleActive = async (m: TeamMember) => {
    await fetchJsonSafe('/api/portal/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: m.id, isActive: !m.isActive }),
    });
    loadData();
  };

  const togglePermission = async (member: TeamMember, permKey: StaffPermissionKey) => {
    const current = member.permissions || [];
    const next = current.includes(permKey)
      ? current.filter((p) => p !== permKey)
      : [...current, permKey];

    setMembers((prev) => prev.map((m) => (m.id === member.id ? { ...m, permissions: next } : m)));

    await fetchJsonSafe('/api/portal/team-crm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_permissions',
        userId: member.id,
        permissions: next,
      }),
    });
    setNotice(`Updated permissions for ${member.fullName}.`);
  };

  const handleAssignLead = async (
    leadKey: string,
    assignedToUserId: string,
    status: string,
    notes: string
  ) => {
    const res = await fetchJsonSafe<{ success?: boolean }>('/api/portal/team-crm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'assign_lead',
        leadKey,
        assignedToUserId,
        status,
        notes,
      }),
    });
    if (res.ok && res.data?.success) {
      setNotice('Lead assignment & CRM status saved.');
      loadData();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Sub-navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800 }}>Team Builder, Role Permissions &amp; Staff CRM</h3>
          <p style={{ margin: '3px 0 0', fontSize: '0.84rem', color: 'var(--portal-text-muted)' }}>
            Create team members, control exactly what each member can access, and assign leads directly to staff.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setSubTab('team')}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: subTab === 'team' ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
              background: subTab === 'team' ? '#E6F7FA' : '#FFFFFF',
              color: '#0B5D6B',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Users size={15} /> Team &amp; Permissions ({members.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('leads')}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: subTab === 'leads' ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
              background: subTab === 'leads' ? '#E6F7FA' : '#FFFFFF',
              color: '#0B5D6B',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <UserCheck size={15} /> Staff Lead Assignment ({leads.length})
          </button>
        </div>
      </div>

      {notice && (
        <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.84rem' }}>
          {notice}
        </div>
      )}

      {subTab === 'team' ? (
        <div className="portal-card" style={{ padding: '20px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <form
            onSubmit={handleAddMember}
            style={{
              padding: '16px',
              borderRadius: '12px',
              background: '#F4FAFB',
              border: '1px solid #E2ECEF',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
              gap: '10px',
              alignItems: 'end',
            }}
          >
            <input type="text" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Full Name *" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email ID *" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
            <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password *" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}>
              <option value="STAFF">Staff Member</option>
              <option value="MANAGER">Manager</option>
            </select>
            <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}>
              <option value="DEVELOPER">Developer</option>
              <option value="SUPPORT">Support</option>
              <option value="SALES">Sales</option>
              <option value="AI_TRADING">AI &amp; Algo</option>
              <option value="MARKETING">Marketing</option>
            </select>
            <button type="submit" style={{ padding: '10px 14px', borderRadius: '8px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
              + Add Team Member
            </button>
          </form>

          {loading ? (
            <p style={{ fontSize: '0.88rem', opacity: 0.7 }}>Loading team...</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {members.map((m) => (
                <div key={m.id} style={{ padding: '16px', borderRadius: '14px', border: '1px solid #E2ECEF', background: '#FFFFFF' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: m.role !== 'SUPER_ADMIN' ? '12px' : 0 }}>
                    <div>
                      <strong style={{ color: '#0F172A', fontSize: '0.96rem' }}>{m.fullName}</strong>{' '}
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B' }}>{m.role}</span>
                      <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '2px' }}>
                        {m.email} {m.staffProfile?.department ? `• ${m.staffProfile.department}` : ''}
                      </div>
                    </div>
                    {m.role !== 'SUPER_ADMIN' && (
                      <button
                        type="button"
                        onClick={() => toggleActive(m)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '999px',
                          border: 'none',
                          background: m.isActive ? '#ECFDF5' : '#FFF1F2',
                          color: m.isActive ? '#059669' : '#E11D48',
                          fontWeight: 700,
                          fontSize: '0.74rem',
                          cursor: 'pointer',
                        }}
                      >
                        {m.isActive ? 'Active' : 'Disabled'}
                      </button>
                    )}
                  </div>

                  {m.role !== 'SUPER_ADMIN' && allPerms.length > 0 && (
                    <div style={{ padding: '10px 12px', borderRadius: '10px', background: '#F4FAFB', border: '1px solid #E2ECEF' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '8px', textTransform: 'uppercase' }}>
                        <Shield size={13} /> Role Access Permissions (Click to Toggle)
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {allPerms.map((p) => {
                          const enabled = (m.permissions || []).includes(p.key);
                          return (
                            <button
                              key={p.key}
                              type="button"
                              onClick={() => togglePermission(m, p.key)}
                              style={{
                                padding: '5px 10px',
                                borderRadius: '999px',
                                border: enabled ? '1px solid #45C4D6' : '1px solid #CBD5E1',
                                background: enabled ? '#E6F7FA' : '#FFFFFF',
                                color: enabled ? '#0B5D6B' : '#64748B',
                                fontWeight: 700,
                                fontSize: '0.74rem',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              {enabled && <Check size={12} />}
                              {p.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="portal-card" style={{ padding: '20px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {leads.length === 0 ? (
            <p style={{ fontSize: '0.88rem', opacity: 0.7 }}>No leads or quotes yet.</p>
          ) : (
            leads.map((lead) => (
              <div
                key={lead.key}
                style={{
                  padding: '14px 16px',
                  borderRadius: '12px',
                  border: '1px solid #E2ECEF',
                  background: '#FFFFFF',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                  gap: '12px',
                  alignItems: 'center',
                }}
              >
                <div>
                  <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B' }}>
                    {lead.leadType} • {lead.ref}
                  </span>
                  <div style={{ fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>{lead.name}</div>
                  <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                    {lead.email} • {lead.phone}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#0B5D6B', fontWeight: 600, marginTop: '2px' }}>
                    {lead.service} ({lead.meta})
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#64748B', marginBottom: '4px' }}>Assign to Team Member</label>
                  <select
                    value={lead.assignedToUserId}
                    onChange={(e) => handleAssignLead(lead.key, e.target.value, lead.status, lead.notes)}
                    style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', fontWeight: 600 }}
                  >
                    <option value="">-- Unassigned --</option>
                    {members
                      .filter((m) => m.isActive)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.fullName} ({m.role})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#64748B', marginBottom: '4px' }}>CRM Status</label>
                  <select
                    value={lead.status}
                    onChange={(e) => handleAssignLead(lead.key, lead.assignedToUserId, e.target.value, lead.notes)}
                    style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem', fontWeight: 700 }}
                  >
                    {LEAD_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
