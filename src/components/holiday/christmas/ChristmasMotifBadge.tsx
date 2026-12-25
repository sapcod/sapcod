'use client';

import React, { useState } from 'react';

export default function ChristmasMotifBadge() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <aside className="sapcod-christmas-badge" aria-label="Seasonal greeting">
      <span className="sapcod-christmas-badge-icon" aria-hidden="true">
        {/* Minimalist line-art reindeer antlers + Santa hat/beard mark */}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Reindeer antlers */}
          <path
            d="M7 8C5.2 6.5 4.5 4.5 5 2.5M7 8L5.5 5.2M7 8L9 5.5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M17 8C18.8 6.5 19.5 4.5 19 2.5M17 8L18.5 5.2M17 8L15 5.5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Minimalist Santa silhouette & flowing beard */}
          <circle cx="12" cy="11.5" r="3.5" stroke="currentColor" strokeWidth="1.7" />
          <path
            d="M7.5 15.5C8.5 18.8 10.2 20.5 12 21C13.8 20.5 15.5 18.8 16.5 15.5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span>Season&apos;s Greetings · SapCod Lab</span>
      <button
        type="button"
        className="sapcod-christmas-badge-close"
        aria-label="Dismiss seasonal greeting"
        onClick={() => setDismissed(true)}
      >
        ×
      </button>
    </aside>
  );
}
