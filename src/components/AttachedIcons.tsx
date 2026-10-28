'use client';

import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
  badge?: boolean;
  badgeVariant?: 'mint' | 'cyan' | 'blue' | 'purple' | 'amber';
  animated?: boolean;
}

const getBadgeBg = (variant: string) => {
  switch (variant) {
    case 'mint':
      return 'var(--badge-mint, rgba(16, 185, 129, 0.12))';
    case 'cyan':
      return 'var(--badge-cyan, rgba(6, 182, 212, 0.12))';
    case 'blue':
      return 'var(--badge-blue, rgba(0, 102, 255, 0.12))';
    case 'purple':
      return 'var(--badge-purple, rgba(139, 92, 246, 0.12))';
    case 'amber':
      return 'var(--badge-amber, rgba(245, 158, 11, 0.12))';
    default:
      return 'rgba(16, 185, 129, 0.12)';
  }
};

/* 1. Trend Up Icon (Row 4, #4) */
export function TrendUpIcon({
  size = 44,
  className = '',
  badge = true,
  badgeVariant = 'mint',
  animated = false,
}: IconProps) {
  return (
    <div
      className={`attached-icon-wrap ${animated ? 'motion-float' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {badge && (
        <span
          className="attached-icon-badge"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: Math.round(size * 0.28),
            background: getBadgeBg(badgeVariant),
            transition: 'transform 0.25s ease, background 0.25s ease',
          }}
        />
      )}
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ position: 'relative', zIndex: 1 }}
      >
        {/* Bars */}
        <rect x="3" y="14" width="4" height="7" rx="1.5" />
        <rect x="10" y="9" width="4" height="12" rx="1.5" />
        <rect x="17" y="4" width="4" height="17" rx="1.5" />
        {/* Upward Arrow Path */}
        <path d="M5 8L10 3L15 6L21 2" />
        <path d="M17 2H21V6" />
      </svg>
    </div>
  );
}

/* 2. Liquidity Circular Rotation Icon (Row 8, #4) */
export function LiquidityIcon({
  size = 44,
  className = '',
  badge = true,
  badgeVariant = 'cyan',
  animated = false,
}: IconProps) {
  return (
    <div
      className={`attached-icon-wrap ${animated ? 'motion-spin-slow' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {badge && (
        <span
          className="attached-icon-badge"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: Math.round(size * 0.28),
            background: getBadgeBg(badgeVariant),
          }}
        />
      )}
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ position: 'relative', zIndex: 1 }}
      >
        {/* Curved rotation arrows */}
        <path d="M21 12A9 9 0 0 0 6 5.3L3 8" />
        <path d="M3 3V8H8" />
        <path d="M3 12A9 9 0 0 0 18 18.7L21 16" />
        <path d="M21 21V16H16" />
        {/* Center Dollar */}
        <path d="M12 7V17" />
        <path d="M14.5 9.5C14.5 8.4 13.4 7.5 12 7.5C10.6 7.5 9.5 8.4 9.5 9.5C9.5 10.6 10.6 11.2 12 11.5C13.4 11.8 14.5 12.4 14.5 13.5C14.5 14.6 13.4 15.5 12 15.5C10.6 15.5 9.5 14.6 9.5 13.5" />
      </svg>
    </div>
  );
}

/* 3. Security Faceted Shield Icon (Row 3, #2) */
export function SecurityShieldIcon({
  size = 44,
  className = '',
  badge = true,
  badgeVariant = 'blue',
  animated = false,
}: IconProps) {
  return (
    <div
      className={`attached-icon-wrap ${animated ? 'motion-pulse' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {badge && (
        <span
          className="attached-icon-badge"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: Math.round(size * 0.28),
            background: getBadgeBg(badgeVariant),
          }}
        />
      )}
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ position: 'relative', zIndex: 1 }}
      >
        <path d="M12 2L4 5V11C4 16.5 7.5 21.2 12 22C16.5 21.2 20 16.5 20 11V5L12 2Z" />
        {/* Internal shield stripes matching image */}
        <path d="M12 6L6 9V11.5C6 14.5 8.5 17.5 12 18.5" />
        <path d="M12 10L9 12V13C9 14.5 10.2 15.8 12 16.2" />
        <path d="M15 8L18 10V11" />
      </svg>
    </div>
  );
}

/* 4. Big Data AI Cloud Icon (Row 7, #3) */
export function BigDataCloudIcon({
  size = 44,
  className = '',
  badge = true,
  badgeVariant = 'mint',
  animated = false,
}: IconProps) {
  return (
    <div
      className={`attached-icon-wrap ${animated ? 'motion-float' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {badge && (
        <span
          className="attached-icon-badge"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: Math.round(size * 0.28),
            background: getBadgeBg(badgeVariant),
          }}
        />
      )}
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ position: 'relative', zIndex: 1 }}
      >
        {/* Cloud top */}
        <path d="M6.5 14C4 14 2 12 2 9.5C2 7.2 3.8 5.3 6.1 5.1C7.1 2.7 9.5 1 12.3 1C15.8 1 18.7 3.6 19 7C20.7 7.4 22 8.9 22 10.7C22 12.8 20.3 14 18.2 14H6.5Z" />
        {/* Data circuit lines */}
        <path d="M7 14V19" />
        <circle cx="7" cy="20" r="1.5" fill="currentColor" />
        <path d="M12 14V21" />
        <circle cx="12" cy="22" r="1.5" fill="currentColor" />
        <path d="M17 14V18" />
        <circle cx="17" cy="19" r="1.5" fill="currentColor" />
      </svg>
    </div>
  );
}

/* 5. Retina Scan / AI Vision Icon (Row 4, #3) */
export function RetinaScanIcon({
  size = 44,
  className = '',
  badge = true,
  badgeVariant = 'cyan',
  animated = false,
}: IconProps) {
  return (
    <div
      className={`attached-icon-wrap ${animated ? 'motion-pulse' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {badge && (
        <span
          className="attached-icon-badge"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: Math.round(size * 0.28),
            background: getBadgeBg(badgeVariant),
          }}
        />
      )}
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ position: 'relative', zIndex: 1 }}
      >
        {/* Four scanner corners */}
        <path d="M3 7V4H7" />
        <path d="M17 4H21V7" />
        <path d="M21 17V20H17" />
        <path d="M7 20H3V17" />
        {/* Eye */}
        <path d="M4 12C6.5 8 10 6 12 6C14 6 17.5 8 20 12C17.5 16 14 18 12 18C10 18 6.5 16 4 12Z" />
        <circle cx="12" cy="12" r="2.5" />
      </svg>
    </div>
  );
}

/* 6. Decentralization / Mesh Nodes Icon (Row 7, #4) */
export function DecentralizationIcon({
  size = 44,
  className = '',
  badge = true,
  badgeVariant = 'purple',
  animated = false,
}: IconProps) {
  return (
    <div
      className={`attached-icon-wrap ${animated ? 'motion-pulse' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {badge && (
        <span
          className="attached-icon-badge"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: Math.round(size * 0.28),
            background: getBadgeBg(badgeVariant),
          }}
        />
      )}
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ position: 'relative', zIndex: 1 }}
      >
        {/* Central Hub */}
        <circle cx="12" cy="12" r="2.5" />
        {/* 6 outward radiating arrows with dots */}
        <path d="M12 9.5V4M12 4L10 6M12 4L14 6" />
        <path d="M12 14.5V20M12 20L10 18M12 20L14 18" />
        <path d="M9.8 10.7L5 7.5M5 7.5L5 9.5M5 7.5L7 7" />
        <path d="M14.2 13.3L19 16.5M19 16.5L19 14.5M19 16.5L17 17" />
        <path d="M9.8 13.3L5 16.5M5 16.5L7 17M5 16.5L5 14.5" />
        <path d="M14.2 10.7L19 7.5M19 7.5L17 7M19 7.5L19 9.5" />
      </svg>
    </div>
  );
}

/* 7. Bitcoin Crypto Icon (Row 6, #2) */
export function BitcoinIcon({
  size = 44,
  className = '',
  badge = true,
  badgeVariant = 'amber',
  animated = false,
}: IconProps) {
  return (
    <div
      className={`attached-icon-wrap ${animated ? 'motion-float' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {badge && (
        <span
          className="attached-icon-badge"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: Math.round(size * 0.28),
            background: getBadgeBg(badgeVariant),
          }}
        />
      )}
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ position: 'relative', zIndex: 1 }}
      >
        <circle cx="12" cy="12" r="9.5" />
        {/* Bitcoin B */}
        <path d="M9 7H14C15.7 7 17 8.1 17 9.5C17 10.9 15.7 11.5 14.5 11.8C16 12.1 17.5 13.1 17.5 14.7C17.5 16.3 16 17.5 14 17.5H9V7Z" />
        <path d="M9 12H14.5" />
        <path d="M11 5V7" />
        <path d="M14 5V7" />
        <path d="M11 17.5V19.5" />
        <path d="M14 17.5V19.5" />
      </svg>
    </div>
  );
}

/* 8. Ethereum Icon (Row 6, #4) */
export function EthereumIcon({
  size = 44,
  className = '',
  badge = true,
  badgeVariant = 'blue',
  animated = false,
}: IconProps) {
  return (
    <div
      className={`attached-icon-wrap ${animated ? 'motion-float' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {badge && (
        <span
          className="attached-icon-badge"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: Math.round(size * 0.28),
            background: getBadgeBg(badgeVariant),
          }}
        />
      )}
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ position: 'relative', zIndex: 1 }}
      >
        {/* Top prism */}
        <polygon points="12,2 18,12 12,15 6,12" />
        <line x1="12" y1="2" x2="12" y2="15" />
        {/* Bottom prism */}
        <polygon points="12,16 18,13 12,22 6,13" />
        <line x1="12" y1="16" x2="12" y2="22" />
      </svg>
    </div>
  );
}

/* 9. Stock Exchange Swap Icon (Row 8, #5) */
export function StockExchangeIcon({
  size = 44,
  className = '',
  badge = true,
  badgeVariant = 'mint',
  animated = false,
}: IconProps) {
  return (
    <div
      className={`attached-icon-wrap ${animated ? 'motion-pulse' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {badge && (
        <span
          className="attached-icon-badge"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: Math.round(size * 0.28),
            background: getBadgeBg(badgeVariant),
          }}
        />
      )}
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ position: 'relative', zIndex: 1 }}
      >
        {/* Top Coin */}
        <circle cx="17" cy="7" r="4.5" />
        <text x="17" y="9.5" fontSize="7" fontWeight="bold" textAnchor="middle" fill="currentColor" stroke="none">$</text>
        {/* Bottom Coin */}
        <circle cx="7" cy="17" r="4.5" />
        <text x="7" y="19.5" fontSize="7" fontWeight="bold" textAnchor="middle" fill="currentColor" stroke="none">€</text>
        {/* Top arrow right */}
        <path d="M5 7H10M10 7L8 5M10 7L8 9" />
        {/* Bottom arrow left */}
        <path d="M19 17H14M14 17L16 15M14 17L16 19" />
      </svg>
    </div>
  );
}

/* 10. Digital Wallet / Portfolio Icon (Row 1, #3) */
export function WalletIcon({
  size = 44,
  className = '',
  badge = true,
  badgeVariant = 'blue',
  animated = false,
}: IconProps) {
  return (
    <div
      className={`attached-icon-wrap ${animated ? 'motion-float' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {badge && (
        <span
          className="attached-icon-badge"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: Math.round(size * 0.28),
            background: getBadgeBg(badgeVariant),
          }}
        />
      )}
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ position: 'relative', zIndex: 1 }}
      >
        <rect x="2" y="5" width="20" height="14" rx="3" />
        <path d="M16 10H22V14H16C14.9 14 14 13.1 14 12C14 10.9 14.9 10 16 10Z" />
        <circle cx="18" cy="12" r="1" fill="currentColor" />
        <path d="M6 5V4C6 2.9 6.9 2 8 2H18" />
      </svg>
    </div>
  );
}

/* 11. Growth Plant from Coin Icon (Row 9, #4) */
export function GrowthPlantIcon({
  size = 44,
  className = '',
  badge = true,
  badgeVariant = 'mint',
  animated = false,
}: IconProps) {
  return (
    <div
      className={`attached-icon-wrap ${animated ? 'motion-float' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {badge && (
        <span
          className="attached-icon-badge"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: Math.round(size * 0.28),
            background: getBadgeBg(badgeVariant),
          }}
        />
      )}
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ position: 'relative', zIndex: 1 }}
      >
        {/* Base coin */}
        <ellipse cx="12" cy="20" rx="7" ry="2.5" />
        {/* Plant Stem */}
        <path d="M12 17.5V8" />
        {/* Left Leaf */}
        <path d="M12 12C9 12 7 9 8 6C11 6 12 9 12 12Z" />
        {/* Right Leaf */}
        <path d="M12 10C15 10 17 7 16 4C13 4 12 7 12 10Z" />
      </svg>
    </div>
  );
}

/* 12. Statistics Stepped Bars Icon (Row 1, #2) */
export function StatisticsIcon({
  size = 44,
  className = '',
  badge = true,
  badgeVariant = 'cyan',
  animated = false,
}: IconProps) {
  return (
    <div
      className={`attached-icon-wrap ${animated ? 'motion-float' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {badge && (
        <span
          className="attached-icon-badge"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: Math.round(size * 0.28),
            background: getBadgeBg(badgeVariant),
          }}
        />
      )}
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ position: 'relative', zIndex: 1 }}
      >
        <path d="M3 21H21" />
        <rect x="5" y="13" width="3.5" height="8" rx="1" />
        <rect x="10.25" y="9" width="3.5" height="12" rx="1" />
        <rect x="15.5" y="4" width="3.5" height="17" rx="1" />
      </svg>
    </div>
  );
}
