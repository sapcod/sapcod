import type { NextRequest } from "next/server";
import { resolvePublicAppUrl } from "@/lib/app-url";
import { decryptSensitive } from "@/lib/crypto";

export interface ActiveOnboardingLinkInfo {
  path: string;
  url: string;
  expiresAt: string;
  createdAt: string | null;
  resendCount: number;
}

/**
 * Safely reconstructs the client onboarding & KYC portal link for an active non-revoked token.
 */
export function buildActiveOnboardingLink(
  token:
    | {
        encryptedToken?: string | null;
        expiresAt: Date | string;
        revokedAt?: Date | string | null;
        createdAt?: Date | string | null;
        resendCount?: number | null;
      }
    | null
    | undefined,
  req?: NextRequest | Request | null
): ActiveOnboardingLinkInfo | null {
  if (!token || !token.encryptedToken || token.revokedAt) return null;
  const expiresDate = new Date(token.expiresAt);
  if (Number.isNaN(expiresDate.getTime()) || expiresDate.getTime() <= Date.now()) {
    return null;
  }

  try {
    const rawToken = decryptSensitive(token.encryptedToken);
    if (!rawToken) return null;
    const path = `/client-onboarding/${rawToken}`;
    const appUrl = resolvePublicAppUrl(req);
    return {
      path,
      url: `${appUrl}${path}`,
      expiresAt: expiresDate.toISOString(),
      createdAt: token.createdAt ? new Date(token.createdAt).toISOString() : null,
      resendCount: token.resendCount ?? 0,
    };
  } catch {
    return null;
  }
}
