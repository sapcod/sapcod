import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { getEffectiveIntegrationConfigs } from "./runtime-config";
import { computeNameSimilarity, normalizeDobToIso } from "./pan-matching";
import { maskPanValue, logDigioAudit, maskSensitivePayload } from "../pii-mask";
import { resolveStoragePath, savePrivateFile } from "../storage";
import { resolvePublicAppUrl } from "../app-url";
import { buildKraDossierPdfBuffer } from "../pdf/kyc-dossier";
import type { PanVerifyInput, PanVerifyResult } from "./pan-verification";

export const DIGIO_SANDBOX_BASE_URL = "https://ext.digio.in:444";
export const DIGIO_PRODUCTION_BASE_URL = "https://api.digio.in";

export interface DigioCredentials {
  /** Optional tenant/RA identifier so one service handles multiple RA firms cleanly. */
  raTenantId?: string;
  provider: string; // "digio" | "sandbox" | "none"
  environment: "sandbox" | "production";
  baseUrl: string;
  clientId: string;
  clientSecret: string;
  /** Optional separate Basic Auth pair for DigiKYC (defaults to clientId/clientSecret when omitted). */
  kycClientId?: string;
  kycClientSecret?: string;
  webhookSecret: string;
  kycTemplateName: string;
}

export interface DigioApiCallResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T | null;
  rawText: string;
  latencyMs: number;
}

export type KraAgencyChoice = "AUTO" | "CVL" | "NDML" | "CAMS";

export interface DigioKraFetchResult {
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
  digioRequestId: string | null;
  isAcceptable: boolean;
  kraDocumentStorageKey?: string | null;
  kraDocumentFileName?: string | null;
  kraDocumentMimeType?: string | null;
  kraDocumentSha256?: string | null;
  solicitedName?: string | null;
  solicitedDob?: string | null;
  failureReason?: string;
  meta: Record<string, unknown>;
}

export interface DigioKycSessionResult {
  provider: string;
  mode: "LIVE" | "SANDBOX" | "NONE";
  status: "IN_PROGRESS" | "PENDING_MANUAL_VERIFICATION" | "FAILED";
  digioRequestId: string | null;
  authorizationUrl: string | null;
  accessToken?: string | null;
  message: string;
}

export interface DigioSignCoordinateBox {
  llx: number;
  lly: number;
  urx: number;
  ury: number;
}

export const DEFAULT_DIGIO_FOOTER_BOX: DigioSignCoordinateBox = {
  llx: 345,
  lly: 20,
  urx: 555,
  ury: 68,
};

/** Resolves total PDF page count cleanly, falling back when inspecting test stubs. */
export async function resolvePdfPageCount(pdfBuffer: Buffer, fallback = 12): Promise<number> {
  try {
    const doc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
    return Math.max(1, doc.getPageCount());
  } catch {
    return Math.max(1, fallback);
  }
}

/** Builds identical footer signature coordinates across every PDF page ("1".."N"). */
export function buildAllPageSignCoordinates(
  signerIdentifier: string,
  pageCount: number,
  box: DigioSignCoordinateBox = DEFAULT_DIGIO_FOOTER_BOX
): Record<string, Record<string, DigioSignCoordinateBox[]>> {
  const perPage: Record<string, DigioSignCoordinateBox[]> = {};
  const count = Math.max(1, Math.floor(pageCount));
  for (let p = 1; p <= count; p += 1) {
    perPage[String(p)] = [{ ...box }];
  }
  return { [signerIdentifier]: perPage };
}

export interface DigioDocumentSignInput {
  agreementId: string;
  agreementCode: string;
  versionNumber: number;
  unsignedStorageKey: string;
  signerName: string;
  signerEmail: string;
  signerMobile: string;
  idempotencyKey: string;
  callbackUrl?: string;
  expireInDays?: number;
  displayOnPage?: string;
  notifySigners?: boolean;
  sendSignLink?: boolean;
  signCoordinates?: Record<string, Record<string, DigioSignCoordinateBox[]>>;
}

export interface DigioDocumentSignResult {
  provider: string;
  mode: "LIVE" | "SANDBOX" | "NONE";
  status: "SENT" | "FAILED" | "NOT_CONFIGURED";
  digioDocumentId: string | null;
  signingUrl: string | null;
  auditTrailUrl: string | null;
  expiresAt: Date | null;
  accessToken?: string | null;
  failureReason?: string;
}

export interface DigioConnectivityCheckResult {
  environment: "sandbox" | "production";
  baseUrl: string;
  provider: string;
  digiSign: {
    configured: boolean;
    reachable: boolean;
    authenticated: boolean;
    httpStatus: number;
    latencyMs: number;
    message: string;
  };
  digiKyc: {
    configured: boolean;
    separateCredentials: boolean;
    reachable: boolean;
    authenticated: boolean;
    httpStatus: number;
    latencyMs: number;
    message: string;
  };
}

export function resolveDigioBaseUrl(params: {
  environment?: string | null;
  baseUrl?: string | null;
}): { environment: "sandbox" | "production"; baseUrl: string } {
  const rawBase = (params.baseUrl || "").trim().replace(/\/+$/, "");
  const envStr = (params.environment || "").trim().toLowerCase();

  if (envStr === "production" || envStr === "live" || rawBase.includes("api.digio.in")) {
    return {
      environment: "production",
      baseUrl:
        rawBase && rawBase !== DIGIO_SANDBOX_BASE_URL
          ? rawBase
          : DIGIO_PRODUCTION_BASE_URL,
    };
  }

  return {
    environment: "sandbox",
    baseUrl: rawBase || DIGIO_SANDBOX_BASE_URL,
  };
}

/**
 * Loads Digio credentials from runtime DB overrides + env vars
 * (`DIGIO_CLIENT_ID`, `DIGIO_CLIENT_SECRET`, `DIGIO_BASE_URL`, `DIGIO_ENVIRONMENT`, `DIGIO_WEBHOOK_SECRET`),
 * with optional multi-client/RA override.
 */
export async function resolveDigioCredentials(
  override?: Partial<DigioCredentials>
): Promise<DigioCredentials> {
  const cfg = await getEffectiveIntegrationConfigs();
  const digioCfg = cfg.digio_esign;
  const { environment, baseUrl } = resolveDigioBaseUrl({
    environment: override?.environment ?? digioCfg.environment ?? process.env.DIGIO_ENVIRONMENT,
    baseUrl: override?.baseUrl ?? digioCfg.baseUrl ?? process.env.DIGIO_BASE_URL,
  });

  return {
    raTenantId: override?.raTenantId || "default",
    provider: (override?.provider || digioCfg.provider || "none").toLowerCase(),
    environment,
    baseUrl,
    clientId: override?.clientId ?? digioCfg.clientId ?? process.env.DIGIO_CLIENT_ID ?? "",
    clientSecret:
      override?.clientSecret ?? digioCfg.clientSecret ?? process.env.DIGIO_CLIENT_SECRET ?? "",
    kycClientId:
      override?.kycClientId ?? digioCfg.kycClientId ?? process.env.DIGIO_KYC_CLIENT_ID ?? "",
    kycClientSecret:
      override?.kycClientSecret ??
      digioCfg.kycClientSecret ??
      process.env.DIGIO_KYC_CLIENT_SECRET ??
      "",
    webhookSecret:
      override?.webhookSecret ?? digioCfg.webhookSecret ?? process.env.DIGIO_WEBHOOK_SECRET ?? "",
    kycTemplateName:
      override?.kycTemplateName ??
      digioCfg.kycTemplateName ??
      process.env.DIGIO_KYC_TEMPLATE_NAME ??
      "DIGILOCKER_AADHAAR_PAN",
  };
}

function resolveGatewayHost(environment: "sandbox" | "production"): string {
  return environment === "production" ? "https://app.digio.in" : "https://ext.digio.in";
}

function resolveBasicCredentials(
  creds: DigioCredentials,
  useKycCredentials = false
): { clientId: string; clientSecret: string } {
  if (useKycCredentials && creds.kycClientId && creds.kycClientSecret) {
    return { clientId: creds.kycClientId, clientSecret: creds.kycClientSecret };
  }
  return { clientId: creds.clientId, clientSecret: creds.clientSecret };
}

function kycCredsConfigured(creds: DigioCredentials): boolean {
  const pair = resolveBasicCredentials(creds, true);
  return Boolean(pair.clientId && pair.clientSecret);
}

function buildBasicAuthHeader(creds: DigioCredentials, useKycCredentials = false): string {
  const pair = resolveBasicCredentials(creds, useKycCredentials);
  return Buffer.from(`${pair.clientId}:${pair.clientSecret}`).toString("base64");
}

function toDigioDmyDate(dobInput: string): string {
  const iso = normalizeDobToIso(dobInput) ?? dobInput.trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

/**
 * Modular, multi-client Digio service supporting DigiKYC (PAN + KRA/DigiLocker)
 * and DigiSign (Aadhaar eSign + Signed PDF + Audit Trail download).
 */
export class DigioService {
  private readonly override?: Partial<DigioCredentials>;

  constructor(override?: Partial<DigioCredentials>) {
    this.override = override;
  }

  async getCredentials(): Promise<DigioCredentials> {
    return resolveDigioCredentials(this.override);
  }

  private async callApi<T>(params: {
    creds: DigioCredentials;
    endpoint: string;
    method: "GET" | "POST" | "PUT";
    body?: Record<string, unknown>;
    idempotencyKey?: string;
    actionName: string;
    useKycCredentials?: boolean;
  }): Promise<DigioApiCallResult<T>> {
    const started = Date.now();
    const url = `${params.creds.baseUrl}${params.endpoint}`;
    const authHeader = buildBasicAuthHeader(params.creds, params.useKycCredentials);

    try {
      const res = await fetch(url, {
        method: params.method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${authHeader}`,
          ...(params.idempotencyKey ? { "X-Idempotency-Key": params.idempotencyKey } : {}),
        },
        body: params.body ? JSON.stringify(params.body) : undefined,
      });

      const rawText = await res.text();
      const latencyMs = Date.now() - started;
      let parsed: T | null = null;
      try {
        parsed = JSON.parse(rawText) as T;
      } catch {
        parsed = null;
      }

      logDigioAudit(res.ok ? "info" : "warn", params.actionName, {
        raTenantId: params.creds.raTenantId,
        environment: params.creds.environment,
        endpoint: params.endpoint,
        method: params.method,
        httpStatus: res.status,
        latencyMs,
        request: params.body,
        response: parsed ?? { rawLength: rawText.length },
      });

      return { ok: res.ok, status: res.status, data: parsed, rawText, latencyMs };
    } catch (err) {
      const latencyMs = Date.now() - started;
      logDigioAudit("error", `${params.actionName}_NETWORK_ERROR`, {
        raTenantId: params.creds.raTenantId,
        environment: params.creds.environment,
        endpoint: params.endpoint,
        method: params.method,
        latencyMs,
        error: err instanceof Error ? err.message : "Network error",
      });
      return { ok: false, status: 503, data: null, rawText: "", latencyMs };
    }
  }

  /**
   * Step 1: Digio PAN Validation (existence + Name/DOB match).
   */
  async verifyPan(input: PanVerifyInput): Promise<PanVerifyResult> {
    const creds = await this.getCredentials();
    const normalizedPan = input.panNumber.trim().toUpperCase();

    if (creds.provider === "sandbox") {
      const lastChar = normalizedPan.charAt(9);
      const ref = `DIGIO-SBX-PAN-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      if (lastChar === "I") {
        return {
          provider: "DIGIO_SANDBOX",
          mode: "SANDBOX",
          status: "INVALID",
          panMatch: false,
          dobMatch: false,
          nameMatchScore: 0,
          providerRef: ref,
          failureReason: "TEST MODE (Digio): Simulated invalid PAN.",
          meta: { panMasked: maskPanValue(normalizedPan), environment: creds.environment },
        };
      }
      if (lastChar === "M" || input.dob === "1900-01-01") {
        return {
          provider: "DIGIO_SANDBOX",
          mode: "SANDBOX",
          status: "MISMATCH",
          panMatch: true,
          dobMatch: false,
          nameMatchScore: 0.45,
          providerRef: ref,
          failureReason: "TEST MODE (Digio): PAN DOB/Name mismatch.",
          meta: { panMasked: maskPanValue(normalizedPan), environment: creds.environment },
        };
      }
      return {
        provider: "DIGIO_SANDBOX",
        mode: "SANDBOX",
        status: "TEST_VERIFIED",
        panMatch: true,
        dobMatch: true,
        nameMatchScore: 0.98,
        providerRef: ref,
        meta: {
          panMasked: maskPanValue(normalizedPan),
          environment: creds.environment,
          testMode: true,
        },
      };
    }

    if (!kycCredsConfigured(creds)) {
      return {
        provider: "DIGIO_KYC",
        mode: "LIVE",
        status: "NOT_CONFIGURED",
        panMatch: false,
        dobMatch: false,
        nameMatchScore: 0,
        providerRef: null,
        failureReason:
          "Digio credentials missing (DIGIO_KYC_CLIENT_ID/DIGIO_CLIENT_ID). Configure in Admin Panel -> Integrations.",
        meta: { environment: creds.environment },
      };
    }

    const inputDobIso = normalizeDobToIso(input.dob) ?? input.dob.trim();
    const dobDmy = toDigioDmyDate(inputDobIso);
    const uniqueReqId = input.idempotencyKey.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48);

    const apiRes = await this.callApi<{
      id?: string;
      reference_id?: string;
      pan?: string;
      category?: string;
      status?: string;
      valid?: boolean;
      name_as_per_pan_match?: boolean;
      date_of_birth_match?: boolean;
      dob_match?: boolean;
      aadhaar_seeding_status?: string;
      full_name?: string;
      name?: string;
      dob?: string;
      date_of_birth?: string;
      message?: string;
      error_msg?: string;
    }>({
      creds,
      endpoint: "/v3/client/kyc/fetch_id_data/PAN",
      method: "POST",
      idempotencyKey: input.idempotencyKey,
      actionName: "DIGIO_PAN_VERIFY",
      useKycCredentials: true,
      body: {
        id_no: normalizedPan,
        name: input.fullName.trim(),
        dob: dobDmy,
        unique_request_id: uniqueReqId,
      },
    });

    const data = apiRes.data || {};
    const refId = data.id || data.reference_id || uniqueReqId || null;

    if (!apiRes.ok) {
      return {
        provider: "DIGIO_KYC",
        mode: "LIVE",
        status: apiRes.status === 400 ? "INVALID" : "FAILED",
        panMatch: false,
        dobMatch: false,
        nameMatchScore: 0,
        providerRef: refId,
        failureReason:
          data.message || data.error_msg || `Digio PAN API returned HTTP ${apiRes.status}`,
        meta: { httpStatus: apiRes.status, environment: creds.environment, latencyMs: apiRes.latencyMs },
      };
    }

    const statusUpper = String(data.status || "").trim().toUpperCase();
    const isValid =
      data.valid !== false &&
      statusUpper !== "INVALID" &&
      statusUpper !== "NOT_FOUND" &&
      (data.valid === true || ["VALID", "ACTIVE", "VERIFIED", "EXISTING"].includes(statusUpper));

    if (!isValid) {
      return {
        provider: "DIGIO_KYC",
        mode: "LIVE",
        status: "INVALID",
        panMatch: false,
        dobMatch: false,
        nameMatchScore: 0,
        providerRef: refId,
        failureReason: data.message || "PAN does not exist or is inactive in Income Tax database.",
        meta: { httpStatus: apiRes.status, status: statusUpper, environment: creds.environment },
      };
    }

    const returnedDob = normalizeDobToIso(data.dob || data.date_of_birth);
    const rawDobMatch =
      typeof data.date_of_birth_match === "boolean"
        ? data.date_of_birth_match
        : typeof data.dob_match === "boolean"
          ? data.dob_match
          : null;
    const dobMatch =
      rawDobMatch !== null
        ? rawDobMatch
        : returnedDob
          ? returnedDob === inputDobIso
          : false;

    const returnedName = data.full_name || data.name || "";
    const hasNameMatchBool = typeof data.name_as_per_pan_match === "boolean";
    const nameMatchScore = returnedName
      ? computeNameSimilarity(returnedName, input.fullName)
      : hasNameMatchBool
        ? data.name_as_per_pan_match
          ? 1
          : 0.2
        : 0;
    const namePass = returnedName
      ? hasNameMatchBool
        ? Boolean(data.name_as_per_pan_match) || nameMatchScore >= 0.9
        : nameMatchScore >= 0.7
      : hasNameMatchBool
        ? Boolean(data.name_as_per_pan_match)
        : false;

    if (!dobMatch || !namePass) {
      const failureReason =
        !dobMatch && !namePass
          ? "PAN Name and Date of Birth both do not match official Income Tax / Digio records. Please check your PAN card."
          : !dobMatch
            ? "Date of Birth entered does not match official Income Tax / Digio PAN records."
            : "Name entered does not match the registered PAN holder name in Income Tax / Digio records.";
      return {
        provider: "DIGIO_KYC",
        mode: "LIVE",
        status: "MISMATCH",
        panMatch: true,
        dobMatch,
        nameMatchScore,
        providerRef: refId,
        failureReason,
        meta: {
          httpStatus: apiRes.status,
          environment: creds.environment,
          latencyMs: apiRes.latencyMs,
          aadhaarSeedingStatus: data.aadhaar_seeding_status ?? null,
          category: data.category ?? null,
        },
      };
    }

    return {
      provider: "DIGIO_KYC",
      mode: "LIVE",
      status: "VERIFIED",
      panMatch: true,
      dobMatch: true,
      nameMatchScore,
      providerRef: refId,
      meta: {
        httpStatus: apiRes.status,
        environment: creds.environment,
        latencyMs: apiRes.latencyMs,
        panMasked: maskPanValue(normalizedPan),
        aadhaarSeedingStatus: data.aadhaar_seeding_status ?? null,
        category: data.category ?? null,
      },
    };
  }

  /**
   * Step 2a: Digio KRA KYC Search [CVL / NDML / CAMS] + Document Fetch & Download.
   */
  async fetchKraStatus(params: {
    panNumber: string;
    dob: string;
    idempotencyKey: string;
    acceptableStatuses: string[];
    kraAgency?: KraAgencyChoice;
    fullName?: string;
    mobile?: string;
  }): Promise<DigioKraFetchResult> {
    const creds = await this.getCredentials();
    const normalizedPan = params.panNumber.trim().toUpperCase();
    const requestedAgency: KraAgencyChoice = params.kraAgency || "AUTO";

    if (creds.provider === "sandbox") {
      const lastChar = normalizedPan.charAt(9);
      const ref = `DIGIO-SBX-KRA-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      const simAgency =
        requestedAgency !== "AUTO"
          ? requestedAgency
          : lastChar === "D"
            ? "NDML"
            : lastChar === "C"
              ? "CAMS"
              : "CVL";

      if (["N", "K", "R"].includes(lastChar)) {
        return {
          provider: "DIGIO_SANDBOX_KRA",
          mode: "SANDBOX",
          outcome: "KYC_MISSING_OR_INCOMPLETE",
          kraStatusCode: "KYC NOT REGISTERED (SANDBOX)",
          kraAgency: simAgency,
          kraReference: ref,
          digioRequestId: ref,
          isAcceptable: false,
          meta: {
            environment: creds.environment,
            testMode: true,
            searchedAgencies: requestedAgency === "AUTO" ? ["CVL", "NDML", "CAMS"] : [simAgency],
          },
        };
      }

      const pdfBuf = await buildKraDossierPdfBuffer({
        panMasked: maskPanValue(normalizedPan),
        fullName: params.fullName || null,
        dob: params.dob,
        kraAgency: simAgency,
        kraStatusCode: "KYC VALIDATED",
        kraReference: ref,
        mode: "SANDBOX",
        provider: "DIGIO_SANDBOX_KRA",
        fetchedAtIso: new Date().toISOString(),
        rawSummary: {
          searchedAgencies: requestedAgency === "AUTO" ? ["CVL", "NDML", "CAMS"] : [simAgency],
          matchedAgency: simAgency,
          testMode: true,
        },
      });
      const fileName = `KRA_${simAgency}_${maskPanValue(normalizedPan).replace(/[^A-Z0-9]/gi, "")}.pdf`;
      const savedDoc = savePrivateFile("kyc", fileName, pdfBuf);

      return {
        provider: "DIGIO_SANDBOX_KRA",
        mode: "SANDBOX",
        outcome: "KYC_EXISTING_FOUND",
        kraStatusCode: "KYC VALIDATED",
        kraAgency: simAgency,
        kraReference: ref,
        digioRequestId: ref,
        isAcceptable: true,
        kraDocumentStorageKey: savedDoc.storageKey,
        kraDocumentFileName: fileName,
        kraDocumentMimeType: "application/pdf",
        kraDocumentSha256: savedDoc.sha256,
        solicitedName: params.fullName || null,
        solicitedDob: params.dob,
        meta: {
          environment: creds.environment,
          testMode: true,
          searchedAgencies: requestedAgency === "AUTO" ? ["CVL", "NDML", "CAMS"] : [simAgency],
          matchedAgency: simAgency,
          kraDocumentStorageKey: savedDoc.storageKey,
        },
      };
    }

    if (!kycCredsConfigured(creds)) {
      return {
        provider: "DIGIO_KRA",
        mode: "LIVE",
        outcome: "NOT_CONFIGURED",
        kraStatusCode: "NOT_CONFIGURED",
        kraAgency: null,
        kraReference: null,
        digioRequestId: null,
        isAcceptable: false,
        failureReason: "Digio KRA credentials missing.",
        meta: { environment: creds.environment },
      };
    }

    const inputDobIso = normalizeDobToIso(params.dob) ?? params.dob.trim();
    const dobDmy = toDigioDmyDate(inputDobIso);
    const dobDash = dobDmy.replace(/\//g, "-");
    const uniqueReqId = params.idempotencyKey.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48);
    const agenciesToSearch: Array<"CVL" | "NDML" | "CAMS"> =
      requestedAgency === "AUTO" ? ["CVL", "NDML", "CAMS"] : [requestedAgency];

    type DigioKraApiShape = {
      id?: string;
      reference_id?: string;
      internal_reference?: string;
      ref_no?: string;
      kra_status?: string;
      kyc_status?: string;
      status?: string;
      kra_name?: string;
      kra_code?: string;
      service_provider?: string;
      full_name?: string;
      name?: string;
      dob?: string;
      file_id?: string;
      message?: string;
    };

    const searchedResults: Array<{ agency: string; httpStatus: number; statusCode: string }> = [];
    let bestRes: { agency: string; apiRes: DigioApiCallResult<DigioKraApiShape>; rawCode: string } | null =
      null;

    // 1. Primary unified lookup: /v3/client/kyc/kra/v2/get_pan_status (when AUTO)
    if (requestedAgency === "AUTO") {
      const primaryRes = await this.callApi<DigioKraApiShape>({
        creds,
        endpoint: "/v3/client/kyc/kra/v2/get_pan_status",
        method: "POST",
        idempotencyKey: `${params.idempotencyKey}_primary`,
        actionName: "DIGIO_KRA_GET_PAN_STATUS",
        useKycCredentials: true,
        body: {
          pan_no: normalizedPan,
          dob: dobDmy,
          fetch_type: "E",
          unique_request_id: uniqueReqId,
        },
      });
      if (primaryRes.ok && primaryRes.data) {
        const rawCode = String(
          primaryRes.data.kra_status || primaryRes.data.kyc_status || primaryRes.data.status || "UNKNOWN"
        )
          .trim()
          .toUpperCase();
        const detectedAgency = String(
          primaryRes.data.kra_name || primaryRes.data.kra_code || primaryRes.data.service_provider || "CVL"
        )
          .trim()
          .toUpperCase();
        searchedResults.push({
          agency: detectedAgency,
          httpStatus: primaryRes.status,
          statusCode: rawCode,
        });
        bestRes = { agency: detectedAgency, apiRes: primaryRes, rawCode };
      }
    }

    const bestAcceptable = bestRes
      ? params.acceptableStatuses.some(
        (s) => bestRes!.rawCode === s || bestRes!.rawCode.includes(s)
      )
      : false;

    // 2. Agency-specific search [CVL / NDML / CAMS] via /v3/client/kyc/kra/download_pan
    if (!bestAcceptable) {
      for (const agency of agenciesToSearch) {
        const agencyRes = await this.callApi<DigioKraApiShape>({
          creds,
          endpoint: "/v3/client/kyc/kra/download_pan",
          method: "POST",
          idempotencyKey: `${params.idempotencyKey}_${agency}`,
          actionName: `DIGIO_KRA_DOWNLOAD_PAN_${agency}`,
          useKycCredentials: true,
          body: {
            pan_no: normalizedPan,
            dob: dobDmy,
            fetch_type: "I",
            unique_request_id: `${uniqueReqId}_${agency}`.slice(0, 48),
            service_provider: agency,
            ...(params.mobile ? { mobile: params.mobile } : {}),
          },
        });
        if (agencyRes.ok && agencyRes.data) {
          const rawCode = String(
            agencyRes.data.kra_status ||
            agencyRes.data.kyc_status ||
            agencyRes.data.status ||
            "UNKNOWN"
          )
            .trim()
            .toUpperCase();
          const detectedAgency = String(
            agencyRes.data.kra_name || agencyRes.data.kra_code || agency
          )
            .trim()
            .toUpperCase();
          searchedResults.push({ agency: detectedAgency, httpStatus: agencyRes.status, statusCode: rawCode });
          bestRes = { agency: detectedAgency, apiRes: agencyRes, rawCode };
          const okNow = params.acceptableStatuses.some(
            (s) => rawCode === s || rawCode.includes(s)
          );
          if (okNow) break;
        } else {
          searchedResults.push({
            agency,
            httpStatus: agencyRes.status,
            statusCode: `HTTP_${agencyRes.status}`,
          });
        }
      }
    }

    if (!bestRes || !bestRes.apiRes.ok || !bestRes.apiRes.data) {
      return {
        provider: "DIGIO_KRA",
        mode: "LIVE",
        outcome: "API_UNAVAILABLE",
        kraStatusCode: bestRes?.rawCode || searchedResults[0]?.statusCode || "HTTP_503",
        kraAgency: requestedAgency === "AUTO" ? "CVL/NDML/CAMS" : requestedAgency,
        kraReference: null,
        digioRequestId: null,
        isAcceptable: false,
        failureReason:
          bestRes?.apiRes.data?.message ||
          `Digio KRA lookup across ${agenciesToSearch.join("/")} failed.`,
        meta: {
          environment: creds.environment,
          searchedResults,
        },
      };
    }

    const d = bestRes.apiRes.data;
    const rawCode = bestRes.rawCode;
    const isAcceptable = params.acceptableStatuses.some(
      (s) => rawCode === s || rawCode.includes(s)
    );
    const refId = d.id || d.reference_id || d.internal_reference || d.ref_no || null;

    let kraDocumentStorageKey: string | null = null;
    let kraDocumentFileName: string | null = null;
    let kraDocumentMimeType: string | null = null;
    let kraDocumentSha256: string | null = null;

    if (isAcceptable) {
      const docDownload = await this.downloadKraDocument({
        panNumber: normalizedPan,
        dobDash,
        refNo: d.internal_reference || d.ref_no || refId || undefined,
        kraCode: d.kra_code || bestRes.agency,
        serviceProvider: bestRes.agency,
        fileId: d.file_id,
      });

      if (docDownload.ok && docDownload.buffer && docDownload.buffer.byteLength > 0) {
        const ext = docDownload.contentType?.includes("pdf")
          ? "pdf"
          : docDownload.contentType?.includes("zip")
            ? "zip"
            : docDownload.contentType?.includes("png")
              ? "png"
              : docDownload.contentType?.includes("jpeg") || docDownload.contentType?.includes("jpg")
                ? "jpg"
                : "bin";
        const fname = `KRA_${bestRes.agency}_${maskPanValue(normalizedPan).replace(/[^A-Z0-9]/gi, "")}.${ext}`;
        const saved = savePrivateFile("kyc", fname, docDownload.buffer);
        kraDocumentStorageKey = saved.storageKey;
        kraDocumentFileName = fname;
        kraDocumentMimeType = docDownload.contentType || "application/pdf";
        kraDocumentSha256 = saved.sha256;
      } else {
        const dossierBuf = await buildKraDossierPdfBuffer({
          panMasked: maskPanValue(normalizedPan),
          fullName: d.full_name || d.name || params.fullName || null,
          dob: d.dob || params.dob,
          kraAgency: bestRes.agency,
          kraStatusCode: rawCode,
          kraReference: refId,
          mode: "LIVE",
          provider: "DIGIO_KRA",
          fetchedAtIso: new Date().toISOString(),
          rawSummary: maskSensitivePayload(d) as Record<string, unknown>,
        });
        const fname = `KRA_${bestRes.agency}_${maskPanValue(normalizedPan).replace(/[^A-Z0-9]/gi, "")}_Dossier.pdf`;
        const saved = savePrivateFile("kyc", fname, dossierBuf);
        kraDocumentStorageKey = saved.storageKey;
        kraDocumentFileName = fname;
        kraDocumentMimeType = "application/pdf";
        kraDocumentSha256 = saved.sha256;
      }
    }

    return {
      provider: "DIGIO_KRA",
      mode: "LIVE",
      outcome: isAcceptable ? "KYC_EXISTING_FOUND" : "KYC_MISSING_OR_INCOMPLETE",
      kraStatusCode: rawCode,
      kraAgency: bestRes.agency,
      kraReference: refId,
      digioRequestId: refId,
      isAcceptable,
      kraDocumentStorageKey,
      kraDocumentFileName,
      kraDocumentMimeType,
      kraDocumentSha256,
      solicitedName: d.full_name || d.name || null,
      solicitedDob: d.dob || null,
      failureReason: isAcceptable
        ? undefined
        : `Existing KRA status (${rawCode}) requires fresh End-to-End KYC (Aadhaar + PAN + Selfie w/ Geo).`,
      meta: {
        httpStatus: bestRes.apiRes.status,
        kraName: d.kra_name || bestRes.agency,
        searchedResults,
        kraDocumentStorageKey,
        environment: creds.environment,
        latencyMs: bestRes.apiRes.latencyMs,
      },
    };
  }

  /**
   * Downloads scanned KYC document from Digio KRA Download Document API
   * (`POST /v3/client/kyc/kra/download_document` or `GET /client/kyc/v2/media/{file_id}`).
   */
  async downloadKraDocument(params: {
    panNumber: string;
    dobDash?: string;
    refNo?: string;
    kraCode?: string;
    serviceProvider?: string;
    fileId?: string;
  }): Promise<{ ok: boolean; status: number; buffer: Buffer | null; contentType: string | null }> {
    const creds = await this.getCredentials();
    if (!kycCredsConfigured(creds)) {
      return { ok: false, status: 400, buffer: null, contentType: null };
    }

    if (params.fileId) {
      const media = await this.downloadDigiKycMedia(params.fileId);
      if (media.ok && media.buffer) return media;
    }

    const mappedProvider =
      params.serviceProvider?.toUpperCase().includes("NDML")
        ? "NDML"
        : params.serviceProvider?.toUpperCase().includes("CAMS")
          ? "CAMS"
          : "CVL";
    const mappedKraCode =
      params.kraCode?.toUpperCase().includes("NDML")
        ? "NDML"
        : params.kraCode?.toUpperCase().includes("CAMS")
          ? "CAMS"
          : "CVLKRA";

    const url = `${creds.baseUrl}/v3/client/kyc/kra/download_document`;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${buildBasicAuthHeader(creds, true)}`,
        },
        body: JSON.stringify({
          pan_no: params.panNumber.trim().toUpperCase(),
          ...(params.dobDash ? { dob: params.dobDash } : {}),
          ...(params.refNo ? { ref_no: params.refNo } : {}),
          kraCode: mappedKraCode,
          serviceProvider: mappedProvider,
        }),
      });
      const contentType = res.headers.get("content-type");
      const rawBuf = res.ok ? Buffer.from(await res.arrayBuffer()) : null;
      const looksBinary =
        Boolean(rawBuf && rawBuf.byteLength > 0) &&
        !String(contentType || "").toLowerCase().includes("application/json");
      logDigioAudit(res.ok ? "info" : "warn", "DIGIO_KRA_DOWNLOAD_DOCUMENT", {
        environment: creds.environment,
        mappedProvider,
        mappedKraCode,
        httpStatus: res.status,
        looksBinary,
        bytes: rawBuf?.byteLength ?? 0,
      });
      return {
        ok: res.ok && looksBinary,
        status: res.status,
        buffer: looksBinary ? rawBuf : null,
        contentType,
      };
    } catch {
      return { ok: false, status: 503, buffer: null, contentType: null };
    }
  }

  /**
   * Step 2b: Initiates a Digio DigiLocker / DigiKYC workflow session.
   */
  async createDigiLockerKycRequest(params: {
    clientId: string;
    fullName: string;
    email: string;
    mobile: string;
    idempotencyKey: string;
    callbackUrl: string;
    apiUrlOverride?: string;
  }): Promise<DigioKycSessionResult> {
    const creds = await this.getCredentials();

    if (creds.provider === "none") {
      return {
        provider: "NONE",
        mode: "NONE",
        status: "PENDING_MANUAL_VERIFICATION",
        digioRequestId: null,
        authorizationUrl: null,
        message: "Digio DigiKYC is disabled. Marked Pending Manual Verification.",
      };
    }

    if (creds.provider === "sandbox" && !creds.clientId) {
      const ref = `KID_SBX_${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
      return {
        provider: "DIGIO_SANDBOX",
        mode: "SANDBOX",
        status: "IN_PROGRESS",
        digioRequestId: ref,
        authorizationUrl: null,
        message:
          "TEST MODE (Digio DigiKYC Sandbox): Complete the guided DigiLocker KYC steps below.",
      };
    }

    if (!kycCredsConfigured(creds)) {
      return {
        provider: "DIGIO_KYC",
        mode: "LIVE",
        status: "PENDING_MANUAL_VERIFICATION",
        digioRequestId: null,
        authorizationUrl: null,
        message: "Digio credentials incomplete; falling back to Pending Manual Verification.",
      };
    }

    const endpoint =
      params.apiUrlOverride && params.apiUrlOverride.startsWith("http")
        ? params.apiUrlOverride.replace(creds.baseUrl, "") || "/client/kyc/v2/request/with_template"
        : "/client/kyc/v2/request/with_template";

    const customerIdentifier = (params.mobile || params.email).trim();
    const requestKyc = async (templateName: string) =>
      this.callApi<{
        id?: string;
        reference_id?: string;
        access_token?: { id?: string; entity_id?: string; valid_till?: string };
        message?: string;
      }>({
        creds,
        endpoint,
        method: "POST",
        idempotencyKey: params.idempotencyKey,
        actionName: "DIGIO_DIGIKYC_INIT",
        useKycCredentials: true,
        body: {
          customer_identifier: customerIdentifier,
          customer_name: params.fullName,
          reference_id: params.idempotencyKey,
          template_name: templateName,
          notify_customer: false,
          generate_access_token: true,
          request_details: {},
          ...(params.callbackUrl ? { redirect_url: params.callbackUrl } : {}),
        },
      });

    const configuredTemplate = creds.kycTemplateName || "DIGILOCKER_AADHAAR_PAN";
    let apiRes = await requestKyc(configuredTemplate);
    if (!apiRes.ok && apiRes.status === 404 && configuredTemplate === "DIGILOCKER_KYC") {
      apiRes = await requestKyc("DIGILOCKER_AADHAAR_PAN");
    }

    if (!apiRes.ok || !apiRes.data?.id) {
      return {
        provider: "DIGIO_KYC",
        mode: "LIVE",
        status: "PENDING_MANUAL_VERIFICATION",
        digioRequestId: null,
        authorizationUrl: null,
        message:
          apiRes.data?.message ||
          `Digio DigiKYC returned HTTP ${apiRes.status}. Marked Pending Manual Verification.`,
      };
    }

    const requestId = apiRes.data.id;
    const accessTokenId = apiRes.data.access_token?.id || null;
    const gatewayHost = resolveGatewayHost(creds.environment);
    const tokenQuery = accessTokenId ? `&token_id=${encodeURIComponent(accessTokenId)}` : "";
    const authUrl = `${gatewayHost}/#/gateway/login/${encodeURIComponent(requestId)}/${encodeURIComponent(params.idempotencyKey)}/${encodeURIComponent(customerIdentifier)}?redirect_url=${encodeURIComponent(params.callbackUrl)}${tokenQuery}`;

    return {
      provider: "DIGIO_KYC",
      mode: "LIVE",
      status: "IN_PROGRESS",
      digioRequestId: requestId,
      authorizationUrl: authUrl,
      accessToken: accessTokenId,
      message: "Digio DigiLocker KYC session initialized.",
    };
  }

  /**
   * DigiKYC Detail API: POST /client/kyc/v2/{KID}/response
   */
  async getDigiKycDetails(kycRequestId: string): Promise<DigioApiCallResult> {
    const creds = await this.getCredentials();
    if (!kycCredsConfigured(creds)) {
      return {
        ok: false,
        status: 400,
        data: { message: "Digio KYC credentials incomplete" },
        rawText: "",
        latencyMs: 0,
      };
    }
    return this.callApi({
      creds,
      endpoint: `/client/kyc/v2/${encodeURIComponent(kycRequestId)}/response`,
      method: "POST",
      body: {},
      actionName: "DIGIO_DIGIKYC_DETAILS",
      useKycCredentials: true,
    });
  }

  /**
   * DigiKYC Download API: GET /client/kyc/v2/media/{file_id}
   */
  async downloadDigiKycMedia(
    fileId: string,
    opts?: { docType?: string; xml?: boolean }
  ): Promise<{ ok: boolean; status: number; buffer: Buffer | null; contentType: string | null }> {
    const creds = await this.getCredentials();
    const qs = new URLSearchParams();
    if (opts?.docType) qs.set("doc_type", opts.docType);
    if (opts?.xml !== undefined) qs.set("xml", String(opts.xml));
    const query = qs.toString() ? `?${qs.toString()}` : "";
    const url = `${creds.baseUrl}/client/kyc/v2/media/${encodeURIComponent(fileId)}${query}`;
    const res = await fetch(url, {
      method: "GET",
      headers: { Authorization: `Basic ${buildBasicAuthHeader(creds, true)}` },
    });
    const contentType = res.headers.get("content-type");
    const buffer = res.ok ? Buffer.from(await res.arrayBuffer()) : null;
    logDigioAudit(res.ok ? "info" : "warn", "DIGIO_DIGIKYC_MEDIA_DOWNLOAD", {
      environment: creds.environment,
      fileId,
      httpStatus: res.status,
      bytes: buffer?.byteLength ?? 0,
    });
    return { ok: res.ok, status: res.status, buffer, contentType };
  }

  /**
   * DigiKYC Approval API: POST /client/kyc/v2/request/{KID}/manage_approval
   */
  async manageDigiKycApproval(
    kycRequestId: string,
    status: "approved" | "rejected" = "approved"
  ): Promise<DigioApiCallResult> {
    const creds = await this.getCredentials();
    return this.callApi({
      creds,
      endpoint: `/client/kyc/v2/request/${encodeURIComponent(kycRequestId)}/manage_approval`,
      method: "POST",
      body: { status },
      actionName: "DIGIO_DIGIKYC_MANAGE_APPROVAL",
      useKycCredentials: true,
    });
  }

  /**
   * DigiKYC Reattempt API: POST /client/kyc/v2/request/{request_id}/reattempt
   */
  async reattemptDigiKyc(params: {
    kycRequestId: string;
    actionIds: string[];
    reason: string;
    notifyCustomer?: boolean;
  }): Promise<DigioApiCallResult> {
    const creds = await this.getCredentials();
    return this.callApi({
      creds,
      endpoint: `/client/kyc/v2/request/${encodeURIComponent(params.kycRequestId)}/reattempt`,
      method: "POST",
      body: {
        action_ids: params.actionIds,
        reason: params.reason,
        notify_customer: params.notifyCustomer ?? true,
      },
      actionName: "DIGIO_DIGIKYC_REATTEMPT",
      useKycCredentials: true,
    });
  }

  /**
   * Token Regeneration API: POST /user/auth/generate_token
   */
  async regenerateDigioToken(
    entityId: string,
    useKycCredentials = true
  ): Promise<DigioApiCallResult<{ id?: string; entity_id?: string; valid_till?: string }>> {
    const creds = await this.getCredentials();
    return this.callApi({
      creds,
      endpoint: "/user/auth/generate_token",
      method: "POST",
      body: { entity_id: entityId },
      actionName: "DIGIO_TOKEN_REGENERATE",
      useKycCredentials,
    });
  }

  /**
   * Step 3: Uploads MITC / Agreement PDF to Digio DigiSign for Aadhaar eSign.
   */
  async createDocumentSigningRequest(
    input: DigioDocumentSignInput
  ): Promise<DigioDocumentSignResult> {
    const creds = await this.getCredentials();
    const appUrl = resolvePublicAppUrl();

    if (creds.provider === "none") {
      return {
        provider: "NONE",
        mode: "NONE",
        status: "NOT_CONFIGURED",
        digioDocumentId: null,
        signingUrl: null,
        auditTrailUrl: null,
        expiresAt: null,
        failureReason:
          "Digio eSign is NOT CONFIGURED. Configure Digio credentials in Admin Panel -> Integrations.",
      };
    }

    if (creds.provider === "sandbox") {
      const docId = `SBX_DIGIO_${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
      const tokenQs = input.callbackUrl
        ? `?callback=${encodeURIComponent(input.callbackUrl)}`
        : "";
      return {
        provider: "DIGIO_SANDBOX",
        mode: "SANDBOX",
        status: "SENT",
        digioDocumentId: docId,
        signingUrl: `${appUrl}/esign-sandbox/${encodeURIComponent(docId)}${tokenQs}`,
        auditTrailUrl: `${appUrl}/esign-sandbox/${encodeURIComponent(docId)}?audit=1`,
        expiresAt: new Date(Date.now() + 72 * 3600 * 1000),
      };
    }

    if (!creds.clientId || !creds.clientSecret) {
      return {
        provider: "DIGIO",
        mode: "LIVE",
        status: "NOT_CONFIGURED",
        digioDocumentId: null,
        signingUrl: null,
        auditTrailUrl: null,
        expiresAt: null,
        failureReason: "Digio credentials (DIGIO_CLIENT_ID / DIGIO_CLIENT_SECRET) missing.",
      };
    }

    try {
      const pdfBuffer = fs.readFileSync(resolveStoragePath(input.unsignedStorageKey));
      const signerIdentifier = (input.signerEmail || input.signerMobile).trim();
      const expireInDays = input.expireInDays ?? 10;
      const pageCount = await resolvePdfPageCount(pdfBuffer, 12);
      const defaultSignCoordinates = buildAllPageSignCoordinates(signerIdentifier, pageCount);
      const signCoordinates = input.signCoordinates || defaultSignCoordinates;
      const displayOnPage = input.displayOnPage ?? "Custom";

      const apiRes = await this.callApi<{
        id?: string;
        authentication_url?: string;
        access_token?: { id?: string };
        signing_parties?: Array<{ authentication_url?: string; identifier?: string }>;
        message?: string;
      }>({
        creds,
        endpoint: "/v2/client/document/uploadpdf",
        method: "POST",
        idempotencyKey: input.idempotencyKey,
        actionName: "DIGIO_SIGN_UPLOAD_PDF",
        body: {
          signers: [
            {
              identifier: signerIdentifier,
              name: input.signerName,
              sign_type: "aadhaar",
              reason: "SEBI Research Analyst Client MITC Agreement & Consent Aadhaar eSign",
            },
          ],
          expire_in_days: expireInDays,
          display_on_page: displayOnPage,
          notify_signers: input.notifySigners ?? true,
          send_sign_link: input.sendSignLink ?? true,
          include_authentication_url: "true",
          generate_access_token: true,
          file_name: `${input.agreementCode}_v${input.versionNumber}.pdf`,
          file_data: pdfBuffer.toString("base64"),
          sign_coordinates: signCoordinates,
        },
      });

      if (!apiRes.ok || !apiRes.data?.id) {
        return {
          provider: "DIGIO",
          mode: "LIVE",
          status: "FAILED",
          digioDocumentId: null,
          signingUrl: null,
          auditTrailUrl: null,
          expiresAt: null,
          failureReason: apiRes.data?.message || `Digio API error HTTP ${apiRes.status}`,
        };
      }

      const docId = apiRes.data.id;
      const gatewayHost = resolveGatewayHost(creds.environment);
      const accessTokenId = apiRes.data.access_token?.id || null;
      const tokenQuery = accessTokenId ? `&token_id=${encodeURIComponent(accessTokenId)}` : "";
      const gatewayUrl = input.callbackUrl
        ? `${gatewayHost}/#/gateway/login/${encodeURIComponent(docId)}/${encodeURIComponent(input.idempotencyKey)}/${encodeURIComponent(signerIdentifier)}?redirect_url=${encodeURIComponent(input.callbackUrl)}${tokenQuery}`
        : `${gatewayHost}/#/gateway/login/${encodeURIComponent(docId)}/${encodeURIComponent(input.idempotencyKey)}/${encodeURIComponent(signerIdentifier)}`;
      const partyUrl = input.callbackUrl
        ? gatewayUrl
        : apiRes.data.signing_parties?.[0]?.authentication_url ||
          apiRes.data.authentication_url ||
          gatewayUrl;

      return {
        provider: "DIGIO",
        mode: "LIVE",
        status: "SENT",
        digioDocumentId: docId,
        signingUrl: partyUrl,
        auditTrailUrl: `${creds.baseUrl}/v2/client/document/audit_trail?document_id=${encodeURIComponent(docId)}`,
        expiresAt: new Date(Date.now() + expireInDays * 24 * 3600 * 1000),
        accessToken: apiRes.data.access_token?.id || null,
      };
    } catch (err) {
      logDigioAudit("error", "DIGIO_SIGN_UPLOAD_EXCEPTION", {
        agreementId: input.agreementId,
        error: err instanceof Error ? err.message : "unknown",
      });
      return {
        provider: "DIGIO",
        mode: "LIVE",
        status: "FAILED",
        digioDocumentId: null,
        signingUrl: null,
        auditTrailUrl: null,
        expiresAt: null,
        failureReason: `Digio upload failed: ${err instanceof Error ? err.message : "unknown"}`,
      };
    }
  }

  /**
   * DigiSign Detail API: GET /v2/client/document/{document_id}
   * Fetches document status and Aadhaar signatory details (to be called after webhook or manual sync).
   */
  async getDocumentDetails(digioDocumentId: string): Promise<
    DigioApiCallResult<{
      id?: string;
      agreement_status?: string;
      file_name?: string;
      signing_parties?: Array<{
        name?: string;
        identifier?: string;
        status?: string;
        type?: string;
        signature_type?: string;
        pki_signature_details?: Record<string, unknown>;
      }>;
      sign_request_details?: Record<string, unknown>;
      message?: string;
    }>
  > {
    const creds = await this.getCredentials();
    return this.callApi({
      creds,
      endpoint: `/v2/client/document/${encodeURIComponent(digioDocumentId)}`,
      method: "GET",
      actionName: "DIGIO_SIGN_DOCUMENT_DETAIL",
    });
  }

  /**
   * DigiSign Cancel API: POST /v2/client/document/{document_id}/cancel (with GET fallback on 405)
   */
  async cancelDocumentSigning(digioDocumentId: string): Promise<DigioApiCallResult> {
    const creds = await this.getCredentials();
    const endpoint = `/v2/client/document/${encodeURIComponent(digioDocumentId)}/cancel`;
    const postRes = await this.callApi<Record<string, unknown>>({
      creds,
      endpoint,
      method: "POST",
      actionName: "DIGIO_SIGN_CANCEL",
    });
    if (postRes.ok || postRes.status !== 405) {
      return postRes;
    }
    return this.callApi<Record<string, unknown>>({
      creds,
      endpoint,
      method: "GET",
      actionName: "DIGIO_SIGN_CANCEL_GET",
    });
  }

  /**
   * Zero-side-effect live handshake check against Digio Sandbox/Production endpoints.
   * Uses a non-existent probe ID so Digio returns 400/404 if Basic Auth succeeded, or 401/403 if keys failed.
   */
  async testConnectivity(): Promise<DigioConnectivityCheckResult> {
    const creds = await this.getCredentials();
    const kycPair = resolveBasicCredentials(creds, true);
    const hasSign = Boolean(creds.clientId && creds.clientSecret);
    const hasKyc = Boolean(kycPair.clientId && kycPair.clientSecret);
    const separateCredentials = Boolean(creds.kycClientId && creds.kycClientSecret);

    const evaluateProbe = (configured: boolean, res: DigioApiCallResult<unknown> | null) => {
      if (!configured || !res) {
        return {
          configured: false,
          reachable: false,
          authenticated: false,
          httpStatus: 0,
          latencyMs: 0,
          message: "Credentials not configured",
        };
      }
      if (res.status === 503) {
        return {
          configured: true,
          reachable: false,
          authenticated: false,
          httpStatus: 503,
          latencyMs: res.latencyMs,
          message: `Cannot reach ${creds.baseUrl} (network/TLS error)`,
        };
      }
      if (res.status === 401 || res.status === 403) {
        return {
          configured: true,
          reachable: true,
          authenticated: false,
          httpStatus: res.status,
          latencyMs: res.latencyMs,
          message: `Basic Auth rejected by Digio (HTTP ${res.status})`,
        };
      }
      return {
        configured: true,
        reachable: true,
        authenticated: true,
        httpStatus: res.status,
        latencyMs: res.latencyMs,
        message: `Reachable & authenticated against ${creds.baseUrl} (HTTP ${res.status})`,
      };
    };

    const [signProbe, kycProbe] = await Promise.all([
      hasSign
        ? this.callApi({
          creds,
          endpoint: "/v2/client/document/DID_CONNECTIVITY_CHECK",
          method: "GET",
          actionName: "DIGIO_SIGN_HEALTH_PROBE",
        })
        : Promise.resolve(null),
      hasKyc
        ? this.callApi({
          creds,
          endpoint: "/client/kyc/v2/KID_CONNECTIVITY_CHECK/response",
          method: "POST",
          body: {},
          actionName: "DIGIO_KYC_HEALTH_PROBE",
          useKycCredentials: true,
        })
        : Promise.resolve(null),
    ]);

    return {
      environment: creds.environment,
      baseUrl: creds.baseUrl,
      provider: creds.provider,
      digiSign: evaluateProbe(hasSign, signProbe),
      digiKyc: {
        ...evaluateProbe(hasKyc, kycProbe),
        separateCredentials,
      },
    };
  }

  /**
   * Downloads signed PDF bytes from Digio DigiSign Download API.
   */
  async fetchSignedDocumentBuffer(digioDocumentId: string): Promise<Buffer> {
    const creds = await this.getCredentials();
    const authHeader = buildBasicAuthHeader(creds, false);
    const url = `${creds.baseUrl}/v2/client/document/download?document_id=${encodeURIComponent(digioDocumentId)}`;
    const res = await fetch(url, {
      headers: { Authorization: `Basic ${authHeader}` },
    });
    if (!res.ok) {
      throw new Error(`Failed to download signed PDF from Digio: HTTP ${res.status}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    logDigioAudit("info", "DIGIO_SIGNED_PDF_DOWNLOADED", {
      digioDocumentId,
      environment: creds.environment,
      bytes: buf.byteLength,
    });
    return buf;
  }

  async resolveAuditTrailEndpoint(digioDocumentId: string): Promise<string> {
    const creds = await this.getCredentials();
    return `${creds.baseUrl}/v2/client/document/audit_trail?document_id=${encodeURIComponent(digioDocumentId)}`;
  }

  verifyWebhookSignature(
    rawBody: string,
    receivedSignature: string | null,
    mode: "LIVE" | "SANDBOX",
    overrideSecret?: string
  ): boolean {
    const secret =
      overrideSecret ||
      process.env.DIGIO_WEBHOOK_SECRET ||
      (mode === "SANDBOX" ? "sandbox-digio-webhook-secret" : "");
    if (!secret || !receivedSignature) return false;

    const expectedHex = crypto
      .createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");

    const a = Buffer.from(receivedSignature.trim());
    const b = Buffer.from(expectedHex);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
}

export const defaultDigioService = new DigioService();
export function createDigioService(override?: Partial<DigioCredentials>): DigioService {
  return new DigioService(override);
}

/** Saves downloaded live signed PDF locally for 5-year SEBI archival. */
export async function saveLiveDigioSignedPdf(params: {
  digioDocumentId: string;
  agreementCode: string;
  versionNumber: number;
  service?: DigioService;
}): Promise<{ storageKey: string; sha256: string; auditTrailUrl: string }> {
  const svc = params.service || defaultDigioService;
  const signedDir = path.resolve(process.cwd(), "storage", "signed");
  fs.mkdirSync(signedDir, { recursive: true });
  const fileName = `${params.agreementCode}_v${params.versionNumber}_signed_${Date.now()}.pdf`;
  const outPath = path.join(signedDir, fileName);
  const storageKey = path.posix.join("signed", fileName);

  const buf = await svc.fetchSignedDocumentBuffer(params.digioDocumentId);
  fs.writeFileSync(outPath, buf, { mode: 0o600 });
  const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
  const auditTrailUrl = await svc.resolveAuditTrailEndpoint(params.digioDocumentId);
  return { storageKey, sha256, auditTrailUrl };
}
