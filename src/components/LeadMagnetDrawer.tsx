'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { getLeadMagnetForPath } from '@/config/conversion';
import LeadMagnetCard from '@/components/LeadMagnetCard';

export default function LeadMagnetDrawer() {
  const pathname = usePathname();
  const config = getLeadMagnetForPath(pathname);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!config) return;

    const triggerDrawer = () => {
      try {
        if (
          sessionStorage.getItem('sapcod_lead_magnet_drawer_shown') === 'true' ||
          sessionStorage.getItem('sapcod_lead_magnet_submitted') === 'true' ||
          sessionStorage.getItem('sapcod_booking_opened') === 'true'
        ) {
          return;
        }
        sessionStorage.setItem('sapcod_lead_magnet_drawer_shown', 'true');
        setOpen(true);
      } catch {
        // ignore
      }
    };

    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0 && scrollTop / docHeight >= 0.6) {
        triggerDrawer();
      }
    };

    const onMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 0) {
        triggerDrawer();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [config]);

  if (!open || !config) return null;

  return (
    <div
      role="dialog"
      aria-label={config.headline}
      style={{
        position: 'fixed',
        bottom: '18px',
        left: '18px',
        zIndex: 940,
        width: 'min(420px, calc(100vw - 36px))',
        animation: 'promoPopIn 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <div style={{ position: 'relative' }}>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close lead magnet popup"
          style={{
            position: 'absolute',
            top: '10px',
            right: '10px',
            zIndex: 5,
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            border: '1px solid #CBD5E1',
            background: '#FFFFFF',
            color: '#0F172A',
            cursor: 'pointer',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <X size={14} />
        </button>
        <LeadMagnetCard config={config} compact />
      </div>
    </div>
  );
}
