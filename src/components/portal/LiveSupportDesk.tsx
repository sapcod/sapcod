'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  FileText,
  History,
  Paperclip,
  Plus,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';

interface TicketSummary {
  id: string;
  ticketRef: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  clientOnline?: boolean;
  clientUser?: { id: string; fullName: string; email: string };
  project?: { title: string; projectCode: string } | null;
  _count?: { messages: number };
}

interface AttachmentData {
  name: string;
  type: string;
  dataUrl: string;
}

interface TicketMessageItem {
  id: string;
  message: string;
  isStaff: boolean;
  createdAt: string;
  senderUser?: { fullName: string; role: string };
  attachment?: AttachmentData | null;
}

interface HistoryEntry {
  id: string;
  action: string;
  actor: string;
  createdAt: string;
}

export default function LiveSupportDesk({ mode }: { mode: 'client' | 'team' }) {
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTicket, setActiveTicket] = useState<(TicketSummary & { messages: TicketMessageItem[] }) | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [presence, setPresence] = useState<{
    supportOnline: boolean;
    supportName: string;
    clientOnline: boolean;
  }>({ supportOnline: false, supportName: 'SapCod Support Desk', clientOnline: false });

  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');
  const [showHistory, setShowHistory] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newForm, setNewForm] = useState({ title: '', category: 'GENERAL', priority: 'MEDIUM', message: '' });
  const [replyText, setReplyText] = useState('');
  const [attachment, setAttachment] = useState<AttachmentData | null>(null);
  const [sending, setSending] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');

  const chatEndRef = useRef<HTMLDivElement>(null);

  const loadList = async () => {
    const res = await fetchJsonSafe<{
      success?: boolean;
      tickets?: TicketSummary[];
      presence?: { supportOnline: boolean; supportName: string };
    }>('/api/portal/tickets');
    if (res.ok && res.data?.tickets) {
      setTickets(res.data.tickets);
      if (res.data.presence) {
        setPresence((p) => ({
          ...p,
          supportOnline: res.data!.presence!.supportOnline,
          supportName: res.data!.presence!.supportName,
        }));
      }
      if (!selectedId && res.data.tickets.length > 0) {
        setSelectedId(res.data.tickets[0].id);
      }
    }
  };

  const loadThread = async (id: string) => {
    const res = await fetchJsonSafe<{
      success?: boolean;
      ticket?: TicketSummary & { messages: TicketMessageItem[] };
      history?: HistoryEntry[];
      presence?: { supportOnline: boolean; supportName: string; clientOnline: boolean };
    }>(`/api/portal/tickets?id=${encodeURIComponent(id)}`);
    if (res.ok && res.data?.ticket) {
      setActiveTicket(res.data.ticket);
      setHistory(res.data.history || []);
      if (res.data.presence) setPresence(res.data.presence);
    }
  };

  useEffect(() => {
    loadList();
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    loadThread(selectedId);
    const interval = setInterval(() => {
      loadThread(selectedId);
      loadList();
    }, 5000);
    return () => clearInterval(interval);
  }, [selectedId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeTicket?.messages?.length]);

  const handleFilePick = (file?: File) => {
    if (!file) return;
    if (file.size > 750 * 1024) {
      setStatusNotice('Please choose a file under 750KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachment({
          name: file.name,
          type: file.type || 'application/octet-stream',
          dataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.title.trim() || !newForm.message.trim()) return;
    setSending(true);
    const res = await fetchJsonSafe<{ success?: boolean; ticket?: TicketSummary; error?: string }>(
      '/api/portal/tickets',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newForm,
          attachmentName: attachment?.name,
          attachmentType: attachment?.type,
          attachmentData: attachment?.dataUrl,
        }),
      }
    );
    setSending(false);
    if (res.ok && res.data?.ticket) {
      setShowNewModal(false);
      setNewForm({ title: '', category: 'GENERAL', priority: 'MEDIUM', message: '' });
      setAttachment(null);
      await loadList();
      setSelectedId(res.data.ticket.id);
    } else {
      setStatusNotice(res.data?.error || 'Could not create ticket.');
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || (!replyText.trim() && !attachment)) return;
    setSending(true);
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/portal/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'REPLY',
        ticketId: selectedId,
        message: replyText.trim(),
        attachmentName: attachment?.name,
        attachmentType: attachment?.type,
        attachmentData: attachment?.dataUrl,
      }),
    });
    setSending(false);
    if (res.ok && res.data?.success) {
      setReplyText('');
      setAttachment(null);
      await loadThread(selectedId);
      await loadList();
    } else {
      setStatusNotice(res.data?.error || 'Failed to send message.');
    }
  };

  const handleResolveToggle = async (action: 'RESOLVE' | 'REOPEN') => {
    if (!selectedId) return;
    setSending(true);
    await fetchJsonSafe('/api/portal/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ticketId: selectedId }),
    });
    setSending(false);
    await loadThread(selectedId);
    await loadList();
  };

  const visibleTickets = tickets.filter((t) => {
    if (filter === 'RESOLVED') return t.status === 'RESOLVED' || t.status === 'CLOSED';
    if (filter === 'OPEN') return t.status !== 'RESOLVED' && t.status !== 'CLOSED';
    return true;
  });

  const isResolved = activeTicket?.status === 'RESOLVED' || activeTicket?.status === 'CLOSED';
  const counterpartOnline = mode === 'client' ? presence.supportOnline : presence.clientOnline;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(270px, 330px) 1fr',
        gap: '16px',
        minHeight: '560px',
      }}
    >
      {/* Left Ticket List */}
      <div
        className="portal-card"
        style={{
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          borderRadius: '14px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>Support Chats</h3>
            <span style={{ fontSize: '0.74rem', color: presence.supportOnline ? '#059669' : '#64748B', fontWeight: 700 }}>
              {presence.supportOnline ? '● Support Team Online' : '○ Support Desk Ready'}
            </span>
          </div>
          {mode === 'client' && (
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                border: 'none',
                background: '#0B5D6B',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.78rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer',
              }}
            >
              <Plus size={14} /> New Chat
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          {(['ALL', 'OPEN', 'RESOLVED'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              style={{
                flex: 1,
                padding: '6px 8px',
                borderRadius: '8px',
                border: filter === f ? '1px solid #45C4D6' : '1px solid #E2ECEF',
                background: filter === f ? '#E6F7FA' : 'transparent',
                color: filter === f ? '#0B5D6B' : '#475569',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {f === 'ALL' ? 'All' : f === 'OPEN' ? 'Active' : 'Resolved'}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', overflowY: 'auto', maxHeight: '440px' }}>
          {visibleTickets.length === 0 ? (
            <div style={{ padding: '24px 12px', textAlign: 'center', fontSize: '0.84rem', opacity: 0.7 }}>
              No support conversations yet.
            </div>
          ) : (
            visibleTickets.map((t) => {
              const active = t.id === selectedId;
              const resolved = t.status === 'RESOLVED' || t.status === 'CLOSED';
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  style={{
                    textAlign: 'left',
                    padding: '12px',
                    borderRadius: '11px',
                    border: active ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
                    background: active ? '#E6F7FA' : '#FFFFFF',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0B5D6B' }}>
                      #{t.ticketRef}
                    </span>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontSize: '0.64rem',
                        fontWeight: 700,
                        background: resolved ? '#ECFDF5' : '#FFF1F2',
                        color: resolved ? '#059669' : '#E11D48',
                      }}
                    >
                      {resolved ? 'Resolved' : 'Open'}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0F172A' }}>{t.title}</div>
                  <div style={{ fontSize: '0.72rem', color: '#475569', display: 'flex', justifyContent: 'space-between' }}>
                    <span>
                      {mode === 'team' ? t.clientUser?.fullName || 'Client' : t.category}
                      {mode === 'team' && t.clientOnline ? ' • ● Online' : ''}
                    </span>
                    <span>{t._count?.messages || 0} msgs</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right WhatsApp-Style Live Chat Window */}
      <div
        className="portal-card"
        style={{
          padding: '0',
          borderRadius: '14px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {activeTicket ? (
          <>
            {/* Chat Header */}
            <div
              style={{
                padding: '14px 18px',
                borderBottom: '1px solid #E2ECEF',
                background: '#F4FAFB',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>
                    {activeTicket.title}
                  </h3>
                  <span
                    style={{
                      padding: '2px 9px',
                      borderRadius: '999px',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      background: isResolved ? '#ECFDF5' : '#E6F7FA',
                      color: isResolved ? '#059669' : '#0B5D6B',
                    }}
                  >
                    {isResolved ? '✓ Resolved' : '● Active'}
                  </span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '2px' }}>
                  #{activeTicket.ticketRef} •{' '}
                  <span style={{ color: counterpartOnline ? '#059669' : '#64748B', fontWeight: 700 }}>
                    {counterpartOnline
                      ? mode === 'client'
                        ? `● ${presence.supportName} Online`
                        : `● ${activeTicket.clientUser?.fullName || 'Client'} Online`
                      : mode === 'client'
                      ? 'Support Desk Ready'
                      : `${activeTicket.clientUser?.fullName || 'Client'} Offline`}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => setShowHistory((s) => !s)}
                  style={{
                    padding: '6px 11px',
                    borderRadius: '8px',
                    border: '1px solid #E2ECEF',
                    background: '#FFFFFF',
                    color: '#0F172A',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    cursor: 'pointer',
                  }}
                >
                  <History size={14} /> History ({history.length})
                </button>

                {!isResolved ? (
                  <button
                    type="button"
                    onClick={() => handleResolveToggle('RESOLVE')}
                    disabled={sending}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#059669',
                      color: '#FFFFFF',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: 'pointer',
                    }}
                  >
                    <CheckCircle2 size={14} /> Mark Resolved
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleResolveToggle('REOPEN')}
                    disabled={sending}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #0B5D6B',
                      background: '#E6F7FA',
                      color: '#0B5D6B',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: 'pointer',
                    }}
                  >
                    <RotateCcw size={14} /> Reopen
                  </button>
                )}
              </div>
            </div>

            {/* Collapsible History Timeline */}
            {showHistory && (
              <div
                style={{
                  padding: '12px 18px',
                  background: '#FAFDFE',
                  borderBottom: '1px solid #E2ECEF',
                  maxHeight: '150px',
                  overflowY: 'auto',
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '6px' }}>
                  SUPPORT ACTIVITY HISTORY
                </div>
                {history.length === 0 ? (
                  <div style={{ fontSize: '0.76rem', color: '#64748B' }}>Ticket created and logged.</div>
                ) : (
                  history.map((h) => (
                    <div
                      key={h.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.75rem',
                        color: '#475569',
                        padding: '3px 0',
                      }}
                    >
                      <span>
                        <Clock size={11} style={{ marginRight: '5px', verticalAlign: 'middle' }} />
                        <strong>{h.actor}:</strong> {h.action}
                      </span>
                      <span>{new Date(h.createdAt).toLocaleString()}</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Messages Thread */}
            <div
              style={{
                flex: 1,
                padding: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                overflowY: 'auto',
                maxHeight: '380px',
                background: '#FFFFFF',
              }}
            >
              {activeTicket.messages.map((m) => {
                const isMine = mode === 'client' ? !m.isStaff : m.isStaff;
                const isImage = m.attachment?.type?.startsWith('image/');
                return (
                  <div
                    key={m.id}
                    style={{
                      alignSelf: isMine ? 'flex-end' : 'flex-start',
                      maxWidth: '78%',
                      background: isMine ? '#0B5D6B' : '#F4FAFB',
                      color: isMine ? '#FFFFFF' : '#0F172A',
                      border: isMine ? 'none' : '1px solid #E2ECEF',
                      borderRadius: isMine ? '14px 14px 2px 14px' : '14px 14px 14px 2px',
                      padding: '10px 14px',
                      fontSize: '0.88rem',
                      lineHeight: 1.5,
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        opacity: 0.8,
                        marginBottom: '4px',
                      }}
                    >
                      {m.senderUser?.fullName || (m.isStaff ? 'SapCod Support' : 'Client')}
                    </div>
                    <div style={{ whiteSpace: 'pre-wrap' }}>{m.message}</div>

                    {m.attachment && (
                      <div style={{ marginTop: '8px' }}>
                        {isImage ? (
                          <img
                            src={m.attachment.dataUrl}
                            alt={m.attachment.name}
                            style={{ maxWidth: '220px', borderRadius: '8px', display: 'block', marginBottom: '4px' }}
                          />
                        ) : null}
                        <a
                          href={m.attachment.dataUrl}
                          download={m.attachment.name}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '5px 9px',
                            borderRadius: '7px',
                            background: isMine ? 'rgba(255,255,255,0.16)' : '#E6F7FA',
                            color: isMine ? '#FFFFFF' : '#0B5D6B',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            textDecoration: 'none',
                          }}
                        >
                          <FileText size={13} />
                          <span>{m.attachment.name}</span>
                          <Download size={12} />
                        </a>
                      </div>
                    )}

                    <div style={{ fontSize: '0.64rem', opacity: 0.72, marginTop: '5px', textAlign: 'right' }}>
                      {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            {/* Reply Composer with File Attachment */}
            <form
              onSubmit={handleSendReply}
              style={{
                padding: '12px 16px',
                borderTop: '1px solid #E2ECEF',
                background: '#F4FAFB',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              {statusNotice && (
                <div style={{ fontSize: '0.76rem', color: '#E11D48', fontWeight: 600 }}>{statusNotice}</div>
              )}
              {attachment && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '5px 10px',
                    borderRadius: '8px',
                    background: '#E6F7FA',
                    color: '#0B5D6B',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    alignSelf: 'flex-start',
                  }}
                >
                  <Paperclip size={13} />
                  <span>{attachment.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachment(null)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#E11D48', display: 'flex' }}
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <label
                  title="Attach file (Image, PDF, Doc)"
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    background: '#FFFFFF',
                    color: '#0B5D6B',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <Paperclip size={17} />
                  <input
                    type="file"
                    accept="image/*,.pdf,.doc,.docx,.txt,.xlsx,.csv"
                    style={{ display: 'none' }}
                    onChange={(e) => handleFilePick(e.target.files?.[0])}
                  />
                </label>

                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type a message or attach a file..."
                  style={{
                    flex: 1,
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    background: '#FFFFFF',
                    color: '#0F172A',
                    fontSize: '0.88rem',
                  }}
                />

                <button
                  type="submit"
                  disabled={sending || (!replyText.trim() && !attachment)}
                  style={{
                    padding: '10px 16px',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#0B5D6B',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <Send size={15} />
                  <span>Send</span>
                </button>
              </div>
            </form>
          </>
        ) : (
          <div style={{ margin: 'auto', padding: '40px', textAlign: 'center', color: '#475569' }}>
            <h3 style={{ margin: '0 0 6px', color: '#0F172A' }}>Select a Support Conversation</h3>
            <p style={{ margin: 0, fontSize: '0.88rem' }}>
              {mode === 'client'
                ? 'Choose a chat on the left or start a new support request.'
                : 'Select any client support thread on the left to reply live.'}
            </p>
          </div>
        )}
      </div>

      {/* New Support Ticket Modal (Client) */}
      {showNewModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <form
            onSubmit={handleCreateTicket}
            style={{
              width: '100%',
              maxWidth: '460px',
              background: '#FFFFFF',
              borderRadius: '16px',
              padding: '24px',
              border: '1px solid #E2ECEF',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              color: '#0F172A',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Start Live Support Chat</h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#475569' }}
              >
                <X size={18} />
              </button>
            </div>

            <input
              type="text"
              value={newForm.title}
              onChange={(e) => setNewForm({ ...newForm, title: e.target.value })}
              placeholder="Subject (e.g. Need update on mobile app build)"
              required
              style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <select
                value={newForm.category}
                onChange={(e) => setNewForm({ ...newForm, category: e.target.value })}
                style={{ padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
              >
                <option value="GENERAL">General Help</option>
                <option value="DEPLOYMENT">Project / Technical</option>
                <option value="BILLING">Billing &amp; Invoice</option>
                <option value="FEATURE_REQUEST">New Feature</option>
              </select>
              <select
                value={newForm.priority}
                onChange={(e) => setNewForm({ ...newForm, priority: e.target.value })}
                style={{ padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
              >
                <option value="LOW">Normal Priority</option>
                <option value="MEDIUM">Medium Priority</option>
                <option value="HIGH">Urgent</option>
              </select>
            </div>

            <textarea
              rows={4}
              value={newForm.message}
              onChange={(e) => setNewForm({ ...newForm, message: e.target.value })}
              placeholder="Describe how our team can help you..."
              required
              style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A' }}
            />

            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#0B5D6B', cursor: 'pointer' }}>
              <Paperclip size={14} style={{ marginRight: '5px', verticalAlign: 'middle' }} />
              {attachment ? `Attached: ${attachment.name}` : 'Attach screenshot or document (optional)'}
              <input
                type="file"
                accept="image/*,.pdf,.doc,.docx,.txt"
                style={{ display: 'none' }}
                onChange={(e) => handleFilePick(e.target.files?.[0])}
              />
            </label>

            <button
              type="submit"
              disabled={sending}
              style={{
                padding: '11px',
                borderRadius: '10px',
                border: 'none',
                background: '#0B5D6B',
                color: '#FFFFFF',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {sending ? 'Starting Chat...' : 'Start Support Chat'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
