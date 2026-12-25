'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import './christmas.css';
import {
  HOLIDAY_TOGGLE_EVENT,
  isChristmasHolidayEnabled,
  setChristmasAdminOverride,
  type HolidayOverrideMode,
} from './holidayConfig';
import ChristmasSnowCanvas from './ChristmasSnowCanvas';
import ChristmasLogoHat from './ChristmasLogoHat';
import ChristmasFixedTrees from './ChristmasFixedTrees';
import ChristmasSantaSleigh from './ChristmasSantaSleigh';
import ChristmasCapsEverywhere from './ChristmasCapsEverywhere';
import ChristmasFooterTrees from './ChristmasFooterTrees';
import ChristmasMotifBadge from './ChristmasMotifBadge';
import ChristmasLoginDecor from './ChristmasLoginDecor';

declare global {
  interface Window {
    __sapcodHolidayToggle?: (mode: HolidayOverrideMode) => void;
  }
}

export default function HolidayChristmasLayer() {
  const pathname = usePathname();
  const [enabled, setEnabled] = useState<boolean>(false);

  useEffect(() => {
    const sync = () => {
      setEnabled(isChristmasHolidayEnabled());
    };

    sync();
    window.__sapcodHolidayToggle = setChristmasAdminOverride;

    window.addEventListener(HOLIDAY_TOGGLE_EVENT, sync);
    window.addEventListener('storage', sync);

    return () => {
      window.removeEventListener(HOLIDAY_TOGGLE_EVENT, sync);
      window.removeEventListener('storage', sync);
      delete window.__sapcodHolidayToggle;
    };
  }, []);

  if (!enabled) {
    return null;
  }

  const isLoginRoute = pathname?.includes('/login');

  // Keep internal portals (except login), admin consoles, and embeds completely untouched
  if (
    !isLoginRoute &&
    (pathname?.startsWith('/portal') ||
      pathname?.startsWith('/admin') ||
      pathname?.startsWith('/embed'))
  ) {
    return null;
  }

  return (
    <div data-holiday-layer="christmas">
      <ChristmasSnowCanvas />
      <ChristmasFixedTrees />
      <ChristmasSantaSleigh />
      <ChristmasLogoHat />
      <ChristmasCapsEverywhere />
      <ChristmasFooterTrees />
      <ChristmasMotifBadge />
      {isLoginRoute && <ChristmasLoginDecor />}
    </div>
  );
}
