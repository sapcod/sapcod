import type { NextRequest } from "next/server";

const SENSITIVE_KEY_PATTERN =
  /^(authorization|client_secret|clientsecret|secret|password|aeskey|apikey|token|webhooksecret|file_data|filedata|aadhaar|uid)$/i;
const PAN_VALUE_PATTERN = /\b([A-Z]{5}[0-9]{4}[A-Z])\b/g;

export function maskPanValue(pan: string): string {
  const clean = pan.trim().toUpperCase();
  if (clean.length !== 10) return "******";
  return `${clean.slice(0, 2)}*****${clean.slice(7)}`;
}

export function maskPhoneValue(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 6) return "******";
  return `${digits.slice(0, 2)}****${digits.slice(-4)}`;
}

export function maskEmailValue(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***@***";
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

export function redactInlinePii(text: string): string {
  if (!text) return text;
  return text.replace(PAN_VALUE_PATTERN, (m) => maskPanValue(m));
}

/**
 * Recursively masks credentials, base64 PDFs, PANs, and PII before logging to stdout or audit JSON.
 */
export function maskSensitivePayload(input: unknown, depth = 0): unknown {
  if (depth > 6 || input === null || input === undefined) return input;
  if (typeof input === "string") {
    if (input.length > 800 && /^[A-Za-z0-9+/=]+$/.test(input.slice(0, 100))) {
      return `[REDACTED_BASE64_${input.length}_CHARS]`;
    }
    return redactInlinePii(input);
  }
  if (typeof input !== "object") return input;
  if (Array.isArray(input)) {
    return input.map((item) => maskSensitivePayload(item, depth + 1));
  }

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      out[k] = typeof v === "string" && v ? "[REDACTED]" : null;
    } else if (/^pan(_?number)?$/i.test(k) && typeof v === "string") {
      out[k] = maskPanValue(v);
    } else if (/^(mobile|phone|signerMobile)$/i.test(k) && typeof v === "string") {
      out[k] = maskPhoneValue(v);
    } else if (/^(email|signerEmail|identifier)$/i.test(k) && typeof v === "string" && v.includes("@")) {
      out[k] = maskEmailValue(v);
    } else {
      out[k] = maskSensitivePayload(v, depth + 1);
    }
  }
  return out;
}

export function extractClientIp(req?: Pick<NextRequest, "headers"> | null): string | null {
  if (!req) return null;
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  return realIp ? realIp.slice(0, 64) : null;
}

export function computeFiveYearRetentionDate(from: Date = new Date()): Date {
  const dt = new Date(from.getTime());
  dt.setUTCFullYear(dt.getUTCFullYear() + 5);
  return dt;
}

export function logDigioAudit(
  level: "info" | "warn" | "error",
  event: string,
  meta?: Record<string, unknown>
): void {
  const safeMeta = meta ? maskSensitivePayload(meta) : {};
  const entry = JSON.stringify({
    ts: new Date().toISOString(),
    scope: "DIGIO_SEBI_ONBOARDING",
    event,
    ...(typeof safeMeta === "object" && safeMeta !== null ? safeMeta : { data: safeMeta }),
  });
  if (level === "error") console.error(entry);
  else if (level === "warn") console.warn(entry);
  else console.log(entry);
}
