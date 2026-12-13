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
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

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

    const currentTheme = (document.documentElement.getAttribute('data-theme') as 'dark' | 'light') || 'dark';
    setTheme(currentTheme);

    const handleThemeChange = (e: any) => {
      const newTheme = e.detail?.theme || (document.documentElement.getAttribute('data-theme') as 'dark' | 'light') || 'dark';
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
    overlayBg: isDark ? 'rgba(3, 7, 18, 0.85)' : 'rgba(15, 23, 42, 0.65)',
    modalBg: isDark ? '#080e1b' : '#ffffff',
    modalBorder: isDark ? 'rgba(0, 102, 255, 0.28)' : 'rgba(0, 102, 255, 0.2)',
    textPrimary: isDark ? '#f8fafc' : '#0f172a',
    textSecondary: isDark ? '#cbd5e1' : '#334155',
    textMuted: isDark ? '#94a3b8' : '#64748b',
    textSubtle: isDark ? '#64748b' : '#94a3b8',
    cardBg: isDark ? 'rgba(15, 23, 42, 0.6)' : '#f8fafc',
    cardBorder: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
    inputBg: isDark ? '#0b1323' : '#f8fafc',
    inputBorder: isDark ? 'rgba(255, 255, 255, 0.12)' : '#cbd5e1',
    inputText: isDark ? '#ffffff' : '#0f172a',
    primary: '#0066ff',
    primaryHover: '#0052cc',
    accentGreen: '#10b981',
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
        style={{
          position: 'relative',
          width: 'min(760px, 100%)',
          maxHeight: '92vh',
          overflowY: 'auto',
          background: colors.modalBg,
          border: `1px solid ${colors.modalBorder}`,
          borderRadius: '24px',
          boxShadow: isDark
            ? '0 25px 70px rgba(0, 0, 0, 0.8), 0 0 50px rgba(0, 102, 255, 0.18)'
            : '0 25px 70px rgba(15, 23, 42, 0.25), 0 0 40px rgba(0, 102, 255, 0.12)',
          color: colors.textPrimary,
          padding: '28px 24px',
          transition: 'all 0.2s ease',
        }}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={resetAndClose}
          aria-label="Close Modal"
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            background: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)',
            border: `1px solid ${colors.cardBorder}`,
            color: colors.textSecondary,
            borderRadius: '50%',
            width: '38px',
            height: '38px',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            fontSize: '18px',
            transition: 'all 0.15s ease',
          }}
        >
          <i className="fas fa-times"></i>
        </button>

        {/* Modal Header */}
        <div style={{ textAlign: 'center', marginBottom: '22px', paddingRight: '28px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: isDark ? 'rgba(0, 102, 255, 0.12)' : 'rgba(0, 102, 255, 0.08)',
              border: '1px solid rgba(0, 102, 255, 0.3)',
              color: colors.primary,
              padding: '4px 14px',
              borderRadius: '20px',
              fontSize: '0.74rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              marginBottom: '10px',
            }}
          >
            <i className="fas fa-shield-halved" style={{ fontSize: '0.78rem' }}></i>
            Verified Senior Engineer Consultation
          </div>

          <h2
            style={{
              fontSize: '1.65rem',
              fontWeight: 800,
              color: colors.textPrimary,
              margin: '2px 0 6px',
              letterSpacing: '-0.02em',
            }}
          >
            Smart Appointment &amp; Callback System
          </h2>
          <p
            style={{
              color: colors.textMuted,
              fontSize: '0.88rem',
              margin: 0,
              lineHeight: 1.5,
            }}
          >
            Strict 5 Slots / Day Rule • Real-Time Availability Engine • Auto-Converted to Your Local Timezone
          </p>
        </div>

        {/* Success View */}
        {successMsg ? (
          <div
            style={{
              textAlign: 'center',
              padding: '36px 24px',
              background: isDark ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.05)',
              border: `1px solid ${isDark ? 'rgba(16, 185, 129, 0.35)' : 'rgba(16, 185, 129, 0.3)'}`,
              borderRadius: '20px',
            }}
          >
            <div
              style={{
                width: '68px',
                height: '68px',
                borderRadius: '50%',
                background: colors.accentGreen,
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto 18px',
                fontSize: '30px',
                boxShadow: '0 10px 25px rgba(16, 185, 129, 0.4)',
              }}
            >
              <i className="fas fa-check"></i>
            </div>

            <h3
              style={{
                color: colors.textPrimary,
                fontSize: '1.45rem',
                fontWeight: 800,
                margin: '0 0 6px',
              }}
            >
              Session Confirmed &amp; Reserved!
            </h3>

            <p style={{ color: colors.textSecondary, fontSize: '0.92rem', margin: '0 0 18px' }}>
              Your reservation has been locked in our engineering calendar.
            </p>

            {/* Reference ID Pill with 1-click Copy */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                background: isDark ? '#0b1323' : '#f1f5f9',
                border: `1px solid ${colors.modalBorder}`,
                padding: '8px 18px',
                borderRadius: '12px',
                marginBottom: '20px',
              }}
            >
              <span style={{ fontSize: '0.82rem', color: colors.textMuted }}>Booking Reference:</span>
              <strong style={{ color: colors.primary, fontFamily: 'monospace', fontSize: '1rem', letterSpacing: '0.5px' }}>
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
                  fontSize: '0.85rem',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontWeight: 600,
                }}
                title="Copy reference code"
              >
                <i className={copiedRef ? 'fas fa-check' : 'fas fa-copy'}></i>
                <span style={{ fontSize: '0.72rem' }}>{copiedRef ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {/* Details Card */}
            <div
              style={{
                background: isDark ? '#0b1323' : '#f8fafc',
                border: `1px solid ${colors.cardBorder}`,
                borderRadius: '14px',
                padding: '16px 20px',
                maxWidth: '560px',
                margin: '0 auto 22px',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', fontSize: '0.86rem' }}>
                <div>
                  <span style={{ display: 'block', color: colors.textMuted, fontSize: '0.74rem', fontWeight: 600 }}>
                    SCHEDULED TIME ({timezone})
                  </span>
                  <span style={{ fontWeight: 700, color: colors.textPrimary }}>
                    {successMsg.date} • {successMsg.timeDisplay}
                  </span>
                </div>
                <div>
                  <span style={{ display: 'block', color: colors.textMuted, fontSize: '0.74rem', fontWeight: 600 }}>
                    SERVICE FOCUS
                  </span>
                  <span style={{ fontWeight: 700, color: colors.primary }}>
                    {successMsg.serviceName}
                  </span>
                </div>
              </div>

              <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: `1px solid ${colors.cardBorder}` }}>
                <span style={{ display: 'block', color: colors.textMuted, fontSize: '0.74rem', fontWeight: 600 }}>
                  INVITATION DISPATCH
                </span>
                <span style={{ color: colors.textSecondary, fontSize: '0.82rem' }}>
                  Google Meet link and calendar invitation dispatched to <strong>{successMsg.clientEmail}</strong>.
                </span>
              </div>
            </div>

            {/* CTA Buttons */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <a
                href={getGoogleCalendarUrl()}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  background: colors.primary,
                  color: '#fff',
                  textDecoration: 'none',
                  padding: '11px 22px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 6px 20px rgba(0, 102, 255, 0.35)',
                }}
              >
                <i className="fab fa-google"></i> Add to Google Calendar
              </a>

              <button
                type="button"
                onClick={resetAndClose}
                style={{
                  background: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
                  color: colors.textPrimary,
                  border: `1px solid ${colors.cardBorder}`,
                  padding: '11px 24px',
                  borderRadius: '10px',
                  fontWeight: 600,
                  fontSize: '0.88rem',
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
                gap: '8px',
                background: isDark ? 'rgba(15, 23, 42, 0.7)' : '#f1f5f9',
                padding: '6px',
                borderRadius: '14px',
                marginBottom: '20px',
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
                  padding: '10px 14px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: activeTab === 'appointment' ? '0 4px 14px rgba(0, 102, 255, 0.35)' : 'none',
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
                  padding: '10px 14px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: activeTab === 'callback' ? '0 4px 14px rgba(0, 102, 255, 0.35)' : 'none',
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

            {/* TAB 1: 5-SLOT APPOINTMENT BOOKING */}
            {activeTab === 'appointment' ? (
              <form onSubmit={handleBookAppointment}>
                {/* Timezone Bar */}
                <div
                  style={{
                    background: isDark ? 'rgba(0, 102, 255, 0.08)' : 'rgba(0, 102, 255, 0.05)',
                    border: `1px solid ${colors.modalBorder}`,
                    padding: '11px 16px',
                    borderRadius: '12px',
                    marginBottom: '18px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className="fas fa-globe" style={{ color: colors.primary, fontSize: '0.95rem' }}></i>
                    <span style={{ fontSize: '0.84rem', color: colors.textSecondary, fontWeight: 600 }}>
                      Client Timezone:
                    </span>
                  </div>

                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    style={{
                      background: colors.inputBg,
                      border: `1px solid ${colors.inputBorder}`,
                      color: colors.primary,
                      padding: '7px 12px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      outline: 'none',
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
                <div style={{ marginBottom: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: colors.textSecondary }}>
                      Select Date (Next 7 Available Business Days)
                    </label>
                    <span style={{ fontSize: '0.76rem', color: isDayFull ? '#ef4444' : colors.accentGreen, fontWeight: 600 }}>
                      {checkingSlots ? (
                        <span>
                          <i className="fas fa-spinner fa-spin" style={{ marginRight: '4px' }}></i> Checking availability...
                        </span>
                      ) : isDayFull ? (
                        <span>⚠️ All 5 daily slots fully booked</span>
                      ) : (
                        <span>✓ {5 - bookedSlots.length} of 5 slots available</span>
                      )}
                    </span>
                  </div>

                  {/* 7-Day Strip */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(7, 1fr)',
                      gap: '6px',
                      marginBottom: '8px',
                    }}
                  >
                    {upcomingDays.map((item) => {
                      const isSelected = selectedDate === item.iso;
                      return (
                        <button
                          key={item.iso}
                          type="button"
                          onClick={() => setSelectedDate(item.iso)}
                          style={{
                            background: isSelected
                              ? colors.primary
                              : isDark
                              ? 'rgba(15, 23, 42, 0.7)'
                              : '#f8fafc',
                            border: isSelected
                              ? `1px solid ${colors.primary}`
                              : `1px solid ${colors.cardBorder}`,
                            color: isSelected ? '#ffffff' : colors.textPrimary,
                            borderRadius: '10px',
                            padding: '8px 4px',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '2px',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', opacity: 0.8 }}>
                            {item.dayName}
                          </span>
                          <span style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                            {item.dayNumber}
                          </span>
                          <span style={{ fontSize: '0.65rem', opacity: 0.7 }}>
                            {item.monthName}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Manual Date Input Helper */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '0.74rem', color: colors.textMuted }}>Or pick custom date:</span>
                    <input
                      type="date"
                      value={selectedDate}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      style={{
                        background: colors.inputBg,
                        border: `1px solid ${colors.inputBorder}`,
                        color: colors.inputText,
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '0.78rem',
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>

                {/* 5 Daily Slots Grid */}
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: colors.textSecondary, marginBottom: '8px' }}>
                    Select Consultation Slot (Auto-calculated to {timezone}):
                  </label>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '8px' }}>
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
                            padding: '10px 12px',
                            borderRadius: '10px',
                            border: isSelected
                              ? `1.5px solid ${colors.primary}`
                              : isBooked
                              ? `1px solid ${colors.cardBorder}`
                              : `1px solid ${colors.cardBorder}`,
                            background: isSelected
                              ? isDark
                                ? 'rgba(0, 102, 255, 0.18)'
                                : 'rgba(0, 102, 255, 0.08)'
                              : isBooked
                              ? isDark
                                ? 'rgba(0,0,0,0.3)'
                                : '#f1f5f9'
                              : isDark
                              ? 'rgba(15, 23, 42, 0.5)'
                              : '#ffffff',
                            cursor: isBooked ? 'not-allowed' : 'pointer',
                            opacity: isBooked ? 0.45 : 1,
                            transition: 'all 0.15s ease',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px',
                            boxShadow: isSelected ? '0 0 12px rgba(0, 102, 255, 0.25)' : 'none',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                color: isSelected ? colors.primary : colors.textMuted,
                                textTransform: 'uppercase',
                              }}
                            >
                              Slot {slot.slotIndex}
                            </span>
                            <span
                              style={{
                                fontSize: '0.68rem',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                fontWeight: 700,
                                background: isBooked
                                  ? 'rgba(239, 68, 68, 0.15)'
                                  : isSelected
                                  ? colors.primary
                                  : 'rgba(16, 185, 129, 0.15)',
                                color: isBooked
                                  ? '#ef4444'
                                  : isSelected
                                  ? '#ffffff'
                                  : colors.accentGreen,
                              }}
                            >
                              {isBooked ? 'Booked' : isSelected ? 'Selected' : 'Available'}
                            </span>
                          </div>

                          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: colors.textPrimary }}>
                            {converted.clientDisplay}
                          </div>

                          <div style={{ fontSize: '0.7rem', color: colors.textSubtle }}>
                            IST: {slot.istLabel.replace(' IST', '')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Service of Interest Selector */}
                <div style={{ marginBottom: '18px' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: colors.textSecondary, marginBottom: '8px' }}>
                    Service of Interest (Aligned with Enterprise Catalog)
                  </label>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '8px' }}>
                    {SERVICE_OPTIONS.map((srv) => {
                      const isSelected = appForm.serviceInterest === srv.id;
                      return (
                        <div
                          key={srv.id}
                          onClick={() => setAppForm({ ...appForm, serviceInterest: srv.id })}
                          style={{
                            padding: '10px 12px',
                            borderRadius: '10px',
                            border: isSelected
                              ? `1.5px solid ${colors.primary}`
                              : `1px solid ${colors.cardBorder}`,
                            background: isSelected
                              ? isDark
                                ? 'rgba(0, 102, 255, 0.14)'
                                : 'rgba(0, 102, 255, 0.06)'
                              : isDark
                              ? 'rgba(15, 23, 42, 0.4)'
                              : '#ffffff',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '10px',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <i
                            className={`fas ${srv.icon}`}
                            style={{
                              color: isSelected ? colors.primary : srv.badgeColor,
                              fontSize: '1rem',
                              marginTop: '2px',
                            }}
                          ></i>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: colors.textPrimary, lineHeight: 1.3 }}>
                              {srv.name}
                            </div>
                            <div style={{ fontSize: '0.71rem', color: colors.textMuted, marginTop: '2px', lineHeight: 1.35 }}>
                              {srv.desc}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Form Fields: Name, Email, Phone, Company */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: colors.textMuted, marginBottom: '4px' }}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. David Miller"
                      value={appForm.clientName}
                      onChange={(e) => setAppForm({ ...appForm, clientName: e.target.value })}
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
                      Corporate Email *
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. david@enterprise.com"
                      value={appForm.email}
                      onChange={(e) => setAppForm({ ...appForm, email: e.target.value })}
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

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '22px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: colors.textMuted, marginBottom: '4px' }}>
                      Phone (Direct / WhatsApp) *
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. +1 (555) 019-2834"
                      value={appForm.phone}
                      onChange={(e) => setAppForm({ ...appForm, phone: e.target.value })}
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
                      Company / Organization (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Apex Global Labs"
                      value={appForm.companyName}
                      onChange={(e) => setAppForm({ ...appForm, companyName: e.target.value })}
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
                </div>

                {/* Submit Action */}
                <button
                  type="submit"
                  disabled={loading || isDayFull}
                  style={{
                    width: '100%',
                    background: isDayFull
                      ? '#64748b'
                      : 'linear-gradient(135deg, #0066ff 0%, #0052cc 100%)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '14px 20px',
                    borderRadius: '12px',
                    fontWeight: 800,
                    fontSize: '0.96rem',
                    letterSpacing: '-0.01em',
                    cursor: isDayFull ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    boxShadow: isDayFull ? 'none' : '0 8px 24px rgba(0, 102, 255, 0.4)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {loading ? (
                    <>
                      <i className="fas fa-circle-notch fa-spin"></i>
                      <span>Locking Slot &amp; Dispatching Invites...</span>
                    </>
                  ) : isDayFull ? (
                    'Daily Limit Reached - Pick Another Date Above'
                  ) : (
                    <>
                      <i className="fas fa-calendar-check"></i>
                      <span>Confirm 1-on-1 Senior Lead Consultation</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* TAB 2: SCHEDULED CALLBACK REQUEST */
              <form onSubmit={handleRequestCallback}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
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

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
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
  );
}
