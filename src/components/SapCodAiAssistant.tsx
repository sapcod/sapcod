'use client';

import React, { useState, useEffect, useRef } from 'react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: string;
}

const QUICK_ACTIONS = [
  'Explore Services',
  'Web & Micro-SaaS Pricing',
  'Build Mobile App',
  'Automate Business with AI',
  'Request Quotation',
  'Schedule a Call',
];

export default function SapCodAiAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const [language, setLanguage] = useState<'en' | 'hi' | 'hinglish'>('en');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize theme & session
  useEffect(() => {
    const curTheme = (document.documentElement.getAttribute('data-theme') as 'dark' | 'light') || 'dark';
    setTheme(curTheme);

    const observer = new MutationObserver(() => {
      const docTheme = document.documentElement.getAttribute('data-theme') as 'dark' | 'light';
      if (docTheme) setTheme(docTheme);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    let localSession = localStorage.getItem('sapcod_ai_session');
    if (!localSession) {
      localSession = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      localStorage.setItem('sapcod_ai_session', localSession);
    }
    setSessionId(localSession);

    // Initial Welcome Message
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: `Welcome to **SapCod Innovation Lab**! 🚀\n\nI am your 24/7 AI Solutions Assistant.\n\nHow can I help your business today?\n\n• Explore services & tech stacks\n• Get pricing & milestone estimates\n• Request custom architecture proposal\n• Connect with our engineering team\n\n*(You can chat with me in English, Hindi, ya Hinglish me)*`,
      },
    ]);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (textToSend?: string) => {
    const msg = (textToSend || inputMessage).trim();
    if (!msg || loading) return;

    setInputMessage('');
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: msg,
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          message: msg,
          language,
        }),
      });

      const data = await res.json();
      if (data.success && data.reply) {
        if (data.language) setLanguage(data.language);
        setMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: 'assistant',
            content: data.reply,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: 'assistant',
            content: 'Sorry, I encountered a temporary connection issue. You can email us directly at **info@sapcod.com** or book a strategy call on the website.',
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: 'Network connectivity error. Please check your internet connection or email info@sapcod.com.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const isDark = theme === 'dark';

  return (
    <>
      {/* Floating Chat Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open 24/7 AI Assistant"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 999990,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '12px 20px',
            borderRadius: '50px',
            background: 'linear-gradient(135deg, #0066ff 0%, #0052cc 100%)',
            color: '#ffffff',
            boxShadow: '0 8px 30px rgba(0, 102, 255, 0.45)',
            border: '1.5px solid rgba(255, 255, 255, 0.25)',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '0.92rem',
            transition: 'all 0.25s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-3px) scale(1.02)';
            e.currentTarget.style.boxShadow = '0 12px 35px rgba(0, 102, 255, 0.6)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0) scale(1)';
            e.currentTarget.style.boxShadow = '0 8px 30px rgba(0, 102, 255, 0.45)';
          }}
        >
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <i className="fas fa-robot" style={{ fontSize: '1.2rem' }}></i>
            <span
              style={{
                position: 'absolute',
                top: '-4px',
                right: '-4px',
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#10b981',
                boxShadow: '0 0 8px #10b981',
              }}
            />
          </div>
          <span>Chat with AI</span>
          <span
            style={{
              fontSize: '0.68rem',
              background: 'rgba(255, 255, 255, 0.2)',
              padding: '2px 6px',
              borderRadius: '8px',
              fontWeight: 800,
            }}
          >
            24/7
          </span>
        </button>
      )}

      {/* Expandable Chat Window */}
      {isOpen && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 999995,
            width: '400px',
            maxWidth: 'calc(100vw - 32px)',
            height: '620px',
            maxHeight: 'calc(100vh - 48px)',
            borderRadius: '20px',
            background: isDark ? '#080e1c' : '#ffffff',
            border: isDark ? '1px solid rgba(0, 102, 255, 0.35)' : '1px solid rgba(0, 102, 255, 0.2)',
            boxShadow: isDark
              ? '0 25px 60px rgba(0, 0, 0, 0.8), 0 0 40px rgba(0, 102, 255, 0.2)'
              : '0 20px 50px rgba(0, 0, 0, 0.15), 0 0 30px rgba(0, 102, 255, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            animation: 'sapcodSlideInUp 0.25s ease-out forwards',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '14px 18px',
              background: isDark
                ? 'linear-gradient(135deg, #0d172e 0%, #060b14 100%)'
                : 'linear-gradient(135deg, #0066ff 0%, #0052cc 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : 'none',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  background: 'rgba(255, 255, 255, 0.15)',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: '1.1rem',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                }}
              >
                <i className="fas fa-microchip" style={{ color: '#38bdf8' }}></i>
              </div>
              <div>
                <div style={{ fontSize: '0.92rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>SapCod AI Assistant</span>
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      background: '#10b981',
                      display: 'inline-block',
                      boxShadow: '0 0 6px #10b981',
                    }}
                  />
                </div>
                <div style={{ fontSize: '0.72rem', color: isDark ? '#94a3b8' : '#e0e7ff' }}>
                  Online 24/7 • English / Hindi / Hinglish
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Minimize Chat"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '1.2rem',
                  cursor: 'pointer',
                  width: '28px',
                  height: '28px',
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: '6px',
                }}
              >
                &times;
              </button>
            </div>
          </div>

          {/* Quick Action Chips */}
          <div
            style={{
              padding: '8px 12px',
              background: isDark ? 'rgba(255, 255, 255, 0.02)' : '#f8fafc',
              borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid #e2e8f0',
              overflowX: 'auto',
              whiteSpace: 'nowrap',
              display: 'flex',
              gap: '6px',
              scrollbarWidth: 'none',
            }}
          >
            {QUICK_ACTIONS.map((action, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSendMessage(action)}
                style={{
                  fontSize: '0.72rem',
                  padding: '5px 10px',
                  borderRadius: '16px',
                  border: isDark ? '1px solid rgba(0, 102, 255, 0.3)' : '1px solid #cbd5e1',
                  background: isDark ? 'rgba(0, 102, 255, 0.1)' : '#ffffff',
                  color: isDark ? '#38bdf8' : '#0066ff',
                  cursor: 'pointer',
                  fontWeight: 600,
                  flexShrink: 0,
                }}
              >
                {action}
              </button>
            ))}
          </div>

          {/* Message History List */}
          <div
            style={{
              flex: 1,
              padding: '14px 16px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    justifyContent: isUser ? 'flex-end' : 'flex-start',
                  }}
                >
                  <div
                    style={{
                      maxWidth: '85%',
                      padding: '10px 14px',
                      borderRadius: isUser ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
                      background: isUser
                        ? '#0066ff'
                        : isDark
                        ? 'rgba(255, 255, 255, 0.05)'
                        : '#f1f5f9',
                      color: isUser ? '#ffffff' : isDark ? '#e2e8f0' : '#1e293b',
                      fontSize: '0.86rem',
                      lineHeight: 1.5,
                      border: isUser
                        ? 'none'
                        : isDark
                        ? '1px solid rgba(255, 255, 255, 0.08)'
                        : '1px solid #e2e8f0',
                      whiteSpace: 'pre-line',
                      boxShadow: isUser ? '0 4px 14px rgba(0, 102, 255, 0.3)' : 'none',
                    }}
                  >
                    {m.content}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div
                  style={{
                    padding: '8px 14px',
                    borderRadius: '16px 16px 16px 2px',
                    background: isDark ? 'rgba(255, 255, 255, 0.05)' : '#f1f5f9',
                    color: isDark ? '#94a3b8' : '#64748b',
                    fontSize: '0.8rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <i className="fas fa-circle-notch fa-spin" style={{ color: '#0066ff' }}></i>
                  <span>Thinking &amp; composing response...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input Area */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            style={{
              padding: '12px 14px',
              borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
              background: isDark ? 'rgba(10, 16, 29, 0.7)' : '#ffffff',
              display: 'flex',
              gap: '8px',
              alignItems: 'center',
            }}
          >
            <input
              type="text"
              placeholder="Ask anything in English / Hindi / Hinglish..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              disabled={loading}
              style={{
                flex: 1,
                padding: '10px 14px',
                borderRadius: '12px',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                background: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc',
                color: isDark ? '#ffffff' : '#0f172a',
                fontSize: '0.86rem',
                outline: 'none',
              }}
            />
            <button
              type="submit"
              disabled={loading || !inputMessage.trim()}
              aria-label="Send Message"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                background: inputMessage.trim() ? '#0066ff' : isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
                color: inputMessage.trim() ? '#ffffff' : '#94a3b8',
                border: 'none',
                cursor: inputMessage.trim() ? 'pointer' : 'default',
                display: 'grid',
                placeItems: 'center',
                fontSize: '0.95rem',
                transition: 'all 0.15s ease',
              }}
            >
              <i className="fas fa-paper-plane"></i>
            </button>
          </form>
        </div>
      )}

      {/* Scoped CSS animation */}
      <style jsx global>{`
        @keyframes sapcodSlideInUp {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </>
  );
}

