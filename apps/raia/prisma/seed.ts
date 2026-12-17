import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();

async function main() {
  // 1. Seed default Demo Admin users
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

  // 1b. Seed Demo Staff L1–L3 accounts (password: Demo@2026)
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

  // 1c. Seed Demo Client Accounts for Client Portal (/client/login & /login)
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

  // 2. Seed Research Advisory Packages
  const packages = [
    {
      code: "NIFTY_OPT_PRO",
      name: "Nifty Options Research",
      segment: "Nifty Options",
      durationLabel: "2 Months",
      durationDays: 60,
      baseFee: 10000,
      gstRate: 18.0,
      description: "Intraday and positional index options research with strict risk levels.",
    },
    {
      code: "BANKNIFTY_FUT",
      name: "BankNifty Futures Advisory",
      segment: "Index Futures",
      durationLabel: "3 Months",
      durationDays: 90,
      baseFee: 15000,
      gstRate: 18.0,
      description: "High-conviction BankNifty futures setups delivered via Telegram.",
    },
    {
      code: "EQUITY_CASH_SWING",
      name: "Equity Cash Swing",
      segment: "Equity Cash",
      durationLabel: "6 Months",
      durationDays: 180,
      baseFee: 18000,
      gstRate: 18.0,
      description: "Positional cash market equity research backed by technical & fundamental analysis.",
    },
    {
      code: "COMBO_ALPHA_ANNUAL",
      name: "All-Segment Alpha Annual",
      segment: "Equity + F&O Combo",
      durationLabel: "12 Months",
      durationDays: 365,
      baseFee: 45000,
      gstRate: 18.0,
      description: "Comprehensive annual research coverage across Equity Cash & Index Derivatives.",
    },
  ];

  for (const pkg of packages) {
    await prisma.package.upsert({
      where: { code: pkg.code },
      update: pkg,
      create: pkg,
    });
  }

  // 3. Copy & register master 12-page Agreement PDF template (never modified in place)
  const sourcePdfPath = path.resolve(process.cwd(), "reference", "NEW AGREMENT.pdf");
  const templatesDir = path.resolve(process.cwd(), "storage", "templates");
  fs.mkdirSync(templatesDir, { recursive: true });
  const masterDestPath = path.join(templatesDir, "NEW_AGREMENT_MASTER_v1.pdf");

  if (fs.existsSync(sourcePdfPath)) {
    fs.copyFileSync(sourcePdfPath, masterDestPath);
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

  // 4. Seed System Settings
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
        allowSandboxForActivation: false,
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
      description: "Authoritative Principal Research Desk details for demo agreements",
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
      description: "Default expiry and rate-limit settings for client onboarding links",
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

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
