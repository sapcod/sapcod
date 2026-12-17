import fs from "node:fs";
import path from "node:path";
import type { NextRequest } from "next/server";

const LIVE_FALLBACK_URL = "https://demo.sapcod.com";

function isLocalHostOrUrl(value: string | undefined | null): boolean {
  if (!value) return true;
  return /^(https?:\/\/)?(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(
    value.trim()
  );
}

function isProductionBuildRuntime(): boolean {
  if (process.env.NODE_ENV === "production") return true;
  try {
    return fs.existsSync(path.join(process.cwd(), "server.js"));
  } catch {
    return false;
  }
}

/**
 * Resolves the public base URL of the application.
 * On live domains (e.g. guided-green-chamois-01.hostingersite.com or demo.yourcompany.com),
 * checks proxy headers, Origin/Referer, and standalone runtime so localhost is never leaked.
 */
export function resolvePublicAppUrl(req?: NextRequest | Request | null): string {
  const envUrl = process.env.APP_URL?.trim().replace(/\/+$/, "");

  if (req) {
    const candidateHosts = [
      req.headers.get("x-forwarded-host")?.split(",")[0]?.trim(),
      req.headers.get("x-original-host")?.split(",")[0]?.trim(),
      req.headers.get("host")?.trim(),
    ];

    for (const host of candidateHosts) {
      if (host && !isLocalHostOrUrl(host)) {
        const proto =
          req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
        return `${proto}://${host}`;
      }
    }

    const originHeader = req.headers.get("origin") || req.headers.get("referer");
    if (originHeader) {
      try {
        const parsed = new URL(originHeader);
        if (!isLocalHostOrUrl(parsed.host)) {
          return parsed.origin;
        }
      } catch {
        // ignore invalid origin/referer
      }
    }

    if ("nextUrl" in req && req.nextUrl?.origin && !isLocalHostOrUrl(req.nextUrl.origin)) {
      return req.nextUrl.origin.replace(/\/+$/, "");
    }
  }

  if (envUrl && !isLocalHostOrUrl(envUrl)) {
    return envUrl;
  }

  if (isProductionBuildRuntime()) {
    return LIVE_FALLBACK_URL;
  }

  return envUrl || "http://localhost:3000";
}
