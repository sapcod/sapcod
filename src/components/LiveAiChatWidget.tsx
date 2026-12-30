'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Bot, ExternalLink, Loader2, MessageSquareText, RotateCcw, Send, X } from 'lucide-react';
import { getWhatsAppLink } from '@/config/conversion';

interface ActionButton {
  id: string;
  title: string;
}

interface ListOption {
  id: string;
  title: string;
  description?: string;
}

interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  buttons?: ActionButton[];
  list?: {
    header: string;
    buttonLabel: string;
    rows: ListOption[];
  };
  at: string;
}

const WELCOME_MESSAGE: ChatMessageItem = {
  id: 'welcome',
  role: 'assistant',
  text: 'Namaste! 👋 Main *SapCod AI Assistant* hoon.\n\nAap services, SEBI RA/IA, AI Agents, Algo Trading, n8n, ya pricing ke baare me kuch bhi pooch sakte hain — ya yahin se instant action lein:',
  buttons: [
    { id: 'act_book', title: 'Book Appointment' },
    { id: 'act_quote', title: 'Get a Quote' },
    { id: 'act_contact', title: 'Contact Team' },
  ],
  at: '',
};

const STORAGE_KEY = 'sapcod_ai_chat_sid';

function renderSafeFormattedText(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    // Parse *bold*, `code`, and https:// links safely without dangerouslySetInnerHTML
    const parts = line.split(/(\*[^*\n]+\*|`[^`\n]+`|https?:\/\/[^\s)]+)/g);
    return (
      <React.Fragment key={lineIdx}>
        {parts.map((part, pIdx) => {
          if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
              <strong key={pIdx} style={{ fontWeight: 700 }}>
                {part.slice(1, -1)}
              </strong>
            );
          }
          if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
            return (
              <code
                key={pIdx}
                style={{
                  background: 'rgba(11, 93, 107, 0.1)',
                  padding: '1px 5px',
                  borderRadius: '4px',
                  fontSize: '0.82em',
                  fontFamily: 'monospace',
                }}
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          if (/^https?:\/\//.test(part)) {
            return (
              <a
                key={pIdx}
                href={part}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#0284C7', textDecoration: 'underline', wordBreak: 'break-all' }}
              >
                {part}
              </a>
            );
          }
          return <React.Fragment key={pIdx}>{part}</React.Fragment>;
        })}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

function createSessionId(): string {
  return `web_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function LiveAiChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessageItem[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      let sid = localStorage.getItem(STORAGE_KEY) || '';
      if (!sid) {
        sid = createSessionId();
        localStorage.setItem(STORAGE_KEY, sid);
      }
      setSessionId(sid);
    } catch {
      setSessionId(createSessionId());
    }
  }, []);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(t);
    }
  }, [open]);

  if (
    pathname?.startsWith('/portal') ||
    pathname?.startsWith('/admin') ||
    pathname?.startsWith('/partner/dashboard') ||
    pathname?.startsWith('/embed')
  ) {
    return null;
  }

  const sendMessage = async (text: string, actionId?: string) => {
    const trimmed = text.trim();
    if ((!trimmed && !actionId) || loading) return;

    setErrorMsg('');
    const userItem: ChatMessageItem = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed || actionId || '',
      at: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userItem]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: sessionId || createSessionId(),
          message: trimmed,
          actionId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Could not reach assistant.');
      }

      if (data.sessionId && data.sessionId !== sessionId) {
        setSessionId(data.sessionId);
        try {
          localStorage.setItem(STORAGE_KEY, data.sessionId);
        } catch {
          // ignore
        }
      }

      const botItem: ChatMessageItem = {
        id: `b_${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'Thanks for reaching out! How else can I help?',
        buttons: Array.isArray(data.buttons) ? data.buttons : undefined,
        list: data.list && Array.isArray(data.list.rows) ? data.list : undefined,
        at: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botItem]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    const newSid = createSessionId();
    setSessionId(newSid);
    try {
      localStorage.setItem(STORAGE_KEY, newSid);
    } catch {
      // ignore
    }
    setMessages([WELCOME_MESSAGE]);
    setErrorMsg('');
  };

  const waHref = getWhatsAppLink(pathname);

  return (
    <>
      <style>{`
        .sapcod-ai-chat-launcher {
          position: fixed;
          bottom: 20px;
          right: 88px;
          z-index: 951;
          height: 52px;
          padding: 0 18px;
          border-radius: 999px;
          border: 1px solid rgba(69, 196, 214, 0.45);
          background: linear-gradient(135deg, #0B5D6B 0%, #084853 100%);
          color: #FFFFFF;
          font-weight: 700;
          font-size: 0.86rem;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          box-shadow: 0 14px 32px -8px rgba(11, 93, 107, 0.5);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .sapcod-ai-chat-launcher:hover {
          transform: translateY(-2px);
          box-shadow: 0 18px 36px -8px rgba(11, 93, 107, 0.6);
        }
        .sapcod-ai-chat-panel {
          position: fixed;
          bottom: 84px;
          right: 20px;
          z-index: 960;
          width: 380px;
          max-width: calc(100vw - 24px);
          height: 560px;
          max-height: calc(100vh - 108px);
          background: #FFFFFF;
          border: 1px solid #DCE8EC;
          border-radius: 20px;
          box-shadow: 0 28px 64px -16px rgba(11, 93, 107, 0.35);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          font-family: var(--font-sans, 'Work Sans', Inter, sans-serif);
        }
        @media (max-width: 640px) {
          .sapcod-ai-chat-launcher {
            right: 78px;
            bottom: 20px;
            height: 46px;
            padding: 0 14px;
            font-size: 0.78rem;
          }
          .sapcod-ai-chat-panel {
            right: 12px;
            left: 12px;
            bottom: 76px;
            width: auto;
            height: calc(100vh - 96px);
            max-height: 580px;
          }
        }
      `}</style>

      {/* Live Chat Window */}
      {open && (
        <div className="sapcod-ai-chat-panel" role="dialog" aria-label="SapCod AI Assistant Chat">
          {/* Header */}
          <div
            style={{
              background: 'linear-gradient(135deg, #0B5D6B 0%, #084853 100%)',
              color: '#FFFFFF',
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <div
                style={{
                  position: 'relative',
                  width: '38px',
                  height: '38px',
                  borderRadius: '12px',
                  background: 'rgba(69, 196, 214, 0.2)',
                  border: '1px solid rgba(165, 243, 252, 0.45)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <Bot size={20} color="#A5F3FC" />
                <span
                  style={{
                    position: 'absolute',
                    right: '-2px',
                    bottom: '-2px',
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    background: '#25D366',
                    border: '2px solid #0B5D6B',
                  }}
                />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: '0.93rem', lineHeight: 1.2 }}>
                  SapCod AI Assistant
                </div>
                <div style={{ fontSize: '0.72rem', color: '#A5F3FC', marginTop: '2px' }}>
                  Book • Quote • Instant Q&amp;A
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                onClick={handleReset}
                title="Start new conversation"
                aria-label="Reset chat"
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'rgba(255,255,255,0.14)',
                  color: '#FFFFFF',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <RotateCcw size={14} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI chat"
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'rgba(255,255,255,0.14)',
                  color: '#FFFFFF',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* WhatsApp Handoff Strip */}
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 14px',
              background: '#ECFDF5',
              borderBottom: '1px solid #D1FAE5',
              color: '#065F46',
              fontSize: '0.74rem',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            <span>Prefer WhatsApp? Chat directly on +91 7838020709</span>
            <ExternalLink size={13} />
          </a>

          {/* Messages */}
          <div
            ref={scrollRef}
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '14px',
              background: '#F4FAFB',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isUser ? 'flex-end' : 'flex-start',
                    gap: '6px',
                  }}
                >
                  <div
                    style={{
                      maxWidth: '88%',
                      padding: '10px 13px',
                      borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                      background: isUser ? '#0B5D6B' : '#FFFFFF',
                      color: isUser ? '#FFFFFF' : '#0F172A',
                      border: isUser ? 'none' : '1px solid #DCE8EC',
                      fontSize: '0.84rem',
                      lineHeight: 1.5,
                      boxShadow: isUser ? 'none' : '0 4px 12px -4px rgba(15, 23, 42, 0.08)',
                    }}
                  >
                    {renderSafeFormattedText(msg.text)}
                  </div>

                  {/* Quick Reply Buttons */}
                  {!isUser && msg.buttons && msg.buttons.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', maxWidth: '92%' }}>
                      {msg.buttons.map((btn) => (
                        <button
                          key={btn.id}
                          type="button"
                          disabled={loading}
                          onClick={() => sendMessage(btn.title, btn.id)}
                          style={{
                            padding: '6px 11px',
                            borderRadius: '999px',
                            border: '1px solid #0B5D6B',
                            background: '#FFFFFF',
                            color: '#0B5D6B',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: loading ? 'not-allowed' : 'pointer',
                            transition: 'background 0.15s ease, color 0.15s ease',
                          }}
                        >
                          {btn.title}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Interactive List Picker */}
                  {!isUser && msg.list && msg.list.rows.length > 0 && (
                    <div
                      style={{
                        width: '92%',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '5px',
                      }}
                    >
                      {msg.list.rows.map((row) => (
                        <button
                          key={row.id}
                          type="button"
                          disabled={loading}
                          onClick={() => sendMessage(row.title, row.id)}
                          style={{
                            textAlign: 'left',
                            padding: '8px 11px',
                            borderRadius: '10px',
                            border: '1px solid #CBE0E6',
                            background: '#FFFFFF',
                            cursor: loading ? 'not-allowed' : 'pointer',
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: '0.8rem', color: '#0B5D6B' }}>
                            {row.title}
                          </div>
                          {row.description && (
                            <div style={{ fontSize: '0.71rem', color: '#475569', marginTop: '1px' }}>
                              {row.description}
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  {msg.at && (
                    <span style={{ fontSize: '0.66rem', color: '#64748B', padding: '0 4px' }}>
                      {msg.at}
                    </span>
                  )}
                </div>
              );
            })}

            {loading && (
              <div
                style={{
                  alignSelf: 'flex-start',
                  padding: '9px 13px',
                  borderRadius: '14px 14px 14px 4px',
                  background: '#FFFFFF',
                  border: '1px solid #DCE8EC',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  color: '#475569',
                  fontSize: '0.8rem',
                }}
              >
                <Loader2 size={14} className="animate-spin" style={{ color: '#0B5D6B' }} />
                <span>Thinking...</span>
              </div>
            )}

            {errorMsg && (
              <div
                style={{
                  fontSize: '0.76rem',
                  color: '#B91C1C',
                  background: '#FEF2F2',
                  border: '1px solid #FECACA',
                  borderRadius: '8px',
                  padding: '8px 10px',
                }}
              >
                {errorMsg}
              </div>
            )}
          </div>

          {/* Input Area */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            style={{
              padding: '10px 12px',
              background: '#FFFFFF',
              borderTop: '1px solid #DCE8EC',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything, book call, or get quote..."
              disabled={loading}
              style={{
                flex: 1,
                border: '1px solid #CBD5E1',
                borderRadius: '999px',
                padding: '9px 14px',
                fontSize: '0.84rem',
                outline: 'none',
                color: '#0F172A',
                background: '#F8FAFC',
              }}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                border: 'none',
                background: loading || !input.trim() ? '#94A3B8' : '#0B5D6B',
                color: '#FFFFFF',
                display: 'grid',
                placeItems: 'center',
                cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
                flexShrink: 0,
              }}
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Pill */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close AI Assistant' : 'Open AI Assistant'}
        className="sapcod-ai-chat-launcher"
      >
        {open ? <X size={18} /> : <MessageSquareText size={18} />}
        <span>{open ? 'Close Chat' : 'AI Chat'}</span>
      </button>
    </>
  );
}
