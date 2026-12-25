'use client';

import React from 'react';

function PineTreeSvg({ variant = 'pair' }: { variant?: 'pair' | 'single' }) {
  return (
    <svg
      viewBox={variant === 'pair' ? '0 0 150 140' : '0 0 110 130'}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Snowy ground mound */}
      <ellipse
        cx={variant === 'pair' ? 75 : 55}
        cy={variant === 'pair' ? 136 : 126}
        rx={variant === 'pair' ? 70 : 48}
        ry="10"
        className="sapcod-tree-snow-base"
      />

      {/* Tall Pine Tree */}
      <g transform="translate(12, 8)">
        <rect x="37" y="102" width="12" height="22" rx="2" fill="#78350F" />
        <polygon points="43,12 10,62 76,62" fill="#0F5132" />
        <polygon points="43,30 6,84 80,84" fill="#146C43" />
        <polygon points="43,52 2,108 84,108" fill="#198754" />
        {/* Garland */}
        <path
          d="M24 54C35 61 52 61 63 54M17 77C33 85 54 85 70 77M12 100C30 108 56 108 74 100"
          stroke="#FDE68A"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="3 4"
        />
        {/* Red & Gold Ornaments */}
        <circle cx="33" cy="48" r="3.4" fill="#EF4444" />
        <circle cx="52" cy="56" r="3.2" fill="#FBBF24" />
        <circle cx="27" cy="74" r="3.6" fill="#FBBF24" />
        <circle cx="57" cy="76" r="3.4" fill="#EF4444" />
        <circle cx="38" cy="94" r="3.8" fill="#EF4444" />
        <circle cx="63" cy="98" r="3.4" fill="#38BDF8" />
        {/* Gold Top Star */}
        <path
          d="M43 0L45.8 6.2L52.5 7L47.5 11.6L48.9 18.2L43 14.9L37.1 18.2L38.5 11.6L33.5 7L40.2 6.2L43 0Z"
          fill="#FBBF24"
        />
      </g>

      {/* Companion Smaller Pine Tree */}
      {variant === 'pair' && (
        <g transform="translate(86, 46)">
          <rect x="24" y="68" width="8" height="16" rx="2" fill="#78350F" />
          <polygon points="28,8 6,42 50,42" fill="#0B5D6B" />
          <polygon points="28,22 3,58 53,58" fill="#0F766E" />
          <polygon points="28,38 0,74 56,74" fill="#14B8A6" />
          <circle cx="22" cy="36" r="2.8" fill="#EF4444" />
          <circle cx="35" cy="48" r="2.8" fill="#FBBF24" />
          <circle cx="19" cy="62" r="2.8" fill="#FBBF24" />
          <circle cx="38" cy="65" r="2.8" fill="#EF4444" />
          <path
            d="M28 0L30 4.2L34.5 4.8L31.2 7.8L32.1 12.2L28 10L23.9 12.2L24.8 7.8L21.5 4.8L26 4.2L28 0Z"
            fill="#FDE68A"
          />
        </g>
      )}
    </svg>
  );
}

export default function ChristmasFixedTrees() {
  return (
    <>
      <div className="sapcod-fixed-tree sapcod-fixed-tree-left" aria-hidden="true">
        <PineTreeSvg variant="pair" />
      </div>
      <div className="sapcod-fixed-tree sapcod-fixed-tree-right" aria-hidden="true">
        <PineTreeSvg variant="pair" />
      </div>
    </>
  );
}
