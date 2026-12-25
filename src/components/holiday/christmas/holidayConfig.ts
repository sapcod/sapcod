export const HOLIDAY_THEME_KEY = 'christmas' as const;
export const HOLIDAY_ADMIN_OVERRIDE_KEY = 'sapcod_holiday_christmas_override';
export const HOLIDAY_TOGGLE_EVENT = 'sapcod:holiday-toggle';

export const STANDARD_OG_IMAGE_URL = 'https://sapcod.com/assets/og-sapcod.png';
export const CHRISTMAS_OG_IMAGE_URL = 'https://sapcod.com/images/holiday/og-sapcod-christmas.png';

export type HolidayOverrideMode = 'on' | 'off' | 'auto';

function isExpired(untilRaw: string | undefined): boolean {
  if (!untilRaw || !untilRaw.trim()) return false;
  const parsed = Date.parse(untilRaw.trim());
  if (Number.isNaN(parsed)) return false;
  return Date.now() > parsed;
}

export function getChristmasAdminOverride(): HolidayOverrideMode | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(HOLIDAY_ADMIN_OVERRIDE_KEY);
    if (stored === 'on' || stored === 'off') return stored;
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return null;
}

/**
 * Admin toggle helper: immediately enables, disables, or resets to env-driven ('auto') mode.
 * Dispatches a window event so <HolidayChristmasLayer /> adds/removes 100% of DOM nodes immediately.
 */
export function setChristmasAdminOverride(mode: HolidayOverrideMode): void {
  if (typeof window === 'undefined') return;
  try {
    if (mode === 'auto') {
      window.localStorage.removeItem(HOLIDAY_ADMIN_OVERRIDE_KEY);
      document.cookie = `${HOLIDAY_ADMIN_OVERRIDE_KEY}=; path=/; max-age=0; SameSite=Lax`;
    } else {
      window.localStorage.setItem(HOLIDAY_ADMIN_OVERRIDE_KEY, mode);
      document.cookie = `${HOLIDAY_ADMIN_OVERRIDE_KEY}=${mode}; path=/; max-age=864000; SameSite=Lax`;
    }
    window.dispatchEvent(new CustomEvent(HOLIDAY_TOGGLE_EVENT, { detail: { mode } }));
  } catch {
    // Ignore storage/cookie errors
  }
}

/**
 * Server + Client kill-switch & expiry guard.
 * Returns true only when HOLIDAY_THEME=christmas (or NEXT_PUBLIC_HOLIDAY_THEME=christmas),
 * the optional HOLIDAY_THEME_UNTIL timestamp has not passed, and no admin 'off' override is set.
 */
export function isChristmasHolidayEnabled(): boolean {
  const adminOverride = getChristmasAdminOverride();
  if (adminOverride === 'off') return false;
  if (adminOverride === 'on') return true;

  const envTheme =
    (typeof process !== 'undefined' ? process.env.HOLIDAY_THEME : undefined) ??
    (typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_HOLIDAY_THEME : undefined);

  if (envTheme?.trim().toLowerCase() !== HOLIDAY_THEME_KEY) {
    return false;
  }

  const until =
    (typeof process !== 'undefined' ? process.env.HOLIDAY_THEME_UNTIL : undefined) ??
    (typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_HOLIDAY_THEME_UNTIL : undefined);

  if (isExpired(until)) {
    return false;
  }

  return true;
}

/**
 * Returns the holiday OG image URL only when HOLIDAY_THEME=christmas is active;
 * otherwise returns the standard OG image URL.
 */
export function getHolidayOgImageUrl(standardUrl: string = STANDARD_OG_IMAGE_URL): string {
  return isChristmasHolidayEnabled() ? CHRISTMAS_OG_IMAGE_URL : standardUrl;
}
