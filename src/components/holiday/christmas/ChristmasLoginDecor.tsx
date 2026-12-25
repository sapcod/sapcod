'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export default function ChristmasLoginDecor() {
  const [logoSlot, setLogoSlot] = useState<HTMLElement | null>(null);
  const [formPane, setFormPane] = useState<HTMLElement | null>(null);
  const [visualPane, setVisualPane] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const findTargets = () => {
      const logoImg = document.querySelector<HTMLElement>('.sapcod-login-page img[alt*="SapCod"]');
      setLogoSlot(logoImg?.parentElement ?? null);

      const formEl = document.querySelector<HTMLElement>('.sapcod-login-page .login-form-pane');
      setFormPane(formEl);

      const visualEl = document.querySelector<HTMLElement>('.sapcod-login-page .login-visual-pane');
      setVisualPane(visualEl);
    };

    findTargets();
    const observer = new MutationObserver(findTargets);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Santa cap on login page SapCod logo */}
      {logoSlot &&
        createPortal(
          <span className="sapcod-christmas-hat sapcod-login-logo-hat" aria-hidden="true">
            <svg viewBox="0 0 40 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M8 25C9.5 14.5 16.8 6.5 28.5 5.5C32.2 5.2 34.8 7.5 34.2 10.6C33.6 13.4 29.8 14.2 26.8 15.2C23.5 16.3 25.5 21 26.5 25H8Z"
                fill="#DC2626"
              />
              <rect x="4.5" y="23.5" width="24.5" height="6.8" rx="3.4" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.7" />
              <circle cx="33.8" cy="10.2" r="4.1" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="0.7" />
            </svg>
          </span>,
          logoSlot
        )}

      {/* Festive Fairy Lights Garland at top of Login Visual Pane */}
      {visualPane &&
        createPortal(
          <div className="sapcod-login-garland" aria-hidden="true">
            <svg viewBox="0 0 600 40" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M0 4C100 28 200 28 300 6C400 28 500 28 600 4" stroke="#0F766E" strokeWidth="2.5" />
              <circle cx="60" cy="15" r="4" fill="#EF4444" />
              <circle cx="130" cy="22" r="4" fill="#FBBF24" />
              <circle cx="205" cy="20" r="4" fill="#38BDF8" />
              <circle cx="300" cy="8" r="4.5" fill="#FBBF24" />
              <circle cx="395" cy="20" r="4" fill="#EF4444" />
              <circle cx="470" cy="22" r="4" fill="#10B981" />
              <circle cx="540" cy="15" r="4" fill="#FBBF24" />
            </svg>
          </div>,
          visualPane
        )}

      {/* Festive Christmas Celebration Card inside Login Form Pane */}
      {formPane &&
        createPortal(
          <div className="sapcod-login-holiday-banner" role="note" aria-label="Christmas Greeting">
            <div className="sapcod-login-holiday-art" aria-hidden="true">
              <svg width="48" height="32" viewBox="0 0 64 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Reindeer & Santa Cart mini icon */}
                <path d="M6 31H34C38 31 40 28 41 25" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
                <path d="M8 18H32L36 27H11L8 18Z" fill="#DC2626" />
                <rect x="12" y="12" width="8" height="6" rx="1" fill="#0B5D6B" />
                <circle cx="26" cy="13" r="3.5" fill="#FDBA74" />
                <path d="M22 10C23 6 27 5 30 7L27 10H22Z" fill="#EF4444" />
                <path d="M36 23L46 21" stroke="#FBBF24" strokeWidth="1.2" strokeDasharray="2 2" />
                <ellipse cx="52" cy="21" rx="7" ry="4" fill="#92400E" />
                <path d="M55 18L58 13" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
                <circle cx="60" cy="13" r="1.8" fill="#EF4444" />
              </svg>
            </div>
            <div className="sapcod-login-holiday-text">
              <strong>Merry Christmas from SapCod Lab</strong>
              <span>Celebrating the season · Your encrypted portal is 100% live</span>
            </div>
          </div>,
          formPane
        )}
    </>
  );
}
