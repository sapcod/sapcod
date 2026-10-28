'use client';

import React, { useState, useEffect } from 'react';

interface SlaCountdownBadgeProps {
  dueDate?: string | Date | null;
  title?: string;
  className?: string;
}

export default function SlaCountdownBadge({ dueDate, title, className = '' }: SlaCountdownBadgeProps) {
  const [timeLeft, setTimeLeft] = useState<{
    hours: number;
    minutes: number;
    seconds: number;
    isExpired: boolean;
    isUrgent: boolean;
  } | null>(null);

  useEffect(() => {
    // If explicit dueDate is passed, use it. Otherwise, if title indicates 24-HR SLA, default to 24h from now or today
    let targetTime: number | null = null;
    if (dueDate) {
      targetTime = new Date(dueDate).getTime();
    } else if (title && (title.includes('24-HR SLA') || title.includes('24h SLA') || title.includes('SLA'))) {
      // Default to 24-hour target
      targetTime = Date.now() + 20 * 60 * 60 * 1000;
    }

    if (!targetTime || isNaN(targetTime)) {
      return;
    }

    const calculateTime = () => {
      const now = Date.now();
      const diff = targetTime! - now;

      if (diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0, isExpired: true, isUrgent: true });
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      const isUrgent = hours < 4;

      setTimeLeft({ hours, minutes, seconds, isExpired: false, isUrgent });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [dueDate, title]);

  if (!timeLeft) return null;

  if (timeLeft.isExpired) {
    return (
      <span
        className={className}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          padding: '2px 8px',
          borderRadius: '6px',
          fontSize: '0.68rem',
          fontFamily: 'var(--font-code, monospace)',
          fontWeight: 800,
          background: 'rgba(239, 68, 68, 0.18)',
          border: '1px solid rgba(239, 68, 68, 0.4)',
          color: '#f87171',
          letterSpacing: '0.3px',
        }}
      >
        <i className="fas fa-triangle-exclamation" style={{ fontSize: '0.7rem' }}></i>
        <span>SLA BREACHED</span>
      </span>
    );
  }

  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '2px 8px',
        borderRadius: '6px',
        fontSize: '0.68rem',
        fontFamily: 'var(--font-code, monospace)',
        fontWeight: 700,
        background: timeLeft.isUrgent ? 'rgba(245, 158, 11, 0.15)' : 'rgba(6, 182, 212, 0.12)',
        border: `1px solid ${timeLeft.isUrgent ? 'rgba(245, 158, 11, 0.4)' : 'rgba(6, 182, 212, 0.35)'}`,
        color: timeLeft.isUrgent ? '#fbbf24' : '#22d3ee',
        letterSpacing: '0.3px',
      }}
      title="Institutional 24-Hour Proposal & Response SLA Target"
    >
      <i
        className={`fas fa-stopwatch ${timeLeft.isUrgent ? 'fa-beat' : ''}`}
        style={{ fontSize: '0.72rem', color: timeLeft.isUrgent ? '#f59e0b' : '#06b6d4' }}
      ></i>
      <span>
        {timeLeft.hours.toString().padStart(2, '0')}:
        {timeLeft.minutes.toString().padStart(2, '0')}:
        {timeLeft.seconds.toString().padStart(2, '0')}
      </span>
      <span style={{ fontSize: '0.6rem', opacity: 0.85, textTransform: 'uppercase' }}>SLA</span>
    </span>
  );
}
