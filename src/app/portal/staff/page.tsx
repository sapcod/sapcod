'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import TeamChatWidget from '@/components/TeamChatWidget';
import TaskKanbanBoard from '@/components/TaskKanbanBoard';
import SlaCountdownBadge from '@/components/SlaCountdownBadge';
import ProjectDeliveryManager from '@/components/portal/ProjectDeliveryManager';
import BillingInvoicesManager from '@/components/portal/BillingInvoicesManager';
import LiveSupportDesk from '@/components/portal/LiveSupportDesk';
import { PortalBarChart, PortalPieChart } from '@/components/portal/PortalCharts';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import PortalNavBadge from '@/components/portal/PortalNavBadge';
import { useSeenTabBadges } from '@/lib/use-seen-badges';
import PortalPoweredByFooter from '@/components/portal/PortalPoweredByFooter';
import InPanelMeetingModal from '@/components/portal/InPanelMeetingModal';

interface TaskItem {
  id: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  escalationLevel: string;
  department: string;
  dueDate?: string;
  project?: { title: string; projectCode: string; progressPct?: number };
  assignedStaff?: { fullName: string };
  currentReviewer?: { fullName: string };
  escalationLogs?: { id: string; action: string; fromLevel: string; toLevel: string; comment?: string; createdAt: string }[];
}

interface TicketItem {
  id: string;
  ticketRef: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  clientUser?: { fullName: string; email: string };
  messages?: { id: string; message: string; aiDraftReply?: string; isStaff: boolean }[];
}

export default function StaffPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; fullName: string; email: string; role: string; department?: string; escalationLevel?: string } | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [activeDept, setActiveDept] = useState<string>('DEVELOPER');
  const [taskStatusFilter, setTaskStatusFilter] = useState<string>('ALL');
  const [taskSearch, setTaskSearch] = useState<string>('');
  const [taskViewMode, setTaskViewMode] = useState<'kanban' | 'table'>('kanban');
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [syncingTaskId, setSyncingTaskId] = useState<string | null>(null);
  const [myPermissions, setMyPermissions] = useState<string[]>(['leads', 'projects', 'tickets', 'chat']);
  const [assignedLeads, setAssignedLeads] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [activeMeeting, setActiveMeeting] = useState<{ title: string; link: string } | null>(null);
  const [leadEdits, setLeadEdits] = useState<Record<string, { status: string; notes: string }>>({});

  const [loading, setLoading] = useState(true);

  const getStaffBadge = useSeenTabBadges('staff', activeDept, {
    LEADS_CRM: assignedLeads.length,
    SUPPORT: tickets.filter((t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED').length,
    MEETINGS: appointments.filter((a) => a.status === 'BOOKED').length,
  });
  const [escalationNotice, setEscalationNotice] = useState<string>('');
  const [theme, setTheme] = useState<'dark' | 'light'>('light');

  // Ticket reply state
  const [replyTicketId, setReplyTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    const savedTheme = (localStorage.getItem('sapcod-fintech-theme') as 'dark' | 'light') || (localStorage.getItem('sapcod-theme') as 'dark' | 'light') || 'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    const handleThemeEvent = (e: any) => {
      const newTheme = e.detail?.theme || (localStorage.getItem('sapcod-theme') as 'dark' | 'light') || 'dark';
      setTheme(newTheme);
      document.documentElement.setAttribute('data-theme', newTheme);
    };

    window.addEventListener('sapcod-theme-change', handleThemeEvent);

    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (!data.authenticated || data.user.role === 'CLIENT') {
          router.push('/portal/login');
        } else {
          setUser(data.user);
          if (data.user.department) setActiveDept(data.user.department);
          loadStaffData();
        }
      })
      .catch(() => router.push('/portal/login'));

    return () => window.removeEventListener('sapcod-theme-change', handleThemeEvent);
  }, [router]);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem('sapcod-theme', nextTheme);
    window.dispatchEvent(new CustomEvent('sapcod-theme-change', { detail: { theme: nextTheme } }));
  };

  const loadStaffData = async () => {
    setLoading(true);
    try {
      const [tasksRes, tickRes, crmRes, aptRes] = await Promise.all([
        fetchJsonSafe<{ success?: boolean; tasks?: TaskItem[]; error?: string }>('/api/portal/tasks'),
        fetchJsonSafe<{ success?: boolean; tickets?: TicketItem[]; error?: string }>('/api/portal/tickets'),
        fetchJsonSafe<{ success?: boolean; leads?: any[]; myPermissions?: string[] }>('/api/portal/team-crm'),
        fetchJsonSafe<{ success?: boolean; appointments?: any[] }>('/api/appointment'),
      ]);
      const errors: string[] = [];
      if (tasksRes.ok && tasksRes.data?.success) {
        setTasks(tasksRes.data.tasks || []);
      } else {
        errors.push(tasksRes.error || 'Failed to load staff tasks');
      }
      if (tickRes.ok && tickRes.data?.success) {
        setTickets(tickRes.data.tickets || []);
      } else {
        errors.push(tickRes.error || 'Failed to load support tickets');
      }
      if (crmRes.ok && crmRes.data?.success) {
        if (crmRes.data.myPermissions) setMyPermissions(crmRes.data.myPermissions);
        if (crmRes.data.leads) setAssignedLeads(crmRes.data.leads);
      }
      if (aptRes.ok && aptRes.data?.appointments) {
        setAppointments(aptRes.data.appointments);
      }
      if (errors.length > 0) {
        setEscalationNotice(`❌ ${errors[0]}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEscalateTask = async (taskId: string) => {
    setEscalationNotice('');
    const res = await fetch('/api/portal/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        taskId,
        action: 'ESCALATE_OR_COMPLETE',
        comment: `Verified and escalated by ${user?.fullName} (${user?.escalationLevel || 'Specialist'})`,
      }),
    });

    const data = await res.json();
    if (res.ok && data.success) {
      setEscalationNotice(`Task successfully escalated to next hierarchical level! Reviewer notified.`);
      if (selectedTask && selectedTask.id === taskId) {
        setSelectedTask(null);
      }
      loadStaffData();
    }
  };

  const handleSyncToClient = async (taskId: string) => {
    setSyncingTaskId(taskId);
    try {
      const res = await fetch('/api/portal/tasks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId,
          action: 'SYNC_TO_CLIENT',
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setEscalationNotice(data.message || 'Milestone delivery synchronized with Client Portal!');
        loadStaffData();
      } else {
        setEscalationNotice(data.error || 'Sync failed.');
      }
    } catch {
      setEscalationNotice('Failed to communicate with Client telemetry stream.');
    } finally {
      setSyncingTaskId(null);
    }
  };

  const handleSendTicketReply = async (ticketId: string, message: string) => {
    if (!message.trim()) return;

    const res = await fetch('/api/portal/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'REPLY',
        ticketId,
        message,
      }),
    });

    if (res.ok) {
      setEscalationNotice(`Reply transmitted to client under SLA.`);
      setReplyTicketId(null);
      setReplyText('');
      loadStaffData();
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/portal/login');
  };

  if (!user) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--portal-bg, #040914)', display: 'grid', placeItems: 'center', color: 'var(--portal-text-main, #fff)' }}>
        <i className="fas fa-spinner fa-spin fa-2x" style={{ color: '#0066ff' }}></i>
      </div>
    );
  }

  const deptTasks = tasks.filter((t) => {
    const inDept = activeDept === 'ALL' || t.department === activeDept || user.role === 'SUPER_ADMIN' || user.role === 'MANAGER';
    const matchesStatus = taskStatusFilter === 'ALL' || t.status === taskStatusFilter;
    const matchesSearch =
      t.title.toLowerCase().includes(taskSearch.toLowerCase()) ||
      (t.project?.title || '').toLowerCase().includes(taskSearch.toLowerCase());
    return inDept && matchesStatus && matchesSearch;
  });

  return (
    <div className="portal-root">
      {/* Sidebar */}
      <aside className="portal-sidebar">
        <div className="portal-sidebar-brand">
          <Link href="/">
            <img src="/assets/sapcod_logo.png" alt="SapCod Innovation Lab" height="34" style={{ height: '34px', width: 'auto' }} />
          </Link>
          <span style={{ fontSize: '0.72rem', color: '#38bdf8', background: 'rgba(0, 102, 255, 0.15)', padding: '2px 8px', borderRadius: '4px', fontWeight: 800 }}>
            STAFF WORKSPACE
          </span>
        </div>

        <div style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 700, marginBottom: '8px' }}>
          Departments
        </div>

        <nav className="portal-sidebar-nav">
          <button
            type="button"
            className={`portal-nav-btn ${activeDept === 'DEVELOPER' ? 'active' : ''}`}
            onClick={() => setActiveDept('DEVELOPER')}
          >
            <i className="fas fa-code" style={{ color: '#38bdf8' }}></i>
            <span>Engineering</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeDept === 'AI_TRADING' ? 'active' : ''}`}
            onClick={() => setActiveDept('AI_TRADING')}
          >
            <i className="fas fa-brain" style={{ color: '#8b5cf6' }}></i>
            <span>AI &amp; Trading</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeDept === 'OPERATIONS' ? 'active' : ''}`}
            onClick={() => setActiveDept('OPERATIONS')}
          >
            <i className="fas fa-cogs" style={{ color: '#10b981' }}></i>
            <span>Operations</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeDept === 'SALES' ? 'active' : ''}`}
            onClick={() => setActiveDept('SALES')}
          >
            <i className="fas fa-hand-holding-usd" style={{ color: '#0066ff' }}></i>
            <span>Sales</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeDept === 'ACCOUNTS' ? 'active' : ''}`}
            onClick={() => setActiveDept('ACCOUNTS')}
          >
            <i className="fas fa-file-invoice-dollar" style={{ color: '#f59e0b' }}></i>
            <span>Finance</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeDept === 'HR' ? 'active' : ''}`}
            onClick={() => setActiveDept('HR')}
          >
            <i className="fas fa-users-cog" style={{ color: '#ec4899' }}></i>
            <span>HR &amp; Team</span>
          </button>
          {(myPermissions.includes('leads') || user.role !== 'STAFF') && (
            <button
              type="button"
              className={`portal-nav-btn ${activeDept === 'LEADS_CRM' ? 'active' : ''}`}
              onClick={() => setActiveDept('LEADS_CRM')}
            >
              <i className="fas fa-user-tie" style={{ color: '#0B5D6B' }}></i>
              <span>My Leads CRM</span>
              <PortalNavBadge count={getStaffBadge('LEADS_CRM')} tone="alert" />
            </button>
          )}
          {(myPermissions.includes('tickets') || myPermissions.includes('chat') || user.role !== 'STAFF') && (
            <button
              type="button"
              className={`portal-nav-btn ${activeDept === 'SUPPORT' ? 'active' : ''}`}
              onClick={() => setActiveDept('SUPPORT')}
            >
              <i className="fas fa-headset" style={{ color: '#10b981' }}></i>
              <span>Support Desk</span>
              <PortalNavBadge count={getStaffBadge('SUPPORT')} tone="alert" />
            </button>
          )}
          {(myPermissions.includes('projects') || user.role !== 'STAFF') && (
            <button
              type="button"
              className={`portal-nav-btn ${activeDept === 'CLIENT_PROJECTS' ? 'active' : ''}`}
              onClick={() => setActiveDept('CLIENT_PROJECTS')}
            >
              <i className="fas fa-diagram-project" style={{ color: '#06b6d4' }}></i>
              <span>Client Projects</span>
            </button>
          )}
          {(myPermissions.includes('invoices') || user.role !== 'STAFF') && (
            <button
              type="button"
              className={`portal-nav-btn ${activeDept === 'CLIENT_BILLING' ? 'active' : ''}`}
              onClick={() => setActiveDept('CLIENT_BILLING')}
            >
              <i className="fas fa-receipt" style={{ color: '#fbbf24' }}></i>
              <span>Client Billing</span>
            </button>
          )}
          <button
            type="button"
            className={`portal-nav-btn ${activeDept === 'MEETINGS' ? 'active' : ''}`}
            onClick={() => setActiveDept('MEETINGS')}
          >
            <i className="fas fa-video" style={{ color: '#0B5D6B' }}></i>
            <span>Meetings</span>
            <PortalNavBadge count={getStaffBadge('MEETINGS')} tone="alert" />
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeDept === 'TEAM_CHAT' ? 'active' : ''}`}
            onClick={() => setActiveDept('TEAM_CHAT')}
            style={{ borderLeft: activeDept === 'TEAM_CHAT' ? '3px solid #0066ff' : 'none' }}
          >
            <i className="fas fa-comments" style={{ color: '#38bdf8' }}></i>
            <span>Team Chat</span>
            <span className="live-beacon" style={{ marginLeft: 'auto' }}></span>
          </button>
        </nav>

        <div className="portal-sidebar-footer" style={{ marginTop: 'auto', paddingTop: '18px', borderTop: '1px solid var(--portal-border)' }}>
          <button
            type="button"
            className="portal-nav-btn"
            style={{ marginBottom: '8px' }}
            onClick={toggleTheme}
            title="Toggle Light / Dark Mode"
          >
            <i className={theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun'} style={{ color: theme === 'dark' ? '#ffd700' : '#0066ff' }}></i>
            <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
          </button>
          <button type="button" onClick={handleLogout} className="portal-nav-btn" style={{ color: '#f87171' }}>
            <i className="fas fa-arrow-right-from-bracket"></i>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="portal-main">
        {escalationNotice && (
          <div
            style={{
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              color: '#10b981',
              padding: '12px 18px',
              borderRadius: '12px',
              marginBottom: '24px',
              fontWeight: 600,
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span>{escalationNotice}</span>
            <button
              onClick={() => setEscalationNotice('')}
              style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1rem' }}
            >
              ×
            </button>
          </div>
        )}

        {/* Staff Command Hero Banner */}
        <div
          style={{
            padding: '20px 24px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #0B5D6B 0%, #0F172A 100%)',
            color: '#FFFFFF',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '14px',
            marginBottom: '20px',
          }}
        >
          <div>
            <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#45C4D6', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              STAFF OPERATIONS HUB • {user.department || activeDept} • ONLINE
            </div>
            <h1 style={{ margin: '4px 0 6px', fontSize: '1.3rem', fontWeight: 900, color: '#FFFFFF' }}>
              {activeDept === 'SUPPORT'
                ? 'Support Desk'
                : activeDept === 'TEAM_CHAT'
                  ? 'Team Chat'
                  : activeDept === 'CLIENT_PROJECTS'
                    ? 'Client Projects & Milestones'
                    : activeDept === 'CLIENT_BILLING'
                      ? 'Client Billing & Invoices'
                      : `${activeDept.replace(/_/g, ' ')} Workspace`}
            </h1>
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#CBD5E1' }}>
              {deptTasks.length} Active Dept Tasks • {tasks.filter((t) => t.status === 'COMPLETED').length} Completed • {tickets.length} Support Tickets
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 14px', borderRadius: '10px', background: 'rgba(255,255,255,0.1)', fontSize: '0.78rem', fontWeight: 700, alignSelf: 'flex-end' }}>
              <span>{user.fullName}</span>
              <span style={{ color: '#45C4D6' }}>• {user.escalationLevel || 'SPECIALIST'}</span>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => setActiveDept('LEADS_CRM')} style={{ padding: '7px 12px', borderRadius: '8px', border: 'none', background: '#45C4D6', color: '#071015', fontWeight: 800, fontSize: '0.74rem', cursor: 'pointer' }}>
                Leads ({assignedLeads.length})
              </button>
              <button type="button" onClick={() => setActiveDept('SUPPORT')} style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.28)', background: 'rgba(255,255,255,0.08)', color: '#FFFFFF', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}>
                Support ({tickets.filter((t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED').length})
              </button>
              <button type="button" onClick={() => setActiveDept('MEETINGS')} style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.28)', background: 'rgba(255,255,255,0.08)', color: '#FFFFFF', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}>
                Meetings ({appointments.filter((a) => a.status === 'BOOKED').length})
              </button>
            </div>
          </div>
        </div>

        {/* Visual Charts & Productivity Metrics */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px', marginBottom: '20px' }}>
          <PortalPieChart
            title="Tasks Breakdown"
            subtitle="Completed vs Active department tasks"
            centerValue={tasks.length}
            centerLabel="Tasks"
            slices={[
              { label: 'Completed', value: tasks.filter((t) => t.status === 'COMPLETED').length, color: '#059669' },
              { label: 'In Progress', value: tasks.filter((t) => t.status !== 'COMPLETED').length, color: '#45C4D6' },
            ]}
          />
          <PortalBarChart
            title="Staff Workload Overview"
            subtitle="Tasks, Leads, Support & Meetings"
            data={[
              { label: 'Dept Tasks', value: deptTasks.length, color: '#0B5D6B' },
              { label: 'Completed', value: tasks.filter((t) => t.status === 'COMPLETED').length, color: '#059669' },
              { label: 'Leads', value: assignedLeads.length, color: '#0369A1' },
              { label: 'Support', value: tickets.length, color: '#45C4D6' },
              { label: 'Meetings', value: appointments.filter((a) => a.status === 'BOOKED').length, color: '#7C3AED' },
            ]}
          />
        </div>

        {/* Productivity Metrics */}
        <div className="portal-stats-grid" style={{ marginBottom: '20px' }}>
          <div className="portal-stat-box" style={{ borderTop: '3px solid #0B5D6B' }}>
            <div className="portal-stat-top">
              <div className="portal-stat-lbl">Department Tasks</div>
              <div className="portal-stat-icon psi-blue"><i className="fas fa-list-check"></i></div>
            </div>
            <div className="portal-stat-val" style={{ color: '#0B5D6B' }}>{deptTasks.filter((t) => t.status !== 'COMPLETED').length} Open</div>
            <div className="stat-trend trend-up">{tasks.filter((t) => t.status === 'COMPLETED').length} Completed</div>
          </div>

          <div className="portal-stat-box" style={{ borderTop: '3px solid #0369A1' }}>
            <div className="portal-stat-top">
              <div className="portal-stat-lbl">Assigned Leads</div>
              <div className="portal-stat-icon psi-amber"><i className="fas fa-user-tie"></i></div>
            </div>
            <div className="portal-stat-val" style={{ color: '#0369A1' }}>
              {assignedLeads.length} Leads
            </div>
            <div className="stat-trend trend-neutral">CRM Pipeline</div>
          </div>

          <div className="portal-stat-box" style={{ borderTop: '3px solid #7C3AED' }}>
            <div className="portal-stat-top">
              <div className="portal-stat-lbl">Upcoming Meetings</div>
              <div className="portal-stat-icon psi-purple"><i className="fas fa-calendar-check"></i></div>
            </div>
            <div className="portal-stat-val" style={{ color: '#7C3AED' }}>
              {appointments.filter((a) => a.status === 'BOOKED').length} Calls
            </div>
            <div className="stat-trend trend-up">{user.escalationLevel || 'SPECIALIST'}</div>
          </div>

          <div className="portal-stat-box" style={{ borderTop: '3px solid #059669' }}>
            <div className="portal-stat-top">
              <div className="portal-stat-lbl">Completion Rate</div>
              <div className="portal-stat-icon psi-green"><i className="fas fa-shield-check"></i></div>
            </div>
            <div className="portal-stat-val" style={{ color: '#059669' }}>
              {tasks.length > 0 ? Math.round((tasks.filter((t) => t.status === 'COMPLETED').length / tasks.length) * 100) : 100}%
            </div>
            <div className="stat-trend trend-up">SLA On Track</div>
          </div>
        </div>

        {/* WORKSPACE: LEADS CRM / CLIENT PROJECTS / BILLING / TEAM CHAT */}
        {activeDept === 'LEADS_CRM' ? (
          <div className="portal-card" style={{ padding: '22px', borderRadius: '14px', marginBottom: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Assigned Leads CRM ({assignedLeads.length})</h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--portal-text-muted)' }}>
                  Leads assigned to you by Admin. Update status &amp; follow-up notes in real time.
                </p>
              </div>
              <span style={{ padding: '4px 10px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.74rem', fontWeight: 800 }}>
                Role Permissions: {myPermissions.join(', ')}
              </span>
            </div>

            {assignedLeads.length === 0 ? (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--portal-text-muted)', border: '1px dashed var(--portal-border)', borderRadius: '12px' }}>
                No leads assigned to you yet. Admin can assign leads to you from the Team &amp; Leads CRM tab.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {assignedLeads.map((lead) => {
                  const draft = leadEdits[lead.key] || { status: lead.status, notes: lead.notes || '' };
                  return (
                    <div key={lead.key} style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--portal-border)', background: 'var(--portal-surface, #fff)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
                        <div>
                          <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', marginRight: '6px' }}>
                            {lead.leadType}
                          </span>
                          <strong style={{ fontSize: '0.96rem' }}>{lead.name}</strong>
                          <span style={{ fontSize: '0.78rem', color: 'var(--portal-text-muted)', marginLeft: '8px' }}>({lead.ref})</span>
                          <div style={{ fontSize: '0.8rem', color: 'var(--portal-text-muted)', marginTop: '4px' }}>
                            {lead.email} {lead.phone ? `• ${lead.phone}` : ''} • <strong>{lead.service}</strong>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {lead.phone && (
                            <a
                              href={`https://wa.me/${String(lead.phone).replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ padding: '6px 10px', borderRadius: '8px', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.76rem', textDecoration: 'none' }}
                            >
                              WhatsApp
                            </a>
                          )}
                          <a
                            href={`mailto:${lead.email}`}
                            style={{ padding: '6px 10px', borderRadius: '8px', background: '#F1F5F9', color: '#0F172A', fontWeight: 700, fontSize: '0.76rem', textDecoration: 'none' }}
                          >
                            Email
                          </a>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '170px 1fr auto', gap: '8px', alignItems: 'center' }}>
                        <select
                          value={draft.status}
                          onChange={(e) => setLeadEdits({ ...leadEdits, [lead.key]: { ...draft, status: e.target.value } })}
                          style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontWeight: 700, fontSize: '0.8rem' }}
                        >
                          {['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL_SENT', 'CONVERTED', 'LOST'].map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={draft.notes}
                          onChange={(e) => setLeadEdits({ ...leadEdits, [lead.key]: { ...draft, notes: e.target.value } })}
                          placeholder="Add call / follow-up notes..."
                          style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetchJsonSafe<{ success?: boolean }>('/api/portal/team-crm', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                action: 'update_lead_status',
                                leadKey: lead.key,
                                status: draft.status,
                                notes: draft.notes,
                              }),
                            });
                            if (res.ok && res.data?.success) {
                              setEscalationNotice(`Lead ${lead.name} updated to ${draft.status}`);
                              loadStaffData();
                            }
                          }}
                          style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                        >
                          Save Update
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeDept === 'CLIENT_PROJECTS' ? (
          <div style={{ marginBottom: '32px' }}>
            <ProjectDeliveryManager
              currentUserRole={user.role}
              currentUserDepartment={user.department}
              onDataChanged={() => loadStaffData()}
            />
          </div>
        ) : activeDept === 'CLIENT_BILLING' ? (
          <div style={{ marginBottom: '32px' }}>
            <BillingInvoicesManager
              currentUserRole={user.role}
              currentUserDepartment={user.department}
            />
          </div>
        ) : activeDept === 'TEAM_CHAT' ? (
          <div style={{ marginBottom: '32px' }}>
            <TeamChatWidget currentUser={user} defaultChannel="general" />
          </div>
        ) : activeDept === 'SUPPORT' ? (
          <div style={{ marginBottom: '32px' }}>
            <LiveSupportDesk mode="team" />
          </div>
        ) : activeDept !== 'SUPPORT' ? (
          <div className="portal-card">
            <div className="portal-card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 className="portal-card-title">
                  <i className="fas fa-network-wired" style={{ color: '#0066ff' }}></i>
                  {activeDept.replace(/_/g, ' ')} Sprint Tasks &amp; Delegation Chain
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                  Drag &amp; drop task cards across departments or workflow stages
                </p>
              </div>

              {/* View Switcher: Kanban vs Table */}
              <div style={{ display: 'inline-flex', background: 'rgba(255,255,255,0.06)', borderRadius: '8px', padding: '3px' }}>
                <button
                  type="button"
                  onClick={() => setTaskViewMode('kanban')}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '6px',
                    border: 'none',
                    background: taskViewMode === 'kanban' ? '#0066ff' : 'transparent',
                    color: '#ffffff',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <i className="fas fa-table-columns" style={{ marginRight: '6px' }}></i> Kanban Board
                </button>
                <button
                  type="button"
                  onClick={() => setTaskViewMode('table')}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '6px',
                    border: 'none',
                    background: taskViewMode === 'table' ? '#0066ff' : 'transparent',
                    color: '#ffffff',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <i className="fas fa-list" style={{ marginRight: '6px' }}></i> Table List
                </button>
              </div>
            </div>

            {taskViewMode === 'kanban' ? (
              <div style={{ padding: '16px' }}>
                <TaskKanbanBoard
                  tasks={tasks}
                  canDelegate={true}
                  onTaskUpdated={(updated) => {
                    setTasks((prev) => prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)));
                  }}
                />
              </div>
            ) : (
              <>
                {/* Filter and search bar */}
                <div className="portal-filter-bar">
                  <div className="portal-filter-chips">
                    {['ALL', 'TODO', 'IN_PROGRESS', 'SUBMITTED_FOR_REVIEW', 'COMPLETED'].map((status) => (
                      <button
                        key={status}
                        type="button"
                        className={`portal-filter-chip ${taskStatusFilter === status ? 'active' : ''}`}
                        onClick={() => setTaskStatusFilter(status)}
                      >
                        {status.replace(/_/g, ' ')}
                      </button>
                    ))}
                  </div>
                  <div className="portal-search-bar">
                    <i className="fas fa-magnifying-glass" style={{ color: '#64748b' }}></i>
                    <input
                      type="text"
                      placeholder="Filter task title..."
                      value={taskSearch}
                      onChange={(e) => setTaskSearch(e.target.value)}
                    />
                  </div>
                </div>

            <div className="portal-table-wrap">
              <table className="portal-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Task &amp; Technical Scope</th>
                    <th>Priority</th>
                    <th>Escalation Level</th>
                    <th>Current Reviewer</th>
                    <th>Status</th>
                    <th>Hierarchical Action</th>
                  </tr>
                </thead>
                <tbody>
                  {deptTasks.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                        No pending tasks in this department queue.
                      </td>
                    </tr>
                  ) : (
                    deptTasks.map((task) => (
                      <tr key={task.id}>
                        <td>
                          <span className="pbadge pb-blue">{task.project?.projectCode || 'SAP-PRJ'}</span>
                          <div style={{ color: '#fff', fontSize: '0.8rem', marginTop: '4px' }}>
                            {task.project?.title}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                            <strong
                              style={{ color: '#fff', cursor: 'pointer', textDecoration: 'underline' }}
                              onClick={() => setSelectedTask(task)}
                            >
                              {task.title}
                            </strong>
                            <SlaCountdownBadge dueDate={task.dueDate} title={task.title} />
                          </div>
                          <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: '#94a3b8' }}>
                            {task.description.slice(0, 80)}...
                          </p>
                        </td>
                        <td>
                          <span className={`pbadge ${task.priority === 'URGENT' || task.priority === 'HIGH' ? 'pb-red' : 'pb-blue'}`}>
                            {task.priority}
                          </span>
                        </td>
                        <td>
                          <span className="pbadge pb-purple">{task.escalationLevel}</span>
                        </td>
                        <td style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
                          {task.currentReviewer?.fullName || 'Manager Admin'}
                        </td>
                        <td>
                          <span className={`pbadge ${task.status === 'COMPLETED' ? 'pb-green' : 'pb-amber'}`}>
                            {task.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            {task.status !== 'COMPLETED' ? (
                              <button
                                type="button"
                                className="btn-escalate"
                                onClick={() => handleEscalateTask(task.id)}
                                title="Verify criteria and escalate to next hierarchical reviewer"
                              >
                                <i className="fas fa-circle-chevron-up"></i> Complete &amp; Escalate
                              </button>
                            ) : (
                              <span style={{ color: '#10b981', fontSize: '0.82rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <i className="fas fa-check"></i> Approved
                              </span>
                            )}

                            {task.project && (
                              <button
                                type="button"
                                onClick={() => handleSyncToClient(task.id)}
                                disabled={syncingTaskId === task.id}
                                style={{
                                  padding: '5px 10px',
                                  borderRadius: '6px',
                                  border: '1px solid rgba(6, 182, 212, 0.4)',
                                  background: 'rgba(6, 182, 212, 0.1)',
                                  color: '#22d3ee',
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                }}
                                title="Instantly advance and synchronize milestone progress on the Client Portal"
                              >
                                <i className={syncingTaskId === task.id ? 'fas fa-spinner fa-spin' : 'fas fa-arrows-rotate'}></i>
                                <span>{syncingTaskId === task.id ? 'Syncing...' : 'Sync Client'}</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            </>
          )}
          </div>
        ) : (
          /* WORKSPACE 2: SUPPORT DESK WITH AI DRAFT REPLIES */
          <div className="portal-card">
            <div className="portal-card-header">
              <div>
                <h2 className="portal-card-title">
                  <i className="fas fa-headset" style={{ color: '#0066ff' }}></i>
                  Client Support Desk &amp; AI-Assisted Resolution Workbench
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                  AI-assisted fast resolution suggestions to meet sub-1-hour client SLA targets.
                </p>
              </div>
              <span className="pbadge pb-green">AI Assistant Active</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {tickets.length === 0 ? (
                <p style={{ color: '#94a3b8', textAlign: 'center', padding: '30px' }}>
                  No active client tickets in the support queue.
                </p>
              ) : (
                tickets.map((t) => {
                  const lastClientMsg = t.messages?.filter((m) => !m.isStaff).slice(-1)[0];
                  return (
                    <div
                      key={t.id}
                      style={{
                        background: 'rgba(15, 23, 42, 0.65)',
                        border: '1px solid rgba(0, 102, 255, 0.25)',
                        borderRadius: '16px',
                        padding: '22px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                            <span className="pbadge pb-blue">{t.ticketRef}</span>
                            <span className="pbadge pb-amber">{t.priority}</span>
                            <span className="pbadge pb-purple">{t.category}</span>
                          </div>
                          <h3 style={{ color: '#fff', margin: '4px 0', fontSize: '1.2rem', fontWeight: 700 }}>{t.title}</h3>
                          <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                            Client: <strong style={{ color: '#fff' }}>{t.clientUser?.fullName}</strong> ({t.clientUser?.email})
                          </div>
                        </div>
                        <span className={`pbadge ${t.status === 'RESOLVED' ? 'pb-green' : 'pb-blue'}`}>{t.status}</span>
                      </div>

                      {lastClientMsg && (
                        <div style={{ background: '#070d18', padding: '14px 18px', borderRadius: '10px', margin: '14px 0', border: '1px solid rgba(255,255,255,0.06)' }}>
                          <span style={{ fontSize: '0.74rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Client Inquiry:</span>
                          <p style={{ margin: '6px 0 0', fontSize: '0.88rem', color: '#cbd5e1', lineHeight: 1.5 }}>{lastClientMsg.message}</p>
                        </div>
                      )}

                      {/* AI Draft Suggestion */}
                      {lastClientMsg?.aiDraftReply && (
                        <div style={{ background: 'rgba(124, 58, 237, 0.08)', border: '1px solid rgba(124, 58, 237, 0.3)', padding: '14px 18px', borderRadius: '10px', margin: '14px 0' }}>
                          <span style={{ fontSize: '0.75rem', color: '#c084fc', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <i className="fas fa-wand-magic-sparkles"></i> AI Suggested Draft Reply:
                          </span>
                          <p style={{ margin: '6px 0 10px', fontSize: '0.88rem', color: '#e2e8f0', fontStyle: 'italic', lineHeight: 1.5 }}>
                            &quot;{lastClientMsg.aiDraftReply}&quot;
                          </p>
                          <button
                            type="button"
                            className="btn-portal-secondary"
                            style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                            onClick={() => {
                              setReplyTicketId(t.id);
                              setReplyText(lastClientMsg.aiDraftReply || '');
                            }}
                          >
                            Use This AI Draft
                          </button>
                        </div>
                      )}

                      {replyTicketId === t.id ? (
                        <div style={{ marginTop: '14px' }}>
                          <textarea
                            rows={3}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff', marginBottom: '10px' }}
                            placeholder="Type resolution reply..."
                          />
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                            <button
                              type="button"
                              className="btn-portal-secondary"
                              onClick={() => { setReplyTicketId(null); setReplyText(''); }}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              className="btn-portal-primary"
                              onClick={() => handleSendTicketReply(t.id, replyText)}
                            >
                              <i className="fas fa-paper-plane"></i> Send Client Reply
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
                          <button
                            type="button"
                            className="btn-portal-primary"
                            onClick={() => setReplyTicketId(t.id)}
                          >
                            <i className="fas fa-reply"></i> Reply to Ticket
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Modal: Task Inspector */}
        {selectedTask && (
          <div className="portal-modal-backdrop" onClick={() => setSelectedTask(null)}>
            <div className="portal-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="portal-modal-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span className="pbadge pb-blue">{selectedTask.project?.projectCode || 'SAP-PRJ'}</span>
                    <SlaCountdownBadge dueDate={selectedTask.dueDate} title={selectedTask.title} />
                  </div>
                  <h3 style={{ margin: '6px 0 0', fontSize: '1.25rem', color: '#fff' }}>{selectedTask.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTask(null)}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '1.2rem', cursor: 'pointer' }}
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '18px' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Linked Project</div>
                  <div style={{ fontWeight: 700, color: '#fff' }}>{selectedTask.project?.title || 'Main Sprint'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Department &amp; Priority</div>
                  <div style={{ fontWeight: 700, color: '#38bdf8' }}>{selectedTask.department} • {selectedTask.priority}</div>
                </div>
              </div>

              <div style={{ marginBottom: '18px' }}>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '4px' }}>Technical Description</div>
                <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '12px', borderRadius: '10px', fontSize: '0.88rem', color: '#e2e8f0', lineHeight: 1.5 }}>
                  {selectedTask.description}
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '8px' }}>Bottom-Up Escalation Audit Trail</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {selectedTask.escalationLogs && selectedTask.escalationLogs.length > 0 ? (
                    selectedTask.escalationLogs.map((log) => (
                      <div key={log.id} style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '8px 12px', borderRadius: '8px', fontSize: '0.8rem', color: '#94a3b8' }}>
                        <span style={{ color: '#10b981', fontWeight: 600 }}>{log.fromLevel} → {log.toLevel}</span>: {log.comment}
                      </div>
                    ))
                  ) : (
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>No escalation transitions logged yet.</div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '10px' }}>
                <button type="button" className="btn-portal-secondary" onClick={() => setSelectedTask(null)}>
                  Close
                </button>
                {selectedTask.project && (
                  <button
                    type="button"
                    onClick={() => handleSyncToClient(selectedTask.id)}
                    disabled={syncingTaskId === selectedTask.id}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: '1px solid rgba(6, 182, 212, 0.4)',
                      background: 'rgba(6, 182, 212, 0.12)',
                      color: '#22d3ee',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <i className={syncingTaskId === selectedTask.id ? 'fas fa-spinner fa-spin' : 'fas fa-arrows-rotate'}></i>
                    <span>{syncingTaskId === selectedTask.id ? 'Syncing...' : 'Sync Client Workspace'}</span>
                  </button>
                )}
                {selectedTask.status !== 'COMPLETED' && (
                  <button
                    type="button"
                    className="btn-escalate"
                    onClick={() => handleEscalateTask(selectedTask.id)}
                  >
                    <i className="fas fa-circle-chevron-up"></i> Complete &amp; Escalate
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {activeDept === 'MEETINGS' && (
          <div className="portal-card" style={{ padding: '20px', borderRadius: '14px', marginBottom: '24px' }}>
            <h2 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 800 }}>
              Assigned Meetings &amp; Live Video Invitations
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: '0.82rem', color: 'var(--portal-text-muted)' }}>
              Join client &amp; team meetings directly inside your Staff Panel.
            </p>
            {appointments.length === 0 ? (
              <p style={{ fontSize: '0.88rem', color: 'var(--portal-text-muted)' }}>No meetings assigned to you yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: '10px' }}>
                {appointments.map((apt) => (
                  <div
                    key={apt.id}
                    style={{
                      padding: '14px',
                      borderRadius: '12px',
                      border: '1px solid var(--portal-border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>
                        {apt.clientName} — {apt.serviceInterest}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--portal-text-muted)', marginTop: '3px' }}>
                        Ref: {apt.appointmentRef} • {apt.scheduledDate} • {apt.istTimeSlot} • Status: <strong>{apt.status}</strong>
                      </div>
                    </div>
                    {apt.meetingLink && (
                      <button
                        type="button"
                        onClick={() => setActiveMeeting({ title: `${apt.clientName} — ${apt.serviceInterest}`, link: apt.meetingLink })}
                        style={{
                          padding: '8px 14px',
                          borderRadius: '9px',
                          border: 'none',
                          background: '#0B5D6B',
                          color: '#FFFFFF',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                        }}
                      >
                        Join Inside Panel →
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <PortalPoweredByFooter />
      </main>
      <InPanelMeetingModal
        isOpen={Boolean(activeMeeting)}
        onClose={() => setActiveMeeting(null)}
        title={activeMeeting?.title || 'SapCod Live Meeting'}
        meetingLink={activeMeeting?.link || ''}
        participantName={user?.fullName || 'SapCod Staff'}
      />
    </div>
  );
}
