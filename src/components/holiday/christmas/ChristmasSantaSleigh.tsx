'use client';

import React from 'react';

export default function ChristmasSantaSleigh() {
  return (
    <div className="sapcod-santa-sleigh-track" aria-hidden="true">
      <div className="sapcod-santa-sleigh-runner">
        <svg width="210" height="58" viewBox="0 0 210 58" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Sparkling magic trail */}
          <circle cx="8" cy="40" r="2" fill="#FBBF24" opacity="0.7" />
          <circle cx="20" cy="44" r="1.5" fill="#FDE68A" opacity="0.6" />
          <circle cx="30" cy="37" r="2" fill="#45C4D6" opacity="0.6" />

          {/* Sleigh / Gift Cart */}
          <g transform="translate(32, 12)">
            {/* Runners */}
            <path d="M4 38H52C57 38 61 34 62 30" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M14 38V33M40 38V33" stroke="#F59E0B" strokeWidth="2" />
            {/* Sleigh Body */}
            <path d="M8 20H48L54 32H12L8 20Z" fill="#B91C1C" />
            <path d="M8 20H50" stroke="#FDE68A" strokeWidth="2.2" strokeLinecap="round" />
            {/* Gift Boxes in Cart */}
            <rect x="13" y="12" width="11" height="9" rx="1.5" fill="#0B5D6B" />
            <path d="M18.5 12V21M13 16.5H24" stroke="#FDE68A" strokeWidth="1.4" />
            <rect x="24" y="14" width="9" height="7" rx="1.5" fill="#10B981" />
            {/* Santa sitting in sleigh */}
            <circle cx="39" cy="14" r="4.5" fill="#FDBA74" />
            <path d="M35 16C37 19 41 19 43 16" fill="#FFFFFF" />
            <path d="M34 11C35 6 40 4 44 7L41 11H34Z" fill="#EF4444" />
            <circle cx="44.5" cy="7" r="1.8" fill="#FFFFFF" />
            <rect x="33.5" y="10.2" width="9.5" height="2.4" rx="1.2" fill="#FFFFFF" />
          </g>

          {/* Reins */}
          <path d="M86 30L138 28" stroke="#FDE68A" strokeWidth="1.2" strokeDasharray="3 2" />

          {/* Lead Reindeer */}
          <g transform="translate(132, 10)">
            {/* Antlers */}
            <path d="M26 10L24 3M26 10L29 4M28 7L32 5" stroke="#D97706" strokeWidth="1.6" strokeLinecap="round" />
            {/* Body & Legs */}
            <ellipse cx="18" cy="22" rx="11" ry="6" fill="#92400E" />
            <path d="M10 26L5 36M14 27L12 36M22 27L25 36M26 25L32 33" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
            {/* Neck & Head */}
            <path d="M24 19L29 12" stroke="#92400E" strokeWidth="4.5" strokeLinecap="round" />
            <ellipse cx="31" cy="12" rx="5.5" ry="3.8" fill="#92400E" />
            {/* Red Nose */}
            <circle cx="36.5" cy="12" r="2" fill="#EF4444" />
          </g>
        </svg>
      </div>
    </div>
  );
}
