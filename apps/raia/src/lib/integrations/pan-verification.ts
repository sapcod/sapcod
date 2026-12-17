import crypto from "node:crypto";
import { validateStrictPanStructure } from "../validation";
import { getEffectiveIntegrationConfigs } from "./runtime-config";
import { verifyPanViaCvlKra } from "./cvl-kra";
import { defaultDigioService } from "./digio-service";
import { computeNameSimilarity, normalizeDobToIso } from "./pan-matching";

export interface PanVerifyInput {
  panNumber: string;
  dob: string; // YYYY-MM-DD
  fullName: string;
  idempotencyKey: string;
}

export interface PanVerifyResult {
  provider: string;
  mode: "LIVE" | "SANDBOX";
  status: "VERIFIED" | "TEST_VERIFIED" | "MISMATCH" | "INVALID" | "FAILED" | "NOT_CONFIGURED";
  panMatch: boolean;
  dobMatch: boolean;
  nameMatchScore: number;
  providerRef: string | null;
  failureReason?: string;
  meta: Record<string, unknown>;
}

const DEFAULT_CASHFREE_PAN_URL = "https://api.cashfree.com/verification/pan-lite";

function parseMatchFlag(val: unknown): boolean | null {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const up = val.trim().toUpperCase();
    if (["Y", "YES", "TRUE", "MATCH", "DIRECT_MATCH"].includes(up)) return true;
    if (["N", "NO", "FALSE", "NO_MATCH", "MISMATCH"].includes(up)) return false;
  }
  return null;
}

export function evaluateCashfreePanResponse(params: {
  raw: Record<string, unknown>;
  httpStatus: number;
  httpOk: boolean;
  inputDob: string;
  inputFullName: string;
}): PanVerifyResult {
  const { raw, httpStatus, httpOk, inputDob, inputFullName } = params;
  const refId =
    raw.reference_id !== undefined && raw.reference_id !== null
      ? String(raw.reference_id)
      : null;

  if (!httpOk) {
    const code = String(raw.code || "").toLowerCase();
    const isInvalidPanErr =
      httpStatus === 400 &&
      (code.includes("pan") || String(raw.message || "").toLowerCase().includes("invalid pan"));
    return {
      provider: "CASHFREE",
      mode: "LIVE",
      status: isInvalidPanErr ? "INVALID" : "FAILED",
      panMatch: false,
      dobMatch: false,
      nameMatchScore: 0,
      providerRef: refId,
      failureReason:
        typeof raw.message === "string" && raw.message
          ? raw.message
          : `Cashfree returned HTTP ${httpStatus}`,
      meta: { httpStatus, code: raw.code ?? null },
    };
  }

  const panStatus = String(raw.pan_status || "").trim().toUpperCase();
  const statusStr = String(raw.status || "").trim().toUpperCase();
  const validFlag = raw.valid;

  const isInvalid =
    validFlag === false ||
    statusStr === "INVALID" ||
    statusStr === "NOT_FOUND" ||
    (panStatus !== "" && panStatus !== "E");

  const isValid =
    !isInvalid && (validFlag === true || statusStr === "VALID" || panStatus === "E");

  if (!isValid) {
    return {
      provider: "CASHFREE",
      mode: "LIVE",
      status: "INVALID",
      panMatch: false,
      dobMatch: false,
      nameMatchScore: 0,
      providerRef: refId,
      failureReason:
        (typeof raw.message === "string" && raw.message) ||
        "PAN Number does not exist or is inactive in Income Tax records.",
      meta: { httpStatus, panStatus: panStatus || null, status: statusStr || null },
    };
  }

  const dobFlag = parseMatchFlag(raw.dob_match);
  const inputDobIso = normalizeDobToIso(inputDob) ?? inputDob.trim();
  const dobMatch =
    dobFlag !== null
      ? dobFlag
      : typeof raw.dob === "string" && raw.dob.trim()
        ? normalizeDobToIso(raw.dob) === inputDobIso
        : true;

  const registeredName =
    typeof raw.registered_name === "string" && raw.registered_name.trim()
      ? raw.registered_name.trim()
      : null;
  const nameFlag = parseMatchFlag(raw.name_match ?? raw.name_match_result);
  let rawScore = typeof raw.name_match_score === "number" ? raw.name_match_score : null;
  if (rawScore !== null && rawScore > 1) {
    rawScore = Math.round(rawScore) / 100;
  }

  let nameMatchScore = 1;
  if (rawScore !== null) {
    nameMatchScore = rawScore;
  } else if (nameFlag !== null) {
    if (nameFlag) {
      nameMatchScore = registeredName
        ? Math.max(computeNameSimilarity(registeredName, inputFullName), 0.95)
        : 1;
    } else {
      nameMatchScore = registeredName
        ? computeNameSimilarity(registeredName, inputFullName)
        : 0.2;
    }
  } else if (registeredName) {
    nameMatchScore = computeNameSimilarity(registeredName, inputFullName);
  }

  const namePass =
    nameFlag === true ||
    nameMatchScore >= (nameFlag === false && registeredName ? 0.7 : 0.6);

  if (!dobMatch || !namePass) {
    return {
      provider: "CASHFREE",
      mode: "LIVE",
      status: "MISMATCH",
      panMatch: true,
      dobMatch,
      nameMatchScore,
      providerRef: refId,
      failureReason: !dobMatch
        ? "PAN Number and Date of Birth do not match Income Tax records."
        : "Name entered does not match the name registered on PAN.",
      meta: {
        httpStatus,
        panStatus: panStatus || null,
        nameMatch: raw.name_match ?? null,
        dobMatch: raw.dob_match ?? null,
      },
    };
  }

  return {
    provider: "CASHFREE",
    mode: "LIVE",
    status: "VERIFIED",
    panMatch: true,
    dobMatch: true,
    nameMatchScore,
    providerRef: refId,
    meta: {
      httpStatus,
      panStatus: panStatus || null,
      nameMatch: raw.name_match ?? null,
      dobMatch: raw.dob_match ?? null,
      dobVerifiedByProvider: dobFlag !== null,
    },
  };
}

async function verifyPanViaCashfree(
  input: PanVerifyInput,
  normalizedPan: string,
  cfg: Awaited<ReturnType<typeof getEffectiveIntegrationConfigs>>,
): Promise<PanVerifyResult> {
  const { clientId, clientSecret, apiUrl } = cfg.pan_verification;
  if (!clientId || !clientSecret) {
    return {
      provider: "CASHFREE",
      mode: "LIVE",
      status: "NOT_CONFIGURED",
      panMatch: false,
      dobMatch: false,
      nameMatchScore: 0,
      providerRef: null,
      failureReason:
        "Cashfree Client ID or Client Secret is missing. Configure them in Admin Panel -> Integrations -> Authorized PAN Verification.",
      meta: {},
    };
  }

  const endpoint = (apiUrl || DEFAULT_CASHFREE_PAN_URL).trim();
  const isStandardPanEndpoint = /\/verification\/pan\/?$/i.test(endpoint);
  const verificationId = input.idempotencyKey.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48);

  const bodyPayload = isStandardPanEndpoint
    ? {
      pan: normalizedPan,
      name: input.fullName.trim(),
    }
    : {
      verification_id: verificationId,
      pan: normalizedPan,
      name: input.fullName.trim(),
      dob: normalizeDobToIso(input.dob) ?? input.dob.trim(),
    };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": clientId,
        "x-client-secret": clientSecret,
      },
      body: JSON.stringify(bodyPayload),
    });

    const raw = (await res.json()) as Record<string, unknown>;
    return evaluateCashfreePanResponse({
      raw,
      httpStatus: res.status,
      httpOk: res.ok,
      inputDob: input.dob,
      inputFullName: input.fullName,
    });
  } catch (err) {
    return {
      provider: "CASHFREE",
      mode: "LIVE",
      status: "FAILED",
      panMatch: false,
      dobMatch: false,
      nameMatchScore: 0,
      providerRef: null,
      failureReason: `Cashfree PAN connection error: ${err instanceof Error ? err.message : "unknown"}`,
      meta: { endpoint },
    };
  }
}

/**
 * Verifies PAN + DOB through an authorized PAN verification provider.
 * Never marks PAN verified solely because the regex format matches.
 */
export async function verifyPanWithProvider(
  input: PanVerifyInput
): Promise<PanVerifyResult> {
  const normalizedPan = input.panNumber.trim().toUpperCase();

  const panStructure = validateStrictPanStructure(normalizedPan);
  if (!panStructure.valid) {
    return {
      provider: "FORMAT_GUARD",
      mode: "LIVE",
      status: "INVALID",
      panMatch: false,
      dobMatch: false,
      nameMatchScore: 0,
      providerRef: null,
      failureReason:
        panStructure.reason || "Invalid PAN structure. Expected 10-character PAN like ABCPE1234F.",
      meta: {},
    };
  }

  const cfg = await getEffectiveIntegrationConfigs();
  const provider = cfg.pan_verification.provider;

  if (provider !== "sandbox" && provider !== "none") {
    const strictCheck = validateStrictPanStructure(normalizedPan, true);
    if (!strictCheck.valid) {
      return {
        provider: "FORMAT_GUARD",
        mode: "LIVE",
        status: "INVALID",
        panMatch: false,
        dobMatch: false,
        nameMatchScore: 0,
        providerRef: null,
        failureReason: strictCheck.reason || "Invalid PAN holder category structure.",
        meta: {},
      };
    }
  }

  if (provider === "cashfree") {
    return verifyPanViaCashfree(input, normalizedPan, cfg);
  }

  if (provider === "cvl_kra") {
    return verifyPanViaCvlKra(input);
  }

  if (provider === "digio") {
    return defaultDigioService.verifyPan(input);
  }

  if (provider === "none") {
    return {
      provider: "NONE",
      mode: "LIVE",
      status: "NOT_CONFIGURED",
      panMatch: false,
      dobMatch: false,
      nameMatchScore: 0,
      providerRef: null,
      failureReason:
        "Authorized PAN verification provider is NOT CONFIGURED. Configure PAN Verification in Admin Panel -> Integrations.",
      meta: {},
    };
  }

  if (provider === "sandbox") {
    // Deterministic sandbox test behavior (never treated as live verification)
    const lastChar = normalizedPan.charAt(9);
    const ref = `SBX-PAN-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;

    if (lastChar === "I") {
      return {
        provider: "SANDBOX_PAN",
        mode: "SANDBOX",
        status: "INVALID",
        panMatch: false,
        dobMatch: false,
        nameMatchScore: 0,
        providerRef: ref,
        failureReason: "TEST MODE: Simulated invalid/deactivated PAN response.",
        meta: { testMode: true, simulatedOutcome: "INVALID" },
      };
    }

    if (lastChar === "M" || input.dob === "1900-01-01") {
      return {
        provider: "SANDBOX_PAN",
        mode: "SANDBOX",
        status: "MISMATCH",
        panMatch: true,
        dobMatch: false,
        nameMatchScore: 0.45,
        providerRef: ref,
        failureReason: "PAN Number and Date of Birth do not match. Please enter the correct details.",
        meta: { testMode: true, simulatedOutcome: "DOB_MISMATCH" },
      };
    }

    return {
      provider: "SANDBOX_PAN",
      mode: "SANDBOX",
      status: "TEST_VERIFIED",
      panMatch: true,
      dobMatch: true,
      nameMatchScore: 0.98,
      providerRef: ref,
      meta: {
        testMode: true,
        notice: "Verified in SANDBOX TEST MODE only. Not an official NSDL/Income Tax check.",
      },
    };
  }

  // Live API integration (e.g. Surepass / Setu / Karza style JSON endpoint)
  const apiUrl = cfg.pan_verification.apiUrl;
  const apiKey = cfg.pan_verification.apiKey;
  if (!apiUrl || !apiKey) {
    return {
      provider: provider.toUpperCase(),
      mode: "LIVE",
      status: "NOT_CONFIGURED",
      panMatch: false,
      dobMatch: false,
      nameMatchScore: 0,
      providerRef: null,
      failureReason: "PAN verification endpoint or API key is missing.",
      meta: {},
    };
  }

  try {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "X-Idempotency-Key": input.idempotencyKey,
      },
      body: JSON.stringify({
        pan: normalizedPan,
        dob: input.dob,
        name: input.fullName,
      }),
    });

    const raw = (await res.json()) as {
      reference_id?: string;
      valid?: boolean;
      success?: boolean;
      status?: string;
      dob_match?: boolean;
      dob?: string;
      name?: string;
      full_name?: string;
      name_match_score?: number;
      message?: string;
      data?: {
        reference_id?: string;
        valid?: boolean;
        status?: string;
        dob_match?: boolean;
        dob?: string;
        name?: string;
        full_name?: string;
        name_match_score?: number;
      };
      result?: {
        reference_id?: string;
        valid?: boolean;
        status?: string;
        dob_match?: boolean;
        dob?: string;
        name?: string;
        full_name?: string;
        name_match_score?: number;
      };
    };

    const payload = raw.data ?? raw.result ?? raw;
    const refId = payload.reference_id ?? raw.reference_id ?? null;

    if (!res.ok) {
      return {
        provider: provider.toUpperCase(),
        mode: "LIVE",
        status: "FAILED",
        panMatch: false,
        dobMatch: false,
        nameMatchScore: 0,
        providerRef: refId,
        failureReason: raw.message || `Provider returned HTTP ${res.status}`,
        meta: { httpStatus: res.status },
      };
    }

    const statusStr = String(payload.status ?? raw.status ?? "").toUpperCase();
    const panExplicitlyInvalid =
      payload.valid === false ||
      raw.valid === false ||
      raw.success === false ||
      statusStr.includes("INVALID") ||
      statusStr.includes("NOT_FOUND") ||
      statusStr.includes("NOT FOUND");

    const panMatch =
      !panExplicitlyInvalid &&
      Boolean(
        payload.valid ??
        raw.valid ??
        raw.success ??
        (statusStr.includes("VALID") || statusStr.includes("ACTIVE") || statusStr.includes("SUCCESS")),
      );

    if (!panMatch) {
      return {
        provider: provider.toUpperCase(),
        mode: "LIVE",
        status: "INVALID",
        panMatch: false,
        dobMatch: false,
        nameMatchScore: 0,
        providerRef: refId,
        failureReason: raw.message || "PAN Number does not exist or is invalid.",
        meta: { httpStatus: res.status },
      };
    }

    const inputDobIso = normalizeDobToIso(input.dob) ?? input.dob.trim();
    const returnedDob = payload.dob ?? raw.dob;
    const returnedDobIso = normalizeDobToIso(returnedDob);
    const explicitDobMatch = payload.dob_match ?? raw.dob_match;
    const dobMatch =
      explicitDobMatch !== undefined
        ? Boolean(explicitDobMatch)
        : returnedDob
          ? Boolean(returnedDobIso && returnedDobIso === inputDobIso)
          : true;

    const returnedName = payload.full_name ?? payload.name ?? raw.full_name ?? raw.name;
    const explicitScore = payload.name_match_score ?? raw.name_match_score;
    const nameMatchScore =
      typeof explicitScore === "number"
        ? explicitScore
        : returnedName
          ? computeNameSimilarity(returnedName, input.fullName)
          : 1;

    if (!dobMatch || nameMatchScore < 0.6) {
      return {
        provider: provider.toUpperCase(),
        mode: "LIVE",
        status: "MISMATCH",
        panMatch: true,
        dobMatch,
        nameMatchScore,
        providerRef: refId,
        failureReason: !dobMatch
          ? "PAN Number and Date of Birth do not match. Please enter the correct details."
          : "Name on PAN form does not match PAN records.",
        meta: { httpStatus: res.status },
      };
    }

    return {
      provider: provider.toUpperCase(),
      mode: "LIVE",
      status: "VERIFIED",
      panMatch: true,
      dobMatch: true,
      nameMatchScore,
      providerRef: refId,
      meta: { httpStatus: res.status },
    };
  } catch (err) {
    return {
      provider: provider.toUpperCase(),
      mode: "LIVE",
      status: "FAILED",
      panMatch: false,
      dobMatch: false,
      nameMatchScore: 0,
      providerRef: null,
      failureReason: `PAN provider connection error: ${err instanceof Error ? err.message : "unknown"}`,
      meta: {},
    };
  }
}
