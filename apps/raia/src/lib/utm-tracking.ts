export interface TrackedUtmPayload {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  gclid?: string;
  fbclid?: string;
  adCampaignId?: string;
  value1?: string;
  value2?: string;
  value3?: string;
  value4?: string;
  value5?: string;
  sourcePage?: string;
  landingUrl?: string;
}

const STORAGE_KEY = "yc_tracked_utm_v1";

function cleanParam(val: string | null | undefined, maxLen = 180): string | undefined {
  if (!val) return undefined;
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed || undefined;
}

/**
 * Extracts standard UTMs plus landing page custom tracking tokens (`value1`..`value5`)
 * from a URLSearchParams object.
 */
export function extractUtmFromSearchParams(
  sp: URLSearchParams,
  pathname?: string
): TrackedUtmPayload {
  return {
    utmSource: cleanParam(sp.get("utm_source"), 100),
    utmMedium: cleanParam(sp.get("utm_medium"), 100),
    utmCampaign: cleanParam(sp.get("utm_campaign"), 150),
    utmContent: cleanParam(sp.get("utm_content"), 150),
    gclid: cleanParam(sp.get("gclid"), 150),
    fbclid: cleanParam(sp.get("fbclid"), 150),
    adCampaignId: cleanParam(sp.get("ad_campaign_id"), 80),
    value1: cleanParam(sp.get("value1") || sp.get("creative"), 180),
    value2: cleanParam(sp.get("value2") || sp.get("keyword"), 180),
    value3: cleanParam(sp.get("value3") || sp.get("placement"), 180),
    value4: cleanParam(sp.get("value4") || sp.get("device"), 180),
    value5: cleanParam(sp.get("value5"), 180),
    sourcePage: cleanParam(sp.get("source_page") || pathname, 300),
    landingUrl: cleanParam(pathname, 300),
  };
}

/**
 * Persists URL query UTMs (`value1`..`value5` + `utm_*`) in sessionStorage across navigation
 * and returns the merged attribution object on form submission.
 */
export function captureAndReadClientUtms(): TrackedUtmPayload {
  if (typeof window === "undefined") return {};
  const sp = new URLSearchParams(window.location.search);
  const current = extractUtmFromSearchParams(sp, window.location.pathname);

  let stored: TrackedUtmPayload = {};
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) stored = JSON.parse(raw) as TrackedUtmPayload;
  } catch {
    stored = {};
  }

  const merged: TrackedUtmPayload = {
    utmSource: current.utmSource ?? stored.utmSource,
    utmMedium: current.utmMedium ?? stored.utmMedium,
    utmCampaign: current.utmCampaign ?? stored.utmCampaign,
    utmContent: current.utmContent ?? stored.utmContent,
    gclid: current.gclid ?? stored.gclid,
    fbclid: current.fbclid ?? stored.fbclid,
    adCampaignId: current.adCampaignId ?? stored.adCampaignId,
    value1: current.value1 ?? stored.value1,
    value2: current.value2 ?? stored.value2,
    value3: current.value3 ?? stored.value3,
    value4: current.value4 ?? stored.value4,
    value5: current.value5 ?? stored.value5,
    sourcePage: stored.sourcePage ?? current.sourcePage ?? window.location.pathname,
    landingUrl: current.landingUrl ?? stored.landingUrl ?? window.location.pathname,
  };

  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage limits
  }
  return merged;
}
