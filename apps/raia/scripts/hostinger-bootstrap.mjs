import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";

const ROOT_DIR = process.cwd();
if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.startsWith("file:")) {
  process.env.DATABASE_URL = "file:./dev.db";
}
const ENV_PATH = path.join(ROOT_DIR, ".env");
const DEFAULT_APP_URL = "https://demo.sapcod.com";

const PLACEHOLDER_PREFIXES = ["replace-with-"];
const PLACEHOLDER_VALUES = new Set([
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
]);

function isPlaceholder(val) {
  if (!val) return true;
  if (PLACEHOLDER_VALUES.has(val)) return true;
  return PLACEHOLDER_PREFIXES.some((prefix) => val.startsWith(prefix));
}

function parseEnvFile(content) {
  const entries = new Map();
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    entries.set(key, val);
  }
  return entries;
}

function resolveDefaultPythonBin() {
  const venvPy = path.join(ROOT_DIR, ".venv", "bin", "python");
  if (fs.existsSync(venvPy)) return ".venv/bin/python";
  return "python3";
}

function ensureEnvFile(phase) {
  const existingContent = fs.existsSync(ENV_PATH)
    ? fs.readFileSync(ENV_PATH, "utf8")
    : "";
  const existingMap = parseEnvFile(existingContent);

  const hasDigioCreds = Boolean(
    (process.env.DIGIO_CLIENT_ID && process.env.DIGIO_CLIENT_SECRET) ||
      (existingMap.get("DIGIO_CLIENT_ID") && existingMap.get("DIGIO_CLIENT_SECRET"))
  );
  const hasCvlCreds = Boolean(
    (process.env.CVL_KRA_PASSWORD &&
      process.env.CVL_KRA_AES_KEY &&
      process.env.CVL_KRA_API_KEY) ||
      (existingMap.get("CVL_KRA_PASSWORD") &&
        existingMap.get("CVL_KRA_AES_KEY") &&
        existingMap.get("CVL_KRA_API_KEY"))
  );

  const defaults = {
    DATABASE_URL: "file:./dev.db",
    APP_URL: DEFAULT_APP_URL,
    NODE_ENV: phase === "start" || phase === "build" ? "production" : "development",
    SESSION_SECRET: () => crypto.randomBytes(32).toString("hex"),
    ENCRYPTION_KEY: () => crypto.randomBytes(32).toString("hex"),
    FILE_SIGNING_SECRET: () => crypto.randomBytes(32).toString("hex"),
    PDF_PYTHON_BIN: resolveDefaultPythonBin(),
    ALLOW_SANDBOX_MODE: "true",
    PAN_OCR_PROVIDER: "local",
    PAN_OCR_API_URL: "",
    PAN_OCR_API_KEY: "",
    PAN_VERIFICATION_PROVIDER: hasDigioCreds ? "digio" : "sandbox",
    PAN_VERIFICATION_API_URL: "",
    PAN_VERIFICATION_API_KEY: "",
    CVL_KRA_PROVIDER: hasCvlCreds ? "cvlkra" : "sandbox",
    CVL_KRA_API_URL: "https://api.kracvl.com/int/api/GetToken",
    CVL_KRA_USERNAME: "DEMO_ADMIN",
    CVL_KRA_PASSWORD: "",
    CVL_KRA_POS_CODE: "",
    CVL_KRA_AES_KEY: "",
    CVL_KRA_API_KEY: "",
    CVL_KRA_ACCEPTABLE_STATUSES:
      "KYC REGISTERED,KYC VALIDATED,MF - VERIFIED BY CVLMF,VERIFIED",
    NEW_KYC_PROVIDER: hasDigioCreds ? "digio" : "sandbox",
    NEW_KYC_API_URL: "",
    NEW_KYC_CLIENT_ID: "",
    NEW_KYC_CLIENT_SECRET: "",
    NEW_KYC_WEBHOOK_SECRET: "",
    DIGIO_PROVIDER: hasDigioCreds ? "digio" : "sandbox",
    DIGIO_ENVIRONMENT: "sandbox",
    DIGIO_BASE_URL: "https://ext.digio.in:444",
    DIGIO_CLIENT_ID: "",
    DIGIO_CLIENT_SECRET: "",
    DIGIO_KYC_CLIENT_ID: "",
    DIGIO_KYC_CLIENT_SECRET: "",
    DIGIO_WEBHOOK_SECRET: "",
    DIGIO_KYC_TEMPLATE_NAME: "DIGILOCKER_AADHAAR_PAN",
    GOOGLE_ADS_PROVIDER: "none",
    GOOGLE_ADS_CUSTOMER_ID: "",
    GOOGLE_ADS_DEVELOPER_TOKEN: "",
    GOOGLE_ADS_CLIENT_ID: "",
    GOOGLE_ADS_CLIENT_SECRET: "",
    GOOGLE_ADS_REFRESH_TOKEN: "",
    GOOGLE_ADS_WEBHOOK_KEY: "",
    GOOGLE_TAG_ID: "",
    GOOGLE_ADS_CONVERSION_LABEL: "",
    GA4_MEASUREMENT_ID: "",
    GA4_API_SECRET: "",
    META_ADS_PROVIDER: "none",
    META_AD_ACCOUNT_ID: "",
    META_PAGE_ID: "",
    META_PIXEL_ID: "",
    META_ACCESS_TOKEN: "",
    META_APP_SECRET: "",
    META_WEBHOOK_VERIFY_TOKEN: "demo-meta-verify-token",
    META_TEST_EVENT_CODE: "",
    EMAIL_PROVIDER: "sandbox",
    SMTP_HOST: "",
    SMTP_PORT: "587",
    SMTP_SECURE: "false",
    SMTP_USER: "",
    SMTP_PASS: "",
    EMAIL_FROM: "Your Company Demo <onboarding@yourcompany.com>",
    ADMIN_ALERT_EMAIL: "admin@yourcompany.com",
    SMS_PROVIDER: "none",
    SMS_API_URL: "",
    SMS_API_KEY: "",
    SMS_SENDER_ID: "YCDEMO",
    WHATSAPP_PROVIDER: "none",
    WHATSAPP_API_URL: "",
    WHATSAPP_API_TOKEN: "",
    WHATSAPP_PHONE_NUMBER_ID: "",
    RA_SIGNATURE_IMAGE_PATH: "",
    RA_SIGNATURE_DEFAULT_AUTHORIZED: "false",
  };

  const linesToAppend = [];
  let updated = false;

  for (const [key, fallback] of Object.entries(defaults)) {
    const fromProcess = process.env[key];
    const fromFile = existingMap.get(key);
    const hasProcess = typeof fromProcess === "string" && !isPlaceholder(fromProcess.trim());
    const hasFile = typeof fromFile === "string" && !isPlaceholder(fromFile.trim());

    if (hasProcess) {
      continue;
    }

    if (hasFile) {
      process.env[key] = fromFile;
      continue;
    }

    if (existingMap.has(key) && fromFile === "") {
      // Key already exists in .env as intentionally blank; keep non-secret defaults untouched
      if (typeof fallback === "string" && fallback === "") {
        continue;
      }
    }

    const value = typeof fallback === "function" ? fallback() : fallback;
    process.env[key] = value;

    if (!existingMap.has(key)) {
      const escaped = value.replaceAll('"', '\\"');
      linesToAppend.push(`${key}="${escaped}"`);
      updated = true;
    }
  }

  if (updated || !fs.existsSync(ENV_PATH)) {
    const prefix =
      existingContent && !existingContent.endsWith("\n") ? "\n" : "";
    const header = existingContent
      ? ""
      : "# Auto-generated by scripts/hostinger-bootstrap.mjs\n";
    const block = linesToAppend.join("\n") + (linesToAppend.length ? "\n" : "");
    fs.writeFileSync(ENV_PATH, `${header}${existingContent}${prefix}${block}`, {
      mode: 0o600,
    });
    console.log(
      `[hostinger-bootstrap] Updated .env with ${linesToAppend.length} missing default variable(s).`
    );
  }
}

function ensureStorageDirs() {
  const dirs = [
    "storage/uploads",
    "storage/generated",
    "storage/signed",
    "storage/signatures",
    "storage/templates",
    "storage/kyc",
  ];
  for (const rel of dirs) {
    fs.mkdirSync(path.join(ROOT_DIR, rel), { recursive: true });
  }

  const sourcePdf = path.join(ROOT_DIR, "reference", "NEW AGREMENT.pdf");
  const destPdf = path.join(
    ROOT_DIR,
    "storage",
    "templates",
    "NEW_AGREMENT_MASTER_v1.pdf"
  );
  if (fs.existsSync(sourcePdf) && !fs.existsSync(destPdf)) {
    fs.copyFileSync(sourcePdf, destPdf);
  }
}

function runPrismaCli(args) {
  const localBin = path.join(ROOT_DIR, "node_modules", ".bin", "prisma");
  if (fs.existsSync(localBin)) {
    execFileSync(localBin, args, { stdio: "inherit", env: process.env });
    return true;
  }
  try {
    execFileSync("npx", ["--no-install", "prisma", ...args], {
      stdio: "inherit",
      env: process.env,
    });
    return true;
  } catch {
    return false;
  }
}

function ensurePythonPdfDeps() {
  const venvPy = path.join(ROOT_DIR, ".venv", "bin", "python");
  if (fs.existsSync(venvPy)) {
    return;
  }
  try {
    execFileSync("python3", ["-c", "import fitz, PIL"], { stdio: "ignore" });
    console.log("[hostinger-bootstrap] System python3 already has PyMuPDF & Pillow.");
    return;
  } catch {
    // Try setting up .venv if python3 + venv + pip are available on the server
  }

  try {
    console.log("[hostinger-bootstrap] Attempting to set up .venv with pymupdf + pillow...");
    execFileSync("python3", ["-m", "venv", ".venv"], { stdio: "inherit" });
    const pipBin = path.join(ROOT_DIR, ".venv", "bin", "pip");
    execFileSync(pipBin, ["install", "--no-cache-dir", "pymupdf", "pillow"], {
      stdio: "inherit",
    });
  } catch (err) {
    console.warn(
      "[hostinger-bootstrap] Warning: Could not auto-install Python PyMuPDF/Pillow. Agreement PDF generation requires python3 + pymupdf + pillow.",
      err instanceof Error ? err.message : ""
    );
  }
}

async function seedIfEmpty() {
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  try {
    const adminCount = await prisma.adminUser.count();
    if (adminCount > 0) {
      return;
    }

    console.log("[hostinger-bootstrap] Database is empty — seeding initial demo data...");
    const adminPasswordHash = await bcrypt.hash("Demo@2026", 12);
    const compliancePasswordHash = await bcrypt.hash("Demo@2026", 12);

    const superAdmin = await prisma.adminUser.upsert({
      where: { email: "admin@yourcompany.com" },
      update: {},
      create: {
        email: "admin@yourcompany.com",
        fullName: "Demo Principal Admin",
        passwordHash: adminPasswordHash,
        role: "SUPER_ADMIN",
        staffLevel: 4,
        hierarchyRole: "RESEARCH_ANALYST",
        isActive: true,
      },
    });

    await prisma.adminUser.upsert({
      where: { email: "compliance@yourcompany.com" },
      update: {},
      create: {
        email: "compliance@yourcompany.com",
        fullName: "Your Company Compliance Desk",
        passwordHash: compliancePasswordHash,
        role: "COMPLIANCE_OFFICER",
        staffLevel: 3,
        isActive: true,
      },
    });

    const demoStaffUsers = [
      { email: "neha.l1@yourcompany.com", fullName: "Neha Kapoor", role: "STAFF", staffLevel: 1, hierarchyRole: "TEAM_MEMBER" },
      { email: "rohit.l2@yourcompany.com", fullName: "Rohit Malhotra", role: "STAFF", staffLevel: 2, hierarchyRole: "TEAM_LEADER" },
      { email: "arjun.l1@yourcompany.com", fullName: "Arjun Verma", role: "STAFF", staffLevel: 2, hierarchyRole: "TEAM_MEMBER" },
      { email: "priya.l2@yourcompany.com", fullName: "Priya Nair", role: "STAFF", staffLevel: 2, hierarchyRole: "TEAM_LEADER" },
      { email: "vikram.l3@yourcompany.com", fullName: "Vikram Singhania", role: "ADMIN", staffLevel: 3, hierarchyRole: "MANAGER" },
    ];
    for (const st of demoStaffUsers) {
      await prisma.adminUser.upsert({
        where: { email: st.email },
        update: {},
        create: {
          email: st.email,
          fullName: st.fullName,
          passwordHash: adminPasswordHash,
          role: st.role,
          staffLevel: st.staffLevel,
          hierarchyRole: st.hierarchyRole,
          isActive: true,
        },
      });
    }

    const demoClients = [
      { registrationId: "YC-2026-000001", fullName: "Rohan Sharma", email: "rohan.sharma@example.com", mobile: "9811001101", status: "AGREEMENT_SENT_FOR_SIGNING" },
      { registrationId: "YC-2026-000002", fullName: "Nutan", email: "priya.verma@example.com", mobile: "9811001102", status: "NEW_KYC_IN_PROGRESS" },
      { registrationId: "YC-2026-000003", fullName: "Amit Patel", email: "amit.patel@example.com", mobile: "9811001103", status: "ACTIVATION_PENDING" },
      { registrationId: "YC-2026-000004", fullName: "Demo Investor", email: "demo.investor@example.com", mobile: "9876543210", status: "ONBOARDING_LINK_SENT" },
    ];
    for (const dc of demoClients) {
      await prisma.client.upsert({
        where: { registrationId: dc.registrationId },
        update: {},
        create: {
          registrationId: dc.registrationId,
          fullName: dc.fullName,
          email: dc.email,
          mobile: dc.mobile,
          status: dc.status,
        },
      });
    }

    const packages = [
      {
        code: "NIFTY_OPT_PRO",
        name: "Nifty Options Research",
        segment: "Nifty Options",
        durationLabel: "2 Months",
        durationDays: 60,
        baseFee: 10000,
        gstRate: 18.0,
        description:
          "Intraday and positional index options research with strict risk levels.",
      },
      {
        code: "BANKNIFTY_FUT",
        name: "BankNifty Futures Advisory",
        segment: "Index Futures",
        durationLabel: "3 Months",
        durationDays: 90,
        baseFee: 15000,
        gstRate: 18.0,
        description:
          "High-conviction BankNifty futures setups delivered via Telegram.",
      },
      {
        code: "EQUITY_CASH_SWING",
        name: "Equity Cash Swing",
        segment: "Equity Cash",
        durationLabel: "6 Months",
        durationDays: 180,
        baseFee: 18000,
        gstRate: 18.0,
        description:
          "Positional cash market equity research backed by technical & fundamental analysis.",
      },
      {
        code: "COMBO_ALPHA_ANNUAL",
        name: "All-Segment Alpha Annual",
        segment: "Equity + F&O Combo",
        durationLabel: "12 Months",
        durationDays: 365,
        baseFee: 45000,
        gstRate: 18.0,
        description:
          "Comprehensive annual research coverage across Equity Cash & Index Derivatives.",
      },
    ];

    for (const pkg of packages) {
      await prisma.package.upsert({
        where: { code: pkg.code },
        update: pkg,
        create: pkg,
      });
    }

    const masterDestPath = path.join(
      ROOT_DIR,
      "storage",
      "templates",
      "NEW_AGREMENT_MASTER_v1.pdf"
    );
    if (fs.existsSync(masterDestPath)) {
      const buf = fs.readFileSync(masterDestPath);
      const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
      await prisma.agreementTemplate.upsert({
        where: { version: "v1.0-NEW-AGREMENT" },
        update: {
          storageKey: "templates/NEW_AGREMENT_MASTER_v1.pdf",
          sha256Checksum: sha256,
          pageCount: 12,
          isActive: true,
        },
        create: {
          name: "SEBI Research Analyst Client Agreement (Master)",
          version: "v1.0-NEW-AGREMENT",
          storageKey: "templates/NEW_AGREMENT_MASTER_v1.pdf",
          sha256Checksum: sha256,
          pageCount: 12,
          isActive: true,
        },
      });
    }

    const defaultSettings = [
      {
        key: "activation_rules",
        category: "WORKFLOW",
        description: "Business rules governing final client activation",
        valueJson: JSON.stringify({
          requirePaymentPaid: true,
          requirePanVerified: true,
          requireKycCompleted: true,
          requireAgreementSigned: true,
          allowSandboxForActivation: true,
          alwaysRequireEndToEndKyc: true,
          defaultKraAgency: "AUTO",
        }),
      },
      {
        key: "kra_acceptable_statuses",
        category: "KYC",
        description: "CVL KRA statuses accepted without triggering New KYC",
        valueJson: JSON.stringify([
          "KYC REGISTERED",
          "KYC VALIDATED",
          "MF - VERIFIED BY CVLMF",
          "VERIFIED",
        ]),
      },
      {
        key: "research_analyst_profile",
        category: "AGREEMENT",
        description:
          "Authoritative SEBI Research Analyst details preserved in agreements",
        valueJson: JSON.stringify({
          name: "Your Company Advisory Desk",
          sebiRegistrationNumber: "DEMO-RA-2026001",
          registeredOffice:
            "Tower 4, Corporate Business Park, Sector 135, Noida, Uttar Pradesh, 201304",
          email: "desk@yourcompany.com",
          phone: "919000000000",
          defaultDeliveryChannel: "ALL (Telegram, WhatsApp, SMS & Email)",
        }),
      },
      {
        key: "onboarding_link_policy",
        category: "SECURITY",
        description:
          "Default expiry and rate-limit settings for client onboarding links",
        valueJson: JSON.stringify({
          expiryHours: 72,
          maxVerificationAttempts: 5,
          lockoutMinutes: 15,
          requireOtpOnVerification: false,
        }),
      },
    ];

    for (const setting of defaultSettings) {
      await prisma.systemSetting.upsert({
        where: { key: setting.key },
        update: {},
        create: {
          ...setting,
          updatedByAdminId: superAdmin.id,
        },
      });
    }

    console.log("[hostinger-bootstrap] Initial database seed completed.");
  } finally {
    await prisma.$disconnect();
  }
}

function ensureNextSwcWasmFallback() {
  const srcWasmDir = path.join(ROOT_DIR, "node_modules", "@next", "swc-wasm-nodejs");
  const nextPkgPath = path.join(ROOT_DIR, "node_modules", "next", "package.json");
  if (!fs.existsSync(srcWasmDir) || !fs.existsSync(nextPkgPath)) {
    return;
  }
  const destWasmDir = path.join(
    path.dirname(nextPkgPath),
    "wasm",
    "@next",
    "swc-wasm-nodejs"
  );
  if (fs.existsSync(path.join(destWasmDir, "wasm.js"))) {
    return;
  }
  try {
    fs.mkdirSync(path.dirname(destWasmDir), { recursive: true });
    fs.cpSync(srcWasmDir, destWasmDir, { recursive: true });
    console.log(
      "[hostinger-bootstrap] Prepared local @next/swc-wasm-nodejs fallback for older glibc hosts."
    );
  } catch (err) {
    console.warn(
      "[hostinger-bootstrap] Could not stage @next/swc-wasm-nodejs:",
      err instanceof Error ? err.message : ""
    );
  }
}

async function main() {
  const phaseArg = process.argv.find((arg) => arg.startsWith("--phase="));
  const phase = phaseArg ? phaseArg.split("=")[1] : "build";

  if (phase === "build") {
    ensureNextSwcWasmFallback();
    ensurePythonPdfDeps();
  }

  ensureEnvFile(phase);
  ensureStorageDirs();

  if (phase === "build") {
    runPrismaCli(["generate"]);
  }

  // Ensure SQLite/database schema exists in both build and start phases
  const pushed = runPrismaCli(["db", "push", "--skip-generate"]);
  if (pushed || fs.existsSync(path.join(ROOT_DIR, "node_modules", ".prisma"))) {
    await seedIfEmpty();
    await ensureExistingKycWorkflowDefaults();
  }
}

async function ensureExistingKycWorkflowDefaults() {
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  try {
    const row = await prisma.systemSetting.findUnique({
      where: { key: "activation_rules" },
    });
    if (!row) return;
    const parsed = JSON.parse(row.valueJson);
    let dirty = false;
    if (parsed.alwaysRequireEndToEndKyc === undefined) {
      parsed.alwaysRequireEndToEndKyc = true;
      dirty = true;
    }
    if (!parsed.defaultKraAgency) {
      parsed.defaultKraAgency = "AUTO";
      dirty = true;
    }
    const intRow = await prisma.systemSetting.findUnique({
      where: { key: "integrations_config_v1" },
    });
    if (intRow?.valueJson) {
      try {
        const intCfg = JSON.parse(intRow.valueJson);
        if (intCfg?.digio_esign?.kycTemplateName === "DIGILOCKER") {
          intCfg.digio_esign.kycTemplateName = "DIGILOCKER_AADHAAR_PAN";
          await prisma.systemSetting.update({
            where: { key: "integrations_config_v1" },
            data: { valueJson: JSON.stringify(intCfg) },
          });
          console.log(
            "[hostinger-bootstrap] Upgraded default Digio KYC template DIGILOCKER -> DIGILOCKER_AADHAAR_PAN (no Driving License)."
          );
        }
      } catch {
        // non-fatal if integrations_config_v1 JSON is non-standard
      }
    }
    const hasDbLiveDigio = intRow
      ? intRow.valueJson.includes('"environment":"production"')
      : false;
    const hasEnvLiveDigio =
      process.env.DIGIO_ENVIRONMENT === "production" && Boolean(process.env.DIGIO_CLIENT_ID);
    if (!hasDbLiveDigio && !hasEnvLiveDigio && !parsed.allowSandboxForActivation) {
      parsed.allowSandboxForActivation = true;
      dirty = true;
    }
    if (dirty) {
      await prisma.systemSetting.update({
        where: { key: "activation_rules" },
        data: { valueJson: JSON.stringify(parsed) },
      });
      console.log("[hostinger-bootstrap] Updated activation_rules defaults for end-to-end KYC testing.");
    }

    // Non-destructive hierarchyRole backfill so existing SUPER_ADMIN/ADMIN users retain full CRM powers
    await prisma.adminUser.updateMany({
      where: { role: "SUPER_ADMIN", hierarchyRole: "TEAM_MEMBER" },
      data: { hierarchyRole: "RESEARCH_ANALYST" },
    });
    await prisma.adminUser.updateMany({
      where: { role: "ADMIN", hierarchyRole: "TEAM_MEMBER" },
      data: { hierarchyRole: "MANAGER" },
    });
  } catch {
    // non-fatal on first schema push
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("[hostinger-bootstrap] Fatal error:", err);
  process.exit(1);
});
