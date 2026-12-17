import crypto from "node:crypto";
import { prisma } from "../db";
import { getEffectiveIntegrationConfigs } from "./runtime-config";
import { computeNameSimilarity, normalizeDobToIso } from "./pan-matching";
import { defaultDigioService, type KraAgencyChoice } from "./digio-service";
import { buildKraDossierPdfBuffer } from "../pdf/kyc-dossier";
import { maskPanValue } from "../pii-mask";
import { savePrivateFile } from "../storage";
import type { PanVerifyInput, PanVerifyResult } from "./pan-verification";

export interface CvlKraCheckInput {
  panNumber: string;
  dob: string; // YYYY-MM-DD
  idempotencyKey: string;
  kraAgency?: KraAgencyChoice;
  fullName?: string;
  mobile?: string;
}

export interface CvlKraCheckResult {
  provider: string;
  mode: "LIVE" | "SANDBOX";
  outcome:
    | "KYC_EXISTING_FOUND"
    | "KYC_MISSING_OR_INCOMPLETE"
    | "API_UNAVAILABLE"
    | "NOT_CONFIGURED";
  kraStatusCode: string;
  kraAgency?: string | null;
  kraReference: string | null;
  digioRequestId?: string | null;
  isAcceptable: boolean;
  kraDocumentStorageKey?: string | null;
  kraDocumentFileName?: string | null;
  kraDocumentMimeType?: string | null;
  kraDocumentSha256?: string | null;
  failureReason?: string;
  meta: Record<string, unknown>;
}

export async function getAcceptableKraStatuses(): Promise<string[]> {
  const setting = await prisma.systemSetting.findUnique({
    where: { key: "kra_acceptable_statuses" },
  });
  if (setting) {
    try {
      const parsed = JSON.parse(setting.valueJson);
      if (Array.isArray(parsed)) {
        return parsed.map((s) => String(s).trim().toUpperCase());
      }
    } catch {
      // fallback to env
    }
  }
  const envVal =
    process.env.CVL_KRA_ACCEPTABLE_STATUSES ||
    "KYC REGISTERED,KYC VALIDATED,MF - VERIFIED BY CVLMF,VERIFIED";
  return envVal
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
}

/**
 * Derives base API URL from CVL Token URL (e.g. https://api.kracvl.com/int/api/GetToken -> https://api.kracvl.com/int/api).
 */
function resolveCvlApiBase(tokenUrl: string): string {
  const trimmed = tokenUrl.replace(/\/+$/, "");
  if (trimmed.toLowerCase().endsWith("/gettoken")) {
    return trimmed.slice(0, -"/gettoken".length);
  }
  return trimmed;
}

function toBase64Url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(str: string): Buffer {
  return Buffer.from(str.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

function getCvlCipherSpec(aesKey: string): { key: Buffer; algo: string } {
  const trimmed = aesKey.trim();
  const decoded = fromBase64Url(trimmed);
  if (decoded.length === 16) return { key: decoded, algo: "aes-128-cbc" };
  if (decoded.length === 24) return { key: decoded, algo: "aes-192-cbc" };
  if (decoded.length === 32) return { key: decoded, algo: "aes-256-cbc" };

  const utfBuf = Buffer.from(trimmed.slice(0, 32), "utf8");
  if (utfBuf.length === 16) return { key: utfBuf, algo: "aes-128-cbc" };
  if (utfBuf.length === 24) return { key: utfBuf, algo: "aes-192-cbc" };
  return { key: utfBuf, algo: "aes-256-cbc" };
}

/**
 * Encrypts a CVL REST v2 payload into "<iv_base64url>:<ciphertext_base64url>".
 */
export function encryptCvlPacket(payload: unknown, aesKey: string): string {
  const { key, algo } = getCvlCipherSpec(aesKey);
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algo, key, iv);
  const plaintext = typeof payload === "string" ? payload : JSON.stringify(payload);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return `${toBase64Url(iv)}:${toBase64Url(encrypted)}`;
}

/**
 * Decrypts CVL REST v2 "<iv_base64url>:<ciphertext_base64url>" or legacy zero-IV base64 text.
 */
export function decryptCvlPacket(cipherText: string, aesKey: string): string | null {
  if (!aesKey || !cipherText) return null;
  const trimmed = cipherText.trim();

  if (trimmed.includes(":")) {
    const [ivPart, ctPart] = trimmed.split(":");
    if (ivPart && ctPart) {
      try {
        const iv = fromBase64Url(ivPart);
        const ct = fromBase64Url(ctPart);
        if (iv.length === 16) {
          const { key, algo } = getCvlCipherSpec(aesKey);
          const decipher = crypto.createDecipheriv(algo, key, iv);
          return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
        }
      } catch {
        // fallback below
      }
    }
  }

  try {
    const keyBuf = Buffer.from(aesKey.slice(0, 32), "utf8");
    const iv = Buffer.alloc(16, 0);
    const decipher = crypto.createDecipheriv("aes-256-cbc", keyBuf, iv);
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(trimmed, "base64")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

export function parseCvlResponseJson<T extends Record<string, unknown>>(
  rawText: string,
  aesKey?: string,
): T | null {
  const tryParseObject = (candidate: string): T | null => {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as T;
      }
      if (typeof parsed === "string") {
        const nestedObj = (() => {
          try {
            const p = JSON.parse(parsed);
            return p && typeof p === "object" && !Array.isArray(p) ? (p as T) : null;
          } catch {
            return null;
          }
        })();
        if (nestedObj) return nestedObj;

        if (aesKey) {
          const decryptedInner = decryptCvlPacket(parsed, aesKey);
          if (decryptedInner) {
            const innerParsed = JSON.parse(decryptedInner);
            if (innerParsed && typeof innerParsed === "object" && !Array.isArray(innerParsed)) {
              return innerParsed as T;
            }
          }
        }
      }
    } catch {
      return null;
    }
    return null;
  };

  const direct = tryParseObject(rawText);
  if (direct) return direct;

  if (aesKey) {
    const decrypted = decryptCvlPacket(rawText, aesKey);
    if (decrypted) {
      return tryParseObject(decrypted);
    }
  }
  return null;
}

function extractXmlTag(xml: string, tagName: string): string | null {
  const match = new RegExp(`<${tagName}>([\\s\\S]*?)</${tagName}>`, "i").exec(xml);
  return match?.[1]?.trim() || null;
}

export function extractCvlDetails(
  rawObj: Record<string, unknown> | null,
  aesKey?: string,
): {
  statusCode: string | null;
  name: string | null;
  dob: string | null;
  reference: string | null;
  errorCode: string | null;
  errorMessage: string | null;
} {
  if (!rawObj) {
    return {
      statusCode: null,
      name: null,
      dob: null,
      reference: null,
      errorCode: null,
      errorMessage: null,
    };
  }

  let detailsObj: Record<string, unknown> = rawObj;
  let detailsXml = "";

  const resdtls = rawObj.resdtls ?? rawObj.data ?? rawObj.result;
  if (typeof resdtls === "string" && resdtls.trim()) {
    const trimmed = resdtls.trim();
    if (trimmed.startsWith("<")) {
      detailsXml = trimmed;
    } else {
      const parsed = parseCvlResponseJson<Record<string, unknown>>(trimmed, aesKey);
      if (parsed) {
        detailsObj = parsed;
      } else if (aesKey) {
        const dec = decryptCvlPacket(trimmed, aesKey);
        if (dec && dec.trim().startsWith("<")) {
          detailsXml = dec.trim();
        }
      }
    }
  } else if (resdtls && typeof resdtls === "object" && !Array.isArray(resdtls)) {
    detailsObj = resdtls as Record<string, unknown>;
  }

  const pickStr = (obj: Record<string, unknown>, keys: string[]): string | null => {
    for (const k of keys) {
      const v = obj[k];
      if (typeof v === "string" && v.trim()) return v.trim();
    }
    return null;
  };

  const statusCode =
    pickStr(detailsObj, [
      "kycStatus",
      "statusDescription",
      "status_desc",
      "APP_STATUS_DESC",
      "APP_STATUS",
      "status",
      "statusCode",
    ]) ||
    (detailsXml
      ? extractXmlTag(detailsXml, "APP_STATUS_DESC") ||
        extractXmlTag(detailsXml, "STATUS_DESC") ||
        extractXmlTag(detailsXml, "APP_STATUS")
      : null);

  const name =
    pickStr(detailsObj, ["investorName", "APP_NAME", "fullName", "full_name", "name"]) ||
    (detailsXml ? extractXmlTag(detailsXml, "APP_NAME") || extractXmlTag(detailsXml, "NAME") : null);

  const dob =
    pickStr(detailsObj, ["APP_DOB_INCORP", "APP_DOB", "dob", "dateOfBirth"]) ||
    (detailsXml
      ? extractXmlTag(detailsXml, "APP_DOB_INCORP") ||
        extractXmlTag(detailsXml, "APP_DOB") ||
        extractXmlTag(detailsXml, "DOB")
      : null);

  const reference =
    pickStr(detailsObj, ["referenceId", "refNo", "APP_PAN_NO", "panNo", "pan"]) ||
    pickStr(rawObj, ["referenceId", "refNo"]) ||
    (detailsXml ? extractXmlTag(detailsXml, "APP_PAN_NO") : null);

  const errorCode = pickStr(rawObj, ["error_code", "errorCode"]) || pickStr(detailsObj, ["error_code", "errorCode"]);
  const errorMessage =
    pickStr(rawObj, ["error_message", "errorMessage", "message"]) ||
    pickStr(detailsObj, ["error_message", "errorMessage"]) ||
    (detailsXml ? extractXmlTag(detailsXml, "APP_ERROR_DESC") || extractXmlTag(detailsXml, "ERROR_DESC") : null);

  return {
    statusCode: statusCode ? statusCode.toUpperCase() : null,
    name,
    dob,
    reference,
    errorCode,
    errorMessage,
  };
}

function formatDobDdmmyyyy(isoDob: string): string {
  const parts = isoDob.split("-");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return isoDob;
}

async function callCvlKraRestPipeline(params: {
  panNumber: string;
  dob: string;
  idempotencyKey: string;
}): Promise<{
  ok: boolean;
  notConfigured?: boolean;
  apiUnavailable?: boolean;
  kraStatusCode: string;
  kraReference: string | null;
  solicitedName?: string | null;
  solicitedDob?: string | null;
  failureReason?: string;
  meta: Record<string, unknown>;
}> {
  const cfg = await getEffectiveIntegrationConfigs();
  const { apiUrl, username, password, posCode, aesKey, apiKey, whitelistedIp } = cfg.cvl_kra;

  const missing: string[] = [];
  if (!apiUrl) missing.push("Token URL");
  if (!username) missing.push("User ID");
  if (!password) missing.push("Password");
  if (!posCode) missing.push("POS Code");
  if (!aesKey) missing.push("AES Key");
  if (!apiKey) missing.push("API Key");

  if (missing.length > 0) {
    return {
      ok: false,
      notConfigured: true,
      kraStatusCode: "NOT_CONFIGURED",
      kraReference: null,
      failureReason: `CVL KRA REST API is missing required fields: ${missing.join(", ")}. Enter them in Admin Panel -> Integrations -> Configure CVL.`,
      meta: { missing },
    };
  }

  const base = resolveCvlApiBase(apiUrl);
  const tokenEndpoint = apiUrl.toLowerCase().endsWith("/gettoken")
    ? apiUrl
    : `${base}/GetToken`;
  const panStatusEndpoint = `${base}/GetPANStatus`;
  const solicitEndpoint = `${base}/SolicitPANDetailsFetchALLKRA`;

  try {
    // Step 1: GetToken (CVL REST v2: header `api_key` + JSON-encoded `<iv_b64url>:<ct_b64url>` payload)
    const tokenRes = await fetch(tokenEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        api_key: apiKey,
        "x-api-key": apiKey,
        "X-Idempotency-Key": params.idempotencyKey,
      },
      body: JSON.stringify(
        encryptCvlPacket(
          {
            username,
            poscode: posCode,
            password,
          },
          aesKey,
        ),
      ),
    });

    if (!tokenRes.ok) {
      return {
        ok: false,
        apiUnavailable: true,
        kraStatusCode: `TOKEN_HTTP_${tokenRes.status}`,
        kraReference: null,
        failureReason: `CVL GetToken returned HTTP ${tokenRes.status}. Verify Password, Server IP Whitelisting, and CVL API credentials.`,
        meta: { httpStatus: tokenRes.status, endpoint: tokenEndpoint },
      };
    }

    const rawTokenText = await tokenRes.text();
    const tokenJson = parseCvlResponseJson<{
      success?: string | boolean;
      token?: string;
      Token?: string;
      access_token?: string;
      error_code?: string;
      error_message?: string;
      data?: { token?: string };
    }>(rawTokenText, aesKey);

    const token =
      tokenJson?.token ||
      tokenJson?.Token ||
      tokenJson?.access_token ||
      tokenJson?.data?.token;

    if (!token) {
      const errCode = tokenJson?.error_code || "CVL_TOKEN_FAILED";
      const errMsg = tokenJson?.error_message;
      const ipNote = whitelistedIp
        ? ` Ensure requests originate from CVL-whitelisted server IP (${whitelistedIp}) and verify CVL User ID (${username}), POS Code (${posCode}), and Password.`
        : " Verify CVL User ID, POS Code, Password, and IP whitelisting.";
      return {
        ok: false,
        apiUnavailable: true,
        kraStatusCode: errCode,
        kraReference: null,
        failureReason: errMsg
          ? `CVL GetToken failed (${errCode}): ${errMsg}.${ipNote}`
          : `CVL GetToken did not return a session token.${ipNote}`,
        meta: {
          httpStatus: tokenRes.status,
          endpoint: tokenEndpoint,
          whitelistedIp: whitelistedIp || null,
          errorCode: errCode,
          errorMessage: errMsg || null,
        },
      };
    }

    const authHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      api_key: apiKey,
      "x-api-key": apiKey,
      Token: token,
      Authorization: `Bearer ${token}`,
    };

    // Step 2: GetPANStatus
    const panNo = params.panNumber.trim().toUpperCase();
    const panQueryPayload = {
      pan: panNo,
      panno: panNo,
      panNo,
      dob: formatDobDdmmyyyy(params.dob),
      username,
      poscode: posCode,
    };

    const statusRes = await fetch(panStatusEndpoint, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify(encryptCvlPacket(panQueryPayload, aesKey)),
    });

    if (!statusRes.ok) {
      return {
        ok: false,
        apiUnavailable: true,
        kraStatusCode: `PAN_STATUS_HTTP_${statusRes.status}`,
        kraReference: null,
        failureReason: `CVL GetPANStatus returned HTTP ${statusRes.status}`,
        meta: { httpStatus: statusRes.status },
      };
    }

    const rawStatusText = await statusRes.text();
    const statusJson = parseCvlResponseJson<Record<string, unknown>>(rawStatusText, aesKey);
    if (!statusJson) {
      return {
        ok: false,
        apiUnavailable: true,
        kraStatusCode: "CVL_RESPONSE_DECRYPT_FAILED",
        kraReference: null,
        failureReason:
          "CVL GetPANStatus returned an unreadable response. Verify CVL AES Key and API response format.",
        meta: { httpStatus: statusRes.status },
      };
    }

    const statusDetails = extractCvlDetails(statusJson, aesKey);
    if (statusJson.success === "0" && statusDetails.errorCode && !statusDetails.statusCode) {
      return {
        ok: false,
        apiUnavailable: true,
        kraStatusCode: statusDetails.errorCode,
        kraReference: statusDetails.reference,
        failureReason: `CVL GetPANStatus failed (${statusDetails.errorCode}): ${statusDetails.errorMessage || "Error"}`,
        meta: { httpStatus: statusRes.status, errorCode: statusDetails.errorCode },
      };
    }

    const kraStatusCode = statusDetails.statusCode || "";
    if (!kraStatusCode || kraStatusCode === "UNKNOWN" || kraStatusCode === "ERROR") {
      return {
        ok: false,
        apiUnavailable: true,
        kraStatusCode: kraStatusCode || "UNKNOWN",
        kraReference: statusDetails.reference,
        failureReason: `CVL GetPANStatus did not return a valid KRA status code (${kraStatusCode || "empty"}).`,
        meta: { httpStatus: statusRes.status },
      };
    }

    // Step 3: SolicitPANDetailsFetchALLKRA (fetch demographic verification details if available)
    let solicitedName: string | null = statusDetails.name;
    let solicitedDob: string | null = statusDetails.dob;
    try {
      const solicitRes = await fetch(solicitEndpoint, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify(encryptCvlPacket(panQueryPayload, aesKey)),
      });
      if (solicitRes.ok) {
        const rawSolicitText = await solicitRes.text();
        const solicitJson = parseCvlResponseJson<Record<string, unknown>>(rawSolicitText, aesKey);
        const solicitDetails = extractCvlDetails(solicitJson, aesKey);
        if (solicitDetails.name) solicitedName = solicitDetails.name;
        if (solicitDetails.dob) solicitedDob = solicitDetails.dob;
      }
    } catch {
      // Non-fatal if solicit is restricted for non-registered PANs
    }

    return {
      ok: true,
      kraStatusCode,
      kraReference: statusDetails.reference,
      solicitedName,
      solicitedDob,
      meta: { endpoint: panStatusEndpoint, tokenObtained: Boolean(token) },
    };
  } catch (err) {
    return {
      ok: false,
      apiUnavailable: true,
      kraStatusCode: "NETWORK_ERROR",
      kraReference: null,
      failureReason: `CVL KRA REST API unreachable: ${err instanceof Error ? err.message : "unknown"}`,
      meta: {},
    };
  }
}

/**
 * Verifies PAN + DOB directly using CVL KRA REST API (or CVL KRA Sandbox mode).
 */
export async function verifyPanViaCvlKra(input: PanVerifyInput): Promise<PanVerifyResult> {
  const cfg = await getEffectiveIntegrationConfigs();
  const provider = cfg.cvl_kra.provider;
  const pan = input.panNumber.trim().toUpperCase();

  if (provider === "none") {
    return {
      provider: "CVL_KRA",
      mode: "LIVE",
      status: "NOT_CONFIGURED",
      panMatch: false,
      dobMatch: false,
      nameMatchScore: 0,
      providerRef: null,
      failureReason:
        "CVL KRA REST API is compulsory and currently NOT CONFIGURED. Configure CVL KRA in Admin Panel -> Integrations.",
      meta: {},
    };
  }

  if (provider === "digio") {
    return defaultDigioService.verifyPan(input);
  }

  if (provider === "sandbox") {
    const suffix = pan.charAt(9);
    const ref = `SBX-CVLPAN-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    if (suffix === "I") {
      return {
        provider: "CVL_KRA_SANDBOX",
        mode: "SANDBOX",
        status: "INVALID",
        panMatch: false,
        dobMatch: false,
        nameMatchScore: 0,
        providerRef: ref,
        failureReason: "TEST MODE (CVL KRA): Simulated invalid PAN.",
        meta: { testMode: true },
      };
    }
    if (suffix === "M" || input.dob === "1900-01-01") {
      return {
        provider: "CVL_KRA_SANDBOX",
        mode: "SANDBOX",
        status: "MISMATCH",
        panMatch: true,
        dobMatch: false,
        nameMatchScore: 0.4,
        providerRef: ref,
        failureReason: "PAN Number and Date of Birth do not match. Please enter the correct details.",
        meta: { testMode: true },
      };
    }
    return {
      provider: "CVL_KRA_SANDBOX",
      mode: "SANDBOX",
      status: "TEST_VERIFIED",
      panMatch: true,
      dobMatch: true,
      nameMatchScore: 0.98,
      providerRef: ref,
      meta: { testMode: true, verifiedVia: "CVL_KRA_SANDBOX" },
    };
  }

  // Live CVL KRA REST check
  const res = await callCvlKraRestPipeline({
    panNumber: pan,
    dob: input.dob,
    idempotencyKey: input.idempotencyKey,
  });

  if (!res.ok) {
    return {
      provider: "CVL_KRA_REST",
      mode: "LIVE",
      status: res.notConfigured ? "NOT_CONFIGURED" : "FAILED",
      panMatch: false,
      dobMatch: false,
      nameMatchScore: 0,
      providerRef: res.kraReference,
      failureReason: res.failureReason,
      meta: res.meta,
    };
  }

  const upperStatus = res.kraStatusCode.toUpperCase();
  const nonExistentOrInvalid =
    upperStatus.includes("INVALID") ||
    upperStatus.includes("NOT AVAILABLE") ||
    upperStatus.includes("NOT_AVAILABLE") ||
    upperStatus.includes("NOT FOUND") ||
    upperStatus.includes("DOES NOT EXIST") ||
    upperStatus.includes("REJECTED");

  if (nonExistentOrInvalid) {
    return {
      provider: "CVL_KRA_REST",
      mode: "LIVE",
      status: "INVALID",
      panMatch: false,
      dobMatch: false,
      nameMatchScore: 0,
      providerRef: res.kraReference,
      failureReason: `CVL KRA returned ${res.kraStatusCode} (PAN invalid or not found in KRA records)`,
      meta: res.meta,
    };
  }

  const inputDobIso = normalizeDobToIso(input.dob) ?? input.dob.trim();
  const solicitedDobIso = normalizeDobToIso(res.solicitedDob);

  if (!res.solicitedDob && !res.solicitedName) {
    return {
      provider: "CVL_KRA_REST",
      mode: "LIVE",
      status: "FAILED",
      panMatch: false,
      dobMatch: false,
      nameMatchScore: 0,
      providerRef: res.kraReference,
      failureReason:
        "CVL KRA did not return Name & DOB details to verify this PAN card. Cannot confirm PAN ownership.",
      meta: {
        ...res.meta,
        kraStatusCode: res.kraStatusCode,
        dobVerified: false,
        nameVerified: false,
      },
    };
  }

  if (res.solicitedDob && (!solicitedDobIso || solicitedDobIso !== inputDobIso)) {
    return {
      provider: "CVL_KRA_REST",
      mode: "LIVE",
      status: "MISMATCH",
      panMatch: true,
      dobMatch: false,
      nameMatchScore: res.solicitedName
        ? computeNameSimilarity(res.solicitedName, input.fullName)
        : 0,
      providerRef: res.kraReference,
      failureReason: "PAN Number and Date of Birth do not match CVL KRA records.",
      meta: {
        ...res.meta,
        kraStatusCode: res.kraStatusCode,
        dobVerified: true,
      },
    };
  }

  const nameMatchScore = res.solicitedName
    ? computeNameSimilarity(res.solicitedName, input.fullName)
    : 0.85;
  if (res.solicitedName && nameMatchScore < 0.6) {
    return {
      provider: "CVL_KRA_REST",
      mode: "LIVE",
      status: "MISMATCH",
      panMatch: true,
      dobMatch: true,
      nameMatchScore,
      providerRef: res.kraReference,
      failureReason: "Name on PAN form does not match CVL KRA records.",
      meta: {
        ...res.meta,
        kraStatusCode: res.kraStatusCode,
        nameVerified: true,
      },
    };
  }

  return {
    provider: "CVL_KRA_REST",
    mode: "LIVE",
    status: "VERIFIED",
    panMatch: true,
    dobMatch: true,
    nameMatchScore,
    providerRef: res.kraReference,
    meta: {
      ...res.meta,
      kraStatusCode: res.kraStatusCode,
      dobVerified: Boolean(solicitedDobIso),
      nameVerified: Boolean(res.solicitedName),
    },
  };
}

/**
 * Checks existing KYC status with CVL KRA using permitted client details (compulsory KYC gate).
 */
export async function checkExistingKycCvlKra(
  input: CvlKraCheckInput
): Promise<CvlKraCheckResult> {
  const cfg = await getEffectiveIntegrationConfigs();
  const provider = cfg.cvl_kra.provider;
  const acceptableStatuses = await getAcceptableKraStatuses();

  if (provider === "none") {
    return {
      provider: "NONE",
      mode: "LIVE",
      outcome: "NOT_CONFIGURED",
      kraStatusCode: "NOT_CONFIGURED",
      kraReference: null,
      isAcceptable: false,
      failureReason: "CVL KRA REST API is compulsory and NOT CONFIGURED.",
      meta: {},
    };
  }

  if (provider === "digio") {
    return defaultDigioService.fetchKraStatus({
      panNumber: input.panNumber,
      dob: input.dob,
      idempotencyKey: input.idempotencyKey,
      acceptableStatuses,
      kraAgency: input.kraAgency,
      fullName: input.fullName,
      mobile: input.mobile,
    });
  }

  if (provider === "sandbox") {
    const pan = input.panNumber.trim().toUpperCase();
    const ref = `SBX-KRA-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
    const suffix = pan.charAt(9);
    const simAgency =
      input.kraAgency && input.kraAgency !== "AUTO"
        ? input.kraAgency
        : suffix === "D"
          ? "NDML"
          : suffix === "C"
            ? "CAMS"
            : "CVL";

    if (suffix === "U") {
      return {
        provider: "SANDBOX",
        mode: "SANDBOX",
        outcome: "API_UNAVAILABLE",
        kraStatusCode: "KRA_TIMEOUT",
        kraAgency: simAgency,
        kraReference: ref,
        isAcceptable: false,
        failureReason: "TEST MODE: Simulated CVL KRA service unavailable.",
        meta: { testMode: true },
      };
    }

    let simulatedStatus = "KYC VALIDATED";
    if (suffix === "N") simulatedStatus = "NOT AVAILABLE";
    if (suffix === "K") simulatedStatus = "KYC ON HOLD";
    if (suffix === "R") simulatedStatus = "KYC REJECTED";

    const isAcceptable = acceptableStatuses.includes(simulatedStatus.toUpperCase());

    let kraDocumentStorageKey: string | null = null;
    let kraDocumentFileName: string | null = null;
    let kraDocumentMimeType: string | null = null;
    let kraDocumentSha256: string | null = null;

    if (isAcceptable) {
      const pdfBuf = await buildKraDossierPdfBuffer({
        panMasked: maskPanValue(pan),
        fullName: input.fullName || null,
        dob: input.dob,
        kraAgency: simAgency,
        kraStatusCode: simulatedStatus,
        kraReference: ref,
        mode: "SANDBOX",
        provider: `KRA_${simAgency}_SANDBOX`,
        fetchedAtIso: new Date().toISOString(),
        rawSummary: {
          searchedAgencies:
            !input.kraAgency || input.kraAgency === "AUTO"
              ? ["CVL", "NDML", "CAMS"]
              : [simAgency],
          matchedAgency: simAgency,
          status: simulatedStatus,
        },
      });
      const fname = `KRA_${simAgency}_${maskPanValue(pan).replace(/[^A-Z0-9]/gi, "")}.pdf`;
      const saved = savePrivateFile("kyc", fname, pdfBuf);
      kraDocumentStorageKey = saved.storageKey;
      kraDocumentFileName = fname;
      kraDocumentMimeType = "application/pdf";
      kraDocumentSha256 = saved.sha256;
    }

    return {
      provider: "SANDBOX",
      mode: "SANDBOX",
      outcome: isAcceptable ? "KYC_EXISTING_FOUND" : "KYC_MISSING_OR_INCOMPLETE",
      kraStatusCode: simulatedStatus,
      kraAgency: simAgency,
      kraReference: ref,
      isAcceptable,
      kraDocumentStorageKey,
      kraDocumentFileName,
      kraDocumentMimeType,
      kraDocumentSha256,
      failureReason: isAcceptable
        ? undefined
        : `KRA status '${simulatedStatus}' (${simAgency}) requires End-to-End KYC (Aadhaar + PAN + Selfie w/ Geo).`,
      meta: { testMode: true, matchedAgency: simAgency, acceptableStatuses, kraDocumentStorageKey },
    };
  }

  // Live CVL KRA REST Pipeline
  const res = await callCvlKraRestPipeline({
    panNumber: input.panNumber,
    dob: input.dob,
    idempotencyKey: input.idempotencyKey,
  });

  if (!res.ok) {
    return {
      provider: "CVL_KRA_REST",
      mode: "LIVE",
      outcome: res.notConfigured ? "NOT_CONFIGURED" : "API_UNAVAILABLE",
      kraStatusCode: res.kraStatusCode,
      kraAgency: "CVL",
      kraReference: res.kraReference,
      isAcceptable: false,
      failureReason: res.failureReason,
      meta: res.meta,
    };
  }

  const isAcceptable = acceptableStatuses.includes(res.kraStatusCode);
  let kraDocumentStorageKey: string | null = null;
  let kraDocumentFileName: string | null = null;
  let kraDocumentMimeType: string | null = null;
  let kraDocumentSha256: string | null = null;

  if (isAcceptable) {
    const pdfBuf = await buildKraDossierPdfBuffer({
      panMasked: maskPanValue(input.panNumber),
      fullName: res.solicitedName || input.fullName || null,
      dob: res.solicitedDob || input.dob,
      kraAgency: "CVL",
      kraStatusCode: res.kraStatusCode,
      kraReference: res.kraReference,
      mode: "LIVE",
      provider: "CVL_KRA_REST",
      fetchedAtIso: new Date().toISOString(),
      rawSummary: res.meta,
    });
    const fname = `KRA_CVL_${maskPanValue(input.panNumber).replace(/[^A-Z0-9]/gi, "")}.pdf`;
    const saved = savePrivateFile("kyc", fname, pdfBuf);
    kraDocumentStorageKey = saved.storageKey;
    kraDocumentFileName = fname;
    kraDocumentMimeType = "application/pdf";
    kraDocumentSha256 = saved.sha256;
  }

  return {
    provider: "CVL_KRA_REST",
    mode: "LIVE",
    outcome: isAcceptable ? "KYC_EXISTING_FOUND" : "KYC_MISSING_OR_INCOMPLETE",
    kraStatusCode: res.kraStatusCode,
    kraAgency: "CVL",
    kraReference: res.kraReference,
    isAcceptable,
    kraDocumentStorageKey,
    kraDocumentFileName,
    kraDocumentMimeType,
    kraDocumentSha256,
    failureReason: isAcceptable
      ? undefined
      : `CVL KRA status '${res.kraStatusCode}' is not acceptable; End-to-End KYC required.`,
    meta: { ...res.meta, acceptableStatuses, kraDocumentStorageKey },
  };
}
