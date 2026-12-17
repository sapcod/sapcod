import { prisma } from "../db";
import { decryptSensitive, encryptSensitive } from "../crypto";
import { recordAuditLog } from "../audit";
import type { IntegrationMode, IntegrationStatusItem } from "./config";

export type IntegrationKey =
  | "cashfree_pg"
  | "pinelabs_pg"
  | "pan_ocr"
  | "pan_verification"
  | "cvl_kra"
  | "new_kyc"
  | "digio_esign"
  | "email"
  | "sms"
  | "whatsapp"
  | "telegram"
  | "google_drive"
  | "google_gmail"
  | "google_meet"
  | "google_notes"
  | "google_ads"
  | "meta_ads"
  | "voice_agent"
  | "data_scraper";

export interface EffectiveIntegrationConfigs {
  cashfree_pg: {
    provider: string;
    environment: string;
    appId: string;
    secretKey: string;
    webhookSecret: string;
  };
  pinelabs_pg: {
    provider: string;
    environment: string;
    merchantId: string;
    accessCode: string;
    secretKey: string;
    webhookSecret: string;
  };
  pan_ocr: {
    provider: string;
    apiUrl: string;
    apiKey: string;
  };
  pan_verification: {
    provider: string;
    apiUrl: string;
    apiKey: string;
    clientId: string;
    clientSecret: string;
  };
  cvl_kra: {
    provider: string;
    apiUrl: string;
    username: string;
    password: string;
    posCode: string;
    aesKey: string;
    apiKey: string;
    whitelistedIp: string;
  };
  new_kyc: {
    provider: string;
    apiUrl: string;
    clientId: string;
    clientSecret: string;
    webhookSecret: string;
  };
  digio_esign: {
    provider: string;
    environment: string;
    baseUrl: string;
    clientId: string;
    clientSecret: string;
    kycClientId: string;
    kycClientSecret: string;
    webhookSecret: string;
    kycTemplateName: string;
  };
  email: {
    provider: string;
    smtpHost: string;
    smtpPort: string;
    smtpSecure: boolean;
    smtpUser: string;
    smtpPass: string;
    fromAddress: string;
    adminAlertEmail: string;
  };
  sms: {
    provider: string;
    apiUrl: string;
    apiKey: string;
    senderId: string;
  };
  whatsapp: {
    provider: string;
    apiUrl: string;
    apiToken: string;
    phoneNumberId: string;
  };
  telegram: {
    provider: string;
    botToken: string;
    defaultChatId: string;
    channelsJson: string;
  };
  google_drive: {
    provider: string;
    folderUrl: string;
    sharedDriveId: string;
    clientEmail: string;
    serviceSecret: string;
  };
  google_gmail: {
    provider: string;
    workspaceEmail: string;
    oauthClientId: string;
    oauthClientSecret: string;
    refreshToken: string;
  };
  google_meet: {
    provider: string;
    defaultRoomUrl: string;
    bookingCalendarUrl: string;
    organizerEmail: string;
  };
  google_notes: {
    provider: string;
    notesBoardUrl: string;
    defaultLabel: string;
    syncEnabled: boolean;
  };
  google_ads: {
    provider: string;
    customerId: string;
    developerToken: string;
    clientId: string;
    clientSecret: string;
    refreshToken: string;
    conversionActionId: string;
    webhookSecret: string;
    gtagId: string;
    conversionLabel: string;
    ga4MeasurementId: string;
    ga4ApiSecret: string;
  };
  meta_ads: {
    provider: string;
    adAccountId: string;
    pageId: string;
    pixelId: string;
    accessToken: string;
    appSecret: string;
    verifyToken: string;
    testEventCode: string;
  };
  voice_agent: {
    provider: string;
    apiUrl: string;
    apiKey: string;
    agentId: string;
    callerId: string;
  };
  data_scraper: {
    provider: string;
    apiUrl: string;
    apiKey: string;
    searchEngineId: string;
  };
}

const DB_SETTING_KEY = "integrations_config_v1";

const SECRET_FIELDS: Record<IntegrationKey, string[]> = {
  cashfree_pg: ["secretKey", "webhookSecret"],
  pinelabs_pg: ["accessCode", "secretKey", "webhookSecret"],
  pan_ocr: ["apiKey"],
  pan_verification: ["apiKey", "clientSecret"],
  cvl_kra: ["password", "aesKey", "apiKey"],
  new_kyc: ["clientSecret", "webhookSecret"],
  digio_esign: ["clientSecret", "kycClientSecret", "webhookSecret"],
  email: ["smtpPass"],
  sms: ["apiKey"],
  whatsapp: ["apiToken"],
  telegram: ["botToken"],
  google_drive: ["serviceSecret"],
  google_gmail: ["oauthClientSecret", "refreshToken"],
  google_meet: [],
  google_notes: [],
  google_ads: ["developerToken", "clientSecret", "refreshToken", "webhookSecret", "ga4ApiSecret"],
  meta_ads: ["accessToken", "appSecret"],
  voice_agent: ["apiKey"],
  data_scraper: ["apiKey"],
};

function envDefaults(): EffectiveIntegrationConfigs {
  const defaultMode = process.env.ALLOW_SANDBOX_MODE === "false" ? "none" : "sandbox";
  return {
    cashfree_pg: {
      provider: (process.env.CASHFREE_PG_PROVIDER || "sandbox").toLowerCase(),
      environment: (process.env.CASHFREE_PG_ENV || "sandbox").toLowerCase(),
      appId: process.env.CASHFREE_PG_APP_ID || "",
      secretKey: process.env.CASHFREE_PG_SECRET_KEY || "",
      webhookSecret: process.env.CASHFREE_PG_WEBHOOK_SECRET || "",
    },
    pinelabs_pg: {
      provider: (process.env.PINELABS_PG_PROVIDER || "sandbox").toLowerCase(),
      environment: (process.env.PINELABS_PG_ENV || "sandbox").toLowerCase(),
      merchantId: process.env.PINELABS_PG_MERCHANT_ID || "",
      accessCode: process.env.PINELABS_PG_ACCESS_CODE || "",
      secretKey: process.env.PINELABS_PG_SECRET_KEY || "",
      webhookSecret: process.env.PINELABS_PG_WEBHOOK_SECRET || "",
    },
    pan_ocr: {
      provider: (process.env.PAN_OCR_PROVIDER || "local").toLowerCase(),
      apiUrl: process.env.PAN_OCR_API_URL || "",
      apiKey: process.env.PAN_OCR_API_KEY || "",
    },
    pan_verification: {
      provider: (process.env.PAN_VERIFICATION_PROVIDER || defaultMode).toLowerCase(),
      apiUrl: process.env.PAN_VERIFICATION_API_URL || "",
      apiKey: process.env.PAN_VERIFICATION_API_KEY || "",
      clientId: process.env.PAN_VERIFICATION_CLIENT_ID || "",
      clientSecret: process.env.PAN_VERIFICATION_CLIENT_SECRET || "",
    },
    cvl_kra: {
      provider: (process.env.CVL_KRA_PROVIDER || defaultMode).toLowerCase(),
      apiUrl: process.env.CVL_KRA_API_URL || "",
      username: process.env.CVL_KRA_USERNAME || "",
      password: process.env.CVL_KRA_PASSWORD || "",
      posCode: process.env.CVL_KRA_POS_CODE || "",
      aesKey: process.env.CVL_KRA_AES_KEY || "",
      apiKey: process.env.CVL_KRA_API_KEY || "",
      whitelistedIp: process.env.CVL_KRA_WHITELISTED_IP || "",
    },
    new_kyc: {
      provider: (process.env.NEW_KYC_PROVIDER || defaultMode).toLowerCase(),
      apiUrl: process.env.NEW_KYC_API_URL || "",
      clientId: process.env.NEW_KYC_CLIENT_ID || "",
      clientSecret: process.env.NEW_KYC_CLIENT_SECRET || "",
      webhookSecret: process.env.NEW_KYC_WEBHOOK_SECRET || "",
    },
    digio_esign: {
      provider: (process.env.DIGIO_PROVIDER || defaultMode).toLowerCase(),
      environment:
        (
          process.env.DIGIO_ENVIRONMENT ||
          ((process.env.DIGIO_BASE_URL || "").includes("api.digio.in") ? "production" : "sandbox")
        ).toLowerCase(),
      baseUrl:
        process.env.DIGIO_BASE_URL ||
        ((process.env.DIGIO_ENVIRONMENT || "").toLowerCase() === "production"
          ? "https://api.digio.in"
          : "https://ext.digio.in:444"),
      clientId: process.env.DIGIO_CLIENT_ID || "",
      clientSecret: process.env.DIGIO_CLIENT_SECRET || "",
      kycClientId: process.env.DIGIO_KYC_CLIENT_ID || "",
      kycClientSecret: process.env.DIGIO_KYC_CLIENT_SECRET || "",
      webhookSecret: process.env.DIGIO_WEBHOOK_SECRET || "",
      kycTemplateName: process.env.DIGIO_KYC_TEMPLATE_NAME || "DIGILOCKER_AADHAAR_PAN",
    },
    email: {
      provider: (process.env.EMAIL_PROVIDER || "none").toLowerCase(),
      smtpHost: process.env.SMTP_HOST || "",
      smtpPort: process.env.SMTP_PORT || "587",
      smtpSecure: process.env.SMTP_SECURE === "true",
      smtpUser: process.env.SMTP_USER || "",
      smtpPass: process.env.SMTP_PASS || "",
      fromAddress: process.env.EMAIL_FROM || "Your Company <onboarding@yourcompany.com>",
      adminAlertEmail: process.env.ADMIN_ALERT_EMAIL || "desk@yourcompany.com",
    },
    sms: {
      provider: (process.env.SMS_PROVIDER || "none").toLowerCase(),
      apiUrl: process.env.SMS_API_URL || "",
      apiKey: process.env.SMS_API_KEY || "",
      senderId: process.env.SMS_SENDER_ID || "YOURCO",
    },
    whatsapp: {
      provider: (process.env.WHATSAPP_PROVIDER || "none").toLowerCase(),
      apiUrl: process.env.WHATSAPP_API_URL || "",
      apiToken: process.env.WHATSAPP_API_TOKEN || "",
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || "",
    },
    telegram: {
      provider: (process.env.TELEGRAM_PROVIDER || "none").toLowerCase(),
      botToken: process.env.TELEGRAM_BOT_TOKEN || "",
      defaultChatId: process.env.TELEGRAM_DEFAULT_CHAT_ID || "",
      channelsJson: process.env.TELEGRAM_CHANNELS_JSON || "[]",
    },
    google_drive: {
      provider: (process.env.GOOGLE_DRIVE_PROVIDER || "google_drive").toLowerCase(),
      folderUrl: process.env.GOOGLE_DRIVE_FOLDER_URL || "https://drive.google.com/drive/my-drive",
      sharedDriveId: process.env.GOOGLE_DRIVE_SHARED_ID || "",
      clientEmail: process.env.GOOGLE_DRIVE_CLIENT_EMAIL || "",
      serviceSecret: process.env.GOOGLE_DRIVE_PRIVATE_KEY || "",
    },
    google_gmail: {
      provider: (process.env.GOOGLE_GMAIL_PROVIDER || "google_gmail").toLowerCase(),
      workspaceEmail: process.env.GOOGLE_GMAIL_ADDRESS || "advisory@yourcompany.com",
      oauthClientId: process.env.GOOGLE_OAUTH_CLIENT_ID || "",
      oauthClientSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET || "",
      refreshToken: process.env.GOOGLE_GMAIL_REFRESH_TOKEN || "",
    },
    google_meet: {
      provider: (process.env.GOOGLE_MEET_PROVIDER || "google_meet").toLowerCase(),
      defaultRoomUrl: process.env.GOOGLE_MEET_DEFAULT_URL || "https://meet.google.com/new",
      bookingCalendarUrl:
        process.env.GOOGLE_MEET_BOOKING_URL || "https://calendar.google.com/calendar/u/0/r/eventedit",
      organizerEmail: process.env.GOOGLE_MEET_ORGANIZER || "advisory@yourcompany.com",
    },
    google_notes: {
      provider: (process.env.GOOGLE_NOTES_PROVIDER || "google_notes").toLowerCase(),
      notesBoardUrl: process.env.GOOGLE_NOTES_URL || "https://keep.google.com/",
      defaultLabel: process.env.GOOGLE_NOTES_LABEL || "Your Company Research",
      syncEnabled: true,
    },
    google_ads: {
      provider: (process.env.GOOGLE_ADS_PROVIDER || "sandbox").toLowerCase(),
      customerId: process.env.GOOGLE_ADS_CUSTOMER_ID || "",
      developerToken: process.env.GOOGLE_ADS_DEVELOPER_TOKEN || "",
      clientId: process.env.GOOGLE_ADS_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_ADS_CLIENT_SECRET || "",
      refreshToken: process.env.GOOGLE_ADS_REFRESH_TOKEN || "",
      conversionActionId: process.env.GOOGLE_ADS_CONVERSION_ID || "",
      webhookSecret: process.env.GOOGLE_ADS_WEBHOOK_KEY || "",
      gtagId: process.env.GOOGLE_TAG_ID || "",
      conversionLabel: process.env.GOOGLE_ADS_CONVERSION_LABEL || "",
      ga4MeasurementId: process.env.GA4_MEASUREMENT_ID || "",
      ga4ApiSecret: process.env.GA4_API_SECRET || "",
    },
    meta_ads: {
      provider: (process.env.META_ADS_PROVIDER || "sandbox").toLowerCase(),
      adAccountId: process.env.META_AD_ACCOUNT_ID || "",
      pageId: process.env.META_PAGE_ID || "",
      pixelId: process.env.META_PIXEL_ID || "",
      accessToken: process.env.META_ACCESS_TOKEN || "",
      appSecret: process.env.META_APP_SECRET || "",
      verifyToken: process.env.META_WEBHOOK_VERIFY_TOKEN || "yc-meta-verify-token",
      testEventCode: process.env.META_TEST_EVENT_CODE || "",
    },
    voice_agent: {
      provider: (process.env.VOICE_AGENT_PROVIDER || "sandbox").toLowerCase(),
      apiUrl: process.env.VOICE_AGENT_API_URL || "",
      apiKey: process.env.VOICE_AGENT_API_KEY || "",
      agentId: process.env.VOICE_AGENT_ID || "",
      callerId: process.env.VOICE_CALLER_ID || "",
    },
    data_scraper: {
      provider: (process.env.SCRAPER_PROVIDER || "public_web").toLowerCase(),
      apiUrl: process.env.SCRAPER_API_URL || "https://google.serper.dev/search",
      apiKey: process.env.SCRAPER_API_KEY || "",
      searchEngineId: process.env.GOOGLE_CSE_CX || "",
    },
  };
}

function tryDecrypt(val: unknown): string {
  if (typeof val !== "string" || !val) return "";
  if (val.startsWith("enc:")) {
    try {
      return decryptSensitive(val.slice(4));
    } catch {
      return "";
    }
  }
  return val;
}

function maskSecret(val: string): string {
  if (!val) return "";
  if (val.length <= 4) return "••••";
  return `••••${val.slice(-4)}`;
}

async function readStoredRaw(): Promise<Partial<Record<IntegrationKey, Record<string, unknown>>>> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: DB_SETTING_KEY },
  });
  if (!row) return {};
  try {
    return JSON.parse(row.valueJson) || {};
  } catch {
    return {};
  }
}

/**
 * Loads effective runtime integration config (Admin DB settings override .env defaults).
 */
export async function getEffectiveIntegrationConfigs(): Promise<EffectiveIntegrationConfigs> {
  const defaults = envDefaults();
  const stored = await readStoredRaw();

  const mergeSection = <K extends IntegrationKey>(
    key: K,
    base: EffectiveIntegrationConfigs[K]
  ): EffectiveIntegrationConfigs[K] => {
    const dbSec = stored[key];
    if (!dbSec) return base;
    const out: Record<string, unknown> = { ...base };
    const secrets = new Set(SECRET_FIELDS[key]);
    for (const [field, val] of Object.entries(dbSec)) {
      if (val === undefined || val === null) continue;
      if (secrets.has(field)) {
        const dec = tryDecrypt(val);
        if (dec) out[field] = dec;
      } else if (typeof val === "boolean") {
        out[field] = val;
      } else if (typeof val === "string" && val.trim() !== "") {
        out[field] = field === "provider" ? val.trim().toLowerCase() : val.trim();
      }
    }
    return out as EffectiveIntegrationConfigs[K];
  };

  return {
    cashfree_pg: mergeSection("cashfree_pg", defaults.cashfree_pg),
    pinelabs_pg: mergeSection("pinelabs_pg", defaults.pinelabs_pg),
    pan_ocr: mergeSection("pan_ocr", defaults.pan_ocr),
    pan_verification: mergeSection("pan_verification", defaults.pan_verification),
    cvl_kra: mergeSection("cvl_kra", defaults.cvl_kra),
    new_kyc: mergeSection("new_kyc", defaults.new_kyc),
    digio_esign: mergeSection("digio_esign", defaults.digio_esign),
    email: mergeSection("email", defaults.email),
    sms: mergeSection("sms", defaults.sms),
    whatsapp: mergeSection("whatsapp", defaults.whatsapp),
    telegram: mergeSection("telegram", defaults.telegram),
    google_drive: mergeSection("google_drive", defaults.google_drive),
    google_gmail: mergeSection("google_gmail", defaults.google_gmail),
    google_meet: mergeSection("google_meet", defaults.google_meet),
    google_notes: mergeSection("google_notes", defaults.google_notes),
    google_ads: mergeSection("google_ads", defaults.google_ads),
    meta_ads: mergeSection("meta_ads", defaults.meta_ads),
    voice_agent: mergeSection("voice_agent", defaults.voice_agent),
    data_scraper: mergeSection("data_scraper", defaults.data_scraper),
  };
}

/**
 * Saves one integration section into SystemSetting, encrypting secrets with AES-256-GCM.
 * Empty string for a secret field preserves the existing saved secret unless clearSecrets includes it.
 */
export async function saveIntegrationConfig(params: {
  key: IntegrationKey;
  values: Record<string, unknown>;
  clearSecrets?: string[];
  adminId: string;
  adminEmail: string;
}) {
  const stored = await readStoredRaw();
  const prev = stored[params.key] ?? {};
  const next: Record<string, unknown> = { ...prev };
  const secrets = new Set(SECRET_FIELDS[params.key]);
  const clearSet = new Set(params.clearSecrets || []);

  for (const [field, rawVal] of Object.entries(params.values)) {
    if (secrets.has(field)) {
      if (clearSet.has(field)) {
        delete next[field];
      } else if (typeof rawVal === "string" && rawVal.trim().length > 0) {
        next[field] = `enc:${encryptSensitive(rawVal.trim())}`;
      }
      // Blank string leaves existing encrypted secret intact
    } else if (typeof rawVal === "boolean") {
      next[field] = rawVal;
    } else if (typeof rawVal === "string") {
      next[field] = field === "provider" ? rawVal.trim().toLowerCase() : rawVal.trim();
    }
  }

  stored[params.key] = next;

  await prisma.systemSetting.upsert({
    where: { key: DB_SETTING_KEY },
    update: {
      valueJson: JSON.stringify(stored),
      updatedByAdminId: params.adminId,
    },
    create: {
      key: DB_SETTING_KEY,
      category: "INTEGRATIONS",
      description: "Admin-configured provider modes, endpoints, and encrypted API credentials",
      valueJson: JSON.stringify(stored),
      updatedByAdminId: params.adminId,
    },
  });

  await recordAuditLog({
    actorType: "ADMIN",
    actorId: params.adminId,
    actorEmail: params.adminEmail,
    action: "INTEGRATION_SETTINGS_UPDATED",
    entityType: "SystemSetting",
    entityId: DB_SETTING_KEY,
    details: { integrationKey: params.key, provider: next.provider },
  });
}

export interface AdminIntegrationCardView extends IntegrationStatusItem {
  key: IntegrationKey;
  values: Record<string, unknown>;
  secretStatus: Record<string, { hasValue: boolean; masked: string }>;
}

/**
 * Computes status + masked editable fields for all 8 integrations for the Admin UI.
 */
export async function getAdminIntegrationViews(): Promise<AdminIntegrationCardView[]> {
  const cfg = await getEffectiveIntegrationConfigs();
  const allowSandbox = process.env.ALLOW_SANDBOX_MODE !== "false";

  const makeSecretMap = (key: IntegrationKey, obj: Record<string, unknown>) => {
    const out: Record<string, { hasValue: boolean; masked: string }> = {};
    for (const sf of SECRET_FIELDS[key]) {
      const raw = String(obj[sf] || "");
      out[sf] = { hasValue: raw.length > 0, masked: maskSecret(raw) };
    }
    return out;
  };

  const stripSecrets = (key: IntegrationKey, obj: Record<string, unknown>) => {
    const secrets = new Set(SECRET_FIELDS[key]);
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (!secrets.has(k)) out[k] = v;
    }
    return out;
  };

  // 1. PAN OCR
  const ocrProv = cfg.pan_ocr.provider;
  const ocrMissing: string[] = [];
  let ocrMode: IntegrationMode = "LIVE";
  if (ocrProv === "none") ocrMode = "NOT_CONFIGURED";
  else if (ocrProv === "sandbox") ocrMode = "SANDBOX";
  else if (ocrProv === "http") {
    if (!cfg.pan_ocr.apiUrl) ocrMissing.push("API URL");
    if (!cfg.pan_ocr.apiKey) ocrMissing.push("API Key");
    ocrMode = ocrMissing.length ? (allowSandbox ? "SANDBOX" : "NOT_CONFIGURED") : "LIVE";
  }

  // 2. PAN Verification (can use dedicated provider OR delegate to CVL KRA)
  const panProv = cfg.pan_verification.provider;
  const panMissing: string[] = [];
  let panMode: IntegrationMode = "NOT_CONFIGURED";
  if (panProv === "cvl_kra") {
    // Inherits CVL KRA readiness
    const kraProvCheck = cfg.cvl_kra.provider;
    if (kraProvCheck === "sandbox") {
      panMode = "SANDBOX";
    } else if (kraProvCheck === "none") {
      panMode = "NOT_CONFIGURED";
      panMissing.push("Configure CVL KRA");
    } else {
      if (!cfg.cvl_kra.apiUrl) panMissing.push("CVL KRA URL");
      if (!cfg.cvl_kra.username) panMissing.push("CVL User ID");
      if (!cfg.cvl_kra.password) panMissing.push("CVL Password");
      if (!cfg.cvl_kra.posCode) panMissing.push("CVL POS Code");
      if (!cfg.cvl_kra.aesKey) panMissing.push("CVL AES Key");
      if (!cfg.cvl_kra.apiKey) panMissing.push("CVL API Key");
      panMode = panMissing.length ? "NOT_CONFIGURED" : "LIVE";
    }
  } else if (panProv === "cashfree") {
    if (!cfg.pan_verification.clientId) panMissing.push("Client ID");
    if (!cfg.pan_verification.clientSecret) panMissing.push("Client Secret");
    panMode = panMissing.length ? "NOT_CONFIGURED" : "LIVE";
  } else if (panProv === "digio") {
    const dProv = cfg.digio_esign.provider;
    const effKycId = cfg.digio_esign.kycClientId || cfg.digio_esign.clientId;
    const effKycSec = cfg.digio_esign.kycClientSecret || cfg.digio_esign.clientSecret;
    if (dProv === "sandbox" && !effKycId) {
      panMode = "SANDBOX";
    } else {
      if (!effKycId) panMissing.push("Digio KYC/Client ID");
      if (!effKycSec) panMissing.push("Digio KYC/Client Secret");
      panMode = panMissing.length ? "NOT_CONFIGURED" : "LIVE";
    }
  } else {
    if (panProv !== "sandbox" && panProv !== "none") {
      if (!cfg.pan_verification.apiUrl) panMissing.push("API URL");
      if (!cfg.pan_verification.apiKey) panMissing.push("API Key");
    }
    panMode =
      panProv === "none"
        ? "NOT_CONFIGURED"
        : panProv === "sandbox"
          ? "SANDBOX"
          : panMissing.length
            ? "NOT_CONFIGURED"
            : "LIVE";
  }

  // 3. CVL KRA (supports direct CVL KRA REST v2 OR Digio KRA Check)
  const kraProv = cfg.cvl_kra.provider;
  const kraMissing: string[] = [];
  if (kraProv === "digio") {
    const effKycId = cfg.digio_esign.kycClientId || cfg.digio_esign.clientId;
    const effKycSec = cfg.digio_esign.kycClientSecret || cfg.digio_esign.clientSecret;
    if (!effKycId) kraMissing.push("Digio KYC/Client ID");
    if (!effKycSec) kraMissing.push("Digio KYC/Client Secret");
  } else if (kraProv !== "sandbox" && kraProv !== "none") {
    if (!cfg.cvl_kra.apiUrl) kraMissing.push("KRA API URL");
    if (!cfg.cvl_kra.username) kraMissing.push("Username");
    if (!cfg.cvl_kra.password) kraMissing.push("Password");
    if (!cfg.cvl_kra.posCode) kraMissing.push("POS Code");
    if (!cfg.cvl_kra.aesKey) kraMissing.push("AES Key");
    if (!cfg.cvl_kra.apiKey) kraMissing.push("API Key");
  }
  const kraMode: IntegrationMode =
    kraProv === "none"
      ? "NOT_CONFIGURED"
      : kraProv === "sandbox"
        ? "SANDBOX"
        : kraProv === "digio" && cfg.digio_esign.provider === "sandbox" && kraMissing.length
          ? "SANDBOX"
          : kraMissing.length
            ? "NOT_CONFIGURED"
            : "LIVE";

  // 4. New KYC / DigiLocker
  const nkProv = cfg.new_kyc.provider;
  const nkMissing: string[] = [];
  if (nkProv === "digio") {
    const effId = cfg.new_kyc.clientId || cfg.digio_esign.kycClientId || cfg.digio_esign.clientId;
    const effSec =
      cfg.new_kyc.clientSecret || cfg.digio_esign.kycClientSecret || cfg.digio_esign.clientSecret;
    if (!effId) nkMissing.push("Digio KYC/Client ID");
    if (!effSec) nkMissing.push("Digio KYC/Client Secret");
  } else if (nkProv !== "sandbox" && nkProv !== "none") {
    if (!cfg.new_kyc.apiUrl) nkMissing.push("API URL");
    if (!cfg.new_kyc.clientId) nkMissing.push("Client ID");
    if (!cfg.new_kyc.clientSecret) nkMissing.push("Client Secret");
  }
  const nkMode: IntegrationMode =
    nkProv === "none"
      ? "NOT_CONFIGURED"
      : nkProv === "sandbox"
        ? "SANDBOX"
        : nkMissing.length
          ? "NOT_CONFIGURED"
          : "LIVE";

  // 5. Digio eSign & DigiKYC
  const digioProv = cfg.digio_esign.provider;
  const digioMissing: string[] = [];
  if (digioProv !== "sandbox" && digioProv !== "none") {
    if (!cfg.digio_esign.baseUrl) digioMissing.push("Base URL");
    if (!cfg.digio_esign.clientId) digioMissing.push("Client ID");
    if (!cfg.digio_esign.clientSecret) digioMissing.push("Client Secret");
    if (!cfg.digio_esign.webhookSecret) digioMissing.push("Webhook Secret (for signed/KYC callbacks)");
  }
  const digioMode: IntegrationMode =
    digioProv === "none"
      ? "NOT_CONFIGURED"
      : digioProv === "sandbox"
        ? "SANDBOX"
        : digioMissing.length
          ? "NOT_CONFIGURED"
          : "LIVE";

  // 6. Email
  const emailProv = cfg.email.provider;
  const emailMissing: string[] = [];
  if (emailProv === "smtp") {
    if (!cfg.email.smtpHost) emailMissing.push("SMTP Host");
    if (!cfg.email.smtpUser) emailMissing.push("SMTP User");
    if (!cfg.email.smtpPass) emailMissing.push("SMTP Password");
  }
  const emailMode: IntegrationMode =
    emailProv === "none"
      ? "NOT_CONFIGURED"
      : emailProv === "sandbox"
        ? "SANDBOX"
        : emailMissing.length
          ? "NOT_CONFIGURED"
          : "LIVE";

  // 7. SMS
  const smsProv = cfg.sms.provider;
  const smsMissing: string[] = [];
  if (smsProv !== "sandbox" && smsProv !== "none") {
    if (!cfg.sms.apiUrl) smsMissing.push("API URL");
    if (!cfg.sms.apiKey) smsMissing.push("API Key");
  }
  const smsMode: IntegrationMode =
    smsProv === "none"
      ? "NOT_CONFIGURED"
      : smsProv === "sandbox"
        ? "SANDBOX"
        : smsMissing.length
          ? "NOT_CONFIGURED"
          : "LIVE";

  // 8. WhatsApp
  const waProv = cfg.whatsapp.provider;
  const waMissing: string[] = [];
  if (waProv !== "sandbox" && waProv !== "none") {
    if (!cfg.whatsapp.apiUrl) waMissing.push("API URL");
    if (!cfg.whatsapp.apiToken) waMissing.push("API Token");
  }
  const waMode: IntegrationMode =
    waProv === "none"
      ? "NOT_CONFIGURED"
      : waProv === "sandbox"
        ? "SANDBOX"
        : waMissing.length
          ? "NOT_CONFIGURED"
          : "LIVE";

  // 9. Telegram Bot
  const tgProv = cfg.telegram.provider;
  const tgMissing: string[] = [];
  if (tgProv !== "sandbox" && tgProv !== "none") {
    if (!cfg.telegram.botToken) tgMissing.push("Bot Token");
  }
  const tgMode: IntegrationMode =
    tgProv === "none"
      ? "NOT_CONFIGURED"
      : tgProv === "sandbox"
        ? "SANDBOX"
        : tgMissing.length
          ? "NOT_CONFIGURED"
          : "LIVE";

  // 10. Cashfree Payment Gateway
  const cfProv = cfg.cashfree_pg.provider;
  const cfMissing: string[] = [];
  if (cfProv !== "sandbox" && cfProv !== "none") {
    if (!cfg.cashfree_pg.appId) cfMissing.push("App ID");
    if (!cfg.cashfree_pg.secretKey) cfMissing.push("Secret Key");
  }
  const cfMode: IntegrationMode =
    cfProv === "none"
      ? "NOT_CONFIGURED"
      : cfProv === "sandbox"
        ? "SANDBOX"
        : cfMissing.length
          ? "NOT_CONFIGURED"
          : "LIVE";

  // 10b. PineLabs Payment Gateway
  const plProv = cfg.pinelabs_pg.provider;
  const plMissing: string[] = [];
  if (plProv !== "sandbox" && plProv !== "none") {
    if (!cfg.pinelabs_pg.merchantId) plMissing.push("Merchant ID");
    if (!cfg.pinelabs_pg.accessCode) plMissing.push("Access Code");
    if (!cfg.pinelabs_pg.secretKey) plMissing.push("Secret Key");
  }
  const plMode: IntegrationMode =
    plProv === "none"
      ? "NOT_CONFIGURED"
      : plProv === "sandbox"
        ? "SANDBOX"
        : plMissing.length
          ? "NOT_CONFIGURED"
          : "LIVE";

  return [
    {
      key: "cashfree_pg",
      name: "Cashfree Payment Gateway",
      provider: cfProv.toUpperCase(),
      mode: cfMode,
      configured: cfMode === "LIVE",
      missingEnvVars: cfMissing,
      notes:
        cfMode === "SANDBOX"
          ? "TEST MODE (Sandbox PG Checkout). Enter Cashfree PG App ID & Secret Key for Live payments."
          : cfMode === "NOT_CONFIGURED"
            ? "NOT CONFIGURED — Website Cashfree payment checkout is disabled."
            : `Live Cashfree PG active (${cfg.cashfree_pg.environment.toUpperCase()}).`,
      values: stripSecrets("cashfree_pg", cfg.cashfree_pg),
      secretStatus: makeSecretMap("cashfree_pg", cfg.cashfree_pg),
    },
    {
      key: "pinelabs_pg",
      name: "PineLabs Payment Gateway",
      provider: plProv.toUpperCase(),
      mode: plMode,
      configured: plMode === "LIVE",
      missingEnvVars: plMissing,
      notes:
        plMode === "SANDBOX"
          ? "TEST MODE (Sandbox PineLabs PG). Enter Merchant ID, Access Code & Secret Key for Live payments."
          : plMode === "NOT_CONFIGURED"
            ? "NOT CONFIGURED — PineLabs PG is disabled."
            : `Live PineLabs PG active (${cfg.pinelabs_pg.environment.toUpperCase()}).`,
      values: stripSecrets("pinelabs_pg", cfg.pinelabs_pg),
      secretStatus: makeSecretMap("pinelabs_pg", cfg.pinelabs_pg),
    },
    {
      key: "pan_ocr",
      name: "PAN Card OCR Engine",
      provider: ocrProv.toUpperCase(),
      mode: ocrMode,
      configured: ocrMode !== "NOT_CONFIGURED",
      missingEnvVars: ocrMissing,
      notes: "Data extraction only (Local Tesseract.js + PyMuPDF or HTTP OCR API).",
      values: stripSecrets("pan_ocr", cfg.pan_ocr),
      secretStatus: makeSecretMap("pan_ocr", cfg.pan_ocr),
    },
    {
      key: "pan_verification",
      name: "Authorized PAN Verification",
      provider: panProv.toUpperCase(),
      mode: panMode,
      configured: panMode === "LIVE",
      missingEnvVars: panMissing,
      notes:
        panProv === "cvl_kra"
          ? panMode === "LIVE"
            ? "Verifying PAN & DOB directly via CVL KRA REST API."
            : panMode === "SANDBOX"
              ? "Delegated to CVL KRA (currently in SANDBOX mode until CVL Password & Live mode set)."
              : "Delegated to CVL KRA — missing required CVL KRA credentials."
          : panProv === "cashfree"
            ? panMode === "LIVE"
              ? "Live PAN, Name & DOB verification active via Cashfree Verification Suite."
              : "Cashfree selected — enter Client ID & Client Secret in Configure."
            : panProv === "digio"
              ? panMode === "LIVE"
                ? `Live Digio PAN Verification active (${cfg.digio_esign.environment.toUpperCase()}).`
                : "Digio selected — configure Digio Client ID & Secret in Digio Integration."
              : panMode === "SANDBOX"
                ? "TEST MODE (Sandbox). Switch to Digio, Cashfree, CVL KRA, or Surepass/Setu for LIVE."
                : panMode === "NOT_CONFIGURED"
                  ? "NOT CONFIGURED — click Configure to set provider & API key."
                  : "Live authorized PAN/DOB verification active.",
      values: stripSecrets("pan_verification", cfg.pan_verification),
      secretStatus: makeSecretMap("pan_verification", cfg.pan_verification),
    },
    {
      key: "cvl_kra",
      name: "CVL KRA Existing KYC Check",
      provider: kraProv.toUpperCase(),
      mode: kraMode,
      configured: kraMode === "LIVE",
      missingEnvVars: kraMissing,
      notes:
        kraProv === "digio"
          ? kraMode === "LIVE"
            ? `Digio KRA KYC Fetch active (${cfg.digio_esign.environment.toUpperCase()}).`
            : "Digio KRA selected — set Digio credentials in Digio Integration."
          : kraMode === "SANDBOX"
            ? "TEST MODE (Sandbox). Credentials pre-saved; enter CVL Password & API spec to go LIVE."
            : kraMode === "NOT_CONFIGURED"
              ? "NOT CONFIGURED — click Configure to add missing CVL KRA credentials."
              : "Live CVL KRA check active.",
      values: stripSecrets("cvl_kra", cfg.cvl_kra),
      secretStatus: makeSecretMap("cvl_kra", cfg.cvl_kra),
    },
    {
      key: "new_kyc",
      name: "New KYC & DigiLocker Provider",
      provider: nkProv.toUpperCase(),
      mode: nkMode,
      configured: nkMode === "LIVE",
      missingEnvVars: nkMissing,
      notes:
        nkMode === "SANDBOX"
          ? "TEST MODE (Sandbox). Enter Digio/Setu KYC credentials for LIVE."
          : nkMode === "NOT_CONFIGURED"
            ? "NOT CONFIGURED — falls back to Pending Manual Verification."
            : "Live authorized KYC / DigiLocker API active.",
      values: stripSecrets("new_kyc", cfg.new_kyc),
      secretStatus: makeSecretMap("new_kyc", cfg.new_kyc),
    },
    {
      key: "digio_esign",
      name: "Digio (DigiKYC + DigiSign)",
      provider: digioProv.toUpperCase(),
      mode: digioMode,
      configured: digioMode === "LIVE",
      missingEnvVars: digioMissing,
      notes:
        digioMode === "SANDBOX"
          ? "OFFLINE SIMULATOR active (Mock — no calls to ext.digio.in:444). Switch Adapter to Digio for real Digio Sandbox/Production."
          : digioMode === "NOT_CONFIGURED"
            ? "Digio selected — configure Client ID, Secret & Webhook Secret."
            : `Digio API active (${cfg.digio_esign.environment.toUpperCase()} — ${cfg.digio_esign.baseUrl}).`,
      values: stripSecrets("digio_esign", cfg.digio_esign),
      secretStatus: makeSecretMap("digio_esign", cfg.digio_esign),
    },
    {
      key: "email",
      name: "Email Provider (SMTP)",
      provider: emailProv.toUpperCase(),
      mode: emailMode,
      configured: emailMode === "LIVE",
      missingEnvVars: emailMissing,
      notes:
        emailMode === "SANDBOX"
          ? "Sandbox Outbox active. Enter SMTP Host, User & App Password for live emails."
          : emailMode === "NOT_CONFIGURED"
            ? "NOT CONFIGURED — click Configure to set SMTP credentials."
            : "Live SMTP email delivery active.",
      values: stripSecrets("email", cfg.email),
      secretStatus: makeSecretMap("email", cfg.email),
    },
    {
      key: "sms",
      name: "SMS Provider",
      provider: smsProv.toUpperCase(),
      mode: smsMode,
      configured: smsMode === "LIVE",
      missingEnvVars: smsMissing,
      notes:
        smsMode === "NOT_CONFIGURED"
          ? "NOT CONFIGURED — Admin shows Copy Link instead of claiming SMS sent."
          : `SMS provider (${smsProv}) active in ${smsMode} mode.`,
      values: stripSecrets("sms", cfg.sms),
      secretStatus: makeSecretMap("sms", cfg.sms),
    },
    {
      key: "whatsapp",
      name: "WhatsApp Provider",
      provider: waProv.toUpperCase(),
      mode: waMode,
      configured: waMode === "LIVE",
      missingEnvVars: waMissing,
      notes:
        waMode === "NOT_CONFIGURED"
          ? "NOT CONFIGURED — Admin shows Copy Link instead of claiming WhatsApp sent."
          : `WhatsApp provider (${waProv}) active in ${waMode} mode.`,
      values: stripSecrets("whatsapp", cfg.whatsapp),
      secretStatus: makeSecretMap("whatsapp", cfg.whatsapp),
    },
    {
      key: "telegram",
      name: "Telegram Bot & Channel",
      provider: tgProv.toUpperCase(),
      mode: tgMode,
      configured: tgMode === "LIVE",
      missingEnvVars: tgMissing,
      notes:
        tgMode === "NOT_CONFIGURED"
          ? "NOT CONFIGURED — Configure Telegram Bot Token for real-time market tips broadcast."
          : `Telegram Bot (${tgProv}) active in ${tgMode} mode.`,
      values: stripSecrets("telegram", cfg.telegram),
      secretStatus: makeSecretMap("telegram", cfg.telegram),
    },
    {
      key: "google_drive",
      name: "Google Drive Vault",
      provider: cfg.google_drive.provider.toUpperCase(),
      mode: cfg.google_drive.provider === "none" ? "NOT_CONFIGURED" : "LIVE",
      configured: cfg.google_drive.provider !== "none",
      missingEnvVars: [],
      notes:
        cfg.google_drive.provider === "none"
          ? "Disabled by Admin."
          : `Client dossiers & SEBI 5-year archive linked (${cfg.google_drive.folderUrl || "Drive Root"}).`,
      values: stripSecrets("google_drive", cfg.google_drive),
      secretStatus: makeSecretMap("google_drive", cfg.google_drive),
    },
    {
      key: "google_gmail",
      name: "Google Gmail Desk",
      provider: cfg.google_gmail.provider.toUpperCase(),
      mode: cfg.google_gmail.provider === "none" ? "NOT_CONFIGURED" : "LIVE",
      configured: cfg.google_gmail.provider !== "none",
      missingEnvVars: [],
      notes:
        cfg.google_gmail.provider === "none"
          ? "Disabled by Admin."
          : `Workspace Gmail compose & client mail active (${cfg.google_gmail.workspaceEmail}).`,
      values: stripSecrets("google_gmail", cfg.google_gmail),
      secretStatus: makeSecretMap("google_gmail", cfg.google_gmail),
    },
    {
      key: "google_meet",
      name: "Google Meet Advisory Calls",
      provider: cfg.google_meet.provider.toUpperCase(),
      mode: cfg.google_meet.provider === "none" ? "NOT_CONFIGURED" : "LIVE",
      configured: cfg.google_meet.provider !== "none",
      missingEnvVars: [],
      notes:
        cfg.google_meet.provider === "none"
          ? "Disabled by Admin."
          : `1-click client video demo & advisory meetings enabled (${cfg.google_meet.defaultRoomUrl}).`,
      values: stripSecrets("google_meet", cfg.google_meet),
      secretStatus: makeSecretMap("google_meet", cfg.google_meet),
    },
    {
      key: "google_notes",
      name: "Google Keep & Notes",
      provider: cfg.google_notes.provider.toUpperCase(),
      mode: cfg.google_notes.provider === "none" ? "NOT_CONFIGURED" : "LIVE",
      configured: cfg.google_notes.provider !== "none",
      missingEnvVars: [],
      notes:
        cfg.google_notes.provider === "none"
          ? "Disabled by Admin."
          : `Staff & Admin quick research notes sync (${cfg.google_notes.defaultLabel}).`,
      values: stripSecrets("google_notes", cfg.google_notes),
      secretStatus: makeSecretMap("google_notes", cfg.google_notes),
    },
    {
      key: "google_ads",
      name: "Google Ads & Lead Forms",
      provider: cfg.google_ads.provider.toUpperCase(),
      mode:
        cfg.google_ads.provider === "none"
          ? "NOT_CONFIGURED"
          : cfg.google_ads.provider === "sandbox"
            ? "SANDBOX"
            : cfg.google_ads.customerId && cfg.google_ads.developerToken && cfg.google_ads.refreshToken
              ? "LIVE"
              : "NOT_CONFIGURED",
      configured:
        cfg.google_ads.provider === "google_ads" &&
        Boolean(cfg.google_ads.customerId && cfg.google_ads.developerToken && cfg.google_ads.refreshToken),
      missingEnvVars:
        cfg.google_ads.provider === "google_ads"
          ? [
              ...(!cfg.google_ads.customerId ? ["Customer ID"] : []),
              ...(!cfg.google_ads.developerToken ? ["Developer Token"] : []),
              ...(!cfg.google_ads.refreshToken ? ["Refresh Token"] : []),
            ]
          : [],
      notes:
        cfg.google_ads.provider === "sandbox"
          ? "TEST MODE (Sandbox Ads Sync + UTM Tracking). Connect Customer ID & Developer Token for Live Google Ads auto-fetch."
          : cfg.google_ads.provider === "none"
            ? "Disabled by Admin."
            : "Live Google Ads API campaign sync + Lead Form webhook enabled.",
      values: stripSecrets("google_ads", cfg.google_ads),
      secretStatus: makeSecretMap("google_ads", cfg.google_ads),
    },
    {
      key: "meta_ads",
      name: "Meta Ads (Facebook / Instagram)",
      provider: cfg.meta_ads.provider.toUpperCase(),
      mode:
        cfg.meta_ads.provider === "none"
          ? "NOT_CONFIGURED"
          : cfg.meta_ads.provider === "sandbox"
            ? "SANDBOX"
            : cfg.meta_ads.adAccountId && cfg.meta_ads.accessToken
              ? "LIVE"
              : "NOT_CONFIGURED",
      configured:
        cfg.meta_ads.provider === "meta_ads" &&
        Boolean(cfg.meta_ads.adAccountId && cfg.meta_ads.accessToken),
      missingEnvVars:
        cfg.meta_ads.provider === "meta_ads"
          ? [
              ...(!cfg.meta_ads.adAccountId ? ["Ad Account ID"] : []),
              ...(!cfg.meta_ads.accessToken ? ["Access Token"] : []),
            ]
          : [],
      notes:
        cfg.meta_ads.provider === "sandbox"
          ? "TEST MODE (Sandbox Meta Ads + Instant Lead Form Webhook). Add Ad Account ID & Access Token for Live sync."
          : cfg.meta_ads.provider === "none"
            ? "Disabled by Admin."
            : "Live Meta Marketing API campaign sync + Leadgen webhook enabled.",
      values: stripSecrets("meta_ads", cfg.meta_ads),
      secretStatus: makeSecretMap("meta_ads", cfg.meta_ads),
    },
    {
      key: "voice_agent",
      name: "AI Voice Agent Telecaller",
      provider: cfg.voice_agent.provider.toUpperCase(),
      mode:
        cfg.voice_agent.provider === "none"
          ? "NOT_CONFIGURED"
          : cfg.voice_agent.provider === "sandbox"
            ? "SANDBOX"
            : cfg.voice_agent.apiKey
              ? "LIVE"
              : "NOT_CONFIGURED",
      configured: cfg.voice_agent.provider !== "none" && cfg.voice_agent.provider !== "sandbox" && Boolean(cfg.voice_agent.apiKey),
      missingEnvVars: cfg.voice_agent.provider !== "none" && cfg.voice_agent.provider !== "sandbox" && !cfg.voice_agent.apiKey ? ["API Key"] : [],
      notes:
        cfg.voice_agent.provider === "sandbox"
          ? "SANDBOX Telecaller active. Enter Twilio / Vapi / Retell / Exotel API key for Live automated voice calls."
          : "Automated AI Voice Intro & Expiry Reminder Calls enabled.",
      values: stripSecrets("voice_agent", cfg.voice_agent),
      secretStatus: makeSecretMap("voice_agent", cfg.voice_agent),
    },
    {
      key: "data_scraper",
      name: "Google & LinkedIn Web Scraper",
      provider: cfg.data_scraper.provider.toUpperCase(),
      mode:
        cfg.data_scraper.provider === "none"
          ? "NOT_CONFIGURED"
          : cfg.data_scraper.provider === "public_web"
            ? "LIVE"
            : cfg.data_scraper.apiKey
              ? "LIVE"
              : "NOT_CONFIGURED",
      configured: cfg.data_scraper.provider !== "none",
      missingEnvVars: [],
      notes:
        cfg.data_scraper.provider === "public_web"
          ? "Direct public search/RSS extraction active (add Serper/Google CSE/Apify key for higher volume)."
          : `Configured ${cfg.data_scraper.provider.toUpperCase()} extraction API.`,
      values: stripSecrets("data_scraper", cfg.data_scraper),
      secretStatus: makeSecretMap("data_scraper", cfg.data_scraper),
    },
  ];
}
