export type IntegrationMode = "LIVE" | "SANDBOX" | "NOT_CONFIGURED";

export interface IntegrationStatusItem {
  key: string;
  name: string;
  provider: string;
  mode: IntegrationMode;
  configured: boolean;
  missingEnvVars: string[];
  notes: string;
}

export function getIntegrationStatuses(): IntegrationStatusItem[] {
  const allowSandbox = process.env.ALLOW_SANDBOX_MODE === "true";

  // 1. PAN OCR
  const ocrProv = (process.env.PAN_OCR_PROVIDER || "local").toLowerCase();
  const ocrMissing: string[] = [];
  let ocrMode: IntegrationMode = "LIVE";
  if (ocrProv === "none") {
    ocrMode = "NOT_CONFIGURED";
  } else if (ocrProv === "http") {
    if (!process.env.PAN_OCR_API_URL) ocrMissing.push("PAN_OCR_API_URL");
    if (!process.env.PAN_OCR_API_KEY) ocrMissing.push("PAN_OCR_API_KEY");
    ocrMode = ocrMissing.length ? (allowSandbox ? "SANDBOX" : "NOT_CONFIGURED") : "LIVE";
  } else if (ocrProv === "sandbox") {
    ocrMode = "SANDBOX";
  } else {
    ocrMode = "LIVE"; // local Tesseract.js / PDF text extraction
  }

  // 2. PAN Verification
  const panProv = (process.env.PAN_VERIFICATION_PROVIDER || "none").toLowerCase();
  const panMissing: string[] = [];
  if (panProv !== "sandbox" && panProv !== "none") {
    if (!process.env.PAN_VERIFICATION_API_URL) panMissing.push("PAN_VERIFICATION_API_URL");
    if (!process.env.PAN_VERIFICATION_API_KEY) panMissing.push("PAN_VERIFICATION_API_KEY");
  }
  const panMode: IntegrationMode =
    panProv === "none"
      ? "NOT_CONFIGURED"
      : panProv === "sandbox"
        ? "SANDBOX"
        : panMissing.length
          ? "NOT_CONFIGURED"
          : "LIVE";

  // 3. CVL KRA
  const kraProv = (process.env.CVL_KRA_PROVIDER || "none").toLowerCase();
  const kraMissing: string[] = [];
  if (kraProv !== "sandbox" && kraProv !== "none") {
    if (!process.env.CVL_KRA_API_URL) kraMissing.push("CVL_KRA_API_URL");
    if (!process.env.CVL_KRA_USERNAME) kraMissing.push("CVL_KRA_USERNAME");
    if (!process.env.CVL_KRA_PASSWORD) kraMissing.push("CVL_KRA_PASSWORD");
    if (!process.env.CVL_KRA_POS_CODE) kraMissing.push("CVL_KRA_POS_CODE");
  }
  const kraMode: IntegrationMode =
    kraProv === "none"
      ? "NOT_CONFIGURED"
      : kraProv === "sandbox"
        ? "SANDBOX"
        : kraMissing.length
          ? "NOT_CONFIGURED"
          : "LIVE";

  // 4. New KYC / DigiLocker
  const newKycProv = (process.env.NEW_KYC_PROVIDER || "none").toLowerCase();
  const newKycMissing: string[] = [];
  if (newKycProv !== "sandbox" && newKycProv !== "none") {
    if (!process.env.NEW_KYC_API_URL) newKycMissing.push("NEW_KYC_API_URL");
    if (!process.env.NEW_KYC_CLIENT_ID) newKycMissing.push("NEW_KYC_CLIENT_ID");
    if (!process.env.NEW_KYC_CLIENT_SECRET) newKycMissing.push("NEW_KYC_CLIENT_SECRET");
  }
  const newKycMode: IntegrationMode =
    newKycProv === "none"
      ? "NOT_CONFIGURED"
      : newKycProv === "sandbox"
        ? "SANDBOX"
        : newKycMissing.length
          ? "NOT_CONFIGURED"
          : "LIVE";

  // 5. Digio eSign
  const digioProv = (process.env.DIGIO_PROVIDER || "none").toLowerCase();
  const digioMissing: string[] = [];
  if (digioProv !== "sandbox" && digioProv !== "none") {
    if (!process.env.DIGIO_CLIENT_ID) digioMissing.push("DIGIO_CLIENT_ID");
    if (!process.env.DIGIO_CLIENT_SECRET) digioMissing.push("DIGIO_CLIENT_SECRET");
    if (!process.env.DIGIO_WEBHOOK_SECRET) digioMissing.push("DIGIO_WEBHOOK_SECRET");
  }
  const digioMode: IntegrationMode =
    digioProv === "none"
      ? "NOT_CONFIGURED"
      : digioProv === "sandbox"
        ? "SANDBOX"
        : digioMissing.length
          ? "NOT_CONFIGURED"
          : "LIVE";

  // 6. Email (SMTP)
  const emailProv = (process.env.EMAIL_PROVIDER || "none").toLowerCase();
  const emailMissing: string[] = [];
  if (emailProv === "smtp") {
    if (!process.env.SMTP_HOST) emailMissing.push("SMTP_HOST");
    if (!process.env.SMTP_USER) emailMissing.push("SMTP_USER");
    if (!process.env.SMTP_PASS) emailMissing.push("SMTP_PASS");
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
  const smsProv = (process.env.SMS_PROVIDER || "none").toLowerCase();
  const smsMissing: string[] = [];
  if (smsProv !== "sandbox" && smsProv !== "none") {
    if (!process.env.SMS_API_URL) smsMissing.push("SMS_API_URL");
    if (!process.env.SMS_API_KEY) smsMissing.push("SMS_API_KEY");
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
  const waProv = (process.env.WHATSAPP_PROVIDER || "none").toLowerCase();
  const waMissing: string[] = [];
  if (waProv !== "sandbox" && waProv !== "none") {
    if (!process.env.WHATSAPP_API_URL) waMissing.push("WHATSAPP_API_URL");
    if (!process.env.WHATSAPP_API_TOKEN) waMissing.push("WHATSAPP_API_TOKEN");
  }
  const waMode: IntegrationMode =
    waProv === "none"
      ? "NOT_CONFIGURED"
      : waProv === "sandbox"
        ? "SANDBOX"
        : waMissing.length
          ? "NOT_CONFIGURED"
          : "LIVE";

  return [
    {
      key: "pan_ocr",
      name: "PAN Card OCR Engine",
      provider: ocrProv.toUpperCase(),
      mode: ocrMode,
      configured: ocrMode !== "NOT_CONFIGURED",
      missingEnvVars: ocrMissing,
      notes: "Data extraction only (Tesseract.js / PDF text / HTTP OCR). Not PAN validation.",
    },
    {
      key: "pan_verification",
      name: "Authorized PAN Verification",
      provider: panProv.toUpperCase(),
      mode: panMode,
      configured: panMode === "LIVE",
      missingEnvVars: panMissing,
      notes:
        panMode === "SANDBOX"
          ? "Running in TEST MODE (Sandbox). Configure live provider credentials before production activation."
          : panMode === "NOT_CONFIGURED"
            ? "NOT CONFIGURED — set PAN_VERIFICATION_PROVIDER and API keys."
            : "Live authorized PAN/DOB verification connected.",
    },
    {
      key: "cvl_kra",
      name: "CVL KRA Existing KYC Check",
      provider: kraProv.toUpperCase(),
      mode: kraMode,
      configured: kraMode === "LIVE",
      missingEnvVars: kraMissing,
      notes:
        kraMode === "SANDBOX"
          ? "Running in TEST MODE (Sandbox). Evaluates configurable acceptable KRA status rules."
          : kraMode === "NOT_CONFIGURED"
            ? "NOT CONFIGURED — set CVL_KRA_PROVIDER and KRA credentials."
            : "Live CVL KRA integration connected.",
    },
    {
      key: "new_kyc",
      name: "New KYC & DigiLocker Provider",
      provider: newKycProv.toUpperCase(),
      mode: newKycMode,
      configured: newKycMode === "LIVE",
      missingEnvVars: newKycMissing,
      notes:
        newKycMode === "SANDBOX"
          ? "Running in TEST MODE (Sandbox). Falls back to Pending Manual Verification if live API unavailable."
          : newKycMode === "NOT_CONFIGURED"
            ? "NOT CONFIGURED — falls back to Pending Manual Verification."
            : "Live authorized KYC / DigiLocker API connected.",
    },
    {
      key: "digio_esign",
      name: "Digio Digital eSign",
      provider: digioProv.toUpperCase(),
      mode: digioMode,
      configured: digioMode === "LIVE",
      missingEnvVars: digioMissing,
      notes:
        digioMode === "SANDBOX"
          ? "Running in TEST MODE (Sandbox). Marks simulated signatures clearly as TEST MODE."
          : digioMode === "NOT_CONFIGURED"
            ? "NOT CONFIGURED — set DIGIO_CLIENT_ID, DIGIO_CLIENT_SECRET, DIGIO_WEBHOOK_SECRET."
            : "Live Digio eSign API + webhook verification enabled.",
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
          ? "Sandbox Outbox logger active (emails logged in Notification Logs for inspection)."
          : emailMode === "NOT_CONFIGURED"
            ? "NOT CONFIGURED — set SMTP_HOST, SMTP_USER, SMTP_PASS."
            : "Live SMTP email delivery enabled.",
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
          ? "NOT CONFIGURED — Admin Panel shows manual copy link instead of claiming SMS sent."
          : `SMS provider (${smsProv}) active in ${smsMode} mode.`,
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
          ? "NOT CONFIGURED — Admin Panel shows manual copy link instead of claiming WhatsApp sent."
          : `WhatsApp provider (${waProv}) active in ${waMode} mode.`,
    },
  ];
}
