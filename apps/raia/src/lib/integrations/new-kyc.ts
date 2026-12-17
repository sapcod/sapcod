import crypto from "node:crypto";
import { getEffectiveIntegrationConfigs } from "./runtime-config";
import { createDigioService, defaultDigioService } from "./digio-service";

export const NEW_KYC_STEPS = [
  "PAN_VERIFICATION",
  "DIGILOCKER_AUTHORIZATION",
  "AADHAAR_VERIFICATION",
  "OTP_VERIFICATION",
  "PERSONAL_DETAILS",
  "DOCUMENTS_AND_PHOTO",
  "KYC_SUBMISSION",
  "KYC_STATUS_CONFIRMATION",
] as const;

export type NewKycStep = (typeof NEW_KYC_STEPS)[number];

export interface StartNewKycInput {
  clientId: string;
  fullName: string;
  email: string;
  mobile: string;
  idempotencyKey: string;
  callbackUrl: string;
}

export interface StartNewKycResult {
  provider: string;
  mode: "LIVE" | "SANDBOX" | "NONE";
  status: "IN_PROGRESS" | "PENDING_MANUAL_VERIFICATION" | "FAILED";
  providerRef: string | null;
  authorizationUrl: string | null;
  message: string;
}

/**
 * Initiates an authorized New KYC workflow (DigiLocker / authorized KYC provider).
 * Never builds an unofficial Aadhaar check or stores Aadhaar OTPs/numbers.
 */
export async function startNewKycSession(
  input: StartNewKycInput
): Promise<StartNewKycResult> {
  const cfg = await getEffectiveIntegrationConfigs();
  const provider = cfg.new_kyc.provider;

  if (provider === "none") {
    return {
      provider: "NONE",
      mode: "NONE",
      status: "PENDING_MANUAL_VERIFICATION",
      providerRef: null,
      authorizationUrl: null,
      message:
        "Authorized New KYC / DigiLocker API is NOT CONFIGURED. Status set to Pending Manual Verification for Admin/Compliance handling.",
    };
  }

  if (provider === "sandbox") {
    const ref = `SBX-KYC-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
    return {
      provider: "SANDBOX_DIGILOCKER",
      mode: "SANDBOX",
      status: "IN_PROGRESS",
      providerRef: ref,
      authorizationUrl: null,
      message:
        "TEST MODE (Sandbox): Authorized New KYC workflow initialized. Complete the sandbox steps to test post-KYC agreement generation.",
    };
  }

  const apiUrl = cfg.new_kyc.apiUrl;
  const clientId = cfg.new_kyc.clientId || cfg.digio_esign.clientId;
  const clientSecret = cfg.new_kyc.clientSecret || cfg.digio_esign.clientSecret;

  if (provider === "digio") {
    const svc =
      cfg.new_kyc.clientId && cfg.new_kyc.clientSecret
        ? createDigioService({
            provider: "digio",
            clientId: cfg.new_kyc.clientId,
            clientSecret: cfg.new_kyc.clientSecret,
            webhookSecret: cfg.new_kyc.webhookSecret || cfg.digio_esign.webhookSecret,
          })
        : defaultDigioService;
    const dRes = await svc.createDigiLockerKycRequest({
      clientId: input.clientId,
      fullName: input.fullName,
      email: input.email,
      mobile: input.mobile,
      idempotencyKey: input.idempotencyKey,
      callbackUrl: input.callbackUrl,
      apiUrlOverride: apiUrl || undefined,
    });
    return {
      provider: dRes.provider,
      mode: dRes.mode,
      status: dRes.status,
      providerRef: dRes.digioRequestId,
      authorizationUrl: dRes.authorizationUrl,
      message: dRes.message,
    };
  }

  if (!apiUrl || !clientId || !clientSecret) {
    return {
      provider: provider.toUpperCase(),
      mode: "LIVE",
      status: "PENDING_MANUAL_VERIFICATION",
      providerRef: null,
      authorizationUrl: null,
      message:
        "New KYC provider credentials are incomplete. Marked as Pending Manual Verification.",
    };
  }

  try {
    const authHeader = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${authHeader}`,
        "X-Idempotency-Key": input.idempotencyKey,
      },
      body: JSON.stringify({
        customer_identifier: input.mobile,
        customer_name: input.fullName,
        customer_email: input.email,
        redirect_url: input.callbackUrl,
      }),
    });

    if (!res.ok) {
      return {
        provider: provider.toUpperCase(),
        mode: "LIVE",
        status: "PENDING_MANUAL_VERIFICATION",
        providerRef: null,
        authorizationUrl: null,
        message: `KYC provider returned HTTP ${res.status}. Marked Pending Manual Verification.`,
      };
    }

    const data = (await res.json()) as {
      id?: string;
      reference_id?: string;
      url?: string;
      authorization_url?: string;
    };

    return {
      provider: provider.toUpperCase(),
      mode: "LIVE",
      status: "IN_PROGRESS",
      providerRef: data.id || data.reference_id || null,
      authorizationUrl: data.authorization_url || data.url || null,
      message: "Authorized KYC session initiated.",
    };
  } catch (err) {
    return {
      provider: provider.toUpperCase(),
      mode: "LIVE",
      status: "PENDING_MANUAL_VERIFICATION",
      providerRef: null,
      authorizationUrl: null,
      message: `KYC provider unreachable (${err instanceof Error ? err.message : "error"}). Marked Pending Manual Verification.`,
    };
  }
}
