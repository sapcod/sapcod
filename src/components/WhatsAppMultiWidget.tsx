'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle, X, ExternalLink } from 'lucide-react';
import { DEFAULT_WHATSAPP_AGENTS, WhatsAppAgent } from '@/lib/whatsapp-data';

export default function WhatsAppMultiWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [agents, setAgents] = useState<WhatsAppAgent[]>(DEFAULT_WHATSAPP_AGENTS);

  useEffect(() => {
    fetch('/api/whatsapp')
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.agents)) {
          setAgents(data.agents);
        }
      })
      .catch(() => {});
  }, []);

  // Hide floating widget inside portal pages
  if (pathname?.startsWith('/portal') || agents.length === 0) {
    return null;
  }

  return (
    <div className="wa-floating-wrap">
      <style>{`
        .wa-floating-wrap {
          position: fixed;
          right: 22px;
          bottom: 22px;
          z-index: 950;
          font-family: var(--font-sans, Inter, sans-serif);
        }
        .wa-trigger-btn {
          height: 54px;
          padding: 0 18px;
          border-radius: 999px;
          border: none;
          background: #059669;
          color: #FFFFFF;
          font-weight: 700;
          font-size: 0.9rem;
          display: inline-flex;
          align-items: center;
          gap: 9px;
          cursor: pointer;
          box-shadow: 0 12px 28px -6px rgba(5, 150, 105, 0.45);
        }
        @media (max-width: 640px) {
          .wa-floating-wrap {
            right: 12px;
            bottom: 12px;
          }
          .wa-trigger-btn {
            height: 40px;
            padding: 0 12px;
            font-size: 0.76rem;
            gap: 6px;
          }
          .wa-trigger-btn svg {
            width: 16px;
            height: 16px;
          }
        }
      `}</style>
      {open && (
        <div
          style={{
            width: '320px',
            maxWidth: 'calc(100vw - 32px)',
            background: '#FFFFFF',
            border: '1px solid #E2ECEF',
            borderRadius: '18px',
            boxShadow: '0 24px 52px -14px rgba(11, 93, 107, 0.28)',
            overflow: 'hidden',
            marginBottom: '12px',
          }}
        >
          {/* Header */}
          <div
            style={{
              background: 'linear-gradient(135deg, #0B5D6B 0%, #084853 100%)',
              color: '#FFFFFF',
              padding: '16px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>Chat on WhatsApp</div>
              <div style={{ fontSize: '0.74rem', color: '#A5F3FC', marginTop: '2px' }}>
                Choose a desk to start instant chat
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp menu"
              style={{
                background: 'rgba(255,255,255,0.14)',
                border: 'none',
                color: '#FFFFFF',
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={15} />
            </button>
          </div>

          {/* Multi-WhatsApp List */}
          <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px', background: '#F4FAFB' }}>
            {agents.map((agent) => {
              const waHref = `https://wa.me/${agent.phoneNumber.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                agent.welcomeMessage || 'Hello SapCod Innovation Lab!'
              )}`;
              const initials = agent.name
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() || '')
                .join('');

              return (
                <a
                  key={agent.id}
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '10px 12px',
                    borderRadius: '12px',
                    background: '#FFFFFF',
                    border: '1px solid #E2ECEF',
                    textDecoration: 'none',
                    color: '#0F172A',
                    transition: 'border-color 0.2s ease, transform 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      {agent.avatarUrl ? (
                        <img
                          src={agent.avatarUrl}
                          alt={agent.name}
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: '2px solid #45C4D6',
                            display: 'block',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '50%',
                            background: '#E6F7FA',
                            border: '2px solid #45C4D6',
                            color: '#0B5D6B',
                            fontWeight: 800,
                            fontSize: '0.88rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {initials || 'WA'}
                        </div>
                      )}
                      {agent.isOnline && (
                        <span
                          style={{
                            position: 'absolute',
                            right: '0',
                            bottom: '0',
                            width: '11px',
                            height: '11px',
                            borderRadius: '50%',
                            background: '#059669',
                            border: '2px solid #FFFFFF',
                          }}
                        />
                      )}
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0F172A' }}>
                        {agent.name}
                      </div>
                      <div style={{ fontSize: '0.73rem', color: '#475569', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {agent.roleLabel}
                      </div>
                    </div>
                  </div>

                  <ExternalLink size={15} style={{ color: '#059669', flexShrink: 0 }} />
                </a>
              );
            })}
          </div>
        </div>
      )}

      {/* Floating WhatsApp Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open WhatsApp Chat"
        className="wa-trigger-btn"
      >
        <MessageCircle size={22} />
        <span>WhatsApp</span>
      </button>
    </div>
  );
}
