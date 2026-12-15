'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Calendar, CheckCircle2, Clock, ExternalLink, Loader2, MessageCircle, Video, X } from 'lucide-react';
import { CONVERSION_CONFIG, getWhatsAppLink } from '@/config/conversion';

interface BookingContextValue {
  isOpen: boolean;
  openBookingModal: () => void;
  closeBookingModal: () => void;
}

const BookingContext = createContext<BookingContextValue>({
  isOpen: false,
  openBookingModal: () => {},
  closeBookingModal: () => {},
});

export function useBookingModal() {
  return useContext(BookingContext);
}

const CALL_SLOTS = [
  { index: 1, label: '10:30 AM – 10:45 AM IST' },
  { index: 2, label: '12:00 PM – 12:15 PM IST' },
  { index: 3, label: '03:00 PM – 03:15 PM IST' },
  { index: 4, label: '05:00 PM – 05:15 PM IST' },
  { index: 5, label: '07:30 PM – 07:45 PM IST' },
];

function getDefaultDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

function NativeQuickScheduler({ compact = false }: { compact?: boolean }) {
  const [date, setDate] = useState(getDefaultDateStr);
  const [bookedSlots, setBookedSlots] = useState<number[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<number>(1);
  const [clientName, setClientName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<{ ref: string; meetLink: string; slotLabel: string } | null>(null);

  useEffect(() => {
    fetch(`/api/appointment?date=${encodeURIComponent(date)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && Array.isArray(d.bookedSlotIndexes)) {
          setBookedSlots(d.bookedSlotIndexes);
          const firstOpen = CALL_SLOTS.find((s) => !d.bookedSlotIndexes.includes(s.index));
          if (firstOpen) setSelectedSlot(firstOpen.index);
        }
      })
      .catch(() => {});
  }, [date]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!clientName.trim() || !email.trim() || phone.replace(/\D/g, '').length < 10) {
      setError('Please enter your name, valid email, and 10-digit WhatsApp/phone number.');
      return;
    }

    const slotObj = CALL_SLOTS.find((s) => s.index === selectedSlot) || CALL_SLOTS[0];
    setSubmitting(true);
    try {
      const res = await fetch('/api/appointment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: clientName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          scheduledDate: date,
          slotIndex: selectedSlot,
          istTimeSlot: slotObj.label,
          clientTimeSlot: slotObj.label,
          serviceInterest: 'Free 15-Min Architecture Call',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not confirm slot. Please try another slot.');
        setSubmitting(false);
        return;
      }
      setConfirmed({
        ref: data.appointmentRef || 'SAP-APT',
        meetLink: data.meetingLink || '',
        slotLabel: slotObj.label,
      });
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div style={{ padding: compact ? '26px 20px' : '36px 24px', textAlign: 'center', display: 'grid', gap: '12px', color: '#0F172A' }}>
        <div style={{ width: '54px', height: '54px', borderRadius: '50%', background: '#ECFDF5', color: '#059669', display: 'grid', placeItems: 'center', margin: '0 auto' }}>
          <CheckCircle2 size={28} />
        </div>
        <h4 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900 }}>15-Min Architecture Call Confirmed!</h4>
        <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>
          Reference <strong style={{ color: '#0B5D6B' }}>{confirmed.ref}</strong> • {date} ({confirmed.slotLabel})
        </p>
        {confirmed.meetLink && (
          <a
            href={confirmed.meetLink}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px',
              padding: '10px 16px',
              borderRadius: '10px',
              background: '#0B5D6B',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '0.84rem',
              textDecoration: 'none',
              margin: '4px auto 0',
            }}
          >
            <Video size={15} /> Google Meet Link Ready
          </a>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={handleBook}
      style={{
        padding: compact ? '18px 20px' : '22px 24px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '18px',
        alignItems: 'start',
        color: '#0F172A',
      }}
    >
      {/* Left: Date & Live Slot Picker */}
      <div style={{ display: 'grid', gap: '12px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '5px', textTransform: 'uppercase' }}>
            1. Choose Date
          </label>
          <input
            type="date"
            min={new Date().toISOString().split('T')[0]}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{ width: '100%', padding: '9px 11px', borderRadius: '9px', border: '1px solid #CBD5E1', fontSize: '0.86rem', fontWeight: 600, boxSizing: 'border-box' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '6px', textTransform: 'uppercase' }}>
            2. Pick a 15-Min Slot (IST)
          </label>
          <div style={{ display: 'grid', gap: '6px' }}>
            {CALL_SLOTS.map((slot) => {
              const taken = bookedSlots.includes(slot.index);
              const active = selectedSlot === slot.index && !taken;
              return (
                <button
                  key={slot.index}
                  type="button"
                  disabled={taken}
                  onClick={() => setSelectedSlot(slot.index)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 11px',
                    borderRadius: '9px',
                    border: active ? '1.5px solid #0B5D6B' : '1px solid #CBD5E1',
                    background: taken ? '#F1F5F9' : active ? '#E6F7FA' : '#FFFFFF',
                    color: taken ? '#94A3B8' : active ? '#0B5D6B' : '#0F172A',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: taken ? 'not-allowed' : 'pointer',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={13} /> {slot.label}
                  </span>
                  <span style={{ fontSize: '0.68rem' }}>{taken ? 'Booked' : active ? 'Selected ✓' : 'Available'}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Contact Details */}
      <div style={{ display: 'grid', gap: '10px', background: '#F4FAFB', padding: '16px', borderRadius: '14px', border: '1px solid #D5E9EE' }}>
        <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase' }}>
          3. Confirm Your Details
        </div>
        {error && (
          <div style={{ padding: '8px 10px', borderRadius: '8px', background: '#FFF1F2', color: '#E11D48', fontSize: '0.76rem', fontWeight: 700 }}>
            {error}
          </div>
        )}
        <input
          type="text"
          required
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
          placeholder="Your Full Name *"
          style={{ width: '100%', padding: '9px 11px', borderRadius: '9px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.84rem', boxSizing: 'border-box' }}
        />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Work Email *"
          style={{ width: '100%', padding: '9px 11px', borderRadius: '9px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.84rem', boxSizing: 'border-box' }}
        />
        <input
          type="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="WhatsApp / Phone Number *"
          style={{ width: '100%', padding: '9px 11px', borderRadius: '9px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.84rem', boxSizing: 'border-box' }}
        />
        <button
          type="submit"
          disabled={submitting}
          style={{
            marginTop: '4px',
            padding: '11px 16px',
            borderRadius: '10px',
            border: 'none',
            background: '#0B5D6B',
            color: '#FFFFFF',
            fontWeight: 800,
            fontSize: '0.86rem',
            cursor: submitting ? 'not-allowed' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '7px',
          }}
        >
          {submitting ? <><Loader2 size={15} className="animate-spin" /> Confirming...</> : 'Confirm 15-Min Call →'}
        </button>
        <div style={{ fontSize: '0.72rem', color: '#475569', textAlign: 'center' }}>
          Instant Google Meet link + calendar confirmation emailed automatically.
        </div>
      </div>
    </form>
  );
}

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const openBookingModal = useCallback(() => {
    setIsOpen(true);
    try {
      sessionStorage.setItem('sapcod_booking_opened', 'true');
    } catch {
      // ignore
    }
  }, []);

  const closeBookingModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    const handleEvent = () => openBookingModal();
    window.addEventListener('sapcod:open-booking', handleEvent);
    return () => window.removeEventListener('sapcod:open-booking', handleEvent);
  }, [openBookingModal]);

  return (
    <BookingContext.Provider value={{ isOpen, openBookingModal, closeBookingModal }}>
      {children}
      <BookingModal isOpen={isOpen} onClose={closeBookingModal} />
    </BookingContext.Provider>
  );
}

export function BookingModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const [iframeLoaded, setIframeLoaded] = useState(false);

  useEffect(() => {
    if (isOpen) setIframeLoaded(false);
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const waHref = getWhatsAppLink(pathname);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Book a 15-Minute Architecture Call"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10050,
        background: 'rgba(15, 23, 42, 0.62)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '780px',
          background: '#FFFFFF',
          color: '#0F172A',
          borderRadius: '20px',
          border: '1px solid #C5ECF2',
          boxShadow: '0 28px 68px -18px rgba(11, 93, 107, 0.4)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '16px 20px',
            background: 'linear-gradient(135deg, #0B5D6B 0%, #0F172A 100%)',
            color: '#FFFFFF',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'rgba(69, 196, 214, 0.2)', color: '#45C4D6', display: 'grid', placeItems: 'center' }}>
              <Calendar size={17} />
            </span>
            <div>
              <div style={{ fontSize: '0.96rem', fontWeight: 800 }}>Book Your Free 15-Minute Architecture Call</div>
              <div style={{ fontSize: '0.74rem', color: '#CBD5E1' }}>Pick an instant slot • Zero obligation • NDA available</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.1)', color: '#FFFFFF', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Live Scheduler: External Cal.com/Calendly if configured, else Built-in Native Live Scheduler */}
        {CONVERSION_CONFIG.hasExternalBookingUrl ? (
          <div style={{ position: 'relative', height: '500px', width: '100%', background: '#F8FAFC' }}>
            {!iframeLoaded && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', color: '#0B5D6B', background: '#F4FAFB' }}>
                <Loader2 size={28} className="animate-spin" />
                <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>Loading Live Calendar Slots...</div>
              </div>
            )}
            <iframe
              title="SapCod 15-Minute Strategy Call Calendar"
              src={CONVERSION_CONFIG.bookingUrl}
              onLoad={() => setIframeLoaded(true)}
              style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
            />
          </div>
        ) : (
          <NativeQuickScheduler />
        )}

        {/* Fallback Bar */}
        <div
          style={{
            padding: '12px 20px',
            background: '#F4FAFB',
            borderTop: '1px solid #E2ECEF',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#475569' }}>
            <span>Prefer instant chat?</span>
            <a href={waHref} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#059669', fontWeight: 800, textDecoration: 'none' }}>
              <MessageCircle size={15} /> Chat on WhatsApp →
            </a>
          </div>
          {CONVERSION_CONFIG.hasExternalBookingUrl && (
            <a
              href={CONVERSION_CONFIG.bookingNewTabUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 13px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0B5D6B', fontSize: '0.78rem', fontWeight: 700, textDecoration: 'none' }}
            >
              Open Calendar in New Tab <ExternalLink size={13} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export function InlineBookingCalendar() {
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      style={{
        marginBottom: '26px',
        borderRadius: '18px',
        border: '1px solid #D5E9EE',
        background: '#FFFFFF',
        overflow: 'hidden',
        boxShadow: '0 16px 38px -22px rgba(11, 93, 107, 0.22)',
      }}
    >
      <div
        style={{
          padding: '18px 22px',
          background: 'linear-gradient(135deg, #0B5D6B 0%, #0F172A 100%)',
          color: '#FFFFFF',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div>
          <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#45C4D6', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            1-CLICK LIVE SCHEDULER
          </div>
          <h3 style={{ margin: '3px 0 0', fontSize: '1.15rem', fontWeight: 800, color: '#FFFFFF' }}>
            Skip the Wait — Book Your Free 15-Min Architecture Call Instantly
          </h3>
        </div>
        {CONVERSION_CONFIG.hasExternalBookingUrl && (
          <a
            href={CONVERSION_CONFIG.bookingNewTabUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.28)', color: '#FFFFFF', fontSize: '0.76rem', fontWeight: 700, textDecoration: 'none' }}
          >
            Open in New Tab <ExternalLink size={13} />
          </a>
        )}
      </div>

      {CONVERSION_CONFIG.hasExternalBookingUrl ? (
        <div style={{ position: 'relative', height: '420px', width: '100%', background: '#F8FAFC' }}>
          {!loaded && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#0B5D6B' }}>
              <Loader2 size={26} className="animate-spin" />
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>Loading 15-Min Calendar...</span>
            </div>
          )}
          <iframe
            title="Book Your Free 15-Min Architecture Call"
            src={CONVERSION_CONFIG.bookingUrl}
            onLoad={() => setLoaded(true)}
            style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
          />
        </div>
      ) : (
        <NativeQuickScheduler compact />
      )}
    </div>
  );
}
