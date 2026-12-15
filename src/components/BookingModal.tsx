'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Calendar, ExternalLink, Loader2, MessageCircle, X } from 'lucide-react';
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
    if (isOpen) {
      setIframeLoaded(false);
    }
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
          maxWidth: '820px',
          background: 'var(--portal-surface, #FFFFFF)',
          color: 'var(--text-main, #0F172A)',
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
            <span
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                background: 'rgba(69, 196, 214, 0.2)',
                color: '#45C4D6',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Calendar size={17} />
            </span>
            <div>
              <div style={{ fontSize: '0.96rem', fontWeight: 800 }}>
                Book Your Free 15-Minute Architecture Call
              </div>
              <div style={{ fontSize: '0.74rem', color: '#CBD5E1' }}>
                Pick an instant slot • Zero obligation • NDA available
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(255,255,255,0.1)',
              color: '#FFFFFF',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Responsive Calendar Iframe + Loading Skeleton */}
        <div style={{ position: 'relative', height: '500px', width: '100%', background: '#F8FAFC' }}>
          {!iframeLoaded && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                color: '#0B5D6B',
                background: '#F4FAFB',
              }}
            >
              <Loader2 size={28} className="animate-spin" />
              <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>Loading Live Calendar Slots...</div>
            </div>
          )}
          <iframe
            title="SapCod 15-Minute Strategy Call Calendar"
            src={CONVERSION_CONFIG.bookingUrl}
            onLoad={() => setIframeLoaded(true)}
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              display: 'block',
            }}
          />
        </div>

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
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                color: '#059669',
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              <MessageCircle size={15} /> Chat on WhatsApp →
            </a>
          </div>
          <a
            href={CONVERSION_CONFIG.bookingNewTabUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 13px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              color: '#0B5D6B',
              fontSize: '0.78rem',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Open Calendar in New Tab <ExternalLink size={13} />
          </a>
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
        <a
          href={CONVERSION_CONFIG.bookingNewTabUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 12px',
            borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.28)',
            color: '#FFFFFF',
            fontSize: '0.76rem',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          Open in New Tab <ExternalLink size={13} />
        </a>
      </div>

      <div style={{ position: 'relative', height: '420px', width: '100%', background: '#F8FAFC' }}>
        {!loaded && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              color: '#0B5D6B',
            }}
          >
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
    </div>
  );
}
