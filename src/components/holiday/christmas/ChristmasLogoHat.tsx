'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export default function ChristmasLogoHat() {
  const [logoSlot, setLogoSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const findSlot = () => {
      const el = document.querySelector<HTMLElement>('.sapcod-header-v2 .sapcod-logo-v2 .logo-text-v2');
      setLogoSlot((prev) => (prev === el ? prev : el));
    };

    findSlot();

    const observer = new MutationObserver(findSlot);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, []);

  if (!logoSlot) return null;

  return createPortal(
    <span className="sapcod-christmas-hat" aria-hidden="true">
      <svg viewBox="0 0 40 36" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Main crimson hat body */}
        <path
          d="M8 25C9.5 14.5 16.8 6.5 28.5 5.5C32.2 5.2 34.8 7.5 34.2 10.6C33.6 13.4 29.8 14.2 26.8 15.2C23.5 16.3 25.5 21 26.5 25H8Z"
          fill="url(#sapcodSantaHatGrad)"
        />
        {/* Subtle fold shadow */}
        <path
          d="M19 10.5C22.5 9.2 26.8 8.8 30.2 9.8C27.5 11.4 23.6 12.2 19 10.5Z"
          fill="#991B1B"
          opacity="0.35"
        />
        {/* Fluffy white fur brim */}
        <rect x="4.5" y="23.5" width="24.5" height="6.8" rx="3.4" fill="#F8FAFC" />
        <rect
          x="4.5"
          y="23.5"
          width="24.5"
          height="6.8"
          rx="3.4"
          stroke="#CBD5E1"
          strokeWidth="0.7"
        />
        {/* Soft pom-pom */}
        <circle cx="33.8" cy="10.2" r="4.1" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="0.7" />
        <circle cx="33.2" cy="9.4" r="1.4" fill="#FDE68A" opacity="0.55" />
        <defs>
          <linearGradient id="sapcodSantaHatGrad" x1="8" y1="6" x2="31" y2="25" gradientUnits="userSpaceOnUse">
            <stop stopColor="#EF4444" />
            <stop offset="1" stopColor="#B91C1C" />
          </linearGradient>
        </defs>
      </svg>
    </span>,
    logoSlot
  );
}
