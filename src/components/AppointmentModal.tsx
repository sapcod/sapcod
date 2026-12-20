'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { IST_SLOTS, POPULAR_TIMEZONES, convertSlotToClientTime } from '@/lib/timezone';

interface AppointmentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SERVICE_OPTIONS = [
  {
    id: 'SEBI RA / IA Business on Autopilot',
    name: 'SEBI RA / IA Business on Autopilot',
    desc: 'PAN OCR, DigiLocker KYC, eSign & Reg 25(3) Audit',
    icon: 'fa-shield-halved',
    badgeColor: '#10b981',
  },
  {
    id: 'Next-Gen Web & SaaS MVP',
    name: 'Next-Gen Web & SaaS MVP',
    desc: 'React 19 / Next.js 15 • Scalable Multi-Tenant Arch',
    icon: 'fa-globe',
    badgeColor: '#38bdf8',
  },
  {
    id: 'Custom Core Software & Enterprise IT',
    name: 'Custom Core Software & IT',
    desc: 'Bespoke ERP, CRM & Mission-Critical Backend',
    icon: 'fa-laptop-code',
    badgeColor: '#818cf8',
  },
  {
    id: 'Applied AI & Autonomous Agents',
    name: 'Applied AI & Autonomous Agents',
    desc: 'Private RAG, Voice Bots & Multimodal AI Systems',
    icon: 'fa-robot',
    badgeColor: '#c084fc',
  },
  {
    id: 'FinTech & Algorithmic Trading Suite',
    name: 'FinTech & Algorithmic Trading',
    desc: 'Sub-ms Execution Bots, Risk Matrix & Live Feeds',
    icon: 'fa-chart-line',
    badgeColor: '#34d399',
  },
  {
    id: 'Business Process & Workflow Automation',
    name: 'Enterprise Workflow Automation',
    desc: 'Self-Healing Event Pipelines & Agentic Orchestration',
    icon: 'fa-gears',
    badgeColor: '#fbbf24',
  },
  {
    id: 'AI Growth Marketing, GEO & Branding',
    name: 'GEO & AI Brand Marketing',
    desc: 'Generative Engine Optimization & Performance Ads',
    icon: 'fa-bullhorn',
    badgeColor: '#f43f5e',
  },
];

export default function AppointmentModal({ isOpen, onClose }: AppointmentModalProps) {
  const [activeTab, setActiveTab] = useState<'appointment' | 'callback'>('appointment');
  const [theme, setTheme] = useState<'dark' | 'light'>('light');

  // Appointment State
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const tm = new Date();
    tm.setDate(tm.getDate() + 1);
    const yyyy = tm.getFullYear();
    const mm = String(tm.getMonth() + 1).padStart(2, '0');
    const dd = String(tm.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  });

  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(1);
  const [timezone, setTimezone] = useState<string>('Asia/Kolkata');
  const [bookedSlots, setBookedSlots] = useState<number[]>([]);
  const [checkingSlots, setCheckingSlots] = useState<boolean>(false);
  const [copiedRef, setCopiedRef] = useState<boolean>(false);

  // Appointment Form
  const [appForm, setAppForm] = useState({
    clientName: '',
    email: '',
    phone: '',
    companyName: '',
    serviceInterest: 'Next-Gen Web & SaaS MVP',
  });

  // Callback Form
  const [cbForm, setCbForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    preferredTime: 'Morning (10:00 AM - 1:00 PM)',
    requirement: '',
  });

  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<{
    ref: string;
    details: string;
    date: string;
    timeDisplay: string;
    serviceName: string;
    clientEmail: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Auto-detect timezone and sync theme on mount
  useEffect(() => {
    try {
      const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (userTz) setTimezone(userTz);
    } catch {
      // Fallback to Asia/Kolkata
    }

    const currentTheme = (document.documentElement.getAttribute('data-theme') as 'dark' | 'light') || 'light';
    setTheme(currentTheme);

    const handleThemeChange = (e: any) => {
      const newTheme = e.detail?.theme || (document.documentElement.getAttribute('data-theme') as 'dark' | 'light') || 'light';
      setTheme(newTheme);
    };

    window.addEventListener('sapcod-theme-change', handleThemeChange);
    return () => window.removeEventListener('sapcod-theme-change', handleThemeChange);
  }, []);

  // Upcoming 7 Days Quick Selector
  const upcomingDays = useMemo(() => {
    const list = [];
    const base = new Date();
    base.setDate(base.getDate() + 1); // Start tomorrow

    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const iso = `${yyyy}-${mm}-${dd}`;
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const monthName = d.toLocaleDateString('en-US', { month: 'short' });
      const dayNumber = d.getDate();
      list.push({ iso, dayName, monthName, dayNumber });
    }
    return list;
  }, []);

  // Fetch slot availability when selectedDate changes
  useEffect(() => {
    if (!isOpen || !selectedDate) return;

    let isMounted = true;
    setCheckingSlots(true);

    fetch(`/api/appointment?date=${selectedDate}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted) {
          if (data.success && Array.isArray(data.bookedSlotIndexes)) {
            setBookedSlots(data.bookedSlotIndexes);
            const available = [1, 2, 3, 4, 5].find((i) => !data.bookedSlotIndexes.includes(i));
            if (available) setSelectedSlotIndex(available);
          }
          setCheckingSlots(false);
        }
      })
      .catch(() => {
        if (isMounted) setCheckingSlots(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, selectedDate]);

  if (!isOpen) return null;

  const isDayFull = bookedSlots.length >= 5;

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!appForm.clientName.trim() || !appForm.email.trim() || !appForm.phone.trim()) {
      setErrorMsg('Please complete all required fields (Name, Email, and Phone).');
      return;
    }

    if (isDayFull) {
      setErrorMsg('All 5 slots for this date are fully reserved. Please pick another date or request a callback.');
      return;
    }

    setLoading(true);

    try {
      const converted = convertSlotToClientTime(selectedDate, selectedSlotIndex, timezone);

      const res = await fetch('/api/appointment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...appForm,
          scheduledDate: selectedDate,
          slotIndex: selectedSlotIndex,
          clientTimezone: timezone,
          istTimeSlot: converted.istDisplay,
          clientTimeSlot: converted.clientDisplay,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMsg({
          ref: data.appointment.appointmentRef,
          details: `${selectedDate} • ${converted.clientDisplay} (${timezone})`,
          date: selectedDate,
          timeDisplay: converted.clientDisplay,
          serviceName: appForm.serviceInterest,
          clientEmail: appForm.email,
        });
      } else {
        setErrorMsg(data.error || 'Failed to reserve appointment. That slot may have just been booked.');
      }
    } catch {
      setErrorMsg('Network connectivity issue. Please try again or email us directly at info@sapcod.com.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestCallback = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!cbForm.fullName.trim() || !cbForm.phone.trim()) {
      setErrorMsg('Please enter your full name and contact phone number.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/callback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...cbForm,
          timezone,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMsg({
          ref: data.callbackId,
          details: `Direct callback scheduled for ${cbForm.phone} during ${cbForm.preferredTime} (${timezone})`,
          date: 'Within Business Hours',
          timeDisplay: cbForm.preferredTime,
          serviceName: 'Technical Strategy Callback',
          clientEmail: cbForm.email || 'Via direct phone call',
        });
      } else {
        setErrorMsg(data.error || 'Failed to register callback request. Please try again.');
      }
    } catch {
      setErrorMsg('Network error. Please try again or reach out to info@sapcod.com.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyRef = (refText: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(refText);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    }
  };

  const resetAndClose = () => {
    setSuccessMsg(null);
    setErrorMsg('');
    onClose();
  };

  const isDark = theme === 'dark';

  // Theme-aware color palette
  const colors = {
    overlayBg: isDark ? 'rgba(3, 7, 18, 0.85)' : 'rgba(15, 23, 42, 0.55)',
    modalBg: isDark ? '#071015' : '#FFFFFF',
    modalBorder: isDark ? 'rgba(69, 196, 214, 0.25)' : '#E2ECEF',
    textPrimary: isDark ? '#f8fafc' : '#0F172A',
    textSecondary: isDark ? '#cbd5e1' : '#334155',
    textMuted: isDark ? '#94a3b8' : '#475569',
    textSubtle: isDark ? '#64748b' : '#64748B',
    cardBg: isDark ? '#0C1A22' : '#F4FAFB',
    cardBorder: isDark ? 'rgba(69, 196, 214, 0.16)' : '#E2ECEF',
    inputBg: isDark ? '#0E1F28' : '#FFFFFF',
    inputBorder: isDark ? 'rgba(69, 196, 214, 0.2)' : '#E2ECEF',
    inputText: isDark ? '#ffffff' : '#0F172A',
    primary: '#0B5D6B',
    primaryHover: '#084853',
    accentGreen: '#059669',
  };

  // Google Calendar URL Builder
  const getGoogleCalendarUrl = () => {
    if (!successMsg) return '#';
    try {
      const converted = convertSlotToClientTime(selectedDate, selectedSlotIndex, timezone);
      const start = new Date(converted.startIso);
      const end = new Date(start.getTime() + 60 * 60 * 1000);
      const fmt = (d: Date) => d.toISOString().replace(/-|:|\.\d\d\d/g, '');
      const title = encodeURIComponent(`SapCod Consultation: ${appForm.serviceInterest}`);
      const details = encodeURIComponent(
        `1-on-1 Engineering & Strategy Consultation with SapCod Senior Technical Lead.\n\nBooking Reference: ${successMsg.ref}\nClient: ${appForm.clientName}\nService: ${appForm.serviceInterest}\nTimezone: ${timezone}\n\nGoogle Meet link dispatched to: ${appForm.email}`
      );
      return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${fmt(start)}/${fmt(end)}&details=${details}&location=Google+Meet`;
    } catch {
      return '#';
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999999,
        display: 'grid',
        placeItems: 'center',
        padding: '16px',
        background: colors.overlayBg,
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        overflowY: 'auto',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
    >
      <div
        className="sapcod-apt-modal"
        style={{
          position: 'relative',
          width: 'min(1040px, 100%)',
          maxHeight: '94dvh',
          overflowY: 'auto',
          background: colors.modalBg,
          border: `1px solid ${colors.modalBorder}`,
          borderRadius: '20px',
          boxShadow: isDark
            ? '0 28px 70px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(69, 196, 214, 0.14)'
            : '0 28px 70px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(11, 93, 107, 0.08)',
          color: colors.textPrimary,
          padding: 0,
          overflowX: 'hidden',
          transition: 'all 0.2s ease',
        }}
      >
        <style>{`
          .sapcod-apt-body { padding: 18px 22px 20px; }
          .sapcod-apt-grid { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 18px; align-items: start; }
          .sapcod-apt-form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; }
          @media (max-width: 860px) {
            .sapcod-apt-grid { grid-template-columns: 1fr; gap: 14px; }
          }
          @media (max-width: 600px) {
            .sapcod-apt-body { padding: 14px 14px 16px; }
            .sapcod-apt-form-row { grid-template-columns: 1fr; gap: 8px; }
          }
        `}</style>

        {/* Premium SapCod Top Header Bar */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0B5D6B 0%, #093540 100%)',
            padding: '16px 22px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            color: '#FFFFFF',
          }}
        >
          <div style={{ paddingRight: '38px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#45C4D6', marginBottom: '3px' }}>
              <i className="fas fa-shield-halved" style={{ fontSize: '0.72rem' }}></i>
              Verified Senior Engineer Consultation
            </div>
            <h2 style={{ fontSize: 'clamp(1.12rem, 2vw, 1.38rem)', fontWeight: 800, color: '#FFFFFF', margin: 0, letterSpacing: '-0.02em' }}>
              Smart Appointment &amp; Callback System
            </h2>
            <p style={{ color: 'rgba(226, 236, 239, 0.85)', fontSize: '0.76rem', margin: '2px 0 0' }}>
              5 Daily Slots • Real-Time Availability • Auto-Converted to Your Local Timezone
            </p>
          </div>

          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close Modal"
            style={{
              position: 'absolute',
              top: '14px',
              right: '14px',
              background: 'rgba(255, 255, 255, 0.14)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              color: '#FFFFFF',
              borderRadius: '50%',
              width: '34px',
              height: '34px',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              fontSize: '15px',
              transition: 'all 0.15s ease',
            }}
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="sapcod-apt-body">

        {/* Success View — Compact Single-Screen Fit on Mobile & Desktop */}
        {successMsg ? (
          <div
            style={{
              textAlign: 'center',
              padding: '20px 14px',
              background: isDark ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.05)',
              border: `1px solid ${isDark ? 'rgba(16, 185, 129, 0.35)' : 'rgba(16, 185, 129, 0.3)'}`,
              borderRadius: '16px',
            }}
          >
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: colors.accentGreen,
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto 10px',
                fontSize: '22px',
                boxShadow: '0 8px 20px rgba(16, 185, 129, 0.35)',
              }}
            >
              <i className="fas fa-check"></i>
            </div>

            <h3
              style={{
                color: colors.textPrimary,
                fontSize: '1.22rem',
                fontWeight: 800,
                margin: '0 0 4px',
              }}
            >
              Session Confirmed &amp; Reserved!
            </h3>

            <p style={{ color: colors.textSecondary, fontSize: '0.82rem', margin: '0 0 12px' }}>
              Your reservation has been locked in our engineering calendar.
            </p>

            {/* Reference ID Pill with 1-click Copy */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '8px',
                background: isDark ? '#0b1323' : '#f1f5f9',
                border: `1px solid ${colors.modalBorder}`,
                padding: '6px 12px',
                borderRadius: '10px',
                marginBottom: '12px',
              }}
            >
              <span style={{ fontSize: '0.76rem', color: colors.textMuted }}>Ref:</span>
              <strong style={{ color: '#45C4D6', fontFamily: 'monospace', fontSize: '0.9rem', letterSpacing: '0.5px' }}>
                {successMsg.ref}
              </strong>
              <button
                type="button"
                onClick={() => handleCopyRef(successMsg.ref)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: copiedRef ? colors.accentGreen : colors.textMuted,
                  cursor: 'pointer',
                  fontSize: '0.76rem',
                  padding: '2px 4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontWeight: 600,
                }}
                title="Copy reference code"
              >
                <i className={copiedRef ? 'fas fa-check' : 'fas fa-copy'}></i>
                <span>{copiedRef ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {/* Details Card */}
            <div
              style={{
                background: isDark ? '#0b1323' : '#f8fafc',
                border: `1px solid ${colors.cardBorder}`,
                borderRadius: '12px',
                padding: '12px 14px',
                maxWidth: '520px',
                margin: '0 auto 14px',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.8rem' }}>
                <div>
                  <span style={{ display: 'block', color: colors.textMuted, fontSize: '0.68rem', fontWeight: 700 }}>
                    SCHEDULED TIME
                  </span>
                  <span style={{ fontWeight: 700, color: colors.textPrimary, fontSize: '0.78rem', lineHeight: 1.35, display: 'block' }}>
                    {successMsg.date} • {successMsg.timeDisplay}
                  </span>
                </div>
                <div>
                  <span style={{ display: 'block', color: colors.textMuted, fontSize: '0.68rem', fontWeight: 700 }}>
                    SERVICE FOCUS
                  </span>
                  <span style={{ fontWeight: 700, color: '#45C4D6', fontSize: '0.78rem', lineHeight: 1.35, display: 'block' }}>
                    {successMsg.serviceName}
                  </span>
                </div>
              </div>

              <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: `1px solid ${colors.cardBorder}` }}>
                <span style={{ color: colors.textSecondary, fontSize: '0.76rem', lineHeight: 1.4, display: 'block' }}>
                  Meet link &amp; invite sent to <strong>{successMsg.clientEmail}</strong>
                </span>
              </div>
            </div>

            {/* CTA Buttons */}
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <a
                href={getGoogleCalendarUrl()}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  background: colors.primary,
                  color: '#fff',
                  textDecoration: 'none',
                  padding: '10px 16px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  boxShadow: '0 6px 16px rgba(11, 93, 107, 0.28)',
                }}
              >
                <i className="fab fa-google"></i> Add to Google Calendar
              </a>

              <button
                type="button"
                onClick={resetAndClose}
                style={{
                  background: isDark ? 'rgba(255, 255, 255, 0.1)' : '#e2e8f0',
                  color: colors.textPrimary,
                  border: `1px solid ${colors.cardBorder}`,
                  padding: '10px 20px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Top Switcher Tabs */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '6px',
                background: isDark ? '#0C1A22' : '#F4FAFB',
                padding: '5px',
                borderRadius: '12px',
                marginBottom: '14px',
                border: `1px solid ${colors.cardBorder}`,
              }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('appointment')}
                style={{
                  background: activeTab === 'appointment' ? colors.primary : 'transparent',
                  color: activeTab === 'appointment' ? '#fff' : colors.textMuted,
                  border: 'none',
                  padding: '8px 12px',
                  borderRadius: '9px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                  boxShadow: activeTab === 'appointment' ? '0 4px 12px rgba(11, 93, 107, 0.25)' : 'none',
                  transition: 'all 0.18s ease',
                }}
              >
                <i className="fas fa-calendar-check"></i> Book 1-on-1 Strategy Call
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('callback')}
                style={{
                  background: activeTab === 'callback' ? colors.primary : 'transparent',
                  color: activeTab === 'callback' ? '#fff' : colors.textMuted,
                  border: 'none',
                  padding: '8px 12px',
                  borderRadius: '9px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                  boxShadow: activeTab === 'callback' ? '0 4px 12px rgba(11, 93, 107, 0.25)' : 'none',
                  transition: 'all 0.18s ease',
                }}
              >
                <i className="fas fa-phone-volume"></i> Request Scheduled Callback
              </button>
            </div>

            {/* Error Banner */}
            {errorMsg && (
              <div
                style={{
                  background: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  color: isDark ? '#fca5a5' : '#b91c1c',
                  padding: '11px 16px',
                  borderRadius: '12px',
                  fontSize: '0.86rem',
                  marginBottom: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <i className="fas fa-exclamation-circle" style={{ fontSize: '1rem', flexShrink: 0 }}></i>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* TAB 1: 5-SLOT APPOINTMENT BOOKING — Single-Screen 2-Column Layout */}
            {activeTab === 'appointment' ? (
              <form onSubmit={handleBookAppointment} className="sapcod-apt-grid">
                {/* LEFT COLUMN: Timezone, Date & 5 Slots */}
                <div
                  style={{
                    background: colors.cardBg,
                    border: `1px solid ${colors.cardBorder}`,
                    borderRadius: '14px',
                    padding: '14px',
                  }}
                >
                  {/* Timezone Bar */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '10px',
                      paddingBottom: '10px',
                      borderBottom: `1px solid ${colors.cardBorder}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <i className="fas fa-globe" style={{ color: colors.primary, fontSize: '0.85rem' }}></i>
                      <span style={{ fontSize: '0.78rem', color: colors.textSecondary, fontWeight: 700 }}>
                        Timezone:
                      </span>
                    </div>

                    <select
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      style={{
                        background: colors.inputBg,
                        border: `1px solid ${colors.inputBorder}`,
                        color: colors.primary,
                        padding: '5px 10px',
                        borderRadius: '8px',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        outline: 'none',
                        maxWidth: '230px',
                      }}
                    >
                      {POPULAR_TIMEZONES.map((tz) => (
                        <option key={tz.value} value={tz.value}>
                          {tz.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Date Selection: 7-Day Visual Strip + Custom Date Picker */}
                  <div style={{ marginBottom: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap', gap: '6px' }}>
                      <label style={{ fontSize: '0.76rem', fontWeight: 800, color: colors.textSecondary, textTransform: 'uppercase' }}>
                        1. Select Date
                      </label>
                      <span style={{ fontSize: '0.72rem', color: isDayFull ? '#ef4444' : colors.accentGreen, fontWeight: 700 }}>
                        {checkingSlots ? (
                          <span>
                            <i className="fas fa-spinner fa-spin" style={{ marginRight: '4px' }}></i> Checking...
                          </span>
                        ) : isDayFull ? (
                          <span>All 5 slots booked</span>
                        ) : (
                          <span>✓ {5 - bookedSlots.length} of 5 slots open</span>
                        )}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '5px', marginBottom: '7px' }}>
                      {upcomingDays.map((item) => {
                        const isSelected = selectedDate === item.iso;
                        return (
                          <button
                            key={item.iso}
                            type="button"
                            onClick={() => setSelectedDate(item.iso)}
                            style={{
                              background: isSelected ? colors.primary : colors.inputBg,
                              border: isSelected ? `1.5px solid ${colors.primary}` : `1px solid ${colors.cardBorder}`,
                              color: isSelected ? '#ffffff' : colors.textPrimary,
                              borderRadius: '9px',
                              padding: '6px 2px',
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '1px',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            <span style={{ fontSize: '0.62rem', fontWeight: 700, textTransform: 'uppercase', opacity: 0.8 }}>
                              {item.dayName}
                            </span>
                            <span style={{ fontSize: '0.94rem', fontWeight: 800 }}>{item.dayNumber}</span>
                            <span style={{ fontSize: '0.6rem', opacity: 0.7 }}>{item.monthName}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '0.72rem', color: colors.textMuted }}>Or custom date:</span>
                      <input
                        type="date"
                        value={selectedDate}
                        min={new Date().toISOString().split('T')[0]}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        style={{
                          background: colors.inputBg,
                          border: `1px solid ${colors.inputBorder}`,
                          color: colors.inputText,
                          padding: '4px 8px',
                          borderRadius: '7px',
                          fontSize: '0.74rem',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>

                  {/* 5 Daily Slots Grid */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: colors.textSecondary, marginBottom: '6px', textTransform: 'uppercase' }}>
                      2. Pick Slot ({timezone})
                    </label>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '6px' }}>
                      {IST_SLOTS.map((slot) => {
                        const isBooked = bookedSlots.includes(slot.slotIndex);
                        const isSelected = selectedSlotIndex === slot.slotIndex;
                        const converted = convertSlotToClientTime(selectedDate, slot.slotIndex, timezone);

                        return (
                          <div
                            key={slot.slotIndex}
                            onClick={() => {
                              if (!isBooked) setSelectedSlotIndex(slot.slotIndex);
                            }}
                            style={{
                              padding: '8px 10px',
                              borderRadius: '9px',
                              border: isSelected ? `1.5px solid ${colors.primary}` : `1px solid ${colors.cardBorder}`,
                              background: isSelected
                                ? isDark
                                  ? 'rgba(69, 196, 214, 0.16)'
                                  : '#E6F7FA'
                                : isBooked
                                ? isDark
                                  ? 'rgba(0,0,0,0.3)'
                                  : '#f1f5f9'
                                : colors.inputBg,
                              cursor: isBooked ? 'not-allowed' : 'pointer',
                              opacity: isBooked ? 0.48 : 1,
                              transition: 'all 0.15s ease',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '2px',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '0.66rem', fontWeight: 800, color: isSelected ? colors.primary : colors.textMuted }}>
                                SLOT {slot.slotIndex}
                              </span>
                              <span
                                style={{
                                  fontSize: '0.64rem',
                                  padding: '1px 6px',
                                  borderRadius: '999px',
                                  fontWeight: 700,
                                  background: isBooked ? 'rgba(239, 68, 68, 0.15)' : isSelected ? colors.primary : 'rgba(5, 150, 105, 0.14)',
                                  color: isBooked ? '#ef4444' : isSelected ? '#ffffff' : colors.accentGreen,
                                }}
                              >
                                {isBooked ? 'Booked' : isSelected ? 'Selected' : 'Open'}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: colors.textPrimary }}>
                              {converted.clientDisplay}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: Service & Client Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: colors.textSecondary, marginBottom: '6px', textTransform: 'uppercase' }}>
                      3. Service Focus
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '6px' }}>
                      {SERVICE_OPTIONS.map((srv) => {
                        const isSelected = appForm.serviceInterest === srv.id;
                        return (
                          <div
                            key={srv.id}
                            onClick={() => setAppForm({ ...appForm, serviceInterest: srv.id })}
                            style={{
                              padding: '8px 10px',
                              borderRadius: '9px',
                              border: isSelected ? `1.5px solid ${colors.primary}` : `1px solid ${colors.cardBorder}`,
                              background: isSelected
                                ? isDark
                                  ? 'rgba(69, 196, 214, 0.14)'
                                  : '#E6F7FA'
                                : colors.inputBg,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            <i className={`fas ${srv.icon}`} style={{ color: isSelected ? colors.primary : srv.badgeColor, fontSize: '0.88rem' }}></i>
                            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: colors.textPrimary, lineHeight: 1.25 }}>
                              {srv.name}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Form Fields: Name, Email, Phone, Company */}
                  <div className="sapcod-apt-form-row" style={{ marginBottom: 0 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: colors.textMuted, marginBottom: '3px' }}>
                        Full Name *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Sanjeev Kumar"
                        value={appForm.clientName}
                        onChange={(e) => setAppForm({ ...appForm, clientName: e.target.value })}
                        style={{
                          width: '100%',
                          background: colors.inputBg,
                          border: `1px solid ${colors.inputBorder}`,
                          color: colors.inputText,
                          padding: '8px 10px',
                          borderRadius: '8px',
                          fontSize: '0.84rem',
                          boxSizing: 'border-box',
                          outline: 'none',
                        }}
                        required
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: colors.textMuted, marginBottom: '3px' }}>
                        Corporate Email *
                      </label>
                      <input
                        type="email"
                        placeholder="e.g. name@company.com"
                        value={appForm.email}
                        onChange={(e) => setAppForm({ ...appForm, email: e.target.value })}
                        style={{
                          width: '100%',
                          background: colors.inputBg,
                          border: `1px solid ${colors.inputBorder}`,
                          color: colors.inputText,
                          padding: '8px 10px',
                          borderRadius: '8px',
                          fontSize: '0.84rem',
                          boxSizing: 'border-box',
                          outline: 'none',
                        }}
                        required
                      />
                    </div>
                  </div>

                  <div className="sapcod-apt-form-row" style={{ marginBottom: '4px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: colors.textMuted, marginBottom: '3px' }}>
                        Phone / WhatsApp *
                      </label>
                      <input
                        type="tel"
                        placeholder="e.g. +91 78380 20709"
                        value={appForm.phone}
                        onChange={(e) => setAppForm({ ...appForm, phone: e.target.value })}
                        style={{
                          width: '100%',
                          background: colors.inputBg,
                          border: `1px solid ${colors.inputBorder}`,
                          color: colors.inputText,
                          padding: '8px 10px',
                          borderRadius: '8px',
                          fontSize: '0.84rem',
                          boxSizing: 'border-box',
                          outline: 'none',
                        }}
                        required
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: colors.textMuted, marginBottom: '3px' }}>
                        Company (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Apex Labs"
                        value={appForm.companyName}
                        onChange={(e) => setAppForm({ ...appForm, companyName: e.target.value })}
                        style={{
                          width: '100%',
                          background: colors.inputBg,
                          border: `1px solid ${colors.inputBorder}`,
                          color: colors.inputText,
                          padding: '8px 10px',
                          borderRadius: '8px',
                          fontSize: '0.84rem',
                          boxSizing: 'border-box',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>

                  {/* Submit Action */}
                  <button
                    type="submit"
                    disabled={loading || isDayFull}
                    style={{
                      width: '100%',
                      background: isDayFull ? '#64748b' : '#0B5D6B',
                      color: '#ffffff',
                      border: 'none',
                      padding: '12px 18px',
                      borderRadius: '10px',
                      fontWeight: 800,
                      fontSize: '0.9rem',
                      cursor: isDayFull ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      boxShadow: isDayFull ? 'none' : '0 8px 20px rgba(11, 93, 107, 0.28)',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {loading ? (
                      <>
                        <i className="fas fa-circle-notch fa-spin"></i>
                        <span>Locking Slot &amp; Dispatching Invites...</span>
                      </>
                    ) : isDayFull ? (
                      'Daily Limit Reached - Pick Another Date'
                    ) : (
                      <>
                        <i className="fas fa-calendar-check"></i>
                        <span>Confirm 1-on-1 Senior Lead Consultation</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              /* TAB 2: SCHEDULED CALLBACK REQUEST */
              <form onSubmit={handleRequestCallback}>
                <div className="sapcod-apt-form-row">
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: colors.textMuted, marginBottom: '4px' }}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Sarah Jenkins"
                      value={cbForm.fullName}
                      onChange={(e) => setCbForm({ ...cbForm, fullName: e.target.value })}
                      style={{
                        width: '100%',
                        background: colors.inputBg,
                        border: `1px solid ${colors.inputBorder}`,
                        color: colors.inputText,
                        padding: '10px 12px',
                        borderRadius: '9px',
                        fontSize: '0.88rem',
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: colors.textMuted, marginBottom: '4px' }}>
                      Direct Phone Number *
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. +1 (555) 234-5678"
                      value={cbForm.phone}
                      onChange={(e) => setCbForm({ ...cbForm, phone: e.target.value })}
                      style={{
                        width: '100%',
                        background: colors.inputBg,
                        border: `1px solid ${colors.inputBorder}`,
                        color: colors.inputText,
                        padding: '10px 12px',
                        borderRadius: '9px',
                        fontSize: '0.88rem',
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                      required
                    />
                  </div>
                </div>

                <div className="sapcod-apt-form-row">
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: colors.textMuted, marginBottom: '4px' }}>
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. sarah@domain.com"
                      value={cbForm.email}
                      onChange={(e) => setCbForm({ ...cbForm, email: e.target.value })}
                      style={{
                        width: '100%',
                        background: colors.inputBg,
                        border: `1px solid ${colors.inputBorder}`,
                        color: colors.inputText,
                        padding: '10px 12px',
                        borderRadius: '9px',
                        fontSize: '0.88rem',
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: colors.textMuted, marginBottom: '4px' }}>
                      Preferred Window (In {timezone})
                    </label>
                    <select
                      value={cbForm.preferredTime}
                      onChange={(e) => setCbForm({ ...cbForm, preferredTime: e.target.value })}
                      style={{
                        width: '100%',
                        background: colors.inputBg,
                        border: `1px solid ${colors.inputBorder}`,
                        color: colors.inputText,
                        padding: '10px 12px',
                        borderRadius: '9px',
                        fontSize: '0.88rem',
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                    >
                      <option value="Morning (10:00 AM - 1:00 PM)">Morning (10:00 AM - 1:00 PM)</option>
                      <option value="Afternoon (2:00 PM - 5:00 PM)">Afternoon (2:00 PM - 5:00 PM)</option>
                      <option value="Evening (5:00 PM - 8:00 PM)">Evening (5:00 PM - 8:00 PM)</option>
                      <option value="Anytime Urgent">Immediate / Anytime During Working Hours</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginBottom: '22px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: colors.textMuted, marginBottom: '4px' }}>
                    Project Brief / Inquiry Details
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Briefly describe what you'd like to discuss on the call (e.g. tech stack, timeline, budget, legacy migration)..."
                    value={cbForm.requirement}
                    onChange={(e) => setCbForm({ ...cbForm, requirement: e.target.value })}
                    style={{
                      width: '100%',
                      background: colors.inputBg,
                      border: `1px solid ${colors.inputBorder}`,
                      color: colors.inputText,
                      padding: '10px 12px',
                      borderRadius: '9px',
                      fontSize: '0.88rem',
                      boxSizing: 'border-box',
                      outline: 'none',
                      fontFamily: 'inherit',
                    }}
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    width: '100%',
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '14px 20px',
                    borderRadius: '12px',
                    fontWeight: 800,
                    fontSize: '0.96rem',
                    letterSpacing: '-0.01em',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    boxShadow: '0 8px 24px rgba(16, 185, 129, 0.4)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {loading ? (
                    <>
                      <i className="fas fa-circle-notch fa-spin"></i>
                      <span>Routing Callback Request...</span>
                    </>
                  ) : (
                    <>
                      <i className="fas fa-phone-volume"></i>
                      <span>Submit Callback Request</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </>
        )}
        </div>
      </div>
    </div>
  );
}
