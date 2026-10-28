'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  BigDataCloudIcon,
  SecurityShieldIcon,
  RetinaScanIcon,
  WalletIcon,
} from './AttachedIcons';

interface ChatMsg {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  department?: string;
  channel: string;
  message: string;
  attachment?: string;
  createdAt: string;
}

interface TeamChatWidgetProps {
  currentUser: { id: string; fullName: string; role: string; department?: string };
  defaultChannel?: string;
}

export default function TeamChatWidget({ currentUser, defaultChannel = 'general' }: TeamChatWidgetProps) {
  const [channel, setChannel] = useState(defaultChannel);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const channels = [
    { id: 'general', name: 'General Hub', icon: 'fas fa-comments', badge: 'All' },
    { id: 'sales', name: 'Sales & CRM', icon: 'fas fa-hand-holding-usd', badge: 'Sales' },
    { id: 'operations', name: 'Operations & Sprints', icon: 'fas fa-cogs', badge: 'Ops' },
    { id: 'accounts', name: 'Accounts & Billing', icon: 'fas fa-file-invoice-dollar', badge: 'Accounts' },
    { id: 'hr', name: 'HR & Personnel', icon: 'fas fa-users-cog', badge: 'HR' },
    { id: 'ai-trading', name: 'Algo & AI Core', icon: 'fas fa-brain', badge: 'AI/Quant' },
  ];

  const fetchMessages = () => {
    fetch(`/api/portal/chat?channel=${channel}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.messages) {
          setMessages(data.messages);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 4000); // Poll every 4 seconds for new messages
    return () => clearInterval(interval);
  }, [channel]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || sending) return;

    setSending(true);
    const msgToSend = inputText.trim();
    setInputText('');

    try {
      const res = await fetch('/api/portal/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel,
          message: msgToSend,
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchMessages();
      }
    } catch {
      // Handle error
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '240px 1fr',
        height: '620px',
        background: 'var(--portal-surface, #0d1424)',
        borderRadius: '16px',
        border: '1px solid var(--portal-border, rgba(255, 255, 255, 0.08))',
        overflow: 'hidden',
        boxShadow: '0 15px 35px rgba(0,0,0,0.15)',
      }}
    >
      {/* Channel Sidebar */}
      <div
        style={{
          background: 'var(--portal-chat-sidebar-bg, rgba(0, 0, 0, 0.25))',
          borderRight: '1px solid var(--portal-border, rgba(255, 255, 255, 0.06))',
          padding: '16px 12px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div
            style={{
              fontSize: '0.72rem',
              textTransform: 'uppercase',
              letterSpacing: '1px',
              color: 'var(--portal-text-subtle, #64748b)',
              fontWeight: 800,
              padding: '0 8px 12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span>Team Channels</span>
            <span className="live-beacon"></span>
          </div>

          <div style={{ display: 'grid', gap: '4px' }}>
            {channels.map((ch) => {
              const active = channel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setChannel(ch.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: active ? 'rgba(0, 102, 255, 0.15)' : 'transparent',
                    color: active ? '#0066ff' : 'var(--portal-text-muted, #94a3b8)',
                    fontWeight: active ? 700 : 500,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className={ch.icon} style={{ fontSize: '0.85rem' }}></i>
                    <span>{ch.name}</span>
                  </div>
                  <span
                    style={{
                      fontSize: '0.65rem',
                      padding: '1px 6px',
                      borderRadius: '4px',
                      background: active ? '#0066ff' : 'var(--portal-badge-bg, rgba(255,255,255,0.06))',
                      color: active ? '#ffffff' : 'var(--portal-text-secondary, #cbd5e1)',
                    }}
                  >
                    {ch.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* AI Tip */}
        <div
          style={{
            padding: '10px',
            borderRadius: '8px',
            background: 'rgba(0, 102, 255, 0.08)',
            border: '1px solid rgba(0, 102, 255, 0.15)',
            fontSize: '0.72rem',
            color: 'var(--portal-text-muted, #cbd5e1)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: '#0066ff', marginBottom: '4px' }}>
            <BigDataCloudIcon size={16} badge={false} /> AI Tip
          </div>
          Type <code>@ai</code> to ask the autonomous agent for immediate project metrics or routing.
        </div>
      </div>

      {/* Main Chat Area */}
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'transparent' }}>
        {/* Chat Header */}
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--portal-border, rgba(255, 255, 255, 0.06))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--portal-surface, rgba(255,255,255,0.01))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--portal-text-main, #ffffff)' }}>
              #{channels.find((c) => c.id === channel)?.name || channel}
            </span>
            <span style={{ fontSize: '0.72rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span className="live-beacon"></span> Live Collaboration
            </span>
          </div>

          <div style={{ fontSize: '0.75rem', color: 'var(--portal-text-subtle, #64748b)' }}>
            Logged in as: <strong style={{ color: 'var(--portal-text-main, #ffffff)' }}>{currentUser.fullName}</strong> ({currentUser.role})
          </div>
        </div>

        {/* Message Thread */}
        <div
          style={{
            flex: 1,
            padding: '20px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          {messages.length === 0 ? (
            <div style={{ textAlign: 'center', margin: 'auto', color: 'var(--portal-text-subtle, #64748b)', fontSize: '0.85rem' }}>
              <i className="fas fa-comment-dots" style={{ fontSize: '2rem', marginBottom: '8px', display: 'block', opacity: 0.5 }}></i>
              No messages in #{channel} yet. Start the conversation or ping <code>@ai</code>.
            </div>
          ) : (
            messages.map((msg) => {
              const isMe = msg.senderId === currentUser.id;
              const isAi = msg.senderId === 'system-ai-agent';

              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isMe ? 'flex-end' : 'flex-start',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'baseline',
                      gap: '8px',
                      marginBottom: '3px',
                      fontSize: '0.72rem',
                    }}
                  >
                    <strong style={{ color: isAi ? '#8b5cf6' : isMe ? '#0066ff' : 'var(--portal-text-main, #ffffff)' }}>
                      {msg.senderName}
                    </strong>
                    <span style={{ color: 'var(--portal-text-subtle, #64748b)' }}>
                      {msg.department || msg.senderRole} • {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div
                    style={{
                      maxWidth: '78%',
                      padding: '10px 16px',
                      borderRadius: isMe ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                      background: isAi
                        ? 'linear-gradient(135deg, rgba(168, 85, 247, 0.15), rgba(0, 102, 255, 0.15))'
                        : isMe
                        ? '#0066ff'
                        : 'var(--portal-chat-bubble-incoming-bg, rgba(255, 255, 255, 0.05))',
                      border: isAi ? '1px solid rgba(168, 85, 247, 0.3)' : '1px solid var(--portal-border, rgba(255, 255, 255, 0.06))',
                      color: isMe ? '#ffffff' : 'var(--portal-chat-bubble-incoming-text, #ffffff)',
                      fontSize: '0.85rem',
                      lineHeight: 1.45,
                      whiteSpace: 'pre-wrap',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                    }}
                  >
                    {msg.message}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleSendMessage}
          style={{
            padding: '12px 16px',
            borderTop: '1px solid var(--portal-border, rgba(255, 255, 255, 0.06))',
            display: 'flex',
            gap: '10px',
            background: 'var(--portal-chat-sidebar-bg, rgba(0, 0, 0, 0.15))',
          }}
        >
          <input
            type="text"
            placeholder={`Message #${channel}... (or type @ai for instant analysis)`}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            style={{
              flex: 1,
              background: 'var(--portal-chat-input-bg, rgba(255, 255, 255, 0.05))',
              border: '1px solid var(--portal-border, rgba(255, 255, 255, 0.12))',
              borderRadius: '8px',
              padding: '10px 14px',
              color: 'var(--portal-text-main, #ffffff)',
              fontSize: '0.85rem',
              outline: 'none',
            }}
          />

          <button
            type="submit"
            disabled={sending || !inputText.trim()}
            style={{
              background: 'linear-gradient(135deg, #0066ff, #0052cc)',
              color: '#ffffff',
              border: 'none',
              padding: '10px 18px',
              borderRadius: '8px',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: sending ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>Send</span>
            <i className="fas fa-paper-plane"></i>
          </button>
        </form>
      </div>
    </div>
  );
}
