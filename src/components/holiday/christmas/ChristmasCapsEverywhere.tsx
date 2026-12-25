'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

function MiniSantaHat({ className = '' }: { className?: string }) {
  return (
    <span className={`sapcod-christmas-mini-hat ${className}`} aria-hidden="true">
      <svg viewBox="0 0 40 36" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M8 25C9.5 14.5 16.8 6.5 28.5 5.5C32.2 5.2 34.8 7.5 34.2 10.6C33.6 13.4 29.8 14.2 26.8 15.2C23.5 16.3 25.5 21 26.5 25H8Z"
          fill="#DC2626"
        />
        <rect x="4.5" y="23.5" width="24.5" height="6.8" rx="3.4" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.7" />
        <circle cx="33.8" cy="10.2" r="4.1" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="0.7" />
      </svg>
    </span>
  );
}

export default function ChristmasCapsEverywhere() {
  const [slots, setSlots] = useState<HTMLElement[]>([]);

  useEffect(() => {
    const collectSlots = () => {
      const found: HTMLElement[] = [];

      const heroTerminal = document.querySelector<HTMLElement>('.hero-tech-terminal');
      if (heroTerminal) found.push(heroTerminal);

      const footerLogo = document.querySelector<HTMLElement>('.sapcod-footer-v2 .sapcod-logo-v2 .logo-text-v2');
      if (footerLogo) found.push(footerLogo);

      const serviceCards = Array.from(document.querySelectorAll<HTMLElement>('.service-card-v2')).slice(0, 3);
      found.push(...serviceCards);

      setSlots(found);
    };

    collectSlots();
    const observer = new MutationObserver(collectSlots);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, []);

  return (
    <>
      {slots.map((el, idx) =>
        createPortal(
          <MiniSantaHat
            key={idx}
            className={
              el.classList.contains('logo-text-v2')
                ? 'sapcod-mini-hat-logo'
                : 'sapcod-mini-hat-card'
            }
          />,
          el
        )
      )}
    </>
  );
}
