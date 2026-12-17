import crypto from "node:crypto";
import { prisma } from "../db";
import { getEffectiveIntegrationConfigs } from "./runtime-config";
import { maskEmailValue, maskPhoneValue } from "../pii-mask";

export const PIXEL_EVENT_LOG_KEY = "pixel_event_logs_v1";

export type ConversionEventName = "Lead" | "InitiateCheckout" | "Purchase" | "ViewContent";

export interface PixelEventLogEntry {
  id: string;
  eventId: string;
  eventName: ConversionEventName;
  adPlatform: string;
  valueInr: number;
  contentName: string;
  maskedContact: string;
  metaCapiStatus: "SENT" | "SANDBOX" | "SKIPPED" | "FAILED";
  googleMpStatus: "SENT" | "SANDBOX" | "SKIPPED" | "FAILED";
  detailNote: string;
  ts: string;
}

export function sha256Normalized(value?: string | null): string | undefined {
  if (!value) return undefined;
  const clean = value.trim().toLowerCase();
  if (!clean) return undefined;
  return crypto.createHash("sha256").update(clean).digest("hex");
}

function normalizePhoneForPixel(mobile?: string | null): string | undefined {
  if (!mobile) return undefined;
  const digits = mobile.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return digits.length >= 10 ? digits : undefined;
}

export async function getRecentPixelLogs(): Promise<PixelEventLogEntry[]> {
  try {
    const row = await prisma.systemSetting.findUnique({
      where: { key: PIXEL_EVENT_LOG_KEY },
    });
    if (!row) return [];
    const parsed = JSON.parse(row.valueJson);
    return Array.isArray(parsed) ? (parsed as PixelEventLogEntry[]) : [];
  } catch {
    return [];
  }
}

async function appendPixelLog(entry: PixelEventLogEntry): Promise<void> {
  try {
    const prev = await getRecentPixelLogs();
    const next = [entry, ...prev].slice(0, 60);
    await prisma.systemSetting.upsert({
      where: { key: PIXEL_EVENT_LOG_KEY },
      update: { valueJson: JSON.stringify(next) },
      create: {
        key: PIXEL_EVENT_LOG_KEY,
        category: "ADS_PIXEL",
        description: "Recent Google & Meta Pixel/CAPI server conversion events",
        valueJson: JSON.stringify(next),
      },
    });
  } catch {
    // Telemetry logging never blocks primary flows
  }
}

/**
 * Dispatches deduplicated Server-Side Conversions to Meta CAPI v21.0 and Google GA4 Measurement Protocol
 * (with SHA-256 PII hashing) and logs sanitized telemetry for /admin/ads.
 */
export async function trackServerConversionEvent(params: {
  eventName: ConversionEventName;
  eventId?: string;
  email?: string | null;
  mobile?: string | null;
  fullName?: string | null;
  valueInr?: number;
  contentName?: string;
  adPlatform?: string;
  fbclid?: string | null;
  gclid?: string | null;
  sourceUrl?: string | null;
  clientIp?: string | null;
  userAgent?: string | null;
}): Promise<{
  eventId: string;
  metaCapiStatus: PixelEventLogEntry["metaCapiStatus"];
  googleMpStatus: PixelEventLogEntry["googleMpStatus"];
}> {
  const cfg = await getEffectiveIntegrationConfigs();
  const eventId =
    params.eventId || `evt_${params.eventName.toLowerCase()}_${crypto.randomBytes(6).toString("hex")}`;
  const valueInr = Math.max(0, Math.round(Number(params.valueInr || 0)));
  const contentName = params.contentName || "Your Company Research Advisory";

  const emHash = sha256Normalized(params.email);
  const phHash = sha256Normalized(normalizePhoneForPixel(params.mobile));
  const firstName = params.fullName?.trim().split(/\s+/)[0];
  const fnHash = sha256Normalized(firstName);

  // 1. Meta Conversions API (CAPI v21.0)
  let metaCapiStatus: PixelEventLogEntry["metaCapiStatus"] = "SKIPPED";
  const mCfg = cfg.meta_ads;
  if (mCfg.provider === "meta_ads" && mCfg.pixelId && mCfg.accessToken) {
    try {
      const eventTime = Math.floor(Date.now() / 1000);
      const capiPayload: Record<string, unknown> = {
        data: [
          {
            event_name: params.eventName,
            event_time: eventTime,
            event_id: eventId,
            action_source: "website",
            ...(params.sourceUrl ? { event_source_url: params.sourceUrl } : {}),
            user_data: {
              ...(emHash ? { em: [emHash] } : {}),
              ...(phHash ? { ph: [phHash] } : {}),
              ...(fnHash ? { fn: [fnHash] } : {}),
              ...(params.fbclid ? { fbc: `fb.1.${eventTime}.${params.fbclid}` } : {}),
              ...(params.clientIp ? { client_ip_address: params.clientIp } : {}),
              ...(params.userAgent ? { client_user_agent: params.userAgent } : {}),
            },
            custom_data: {
              currency: "INR",
              value: valueInr,
              content_name: contentName,
            },
          },
        ],
        ...(mCfg.testEventCode ? { test_event_code: mCfg.testEventCode } : {}),
      };

      const res = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(mCfg.pixelId)}/events?access_token=${encodeURIComponent(mCfg.accessToken)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(capiPayload),
        }
      );
      metaCapiStatus = res.ok ? "SENT" : "FAILED";
    } catch {
      metaCapiStatus = "FAILED";
    }
  } else if (mCfg.provider === "sandbox") {
    metaCapiStatus = "SANDBOX";
  }

  // 2. Google GA4 Measurement Protocol
  let googleMpStatus: PixelEventLogEntry["googleMpStatus"] = "SKIPPED";
  const gCfg = cfg.google_ads;
  if (gCfg.provider !== "none" && gCfg.ga4MeasurementId && gCfg.ga4ApiSecret) {
    try {
      const ga4Event =
        params.eventName === "Lead"
          ? "generate_lead"
          : params.eventName === "InitiateCheckout"
            ? "begin_checkout"
            : params.eventName === "Purchase"
              ? "purchase"
              : "view_item";

      const res = await fetch(
        `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(gCfg.ga4MeasurementId)}&api_secret=${encodeURIComponent(gCfg.ga4ApiSecret)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            client_id: params.gclid || eventId,
            events: [
              {
                name: ga4Event,
                params: {
                  currency: "INR",
                  value: valueInr,
                  transaction_id: eventId,
                  items: [{ item_name: contentName }],
                },
              },
            ],
          }),
        }
      );
      googleMpStatus = res.ok ? "SENT" : "FAILED";
    } catch {
      googleMpStatus = "FAILED";
    }
  } else if (gCfg.provider === "sandbox") {
    googleMpStatus = "SANDBOX";
  }

  const maskedContact = [
    params.mobile ? maskPhoneValue(params.mobile) : "",
    params.email ? maskEmailValue(params.email) : "",
  ]
    .filter(Boolean)
    .join(" · ") || "System Test";

  await appendPixelLog({
    id: `px_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
    eventId,
    eventName: params.eventName,
    adPlatform: params.adPlatform || "ORGANIC_DIRECT",
    valueInr,
    contentName: contentName.slice(0, 80),
    maskedContact,
    metaCapiStatus,
    googleMpStatus,
    detailNote:
      metaCapiStatus === "SENT" || googleMpStatus === "SENT"
        ? "Live server-side conversion dispatched"
        : "Recorded in Sandbox telemetry (add Pixel/CAPI keys for live send)",
    ts: new Date().toISOString(),
  });

  return { eventId, metaCapiStatus, googleMpStatus };
}
