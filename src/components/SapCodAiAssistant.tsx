'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import '@/styles/ai-assistant.css';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: 'GEMINI_AI' | 'LOCAL_ENGINE';
  isStreaming?: boolean;
  isError?: boolean;
  createdAt?: string;
}

interface MemoryItem {
  id: string;
  key: string;
  value: string;
  category: string;
  createdAt: string;
}

type ChatState = 'idle' | 'submitting' | 'thinking' | 'streaming' | 'completed' | 'error';

const INITIAL_SUGGESTIONS = [
  'What services does SapCod offer?',
  'Show me your latest projects.',
  'Help me build a SaaS application.',
  'How can I contact SapCod?',
];

// Favicon AI Assistant Icon
export function ModernAiIcon({ className = 'sapcod-ai-icon-svg' }: { className?: string }) {
  return (
    <img
      src="/assets/favicon.png"
      alt="SapCod AI"
      className={className}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'contain',
        borderRadius: 'inherit',
        display: 'block',
      }}
    />
  );
}

// Markdown Formatter with Code Block & Copy Button Support
function MarkdownRenderer({ content }: { content: string }) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopyCode = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Split content by code blocks ```lang ... ```
  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let blockCounter = 0;

  let match;
  while ((match = codeBlockRegex.exec(content)) !== null) {
    const textBefore = content.substring(lastIndex, match.index);
    if (textBefore) {
      parts.push(
        <span key={`text_${lastIndex}`} dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(textBefore) }} />
      );
    }

    const lang = match[1] || 'code';
    const code = match[2];
    const currentIndex = blockCounter++;

    parts.push(
      <div key={`code_${currentIndex}`} className="sapcod-ai-code-block">
        <div className="sapcod-ai-code-header">
          <span>{lang}</span>
          <button
            type="button"
            className="sapcod-ai-code-copy-btn"
            onClick={() => handleCopyCode(code, currentIndex)}
            title="Copy Code"
          >
            {copiedIndex === currentIndex ? '✓ Copied' : 'Copy'}
          </button>
        </div>
        <pre className="sapcod-ai-code-pre">
          <code>{code}</code>
        </pre>
      </div>
    );

    lastIndex = match.index + match[0].length;
  }

  const remainingText = content.substring(lastIndex);
  if (remainingText) {
    parts.push(
      <span key={`text_${lastIndex}`} dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(remainingText) }} />
    );
  }

  return <div className="sapcod-ai-markdown">{parts}</div>;
}

// Inline Markdown Helper (bold, italic, inline code, links, bullet points)
function formatInlineMarkdown(text: string): string {
  let formatted = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Bold **text**
  formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  // Italic *text*
  formatted = formatted.replace(/\*(.*?)\*/g, '<em>$1</em>');

  // Inline `code`
  formatted = formatted.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Links [text](url)
  formatted = formatted.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer" style="color: #38bdf8; text-decoration: underline;">$1</a>'
  );

  // Bullets: lines starting with • or * or -
  formatted = formatted.replace(/^[\*\-•]\s+(.+)$/gm, '<li style="margin-left: 14px;">$1</li>');

  // Paragraph breaks
  formatted = formatted.replace(/\n\n/g, '<br/><br/>').replace(/\n/g, '<br/>');

  return formatted;
}

export default function SapCodAiAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatState, setChatState] = useState<ChatState>('idle');
  const [sessionId, setSessionId] = useState('');
  const [language, setLanguage] = useState<'en' | 'hi' | 'hinglish'>('en');
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [showMemoryPanel, setShowMemoryPanel] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const userScrolledUpRef = useRef(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Initialize session and fetch existing conversation history & memories
  useEffect(() => {
    let localSession = localStorage.getItem('sapcod_ai_session');
    if (!localSession) {
      localSession = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      localStorage.setItem('sapcod_ai_session', localSession);
    }
    setSessionId(localSession);

    // Fetch conversation history and memories from backend
    fetch(`/api/ai/chat?sessionId=${encodeURIComponent(localSession)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.messages && data.messages.length > 0) {
          setMessages(
            data.messages.map((m: any) => ({
              id: m.id,
              role: m.role,
              content: m.content,
              createdAt: m.createdAt,
            }))
          );
        }
        if (data && data.memories) {
          setMemories(data.memories);
        }
      })
      .catch((err) => {
        console.warn('Could not restore chat session:', err);
      });
  }, []);

  // Auto-scroll handler (respects manual scroll-up)
  useEffect(() => {
    if (isOpen && !userScrolledUpRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, chatState, isOpen]);

  // Preserve and automatically restore input focus so user can chat continuously
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => textareaRef.current?.focus(), 80);
    }
  }, [isOpen]);

  useEffect(() => {
    if (chatState === 'completed' || chatState === 'idle' || chatState === 'error') {
      setTimeout(() => textareaRef.current?.focus(), 60);
    }
  }, [chatState]);

  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 60;
    userScrolledUpRef.current = !isAtBottom;
  };

  // Adjust textarea height dynamically
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputMessage(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  };

  // Stop active streaming
  const handleStopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setChatState('completed');
  }, []);

  // Send message with real SSE streaming support
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || chatState === 'submitting' || chatState === 'thinking') return;

    // Reset textarea & preserve cursor focus immediately
    setInputMessage('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.focus();
    }
    userScrolledUpRef.current = false;

    // Append user message immediately
    const userMsgId = `u_${Date.now()}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);

    // Transition to thinking state (3 animated dots appear)
    setChatState('thinking');
    setTimeout(() => textareaRef.current?.focus(), 10);

    // Create assistant placeholder
    const assistantMsgId = `a_${Date.now()}`;
    let streamedContent = '';

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({
          sessionId,
          message: text,
          language,
          stream: true,
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }

      // Check if response is streaming
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let hasStartedStreaming = false;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() || '';

          for (const rawEvent of events) {
            const lines = rawEvent.split('\n');
            let eventType = 'message';
            let eventData = '';

            for (const line of lines) {
              if (line.startsWith('event: ')) {
                eventType = line.slice(7).trim();
              } else if (line.startsWith('data: ')) {
                eventData = line.slice(6).trim();
              }
            }

            if (eventType === 'chunk' && eventData) {
              try {
                const parsed = JSON.parse(eventData);
                const chunkText = parsed.text || '';
                if (chunkText) {
                  if (!hasStartedStreaming) {
                    hasStartedStreaming = true;
                    setChatState('streaming'); // Dots disappear, text streams in
                  }
                  streamedContent += chunkText;

                  // Update assistant message progressively
                  setMessages((prev) => {
                    const existing = prev.find((m) => m.id === assistantMsgId);
                    if (existing) {
                      return prev.map((m) =>
                        m.id === assistantMsgId ? { ...m, content: streamedContent, isStreaming: true } : m
                      );
                    }
                    return [
                      ...prev,
                      {
                        id: assistantMsgId,
                        role: 'assistant',
                        content: streamedContent,
                        isStreaming: true,
                      },
                    ];
                  });
                }
              } catch {
                // ignore chunk parse errors
              }
            } else if (eventType === 'done') {
              setChatState('completed');
              setTimeout(() => textareaRef.current?.focus(), 20);
            }
          }
        }

        // Finalize streaming
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMsgId ? { ...m, isStreaming: false } : m))
        );
        setChatState('completed');
        setTimeout(() => textareaRef.current?.focus(), 20);
      } else {
        // Standard JSON fallback
        const data = await response.json();
        if (data.reply) {
          setMessages((prev) => [
            ...prev,
            {
              id: assistantMsgId,
              role: 'assistant',
              content: data.reply,
              source: data.source,
            },
          ]);
          setChatState('completed');
          setTimeout(() => textareaRef.current?.focus(), 20);
        } else {
          throw new Error('No reply in response');
        }
      }

      // Refresh memory list silently in background
      fetch(`/api/ai/memory?sessionId=${encodeURIComponent(sessionId)}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.memories) setMemories(d.memories);
        })
        .catch(() => {});
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setChatState('completed');
        setTimeout(() => textareaRef.current?.focus(), 20);
        return;
      }
      console.warn('Streaming fetch failed, attempting resilient JSON fallback:', err);

      // Graceful fallback to standard JSON if streaming failed
      try {
        const fbRes = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            message: text,
            language,
            stream: false,
          }),
        });
        if (fbRes.ok) {
          const fbData = await fbRes.json();
          if (fbData.reply) {
            setMessages((prev) => [
              ...prev,
              {
                id: assistantMsgId,
                role: 'assistant',
                content: fbData.reply,
                source: fbData.source || 'LOCAL_ENGINE',
              },
            ]);
            setChatState('completed');
            setTimeout(() => textareaRef.current?.focus(), 30);
            return;
          }
        }
      } catch (fbErr) {
        console.error('Resilient JSON fallback also failed:', fbErr);
      }

      setChatState('error');
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content:
            'I encountered a temporary connection issue. Please click **Retry** below or reach out directly to **info@sapcod.com**.',
          isError: true,
        },
      ]);
    } finally {
      abortControllerRef.current = null;
      setTimeout(() => textareaRef.current?.focus(), 40);
    }
  };

  // Retry last failed user message
  const handleRetry = () => {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUserMsg) {
      handleSendMessage(lastUserMsg.content);
    }
  };

  // Start a new conversation
  const handleNewConversation = async () => {
    if (chatState === 'streaming') handleStopStreaming();
    const newSessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    localStorage.setItem('sapcod_ai_session', newSessionId);
    setSessionId(newSessionId);
    setMessages([]);
    setChatState('idle');
    setShowMemoryPanel(false);
  };

  // Delete individual memory
  const handleDeleteMemory = async (memId: string) => {
    try {
      await fetch(`/api/ai/memory?sessionId=${encodeURIComponent(sessionId)}&id=${encodeURIComponent(memId)}`, {
        method: 'DELETE',
      });
      setMemories((prev) => prev.filter((m) => m.id !== memId));
    } catch (err) {
      console.error('Failed to delete memory:', err);
    }
  };

  // Clear all memories
  const handleClearAllMemories = async () => {
    try {
      await fetch(`/api/ai/memory?sessionId=${encodeURIComponent(sessionId)}&all=true`, {
        method: 'DELETE',
      });
      setMemories([]);
    } catch (err) {
      console.error('Failed to clear memories:', err);
    }
  };

  // Copy assistant response
  const handleCopyMessage = (id: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedMsgId(id);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  return (
    <>
      {/* 1. Modern Floating Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="sapcod-ai-launcher"
          aria-label="Open AI Assistant"
        >
          <div className="sapcod-ai-icon-orb">
            <ModernAiIcon />
            <span className="sapcod-ai-online-dot" />
          </div>
          <span>Ask anything</span>
        </button>
      )}

      {/* 2. Chat Modal Interface */}
      {isOpen && (
        <div className="sapcod-ai-modal" role="dialog" aria-modal="true">
          {/* Header */}
          <div className="sapcod-ai-header">
            <div className="sapcod-ai-header-left">
              <div className="sapcod-ai-avatar-tiny">
                <ModernAiIcon />
              </div>
              <div>
                <div className="sapcod-ai-header-title">
                  <span>SapCod AI</span>
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: '#10b981',
                      display: 'inline-block',
                      boxShadow: '0 0 6px #10b981',
                    }}
                  />
                </div>
                <div className="sapcod-ai-header-sub">
                  <span>Online • Context Aware</span>
                </div>
              </div>
            </div>

            <div className="sapcod-ai-header-actions">
              {/* Memory Vault Button */}
              <button
                type="button"
                className="sapcod-ai-btn-icon"
                onClick={() => setShowMemoryPanel(!showMemoryPanel)}
                title="View Saved Memories"
                aria-label="View Saved Memories"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2a5 5 0 0 1 5 5c0 2-1 3.5-2.5 4.5V14H9.5v-2.5C8 10.5 7 9 7 7a5 5 0 0 1 5-5z" />
                  <path d="M9 18h6M10 22h4" />
                </svg>
                {memories.length > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '72px',
                      background: '#38bdf8',
                      color: '#080d1a',
                      fontSize: '0.62rem',
                      fontWeight: 800,
                      width: '14px',
                      height: '14px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {memories.length}
                  </span>
                )}
              </button>

              {/* New Conversation Button */}
              <button
                type="button"
                className="sapcod-ai-btn-icon"
                onClick={handleNewConversation}
                title="Start New Conversation"
                aria-label="Start New Conversation"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>

              {/* Close Button */}
              <button
                type="button"
                className="sapcod-ai-btn-icon"
                onClick={() => setIsOpen(false)}
                title="Close Assistant"
                aria-label="Close Assistant"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Memory Drawer Overlay */}
          {showMemoryPanel && (
            <div className="sapcod-ai-memory-panel">
              <div
                style={{
                  padding: '14px 18px',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Persistent Memory Vault</div>
                <button
                  type="button"
                  className="sapcod-ai-btn-icon"
                  onClick={() => setShowMemoryPanel(false)}
                  title="Close Memory Vault"
                >
                  &times;
                </button>
              </div>

              <div className="sapcod-ai-memory-list">
                <div style={{ fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.5 }}>
                  The assistant securely remembers relevant project and business details across turns. No credentials
                  or sensitive tokens are ever saved.
                </div>

                {memories.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '30px 10px',
                      color: '#64748b',
                      fontSize: '0.85rem',
                    }}
                  >
                    No memories saved yet. Try telling the assistant:
                    <br />
                    <em>&quot;Remember that my company builds SaaS&quot;</em>
                  </div>
                ) : (
                  memories.map((m) => (
                    <div key={m.id} className="sapcod-ai-memory-item">
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: 600 }}>
                          {m.key.replace(/_/g, ' ').toUpperCase()} • {m.category}
                        </div>
                        <div
                          style={{
                            fontSize: '0.82rem',
                            color: '#e2e8f0',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {m.value}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteMemory(m.id)}
                        className="sapcod-ai-btn-icon"
                        title="Delete this memory"
                        style={{ width: '26px', height: '26px' }}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))
                )}
              </div>

              {memories.length > 0 && (
                <div style={{ padding: '12px 16px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
                  <button
                    type="button"
                    onClick={handleClearAllMemories}
                    style={{
                      width: '100%',
                      padding: '8px',
                      borderRadius: '8px',
                      background: 'rgba(239, 68, 68, 0.1)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      color: '#ef4444',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Clear All Memories
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Conversation Area */}
          <div className="sapcod-ai-messages" ref={chatContainerRef} onScroll={handleScroll}>
            {/* Empty State / Clean Greeting */}
            {messages.length === 0 && (
              <div className="sapcod-ai-empty">
                <div className="sapcod-ai-hero-icon-container">
                  <ModernAiIcon className="sapcod-ai-icon-svg" />
                </div>
                <div>
                  <h3 className="sapcod-ai-greeting-title">Hi! 👋 Welcome to SapCod Innovation Lab</h3>
                  <p className="sapcod-ai-greeting-sub">
                    I&apos;m your AI assistant. I&apos;m here to help you explore our services, discuss your project ideas, and connect you with the right team.
                  </p>
                  <p style={{ marginTop: '8px', fontSize: '0.86rem', color: '#38bdf8', fontWeight: 600 }}>
                    Before we begin, may I know your name?
                  </p>
                </div>

                <div className="sapcod-ai-suggestions-grid">
                  {INITIAL_SUGGESTIONS.map((suggestion, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="sapcod-ai-suggestion-chip"
                      onClick={() => handleSendMessage(suggestion)}
                    >
                      <span>{suggestion}</span>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Rendered Messages */}
            {messages.map((m) => {
              const isUser = m.role === 'user';
              const showConsentButtons =
                !isUser &&
                !m.isStreaming &&
                (m.content.includes('save your details') || m.content.includes('details save karein'));

              return (
                <div key={m.id} className={`sapcod-ai-msg-row ${m.role}`}>
                  {!isUser && (
                    <div className="sapcod-ai-avatar-tiny">
                      <ModernAiIcon />
                    </div>
                  )}

                  <div style={{ maxWidth: isUser ? '85%' : '88%' }}>
                    <div className={isUser ? 'sapcod-ai-bubble-user' : 'sapcod-ai-bubble-ai'}>
                      {isUser ? m.content : <MarkdownRenderer content={m.content} />}
                    </div>

                    {showConsentButtons && (
                      <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => handleSendMessage('Yes, save my details')}
                          style={{
                            background: 'rgba(16, 185, 129, 0.15)',
                            border: '1px solid rgba(16, 185, 129, 0.4)',
                            color: '#34d399',
                            padding: '6px 12px',
                            borderRadius: '16px',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <span>✓ Yes, save my details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSendMessage('No, just browse')}
                          style={{
                            background: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid rgba(255, 255, 255, 0.15)',
                            color: '#94a3b8',
                            padding: '6px 12px',
                            borderRadius: '16px',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <span>✗ No, just browse</span>
                        </button>
                      </div>
                    )}

                    {!isUser && !m.isStreaming && (
                      <div className="sapcod-ai-msg-actions">
                        <button
                          type="button"
                          className="sapcod-ai-action-btn"
                          onClick={() => handleCopyMessage(m.id, m.content)}
                          title="Copy message"
                        >
                          {copiedMsgId === m.id ? '✓ Copied' : 'Copy'}
                        </button>
                        {m.isError && (
                          <button
                            type="button"
                            className="sapcod-ai-action-btn"
                            onClick={handleRetry}
                            style={{ color: '#ef4444' }}
                          >
                            Retry
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* ================================================================= */}
            {/* REALISTIC WHATSAPP-STYLE THREE ANIMATED DOTS TYPING INDICATOR   */}
            {/* ZERO TEXT NEXT TO THE DOTS, SEQUENTIAL BOUNCE                   */}
            {/* ================================================================= */}
            {chatState === 'thinking' && (
              <div className="sapcod-ai-msg-row assistant">
                <div className="sapcod-ai-avatar-tiny">
                  <ModernAiIcon />
                </div>
                <div className="sapcod-ai-typing-indicator" aria-label="AI is thinking">
                  <span className="sapcod-ai-typing-dot" />
                  <span className="sapcod-ai-typing-dot" />
                  <span className="sapcod-ai-typing-dot" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input Form */}
          <form
            className="sapcod-ai-input-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
          >
            <div className="sapcod-ai-textarea-wrapper">
              <textarea
                ref={textareaRef}
                rows={1}
                className="sapcod-ai-textarea"
                placeholder="Ask me anything..."
                value={inputMessage}
                onChange={handleTextareaChange}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (chatState !== 'submitting' && chatState !== 'thinking') {
                      handleSendMessage();
                    }
                  }
                }}
              />
            </div>

            {/* Send or Stop Button */}
            {chatState === 'streaming' ? (
              <button
                type="button"
                className="sapcod-ai-stop-btn"
                onClick={handleStopStreaming}
                title="Stop response"
                aria-label="Stop response"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="5" y="5" width="14" height="14" rx="2" />
                </svg>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!inputMessage.trim() || chatState === 'submitting' || chatState === 'thinking'}
                className="sapcod-ai-send-btn"
                title="Send message"
                aria-label="Send message"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
            )}
          </form>
        </div>
      )}
    </>
  );
}
