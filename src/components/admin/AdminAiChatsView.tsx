'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';

interface CustomerMemory {
  id: string;
  category: string;
  key: string;
  value: string;
}

interface CustomerLead {
  id: string;
  fullName: string;
  mobile: string;
  normalizedMobile: string;
  leadStatus: string;
  requirements?: string | null;
  memories?: CustomerMemory[];
}

interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
}

interface AiChatSession {
  id: string;
  sessionId: string;
  visitorName: string;
  visitorPhone: string | null;
  visitorEmail: string | null;
  language: string;
  leadCaptured: boolean;
  onboardingStep: string;
  consentGiven: boolean;
  qualityRating: 'EXCELLENT' | 'GOOD' | 'NEEDS_IMPROVEMENT' | 'FLAGGED' | null;
  qualityNotes: string | null;
  messageCount: number;
  lastMessage: { role: string; content: string; createdAt: string } | null;
  customerLead?: CustomerLead | null;
  createdAt: string;
  updatedAt: string;
}

interface DetailedSessionData {
  session: AiChatSession;
  messages: AiChatMessage[];
  customerLead: CustomerLead | null;
}

export default function AdminAiChatsView({ embedded = false }: { embedded?: boolean }) {
  const [sessions, setSessions] = useState<AiChatSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filters
  const [search, setSearch] = useState('');
  const [leadFilter, setLeadFilter] = useState<'ALL' | 'true' | 'false'>('ALL');
  const [qualityFilter, setQualityFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Metrics
  const [metrics, setMetrics] = useState({
    totalSessions: 0,
    totalMessages: 0,
    leadsCaptured: 0,
  });

  // Selected Chat Session
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [activeSessionData, setActiveSessionData] = useState<DetailedSessionData | null>(null);
  const [loadingChat, setLoadingChat] = useState(false);

  // Quality Audit Form
  const [rating, setRating] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [savingRating, setSavingRating] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Copy Feedback
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Read URL query params on initial mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlSessionId = params.get('sessionId');
      if (urlSessionId) {
        setSelectedSessionId(urlSessionId);
      }
    }
  }, []);

  // Fetch Session List
  const fetchSessions = useCallback(async () => {
    try {
      setLoadingSessions(true);
      setError(null);

      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (leadFilter !== 'ALL') params.append('hasLead', leadFilter);
      if (qualityFilter !== 'ALL') params.append('quality', qualityFilter);
      params.append('page', page.toString());
      params.append('limit', '25');

      const res = await fetch(`/api/admin/ai-chats?${params.toString()}`);
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          throw new Error('Administrative authorization required. Please log into the Super Admin Portal.');
        }
        throw new Error(`Failed to load chat conversations (${res.status})`);
      }

      const data = await res.json();
      if (data.success) {
        setSessions(data.sessions || []);
        if (data.metrics) setMetrics(data.metrics);
        if (data.pagination) {
          setTotalPages(data.pagination.totalPages || 1);
          setTotalCount(data.pagination.total || 0);
        }

        // Auto-select first session if none selected and list not empty
        if (!selectedSessionId && data.sessions && data.sessions.length > 0) {
          setSelectedSessionId(data.sessions[0].sessionId);
        }
      } else {
        throw new Error(data.error || 'Failed to fetch sessions.');
      }
    } catch (err: any) {
      console.error('Fetch sessions error:', err);
      setError(err.message || 'Error loading sessions');
    } finally {
      setLoadingSessions(false);
    }
  }, [search, leadFilter, qualityFilter, page, selectedSessionId]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  // Fetch Full Transcript for Selected Session
  const fetchSelectedSessionDetails = useCallback(async (sessionId: string) => {
    try {
      setLoadingChat(true);
      const res = await fetch(`/api/admin/ai-chats?sessionId=${encodeURIComponent(sessionId)}`);
      if (!res.ok) {
        throw new Error('Failed to load conversation transcript');
      }
      const data = await res.json();
      if (data.success) {
        setActiveSessionData(data);
        setRating(data.session?.qualityRating || '');
        setNotes(data.session?.qualityNotes || '');
        setSaveSuccess(false);
      }
    } catch (err) {
      console.error('Error fetching chat details:', err);
    } finally {
      setLoadingChat(false);
    }
  }, []);

  useEffect(() => {
    if (selectedSessionId) {
      fetchSelectedSessionDetails(selectedSessionId);
    }
  }, [selectedSessionId, fetchSelectedSessionDetails]);

  // Scroll to bottom of chat when new messages loaded
  useEffect(() => {
    if (activeSessionData && !loadingChat) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeSessionData, loadingChat]);

  // Save Quality Rating & Notes
  const handleSaveQualityReview = async () => {
    if (!selectedSessionId) return;
    try {
      setSavingRating(true);
      const res = await fetch('/api/admin/ai-chats', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: selectedSessionId,
          qualityRating: rating || null,
          qualityNotes: notes,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSaveSuccess(true);
        // Update local session in list
        setSessions((prev) =>
          prev.map((s) =>
            s.sessionId === selectedSessionId
              ? { ...s, qualityRating: (rating as any) || null, qualityNotes: notes }
              : s
          )
        );
        setTimeout(() => setSaveSuccess(false), 3000);
      } else {
        alert(data.error || 'Failed to save review');
      }
    } catch (err) {
      console.error('Error saving review:', err);
      alert('Error updating quality review.');
    } finally {
      setSavingRating(false);
    }
  };

  // Delete Conversation
  const handleDeleteConversation = async () => {
    if (!selectedSessionId) return;
    const confirmDel = window.confirm(
      'Are you sure you want to permanently delete this AI conversation history? This cannot be undone.'
    );
    if (!confirmDel) return;

    try {
      const res = await fetch(`/api/admin/ai-chats?sessionId=${encodeURIComponent(selectedSessionId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        alert('Conversation deleted successfully.');
        setSelectedSessionId(null);
        setActiveSessionData(null);
        fetchSessions();
      } else {
        alert(data.error || 'Failed to delete');
      }
    } catch (err) {
      console.error('Delete error:', err);
      alert('Error deleting conversation.');
    }
  };

  // Copy to clipboard helper
  const copyToClipboard = (text: string, label: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopyFeedback(`${label} copied!`);
      setTimeout(() => setCopyFeedback(null), 2500);
    }
  };

  // Download Transcript as Markdown/Text
  const handleDownloadTranscript = () => {
    if (!activeSessionData) return;
    const { session, messages, customerLead } = activeSessionData;

    let transcript = `========================================================================\n`;
    transcript += `SAPCOD INNOVATION LAB — AI CONVERSATION QUALITY AUDIT TRANSCRIPT\n`;
    transcript += `========================================================================\n\n`;
    transcript += `Session ID     : ${session.sessionId}\n`;
    transcript += `Recorded Date  : ${new Date(session.createdAt).toLocaleString()}\n`;
    transcript += `Visitor Name   : ${session.visitorName || customerLead?.fullName || 'Guest Visitor'}\n`;
    transcript += `Phone Number   : ${session.visitorPhone || customerLead?.normalizedMobile || 'Not Provided'}\n`;
    transcript += `Email Address  : ${session.visitorEmail || 'Not Provided'}\n`;
    transcript += `Language       : ${session.language.toUpperCase()}\n`;
    transcript += `Lead Captured  : ${session.leadCaptured ? 'YES (Stored in CustomerLead CRM)' : 'NO'}\n`;
    transcript += `Onboarding Step: ${session.onboardingStep}\n`;
    transcript += `Quality Rating : ${session.qualityRating || 'UNRATED'}\n`;
    transcript += `Quality Notes  : ${session.qualityNotes || 'None'}\n\n`;

    if (customerLead?.memories && customerLead.memories.length > 0) {
      transcript += `--- EXTRACTED CUSTOMER MEMORIES ---\n`;
      customerLead.memories.forEach((mem) => {
        transcript += `• [${mem.category}] ${mem.key}: ${mem.value}\n`;
      });
      transcript += `\n`;
    }

    transcript += `------------------------------------------------------------------------\n`;
    transcript += `CHRONOLOGICAL CHAT TRANSCRIPT (${messages.length} TURNS)\n`;
    transcript += `------------------------------------------------------------------------\n\n`;

    messages.forEach((msg) => {
      const time = new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const sender = msg.role === 'user' ? (session.visitorName || 'VISITOR') : 'SAPCOD AI ASSISTANT';
      transcript += `[${time}] ${sender}:\n${msg.content}\n\n`;
    });

    transcript += `========================================================================\n`;
    transcript += `END OF TRANSCRIPT — GENERATED BY SAPCOD QUALITY AUDIT LAB\n`;
    transcript += `========================================================================\n`;

    const blob = new Blob([transcript], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sapcod-ai-chat-${session.sessionId.slice(0, 10)}-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Helper badge for quality rating
  const renderQualityBadge = (qRating: string | null) => {
    switch (qRating) {
      case 'EXCELLENT':
        return (
          <span style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '2px 8px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            ★ Excellent
          </span>
        );
      case 'GOOD':
        return (
          <span style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', border: '1px solid rgba(56, 189, 248, 0.3)', padding: '2px 8px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            ✓ Good
          </span>
        );
      case 'NEEDS_IMPROVEMENT':
        return (
          <span style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '2px 8px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            ⚠ Needs Work
          </span>
        );
      case 'FLAGGED':
        return (
          <span style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '2px 8px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            🚩 Flagged
          </span>
        );
      default:
        return (
          <span style={{ background: 'rgba(148, 163, 184, 0.1)', color: '#94a3b8', border: '1px solid rgba(148, 163, 184, 0.2)', padding: '2px 8px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 600 }}>
            Unrated
          </span>
        );
    }
  };

  return (
    <div style={{ minHeight: embedded ? 'auto' : '100vh', background: embedded ? 'transparent' : '#0a0f1d', color: '#f8fafc', display: 'flex', flexDirection: 'column', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Top Navigation & Global Header */}
      <header style={{ background: embedded ? 'rgba(15, 23, 42, 0.5)' : '#0f172a', border: embedded ? '1px solid rgba(255, 255, 255, 0.08)' : 'none', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: embedded ? '12px' : 0, padding: '16px 24px', marginBottom: embedded ? '20px' : 0, flexShrink: 0 }}>
        <div style={{ maxWidth: embedded ? '100%' : '1600px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            {!embedded && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Link href="/portal/super-admin" style={{ color: '#38bdf8', textDecoration: 'none', fontSize: '0.86rem', fontWeight: 600 }}>
                  &larr; Super Admin Portal
                </Link>
                <span style={{ color: '#475569' }}>/</span>
                <Link href="/admin/customers" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: '0.86rem', fontWeight: 500 }}>
                  AI Leads &amp; Phone Directory
                </Link>
                <span style={{ color: '#475569' }}>/</span>
                <span style={{ color: '#a855f7', fontSize: '0.86rem', fontWeight: 600 }}>AI Chat Logs (Quality Audit)</span>
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '6px' }}>
              <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em', background: 'linear-gradient(135deg, #ffffff 0%, #cbd5e1 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                AI Conversations &amp; Quality Audit Lab
              </h1>
              <span style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', border: '1px solid rgba(168, 85, 247, 0.3)', padding: '3px 10px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 700 }}>
                LIVE PERSISTED CHAT VAULT
              </span>
            </div>
            <p style={{ color: '#94a3b8', fontSize: '0.86rem', margin: '4px 0 0' }}>
              Real-time audit of every conversation between website visitors and the SapCod AI Assistant. Review captured details, inspect responses in proper chat format, and rate quality.
            </p>
          </div>

          {/* Action Buttons & Top Links */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Link
              href="/admin/customers"
              style={{
                background: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: '#34d399',
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '0.84rem',
                fontWeight: 600,
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <i className="fas fa-address-book"></i>
              Phone &amp; Leads Directory
            </Link>
            <button
              type="button"
              onClick={fetchSessions}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#e2e8f0',
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <i className="fas fa-rotate"></i>
              Refresh
            </button>
            <a
              href="/api/admin/ai-chats?export=json"
              download
              style={{
                background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
                color: '#ffffff',
                border: 'none',
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '0.84rem',
                fontWeight: 700,
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
              }}
            >
              <i className="fas fa-file-arrow-down"></i>
              Export JSON
            </a>
          </div>
        </div>

        {/* Global Key Metrics Strip */}
        <div style={{ maxWidth: '1600px', margin: '14px auto 0', display: 'flex', gap: '20px', flexWrap: 'wrap', borderTop: '1px solid rgba(255, 255, 255, 0.06)', paddingTop: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#94a3b8' }}>
            <span style={{ color: '#38bdf8', fontWeight: 800, fontSize: '0.98rem' }}>{metrics.totalSessions}</span> Total Sessions
          </div>
          <div style={{ width: '1px', height: '14px', background: 'rgba(255, 255, 255, 0.1)', alignSelf: 'center' }}></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#94a3b8' }}>
            <span style={{ color: '#a855f7', fontWeight: 800, fontSize: '0.98rem' }}>{metrics.totalMessages}</span> Exchanged Messages
          </div>
          <div style={{ width: '1px', height: '14px', background: 'rgba(255, 255, 255, 0.1)', alignSelf: 'center' }}></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#94a3b8' }}>
            <span style={{ color: '#10b981', fontWeight: 800, fontSize: '0.98rem' }}>{metrics.leadsCaptured}</span> Customers With Saved Phone Numbers
          </div>
          {copyFeedback && (
            <div style={{ marginLeft: 'auto', background: '#10b981', color: '#042f2e', padding: '2px 10px', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 700 }}>
              ✓ {copyFeedback}
            </div>
          )}
        </div>
      </header>

      {/* Main Split-Screen Workspace */}
      <div style={{ flex: 1, display: 'flex', maxWidth: '1600px', width: '100%', margin: '0 auto', overflow: 'hidden', height: 'calc(100vh - 140px)' }}>
        {/* Left Side: Conversation Explorer Sidebar */}
        <aside style={{ width: '380px', flexShrink: 0, borderRight: '1px solid rgba(255, 255, 255, 0.08)', background: '#0b1120', display: 'flex', flexDirection: 'column', height: '100%' }}>
          {/* Search Box */}
          <div style={{ padding: '16px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                placeholder="Search name, phone, message..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                style={{
                  width: '100%',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#ffffff',
                  padding: '9px 12px 9px 34px',
                  borderRadius: '8px',
                  fontSize: '0.84rem',
                  outline: 'none',
                }}
              />
              <i className="fas fa-search" style={{ position: 'absolute', left: '12px', top: '12px', color: '#64748b', fontSize: '0.82rem' }}></i>
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  style={{ position: 'absolute', right: '10px', top: '8px', background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                >
                  ✕
                </button>
              )}
            </div>

            {/* Filter Chips: Lead Status */}
            <div style={{ display: 'flex', gap: '6px', marginTop: '12px' }}>
              <button
                type="button"
                onClick={() => { setLeadFilter('ALL'); setPage(1); }}
                style={{
                  flex: 1,
                  padding: '5px 8px',
                  borderRadius: '6px',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  background: leadFilter === 'ALL' ? '#2563eb' : 'rgba(255, 255, 255, 0.05)',
                  color: leadFilter === 'ALL' ? '#ffffff' : '#94a3b8',
                }}
              >
                All Chats
              </button>
              <button
                type="button"
                onClick={() => { setLeadFilter('true'); setPage(1); }}
                style={{
                  flex: 1,
                  padding: '5px 8px',
                  borderRadius: '6px',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  background: leadFilter === 'true' ? '#10b981' : 'rgba(255, 255, 255, 0.05)',
                  color: leadFilter === 'true' ? '#ffffff' : '#94a3b8',
                }}
              >
                With Leads
              </button>
              <button
                type="button"
                onClick={() => { setLeadFilter('false'); setPage(1); }}
                style={{
                  flex: 1,
                  padding: '5px 8px',
                  borderRadius: '6px',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  background: leadFilter === 'false' ? '#64748b' : 'rgba(255, 255, 255, 0.05)',
                  color: leadFilter === 'false' ? '#ffffff' : '#94a3b8',
                }}
              >
                Guests
              </button>
            </div>

            {/* Quality Filter Selector */}
            <div style={{ marginTop: '8px' }}>
              <select
                value={qualityFilter}
                onChange={(e) => { setQualityFilter(e.target.value); setPage(1); }}
                style={{
                  width: '100%',
                  background: '#0a0f1d',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#cbd5e1',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  fontSize: '0.74rem',
                }}
              >
                <option value="ALL">All Quality Ratings</option>
                <option value="UNRATED">Unrated Only</option>
                <option value="EXCELLENT">★ Excellent</option>
                <option value="GOOD">✓ Good</option>
                <option value="NEEDS_IMPROVEMENT">⚠ Needs Improvement</option>
                <option value="FLAGGED">🚩 Flagged</option>
              </select>
            </div>
          </div>

          {/* Conversations Scroll List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
            {loadingSessions ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8', fontSize: '0.86rem' }}>
                <i className="fas fa-circle-notch fa-spin" style={{ fontSize: '1.2rem', marginBottom: '8px', display: 'block' }}></i>
                Loading conversations...
              </div>
            ) : error ? (
              <div style={{ padding: '20px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '8px', margin: '8px', color: '#f87171', fontSize: '0.82rem' }}>
                {error}
              </div>
            ) : sessions.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b', fontSize: '0.84rem' }}>
                <i className="fas fa-comment-slash" style={{ fontSize: '1.8rem', marginBottom: '10px', display: 'block', opacity: 0.5 }}></i>
                No conversations match current filters.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {sessions.map((sess) => {
                  const isSelected = sess.sessionId === selectedSessionId;
                  const hasPhone = !!sess.visitorPhone;
                  const dateStr = new Date(sess.updatedAt).toLocaleDateString([], {
                    month: 'short',
                    day: 'numeric',
                  });
                  const timeStr = new Date(sess.updatedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <button
                      key={sess.id}
                      type="button"
                      onClick={() => setSelectedSessionId(sess.sessionId)}
                      style={{
                        textAlign: 'left',
                        background: isSelected ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                        border: isSelected ? '1px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.05)',
                        borderRadius: '10px',
                        padding: '12px 14px',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        position: 'relative',
                        boxShadow: isSelected ? '0 4px 14px rgba(56, 189, 248, 0.15)' : 'none',
                      }}
                    >
                      {/* Top Row: Name and Time */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem', color: isSelected ? '#38bdf8' : '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '210px' }}>
                          {sess.visitorName}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                          {dateStr} {timeStr}
                        </div>
                      </div>

                      {/* Phone Number Pill if Available */}
                      {hasPhone && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                          <span style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '1px 6px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700 }}>
                            📞 {sess.visitorPhone}
                          </span>
                          {sess.customerLead?.leadStatus && (
                            <span style={{ fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase' }}>
                              [{sess.customerLead.leadStatus}]
                            </span>
                          )}
                        </div>
                      )}

                      {/* Last Message Snippet */}
                      <div style={{ fontSize: '0.76rem', color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: '8px' }}>
                        {sess.lastMessage ? (
                          <>
                            <span style={{ color: sess.lastMessage.role === 'user' ? '#38bdf8' : '#cbd5e1', fontWeight: 600 }}>
                              {sess.lastMessage.role === 'user' ? 'Visitor: ' : 'AI: '}
                            </span>
                            {sess.lastMessage.content}
                          </>
                        ) : (
                          'New conversation session started.'
                        )}
                      </div>

                      {/* Bottom Row: Badges */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.68rem', background: 'rgba(255, 255, 255, 0.05)', color: '#cbd5e1', padding: '1px 6px', borderRadius: '4px' }}>
                            {sess.messageCount} msgs
                          </span>
                          <span style={{ fontSize: '0.68rem', background: 'rgba(255, 255, 255, 0.05)', color: '#94a3b8', padding: '1px 6px', borderRadius: '4px', textTransform: 'uppercase' }}>
                            {sess.language}
                          </span>
                        </div>
                        <div>
                          {renderQualityBadge(sess.qualityRating)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Left Footer: Pagination */}
          <div style={{ padding: '10px 16px', borderTop: '1px solid rgba(255, 255, 255, 0.08)', background: '#0a0f1d', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
              Showing {sessions.length} of {totalCount}
            </span>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: page <= 1 ? '#475569' : '#e2e8f0',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  fontSize: '0.72rem',
                  cursor: page <= 1 ? 'not-allowed' : 'pointer',
                }}
              >
                Prev
              </button>
              <span style={{ fontSize: '0.72rem', color: '#94a3b8', alignSelf: 'center' }}>
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: page >= totalPages ? '#475569' : '#e2e8f0',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  fontSize: '0.72rem',
                  cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                }}
              >
                Next
              </button>
            </div>
          </div>
        </aside>

        {/* Right Side: Full Chat Viewer & Quality Evaluation Deck */}
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', background: '#080d1a', overflow: 'hidden' }}>
          {!selectedSessionId || !activeSessionData ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: '#64748b' }}>
              <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(255, 255, 255, 0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                <i className="fas fa-comments" style={{ fontSize: '2rem', color: '#38bdf8' }}></i>
              </div>
              <h2 style={{ fontSize: '1.2rem', color: '#94a3b8', fontWeight: 600 }}>Select a Conversation to Inspect</h2>
              <p style={{ fontSize: '0.85rem', color: '#475569', maxWidth: '360px', textAlign: 'center', marginTop: '6px' }}>
                Click any visitor session on the left to read the full conversation transcript in authentic chat format, copy phone numbers, and audit AI answer quality.
              </p>
            </div>
          ) : loadingChat ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: '#38bdf8' }}>
              <i className="fas fa-circle-notch fa-spin" style={{ fontSize: '2rem', marginBottom: '12px' }}></i>
              <div style={{ fontSize: '0.9rem', color: '#94a3b8' }}>Loading conversation history...</div>
            </div>
          ) : (
            <>
              {/* Chat View Header Bar */}
              <div style={{ padding: '14px 20px', background: '#0e1626', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', flexShrink: 0 }}>
                {/* Visitor Info & Identifiers */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.1rem', boxShadow: '0 4px 10px rgba(37, 99, 235, 0.3)' }}>
                    {activeSessionData.session.visitorName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#ffffff' }}>
                        {activeSessionData.session.visitorName}
                      </span>
                      {activeSessionData.session.visitorPhone && (
                        <span style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '2px 8px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          📞 {activeSessionData.session.visitorPhone}
                        </span>
                      )}
                      {renderQualityBadge(activeSessionData.session.qualityRating)}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.74rem', color: '#94a3b8', marginTop: '3px' }}>
                      <span>Session ID: <code style={{ color: '#cbd5e1' }}>{activeSessionData.session.sessionId}</code></span>
                      <span>•</span>
                      <span>Lang: <strong style={{ color: '#e2e8f0', textTransform: 'uppercase' }}>{activeSessionData.session.language}</strong></span>
                      <span>•</span>
                      <span>Step: <span style={{ color: '#38bdf8' }}>{activeSessionData.session.onboardingStep}</span></span>
                      <span>•</span>
                      <span>Messages: <strong style={{ color: '#ffffff' }}>{activeSessionData.messages.length}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Quick Action Buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {/* Copy Phone Button */}
                  {activeSessionData.session.visitorPhone && (
                    <>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(activeSessionData.session.visitorPhone!, 'Phone number')}
                        style={{
                          background: 'rgba(255, 255, 255, 0.06)',
                          border: '1px solid rgba(255, 255, 255, 0.12)',
                          color: '#e2e8f0',
                          padding: '6px 12px',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <i className="fas fa-copy"></i>
                        Copy Number
                      </button>

                      {/* Direct WhatsApp link */}
                      <a
                        href={`https://wa.me/${activeSessionData.session.visitorPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
                          `Hello ${activeSessionData.session.visitorName}, thank you for connecting with SapCod Innovation Lab!`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          background: 'rgba(34, 197, 94, 0.15)',
                          border: '1px solid rgba(34, 197, 94, 0.4)',
                          color: '#4ade80',
                          padding: '6px 12px',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          textDecoration: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <i className="fab fa-whatsapp"></i>
                        WhatsApp
                      </a>
                    </>
                  )}

                  {/* Link to Lead in CRM */}
                  {activeSessionData.customerLead && (
                    <Link
                      href={`/admin/customers?search=${encodeURIComponent(activeSessionData.customerLead.normalizedMobile)}`}
                      style={{
                        background: 'rgba(168, 85, 247, 0.15)',
                        border: '1px solid rgba(168, 85, 247, 0.3)',
                        color: '#c084fc',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <i className="fas fa-user-tag"></i>
                      View Lead Profile
                    </Link>
                  )}

                  {/* Download Transcript */}
                  <button
                    type="button"
                    onClick={handleDownloadTranscript}
                    style={{
                      background: 'rgba(255, 255, 255, 0.06)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      color: '#cbd5e1',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                    title="Download full readable chat transcript"
                  >
                    <i className="fas fa-download"></i>
                    Transcript
                  </button>
                </div>
              </div>

              {/* Chat Messages Body (Proper Chat Bubble Format) */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Session Start Marker */}
                <div style={{ textAlign: 'center', margin: '4px 0 12px' }}>
                  <span style={{ background: 'rgba(255, 255, 255, 0.05)', color: '#64748b', padding: '4px 14px', borderRadius: '14px', fontSize: '0.72rem', fontWeight: 600 }}>
                    Session initiated on {new Date(activeSessionData.session.createdAt).toLocaleString()}
                  </span>
                </div>

                {/* If Lead Captured, Display CRM Summary Card */}
                {activeSessionData.customerLead && (
                  <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '10px', padding: '12px 16px', maxWidth: '640px', margin: '0 auto', width: '100%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#34d399', fontSize: '0.8rem', fontWeight: 700 }}>
                        <i className="fas fa-shield-check"></i>
                        Customer Identity Saved to Database
                      </div>
                      <span style={{ fontSize: '0.7rem', color: '#a7f3d0' }}>
                        Consent: {activeSessionData.session.consentGiven ? 'GRANTED' : 'ANONYMOUS'}
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px', fontSize: '0.76rem' }}>
                      <div>
                        <span style={{ color: '#94a3b8' }}>Customer Name: </span>
                        <strong style={{ color: '#ffffff' }}>{activeSessionData.customerLead.fullName}</strong>
                      </div>
                      <div>
                        <span style={{ color: '#94a3b8' }}>Verified Mobile: </span>
                        <strong style={{ color: '#34d399' }}>{activeSessionData.customerLead.normalizedMobile}</strong>
                      </div>
                      {activeSessionData.customerLead.requirements && (
                        <div style={{ gridColumn: '1 / -1' }}>
                          <span style={{ color: '#94a3b8' }}>Detected Requirements: </span>
                          <span style={{ color: '#e2e8f0' }}>{activeSessionData.customerLead.requirements}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Chat Bubbles */}
                {activeSessionData.messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  const time = new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                  return (
                    <div
                      key={msg.id}
                      style={{
                        display: 'flex',
                        justifyContent: isUser ? 'flex-end' : 'flex-start',
                        width: '100%',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '10px',
                          maxWidth: '75%',
                          flexDirection: isUser ? 'row-reverse' : 'row',
                        }}
                      >
                        {/* Avatar */}
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            background: isUser
                              ? 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)'
                              : 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                            color: '#ffffff',
                            boxShadow: isUser
                              ? '0 2px 8px rgba(37, 99, 235, 0.3)'
                              : '0 2px 8px rgba(168, 85, 247, 0.3)',
                          }}
                        >
                          {isUser ? activeSessionData.session.visitorName.charAt(0).toUpperCase() : 'AI'}
                        </div>

                        {/* Bubble Content */}
                        <div
                          style={{
                            background: isUser
                              ? 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)'
                              : 'rgba(255, 255, 255, 0.05)',
                            border: isUser ? 'none' : '1px solid rgba(255, 255, 255, 0.1)',
                            color: isUser ? '#ffffff' : '#f1f5f9',
                            padding: '12px 16px',
                            borderRadius: isUser ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                            fontSize: '0.86rem',
                            lineHeight: 1.55,
                            boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
                            wordBreak: 'break-word',
                          }}
                        >
                          {/* Sender Label and Timestamp */}
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: '4px',
                              gap: '12px',
                              fontSize: '0.7rem',
                              color: isUser ? '#bfdbfe' : '#94a3b8',
                            }}
                          >
                            <span style={{ fontWeight: 700 }}>
                              {isUser ? activeSessionData.session.visitorName : 'SapCod AI Assistant'}
                            </span>
                            <span>{time}</span>
                          </div>

                          {/* Message Text formatted */}
                          <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Bottom Quality Audit & AI Tuning Deck */}
              <div style={{ padding: '16px 20px', background: '#0e1626', borderTop: '1px solid rgba(255, 255, 255, 0.08)', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className="fas fa-microscope" style={{ color: '#a855f7' }}></i>
                    <span style={{ fontSize: '0.86rem', fontWeight: 700, color: '#e2e8f0' }}>
                      Quality Audit &amp; AI Prompt Fine-Tuning
                    </span>
                    <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                      (Rate response quality to train prompts and optimize lead capture)
                    </span>
                  </div>

                  {/* Delete Test Session Button */}
                  <button
                    type="button"
                    onClick={handleDeleteConversation}
                    style={{
                      background: 'transparent',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      color: '#f87171',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '0.72rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <i className="fas fa-trash"></i>
                    Delete Test Chat
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
                  {/* Rating Selector Chips */}
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => setRating('EXCELLENT')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: rating === 'EXCELLENT' ? '1px solid #10b981' : '1px solid rgba(255, 255, 255, 0.1)',
                        background: rating === 'EXCELLENT' ? 'rgba(16, 185, 129, 0.25)' : 'rgba(255, 255, 255, 0.03)',
                        color: rating === 'EXCELLENT' ? '#34d399' : '#94a3b8',
                      }}
                    >
                      ★ Excellent
                    </button>
                    <button
                      type="button"
                      onClick={() => setRating('GOOD')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: rating === 'GOOD' ? '1px solid #0284c7' : '1px solid rgba(255, 255, 255, 0.1)',
                        background: rating === 'GOOD' ? 'rgba(2, 132, 199, 0.25)' : 'rgba(255, 255, 255, 0.03)',
                        color: rating === 'GOOD' ? '#38bdf8' : '#94a3b8',
                      }}
                    >
                      ✓ Good
                    </button>
                    <button
                      type="button"
                      onClick={() => setRating('NEEDS_IMPROVEMENT')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: rating === 'NEEDS_IMPROVEMENT' ? '1px solid #f59e0b' : '1px solid rgba(255, 255, 255, 0.1)',
                        background: rating === 'NEEDS_IMPROVEMENT' ? 'rgba(245, 158, 11, 0.25)' : 'rgba(255, 255, 255, 0.03)',
                        color: rating === 'NEEDS_IMPROVEMENT' ? '#fbbf24' : '#94a3b8',
                      }}
                    >
                      ⚠ Needs Work
                    </button>
                    <button
                      type="button"
                      onClick={() => setRating('FLAGGED')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: rating === 'FLAGGED' ? '1px solid #ef4444' : '1px solid rgba(255, 255, 255, 0.1)',
                        background: rating === 'FLAGGED' ? 'rgba(239, 68, 68, 0.25)' : 'rgba(255, 255, 255, 0.03)',
                        color: rating === 'FLAGGED' ? '#f87171' : '#94a3b8',
                      }}
                    >
                      🚩 Flagged
                    </button>
                  </div>

                  {/* Quality Notes Input */}
                  <div style={{ flex: 1, minWidth: '260px', display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      placeholder="Add audit notes (e.g. AI answer accuracy, tone feedback, missing service detail)..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      style={{
                        flex: 1,
                        background: 'rgba(255, 255, 255, 0.04)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        color: '#ffffff',
                        padding: '7px 12px',
                        borderRadius: '6px',
                        fontSize: '0.8rem',
                        outline: 'none',
                      }}
                    />
                    <button
                      type="button"
                      disabled={savingRating}
                      onClick={handleSaveQualityReview}
                      style={{
                        background: saveSuccess ? '#10b981' : 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                        color: '#ffffff',
                        border: 'none',
                        padding: '7px 16px',
                        borderRadius: '6px',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {savingRating ? (
                        <>
                          <i className="fas fa-circle-notch fa-spin"></i> Saving...
                        </>
                      ) : saveSuccess ? (
                        <>
                          <i className="fas fa-check"></i> Saved!
                        </>
                      ) : (
                        <>
                          <i className="fas fa-floppy-disk"></i> Save Review
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

