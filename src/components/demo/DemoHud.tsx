'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface DemoHudProps {
  projectTitle: string;
  projectSlug: string;
  category: string;
  initialRemainingSeconds: number;
  onExpire: () => void;
  onOpenOutbox: () => void;
  outboxCount: number;
  onToggleMobileNav: () => void;
}

export default function DemoHud({
  projectTitle,
  projectSlug,
  category,
  initialRemainingSeconds,
  onExpire,
  onOpenOutbox,
  outboxCount,
  onToggleMobileNav,
}: DemoHudProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(initialRemainingSeconds);
  const [isTerminating, setIsTerminating] = useState(false);

  // Client Countdown linked to Server-Authoritative Expiry
  useEffect(() => {
    if (secondsLeft <= 0) {
      onExpire();
      return;
    }

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onExpire();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [secondsLeft, onExpire]);

  // Periodic Server Heartbeat Validation (every 60s)
  useEffect(() => {
    const syncInterval = setInterval(async () => {
      try {
        const res = await fetch('/api/demo/session', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (!data.active || data.remainingSeconds <= 0) {
            onExpire();
          } else {
            setSecondsLeft(data.remainingSeconds);
          }
        } else {
          onExpire();
        }
      } catch {
        // Network blip, retain local client countdown
      }
    }, 60000);

    return () => clearInterval(syncInterval);
  }, [onExpire]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const isUrgent = secondsLeft < 300; // < 5 mins

  const handleExitDemo = async () => {
    setIsTerminating(true);
    try {
      await fetch('/api/demo/session', { method: 'DELETE' });
    } catch {
      // Continue navigation even if network fails
    }
    window.location.href = `/portfolio/${category}/${projectSlug}`;
  };

  return (
    <header className="demo-hud-header">
      {/* Left: Mobile Nav Toggle, Brand & Project */}
      <div className="demo-hud-left">
        <button
          type="button"
          onClick={onToggleMobileNav}
          className="sidebar-nav-item"
          style={{ width: 'auto', padding: '6px 10px', display: 'flex' }}
          aria-label="Toggle Navigation"
        >
          <i className="fas fa-bars"></i>
        </button>

        <Link href="/portfolio" className="demo-brand-pill">
          <span>SapCod</span>
          <span className="demo-brand-tag">SANDBOX</span>
        </Link>

        <div className="demo-title-crumb">
          <i className="fas fa-chevron-right" style={{ fontSize: '0.65rem' }}></i>
          <span className="active-project">{projectTitle}</span>
        </div>

        <span className="demo-sandbox-badge">
          <i className="fas fa-flask"></i> Zero Prod Impact
        </span>
      </div>

      {/* Center: Countdown HUD */}
      <div className="demo-hud-center">
        <div className={`countdown-box ${isUrgent ? 'urgent' : ''}`} title="Server-validated remaining session time">
          <i className="fas fa-clock"></i>
          <span>Session Remaining:</span>
          <span className="countdown-digits">{formatTime(secondsLeft)}</span>
        </div>
      </div>

      {/* Right: Simulated Outbox & Conversion CTAs */}
      <div className="demo-hud-right">
        <button
          type="button"
          className="outbox-trigger-btn"
          style={{ width: 'auto', padding: '6px 12px' }}
          onClick={onOpenOutbox}
          title="View emails and webhooks simulated during this tour"
        >
          <i className="fas fa-inbox"></i>
          <span className="outbox-count-badge" style={{ marginLeft: '6px' }}>{outboxCount}</span>
        </button>

        <Link
          href={`/#contact?subject=${encodeURIComponent(`Customization for ${projectTitle}`)}`}
          className="btn-demo-quote"
        >
          <i className="fas fa-sliders"></i> Request Custom
        </Link>

        <Link
          href={`/#quote?subject=${encodeURIComponent(`Turnkey Order for ${projectTitle}`)}`}
          className="btn-demo-buy"
        >
          <i className="fas fa-cart-shopping"></i> Buy Turnkey
        </Link>

        <button
          type="button"
          onClick={handleExitDemo}
          disabled={isTerminating}
          className="btn-demo-exit"
          title="End session and return to project specs"
        >
          <i className="fas fa-arrow-right-from-bracket"></i>
          <span>{isTerminating ? 'Exiting...' : 'Exit'}</span>
        </button>
      </div>
    </header>
  );
}

