import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { prisma } from "../src/lib/db";
import { extractUtmFromSearchParams } from "../src/lib/utm-tracking";
import {
  PAID_DURATION_OPTIONS,
  computeEndDateFromDuration,
} from "../src/lib/subscription-utils";
import {
  COMPANY_HOLIDAYS_KEY,
  CRM_FRESH_ASSIGN_RULES_KEY,
  autoAssignFreshLeadsByAdminRule,
  canActivateClientTrial,
  canManageLeaves,
  canMarkLeadAsPaid,
  computePercentageQuotasForPool,
  detectDuplicateNumberHistory,
  getEligibleAutoAssignPool,
  getFreshLeadTrackerAndHistory,
  getIstDayBounds,
  normalizeHierarchyRole,
  notifyDuplicateTrialOwners,
  saveCompanyHolidaysConfig,
  saveFreshLeadQuotaRule,
} from "../src/lib/crm-auto-assign";
import { generateAssignmentHistoryCsv, generateAssignmentHistoryExcel } from "../src/lib/crm-export";
import { classifyLeadTab, computeLeadTabCounts } from "../src/lib/crm-operations";
import {
  buildInvoiceExcelBuffer,
  buildTaxInvoicePdfBuffer,
  computeWorkingDayWindow,
  generateDueClientInvoices,
  scheduleInvoiceForPayment,
} from "../src/lib/trial-and-lifecycle";
import { generateSebiExcelWorkbook } from "../src/lib/sebi-export";
import { extractAddressFromDigioKyc } from "../src/lib/integrations/digio-sync";
import { getAdminIntegrationViews } from "../src/lib/integrations/runtime-config";
import {
  DEFAULT_CLIENT_PAUSE_RULES,
  computeTradeJournalStats,
  validateClientPauseEligibility,
} from "../src/lib/client-portal-service";
import {
  attributeAffiliateRegistration,
  creditAffiliateCommissionForPayment,
  recordAffiliateTouch,
  resolveApprovedAffiliate,
  sanitizePostbackUrl,
} from "../src/lib/affiliate-service";
import { buildOrganizationAnalysis } from "../src/lib/analyst-engine";
import {
  readPrivateFile,
  savePrivateFile,
  validateBannerImageBuffer,
} from "../src/lib/storage";
import {
  extractStructuredContactsFromHtml,
  extractValidEmailsFromText,
  extractValidIndianMobilesFromText,
  isNoiseNewsUrl,
  matchesStrictLocation,
  satisfiesContactRule,
} from "../src/lib/scraper-engine";
import {
  buildVapiAssistantOverrides,
  buildVoiceSsml,
  convertToHumanSpeechSegments,
  DEFAULT_VOICE_AGENT_SETTINGS,
  renderNaturalPhoneticText,
  simulateHumanConversation,
} from "../src/lib/voice-agent-engine";
import { computeTipPnlAmount, formatTipFollowUpAlert } from "../src/lib/tips-utils";

describe("CRM Lead Attribution, Hierarchy, Trials, Invoices & SEBI Exports", () => {
  it("extracts value1..value5, UTM tags, click IDs and sourcePage accurately", () => {
    const sp = new URLSearchParams(
      "utm_source=google&utm_medium=cpc&utm_campaign=nifty_apr&gclid=test_gclid&value1=banner1&value2=nifty_calls&value3=feed&value4=mobile&value5=adset99"
    );
    const utm = extractUtmFromSearchParams(sp, "/talk-to-sebi-regi-ra-expert/");
    expect(utm.utmSource).toBe("google");
    expect(utm.utmCampaign).toBe("nifty_apr");
    expect(utm.gclid).toBe("test_gclid");
    expect(utm.value1).toBe("banner1");
    expect(utm.value2).toBe("nifty_calls");
    expect(utm.value3).toBe("feed");
    expect(utm.value4).toBe("mobile");
    expect(utm.value5).toBe("adset99");
    expect(utm.sourcePage).toBe("/talk-to-sebi-regi-ra-expert/");
  });

  it("supports all 18 paid duration options including compound months + days", () => {
    expect(PAID_DURATION_OPTIONS).toHaveLength(18);
    expect(PAID_DURATION_OPTIONS).toContain("2 Month + 15 Days");
    expect(PAID_DURATION_OPTIONS).toContain("3 Months + 15 Days");
    expect(PAID_DURATION_OPTIONS).toContain("12 Months +");

    expect(computeEndDateFromDuration("2026-01-01", "15 Days")).toBe("2026-01-15");
    expect(computeEndDateFromDuration("2026-01-01", "Monthly")).toBe("2026-01-31");
    expect(computeEndDateFromDuration("2026-01-01", "2 Month + 15 Days")).toBe("2026-03-15");
    expect(computeEndDateFromDuration("2026-01-01", "3 Months + 15 Days")).toBe("2026-04-15");
    expect(computeEndDateFromDuration("2026-01-01", "12 Months +")).toBe("2026-12-31");
  });

  it("enforces 4-tier hierarchy role permissions and preserves Super Admin / Admin powers", () => {
    const ra = { role: "SUPER_ADMIN", hierarchyRole: "TEAM_MEMBER", staffLevel: 4 };
    const mgr = { role: "ADMIN", hierarchyRole: "TEAM_MEMBER", staffLevel: 3 };
    const tl = { role: "STAFF", hierarchyRole: "TEAM_LEADER", staffLevel: 2 };
    const tm = { role: "STAFF", hierarchyRole: "TEAM_MEMBER", staffLevel: 1 };

    expect(normalizeHierarchyRole(ra)).toBe("RESEARCH_ANALYST");
    expect(normalizeHierarchyRole(mgr)).toBe("MANAGER");
    expect(normalizeHierarchyRole(tl)).toBe("TEAM_LEADER");
    expect(normalizeHierarchyRole(tm)).toBe("TEAM_MEMBER");

    expect(canManageLeaves(ra)).toBe(true);
    expect(canManageLeaves(mgr)).toBe(true);
    expect(canManageLeaves(tl)).toBe(false);
    expect(canManageLeaves(tm)).toBe(false);

    expect(canActivateClientTrial(tl)).toBe(true);
    expect(canActivateClientTrial(tm)).toBe(false);

    expect(canMarkLeadAsPaid(ra)).toBe(true);
    expect(canMarkLeadAsPaid(mgr)).toBe(true);
    expect(canMarkLeadAsPaid(tl)).toBe(false);
    expect(canMarkLeadAsPaid(tm)).toBe(false);
  });

  it("computes 5 working days skipping weekends for trial schedules", () => {
    // 2026-12-04 is a Friday -> working days: Fri Dec 4, Mon Dec 7, Tue Dec 8, Wed Dec 9, Thu Dec 10
    const win = computeWorkingDayWindow("2026-12-04", 5);
    expect(win.workingDatesIso).toEqual([
      "2026-12-04",
      "2026-12-07",
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
    ]);
  });

  it("buckets leads accurately into all Client Listing Tabs", () => {
    const leads = [
      { status: "TRIAL_ACTIVE", callStatus: "INTERESTED", trials: [{ status: "RUNNING" }] },
      { status: "QUALIFIED", callStatus: "INTERESTED", trials: [{ status: "EXPIRED" }] },
      { status: "FOLLOW_UP", callStatus: "CALL_BACK", trials: [] },
      { status: "CONTACTED", callStatus: "SWITCH_OFF", trials: [] },
      { status: "NEW", callStatus: "NOT_INTERESTED", trials: [] },
      { status: "NEW", callStatus: "FRESH", trials: [] },
    ];
    expect(classifyLeadTab(leads[0])).toBe("TRIAL_RUNNING");
    expect(classifyLeadTab(leads[1])).toBe("TRIAL_EXPIRED");
    expect(classifyLeadTab(leads[2])).toBe("FOLLOW_UP");
    expect(classifyLeadTab(leads[3])).toBe("FOLLOW_UP");
    expect(classifyLeadTab(leads[4])).toBe("NOT_INTERESTED");
    expect(classifyLeadTab(leads[5])).toBe("FRESH");

    const counts = computeLeadTabCounts(leads);
    expect(counts).toEqual({
      trialRunning: 1,
      trialExpired: 1,
      followUp: 2,
      notInterested: 1,
      fresh: 1,
      all: 6,
    });
  });

  it("blocks Team Leader + Team Members only when Team Leader takes leave, never on Team Member leave", async () => {
    const tag = `t_${Date.now()}`;
    const createdAdminIds: string[] = [];
    const createdLeaveIds: string[] = [];

    try {
      const tl1 = await prisma.adminUser.create({
        data: {
          email: `${tag}_tl1@test.local`,
          fullName: `Test TL1 ${tag}`,
          passwordHash: "x",
          role: "STAFF",
          staffLevel: 2,
          hierarchyRole: "TEAM_LEADER",
          department: "SALES",
          isActive: true,
        },
      });
      createdAdminIds.push(tl1.id);

      const tm1 = await prisma.adminUser.create({
        data: {
          email: `${tag}_tm1@test.local`,
          fullName: `Test TM1 ${tag}`,
          passwordHash: "x",
          role: "STAFF",
          staffLevel: 1,
          hierarchyRole: "TEAM_MEMBER",
          teamLeaderId: tl1.id,
          department: "SALES",
          isActive: true,
        },
      });
      createdAdminIds.push(tm1.id);

      const tl2 = await prisma.adminUser.create({
        data: {
          email: `${tag}_tl2@test.local`,
          fullName: `Test TL2 ${tag}`,
          passwordHash: "x",
          role: "STAFF",
          staffLevel: 2,
          hierarchyRole: "TEAM_LEADER",
          department: "SALES",
          isActive: true,
        },
      });
      createdAdminIds.push(tl2.id);

      const { dayStart, dayEnd } = getIstDayBounds();

      // Leave 1: TM1 only -> TL1 stays active in auto-assign pool
      const tmLeave = await prisma.staffLeave.create({
        data: {
          staffId: tm1.id,
          appliedById: tm1.id,
          fromDate: dayStart,
          toDate: dayEnd,
          status: "APPROVED",
          reason: "TM1 leave test",
        },
      });
      createdLeaveIds.push(tmLeave.id);

      const poolWithTmLeave = await getEligibleAutoAssignPool();
      const idsTmLeave = new Set(poolWithTmLeave.pool.map((c) => c.id));
      expect(idsTmLeave.has(tm1.id)).toBe(false);
      expect(idsTmLeave.has(tl1.id)).toBe(true);
      expect(idsTmLeave.has(tl2.id)).toBe(true);

      // Leave 2: TL1 goes on leave -> both TL1 and TM1 must be blocked even without TM1 leave
      await prisma.staffLeave.delete({ where: { id: tmLeave.id } });
      createdLeaveIds.length = 0;

      const tlLeave = await prisma.staffLeave.create({
        data: {
          staffId: tl1.id,
          appliedById: tl1.id,
          fromDate: dayStart,
          toDate: dayEnd,
          status: "APPROVED",
          reason: "TL1 leave test",
        },
      });
      createdLeaveIds.push(tlLeave.id);

      const poolWithTlLeave = await getEligibleAutoAssignPool();
      const idsTlLeave = new Set(poolWithTlLeave.pool.map((c) => c.id));
      expect(idsTlLeave.has(tl1.id)).toBe(false);
      expect(idsTlLeave.has(tm1.id)).toBe(false);
      expect(idsTlLeave.has(tl2.id)).toBe(true);
    } finally {
      if (createdLeaveIds.length > 0) {
        await prisma.staffLeave.deleteMany({ where: { id: { in: createdLeaveIds } } });
      }
      if (createdAdminIds.length > 0) {
        await prisma.adminUser.deleteMany({ where: { id: { in: createdAdminIds } } });
      }
    }
  });

  it("detects duplicate client mobile history and notifies previous owner/team leader", async () => {
    const tag = `dup_${Date.now()}`;
    const testMobile = `99${String(Date.now()).slice(-8)}`;
    let ownerId = "";
    let actorId = "";
    let leadId = "";

    try {
      const owner = await prisma.adminUser.create({
        data: {
          email: `${tag}_owner@test.local`,
          fullName: "Owner TL1",
          passwordHash: "x",
          role: "STAFF",
          staffLevel: 2,
          hierarchyRole: "TEAM_LEADER",
          department: "SALES",
          isActive: true,
        },
      });
      ownerId = owner.id;

      const actor = await prisma.adminUser.create({
        data: {
          email: `${tag}_actor@test.local`,
          fullName: "Caller TL2",
          passwordHash: "x",
          role: "STAFF",
          staffLevel: 2,
          hierarchyRole: "TEAM_LEADER",
          department: "SALES",
          isActive: true,
        },
      });
      actorId = actor.id;

      const lead = await prisma.crmLead.create({
        data: {
          leadCode: `LEAD-${tag}`,
          fullName: "Existing Trial Client",
          mobile: testMobile,
          email: `${tag}@test.local`,
          assignedToAdminId: owner.id,
          teamLeaderId: owner.id,
          status: "CONTACTED",
          callStatus: "INTERESTED",
        },
      });
      leadId = lead.id;

      const dup = await detectDuplicateNumberHistory({ mobile: testMobile, actorAdminId: actor.id });
      expect(dup.hasHistory).toBe(true);
      expect(dup.existingLeads.length).toBeGreaterThanOrEqual(1);
      expect(dup.warningMessage).toContain("History of this client");

      await notifyDuplicateTrialOwners({
        leadId: lead.id,
        mobile: testMobile,
        clientName: lead.fullName,
        actorAdminId: actor.id,
        actorName: "Caller TL2",
        recipientOwnerIds: dup.previousOwnerIds,
      });

      const alerts = await prisma.staffNotification.findMany({
        where: { recipientAdminId: owner.id, leadId: lead.id },
      });
      expect(alerts.length).toBe(1);
      expect(alerts[0].message).toContain("Caller TL2");
    } finally {
      if (leadId) {
        await prisma.staffNotification.deleteMany({ where: { leadId } });
        await prisma.crmLead.deleteMany({ where: { id: leadId } });
      }
      if (ownerId || actorId) {
        await prisma.adminUser.deleteMany({
          where: { id: { in: [ownerId, actorId].filter(Boolean) } },
        });
      }
    }
  });

  it("schedules delayed GST invoice and generates serial chronological PDF ordered by payment date", async () => {
    const tag = `inv_${Date.now()}`;
    const mobile = `98${String(Date.now()).slice(-8)}`;
    let clientId = "";
    const createdStorageKeys: string[] = [];

    try {
      const client = await prisma.client.create({
        data: {
          registrationId: `TEST-${tag}`,
          fullName: `Invoice Test Client ${tag}`,
          mobile,
          email: `${tag}@test.local`,
          status: "ACTIVE",
        },
      });
      clientId = client.id;

      const sub = await prisma.subscription.create({
        data: {
          clientId: client.id,
          packageName: "Nifty Options Pro",
          segment: "Nifty Options",
          durationLabel: "1 Month",
          agreedFee: 10000,
          gstAmount: 1800,
          totalPayable: 11800,
          isDraft: false,
        },
      });

      const oldPayDate = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000);
      const pay = await prisma.payment.create({
        data: {
          clientId: client.id,
          subscriptionId: sub.id,
          amountPaid: 11800,
          remainingAmount: 0,
          paymentStatus: "PAID",
          paymentDate: oldPayDate,
          paymentMode: "UPI",
          paymentSourceCategory: "COMPANY",
          paymentSourceName: "Axis",
        },
      });

      const inv = await scheduleInvoiceForPayment({
        paymentId: pay.id,
        clientId: client.id,
        paymentDate: oldPayDate,
        totalAmount: 11800,
      });
      expect(inv.invoiceNumber).toContain("PEND-");
      expect(inv.status).toBe("SCHEDULED");

      const genRes = await generateDueClientInvoices({ forceAll: false });
      expect(genRes.generatedCount).toBeGreaterThanOrEqual(1);

      const updatedInv = await prisma.clientInvoice.findUnique({ where: { id: inv.id } });
      expect(["GENERATED", "SENT"]).toContain(updatedInv?.status);
      expect(updatedInv?.invoiceNumber).toMatch(/^INV-YC-\d{4}-\d{4}$/);
      expect(updatedInv?.storageKey).toBeTruthy();

      if (updatedInv?.storageKey) {
        createdStorageKeys.push(updatedInv.storageKey);
        const absFile = path.resolve(process.cwd(), "storage", updatedInv.storageKey);
        expect(fs.existsSync(absFile)).toBe(true);
      }
    } finally {
      for (const sk of createdStorageKeys) {
        const absFile = path.resolve(process.cwd(), "storage", sk);
        if (fs.existsSync(absFile)) fs.unlinkSync(absFile);
      }
      if (clientId) {
        await prisma.clientInvoice.deleteMany({ where: { clientId } });
        await prisma.payment.deleteMany({ where: { clientId } });
        await prisma.subscription.deleteMany({ where: { clientId } });
        await prisma.client.deleteMany({ where: { id: clientId } });
      }
    }
  });

  it("generates all 8 SEBI audit Excel folder exports without errors", async () => {
    const sections = [
      "kyc_folder",
      "agreement_folder",
      "invoice_folder",
      "rationale_folder",
      "clients_year",
      "client_register",
      "trades_year",
      "half_yearly",
    ];
    for (const section of sections) {
      const buf = await generateSebiExcelWorkbook({
        section,
        year: "2026",
        half: "ALL",
      });
      expect(Buffer.isBuffer(buf)).toBe(true);
      expect(buf.length).toBeGreaterThan(500);
      expect(buf.subarray(0, 2).toString("utf8")).toBe("PK");
    }
  });

  it("renders all 3 GST Invoice PDF templates with logo and exports Excel workbook", async () => {
    const templates = ["CLASSIC", "EMERALD", "MINIMAL"] as const;
    for (const templateKey of templates) {
      const pdfBuf = await buildTaxInvoicePdfBuffer({
        invoiceNumber: `INV-SNS-2026-9901`,
        templateKey,
        clientName: "Ananya Sharma",
        registrationId: "SNS-2026-9901",
        clientEmail: "ananya@example.com",
        clientMobile: "9876543210",
        clientAddress: "Flat 402, Gomti Nagar Extension, Lucknow, Uttar Pradesh 226010",
        clientGstin: "09ABCDE1234F1Z5",
        placeOfSupply: "Uttar Pradesh (09)",
        sacCode: "997158",
        packageName: "Nifty Options Institutional",
        durationLabel: "3 Months",
        paymentDate: new Date("2026-12-01T10:00:00Z"),
        paymentMode: "CASHFREE",
        paymentSource: "Cashfree PG",
        transactionRef: "CF-TXN-8899",
        baseAmount: 25000,
        gstAmount: 4500,
        discountAmount: 500,
        totalAmount: 29000,
        notes: "Verified by Admin desk prior to dispatch",
        lineItems: [
          {
            description: "Nifty Options Institutional Advisory (3 Months)",
            sac: "997158",
            qty: "1",
            amount: 25000,
          },
        ],
      });
      expect(Buffer.isBuffer(pdfBuf)).toBe(true);
      expect(pdfBuf.subarray(0, 5).toString("utf8")).toBe("%PDF-");
      expect(pdfBuf.length).toBeGreaterThan(2000);
    }

    const xlsBuf = buildInvoiceExcelBuffer([
      {
        invoiceNumber: "INV-SNS-2026-9901",
        paymentDate: new Date("2026-12-01T10:00:00Z"),
        status: "VERIFIED",
        templateKey: "EMERALD",
        baseAmount: 25000,
        gstAmount: 4500,
        totalAmount: 29000,
        paymentSource: "Cashfree PG",
        metadataJson: JSON.stringify({
          billingAddress: "Flat 402, Gomti Nagar Extension, Lucknow, UP",
          clientGstin: "09ABCDE1234F1Z5",
          placeOfSupply: "Uttar Pradesh (09)",
          sacCode: "997158",
          packageName: "Nifty Options Institutional",
        }),
        verifiedAt: new Date("2026-12-01T11:00:00Z"),
        sentAt: null,
        client: {
          registrationId: "SNS-2026-9901",
          fullName: "Ananya Sharma",
          mobile: "9876543210",
          email: "ananya@example.com",
          address: "Fallback Addr",
        },
      },
    ]);
    expect(Buffer.isBuffer(xlsBuf)).toBe(true);
    expect(xlsBuf.subarray(0, 2).toString("utf8")).toBe("PK");
  });

  it("extracts Aadhaar address from Digio DigiLocker KYC payload for invoice billing", () => {
    const extractedObj = extractAddressFromDigioKyc({
      actions: [
        {
          type: "digilocker",
          details: {
            aadhaar: {
              current_address_details: {
                house: "B-14",
                street: "Park Road",
                loc: "Hazratganj",
                vtc: "Lucknow",
                dist: "Lucknow",
                state: "Uttar Pradesh",
                pc: "226001",
              },
            },
          },
        },
      ],
    });
    expect(extractedObj).toContain("B-14");
    expect(extractedObj).toContain("Hazratganj");
    expect(extractedObj).toContain("226001");

    const extractedStr = extractAddressFromDigioKyc({
      actions: [
        {
          type: "digilocker",
          details: {
            aadhaar: {
              permanent_address: "221B Marine Drive, Mumbai, Maharashtra 400020",
            },
          },
        },
      ],
    });
    expect(extractedStr).toBe("221B Marine Drive, Mumbai, Maharashtra 400020");
  });

  it("exposes Cashfree, PineLabs, SMS, WhatsApp, Gmail & multi-channel Telegram integrations", async () => {
    const views = await getAdminIntegrationViews();
    const byKey = new Map(views.map((v) => [v.key, v]));
    expect(byKey.has("cashfree_pg")).toBe(true);
    expect(byKey.has("pinelabs_pg")).toBe(true);
    expect(byKey.has("sms")).toBe(true);
    expect(byKey.has("whatsapp")).toBe(true);
    expect(byKey.has("email")).toBe(true);
    expect(byKey.has("google_gmail")).toBe(true);
    expect(byKey.has("telegram")).toBe(true);
    expect(typeof byKey.get("telegram")?.values?.channelsJson).toBe("string");
  });

  it("distributes fresh leads by Admin numeric quotas while blocking on holiday and skipping TL leave teams", async () => {
    const tag = `quota_${Date.now()}`;
    const prevHolidayRow = await prisma.systemSetting.findUnique({ where: { key: COMPANY_HOLIDAYS_KEY } });
    const prevRuleRow = await prisma.systemSetting.findUnique({ where: { key: CRM_FRESH_ASSIGN_RULES_KEY } });

    const createdAdminIds: string[] = [];
    const createdLeadIds: string[] = [];

    try {
      const refDate = new Date("2026-12-03T06:00:00.000Z"); // Thursday IST
      const tlLeave = await prisma.adminUser.create({
        data: {
          email: `${tag}_tl_leave@test.local`,
          passwordHash: "hash",
          fullName: "Leave TL",
          role: "STAFF",
          staffLevel: 2,
          hierarchyRole: "TEAM_LEADER",
          department: "SALES",
          isActive: true,
        },
      });
      createdAdminIds.push(tlLeave.id);

      const tmUnderLeaveTl = await prisma.adminUser.create({
        data: {
          email: `${tag}_tm_under@test.local`,
          passwordHash: "hash",
          fullName: "TM Under Leave TL",
          role: "STAFF",
          staffLevel: 1,
          hierarchyRole: "TEAM_MEMBER",
          teamLeaderId: tlLeave.id,
          department: "SALES",
          isActive: true,
        },
      });
      createdAdminIds.push(tmUnderLeaveTl.id);

      const activeStaff = await prisma.adminUser.create({
        data: {
          email: `${tag}_active_staff@test.local`,
          passwordHash: "hash",
          fullName: "Active Quota Staff",
          role: "STAFF",
          staffLevel: 1,
          hierarchyRole: "TEAM_MEMBER",
          department: "SALES",
          isActive: true,
        },
      });
      createdAdminIds.push(activeStaff.id);

      await prisma.staffLeave.create({
        data: {
          staffId: tlLeave.id,
          appliedById: tlLeave.id,
          fromDate: new Date("2026-12-02T00:00:00.000Z"),
          toDate: new Date("2026-12-04T23:59:59.000Z"),
          reason: "Planned Leave",
          status: "APPROVED",
          approvedById: activeStaff.id,
        },
      });

      for (let i = 0; i < 3; i++) {
        const l = await prisma.crmLead.create({
          data: {
            leadCode: `QL-${tag}-${i}`,
            fullName: `Quota Lead ${tag} ${i}`,
            mobile: `9${String(Math.floor(100000000 + Math.random() * 899999999))}`,
            email: `${tag}_lead${i}@test.local`,
            status: "NEW",
            callStatus: "FRESH",
          },
        });
        createdLeadIds.push(l.id);
      }

      await saveFreshLeadQuotaRule({
        overflowMode: "STOP_AT_CAP",
        respectHolidaysAndLeaves: true,
        quotas: [
          { staffId: tlLeave.id, quotaCount: 2, enabled: true },
          { staffId: tmUnderLeaveTl.id, quotaCount: 2, enabled: true },
          { staffId: activeStaff.id, quotaCount: 2, enabled: true },
        ],
      });

      const todayIst = refDate.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
      await saveCompanyHolidaysConfig({
        skipSundays: false,
        holidayDates: [{ date: todayIst, label: "Test Holiday" }],
      });

      const blockedRes = await autoAssignFreshLeadsByAdminRule({
        actorAdminId: activeStaff.id,
        leadIds: createdLeadIds,
        referenceDate: refDate,
      });
      expect(blockedRes.holidayBlocked).toBe(true);
      expect(blockedRes.routed).toBe(0);

      await saveCompanyHolidaysConfig({ skipSundays: false, holidayDates: [] });

      const assignRes = await autoAssignFreshLeadsByAdminRule({
        actorAdminId: activeStaff.id,
        leadIds: createdLeadIds,
        referenceDate: refDate,
      });
      expect(assignRes.holidayBlocked).toBe(false);
      // Only activeStaff receives quota (2); both tlLeave & tmUnderLeaveTl skipped due to TL leave!
      expect(assignRes.routed).toBe(2);
      expect(assignRes.skippedOnLeave).toEqual(
        expect.arrayContaining(["Leave TL", "TM Under Leave TL (TL on Leave)"])
      );
      expect(assignRes.breakdown.find((b) => b.staffId === activeStaff.id)?.count).toBe(2);

      // Percentage split unit check (Hamilton largest-remainder)
      const split10 = computePercentageQuotasForPool({
        totalLeads: 10,
        overflowMode: "CYCLE_BY_WEIGHT",
        items: [
          { staffId: "a", percent: 60 },
          { staffId: "b", percent: 30 },
          { staffId: "c", percent: 10 },
        ],
      });
      expect(split10.get("a")).toBe(6);
      expect(split10.get("b")).toBe(3);
      expect(split10.get("c")).toBe(1);

      const assignDateIst = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
      const trackerData = await getFreshLeadTrackerAndHistory({
        fromDateIso: assignDateIst,
        toDateIso: assignDateIst,
        isManager: true,
        scopeWhere: {},
      });
      expect(trackerData.assignmentHistory.length).toBeGreaterThanOrEqual(2);
      expect(trackerData.assignmentHistory[0]?.method).toBe("ADMIN_QUOTA_RULE");

      const [histXls, histCsv] = await Promise.all([
        generateAssignmentHistoryExcel({
          fromDateIso: assignDateIst,
          toDateIso: assignDateIst,
          isManager: true,
          scopeWhere: {},
        }),
        generateAssignmentHistoryCsv({
          fromDateIso: assignDateIst,
          toDateIso: assignDateIst,
          isManager: true,
          scopeWhere: {},
        }),
      ]);
      expect(histXls.subarray(0, 2).toString("utf8")).toBe("PK");
      expect(histCsv).toContain("ADMIN_QUOTA_RULE");
    } finally {
      if (createdLeadIds.length > 0) {
        await prisma.crmLeadActivity.deleteMany({ where: { leadId: { in: createdLeadIds } } });
        await prisma.crmLead.deleteMany({ where: { id: { in: createdLeadIds } } });
      }
      if (createdAdminIds.length > 0) {
        await prisma.staffLeave.deleteMany({ where: { staffId: { in: createdAdminIds } } });
        await prisma.adminUser.deleteMany({ where: { id: { in: createdAdminIds } } });
      }
      if (prevHolidayRow?.valueJson) {
        await prisma.systemSetting.upsert({
          where: { key: COMPANY_HOLIDAYS_KEY },
          update: { valueJson: prevHolidayRow.valueJson },
          create: {
            key: COMPANY_HOLIDAYS_KEY,
            category: "CRM",
            description: prevHolidayRow.description,
            valueJson: prevHolidayRow.valueJson,
          },
        });
      } else {
        await prisma.systemSetting.deleteMany({ where: { key: COMPANY_HOLIDAYS_KEY } });
      }
      if (prevRuleRow?.valueJson) {
        await prisma.systemSetting.upsert({
          where: { key: CRM_FRESH_ASSIGN_RULES_KEY },
          update: { valueJson: prevRuleRow.valueJson },
          create: {
            key: CRM_FRESH_ASSIGN_RULES_KEY,
            category: "CRM",
            description: prevRuleRow.description,
            valueJson: prevRuleRow.valueJson,
          },
        });
      } else {
        await prisma.systemSetting.deleteMany({ where: { key: CRM_FRESH_ASSIGN_RULES_KEY } });
      }
    }
  });

  it("syncs client legal name changed on PAN tab across Client, User, CRM Lead, Subscriber & draft Invoice", async () => {
    const { syncClientLegalNameEverywhere } = await import("../src/lib/portal-auth");
    const suffix = Date.now().toString().slice(-6);
    const oldName = "Ramesh Nickname";
    const updatedPanName = "RAMESH CHANDRA SHARMA";
    let userId: string | null = null;
    let clientId: string | null = null;
    let leadId: string | null = null;

    try {
      const user = await prisma.user.create({
        data: {
          email: `panname-${suffix}@example.com`,
          mobile: `97${suffix.padStart(8, "0")}`,
          fullName: oldName,
        },
      });
      userId = user.id;

      const client = await prisma.client.create({
        data: {
          registrationId: `SNS-NAME-${suffix}`,
          userId: user.id,
          fullName: oldName,
          mobile: user.mobile,
          email: user.email,
          status: "PAN_PENDING",
          blockedReason: "Printed Name on PAN does not match",
        },
      });
      clientId = client.id;

      const lead = await prisma.crmLead.create({
        data: {
          leadCode: `LD-NM-${suffix}`,
          fullName: oldName,
          mobile: user.mobile,
          email: user.email,
          clientId: client.id,
          status: "CONVERTED",
        },
      });
      leadId = lead.id;

      await prisma.planSubscriber.create({
        data: {
          clientId: client.id,
          fullName: oldName,
          mobile: user.mobile,
          email: user.email,
        },
      });

      await prisma.clientInvoice.create({
        data: {
          invoiceNumber: `INV-NM-${suffix}`,
          clientId: client.id,
          paymentDate: new Date(),
          eligibleAt: new Date(),
          status: "GENERATED",
          baseAmount: 10000,
          gstAmount: 1800,
          totalAmount: 11800,
          metadataJson: JSON.stringify({ clientName: oldName }),
        },
      });

      const saved = await syncClientLegalNameEverywhere({
        clientId: client.id,
        userId: user.id,
        previousName: oldName,
        newName: `  ${updatedPanName}  `,
        clearBlockedMismatch: true,
        actorEmail: client.email,
        ipAddress: "127.0.0.1",
        userAgent: "vitest",
        reason: "CLIENT_EDITED_NAME_BEFORE_PAN_VERIFICATION",
      });
      expect(saved).toBe(updatedPanName);

      const [reloadedClient, reloadedUser, reloadedLead, reloadedSub, reloadedInv] =
        await Promise.all([
          prisma.client.findUnique({ where: { id: client.id } }),
          prisma.user.findUnique({ where: { id: user.id } }),
          prisma.crmLead.findUnique({ where: { id: lead.id } }),
          prisma.planSubscriber.findFirst({ where: { clientId: client.id } }),
          prisma.clientInvoice.findFirst({ where: { clientId: client.id } }),
        ]);

      expect(reloadedClient?.fullName).toBe(updatedPanName);
      expect(reloadedClient?.blockedReason).toBeNull();
      expect(reloadedUser?.fullName).toBe(updatedPanName);
      expect(reloadedLead?.fullName).toBe(updatedPanName);
      expect(reloadedSub?.fullName).toBe(updatedPanName);
      expect(JSON.parse(reloadedInv?.metadataJson || "{}").clientName).toBe(updatedPanName);
    } finally {
      if (clientId) {
        await prisma.auditLog.deleteMany({ where: { clientId } });
        await prisma.clientInvoice.deleteMany({ where: { clientId } });
        await prisma.planSubscriber.deleteMany({ where: { clientId } });
        if (leadId) await prisma.crmLead.deleteMany({ where: { id: leadId } });
        await prisma.client.deleteMany({ where: { id: clientId } });
      }
      if (userId) await prisma.user.deleteMany({ where: { id: userId } });
    }
  });

  it("manages HR staff salary/commission rules, payroll calculation, and Admin chat group history exports", async () => {
    const {
      calculateCommissionAmount,
      generateMonthlyPayrollForAllStaff,
      buildHrPayrollExcelBuffer,
      buildChatHistoryTxt,
      buildChatHistoryExcelBuffer,
    } = await import("../src/lib/hr-and-chat");

    expect(
      calculateCommissionAmount({ salesAchieved: 40000, commissionPercent: 5, commissionTarget: 50000 })
    ).toBe(0);
    expect(
      calculateCommissionAmount({ salesAchieved: 100000, commissionPercent: 7.5, commissionTarget: 50000 })
    ).toBe(7500);

    const suffix = Date.now().toString().slice(-6);
    let adminStaffId: string | null = null;
    let memberStaffId: string | null = null;
    let chatGroupId: string | null = null;

    try {
      const adminStaff = await prisma.adminUser.create({
        data: {
          email: `hr-admin-${suffix}@example.com`,
          fullName: "HR Test Admin",
          passwordHash: "hash",
          role: "ADMIN",
          staffLevel: 4,
          department: "MANAGEMENT",
          employeeCode: `EMP-A-${suffix}`,
          designation: "Director",
          joiningDate: new Date("2025-01-15T00:00:00Z"),
          monthlySalary: 50000,
          commissionPercent: 2,
          commissionTarget: 0,
          commissionConditions: "Flat 2% management override",
        },
      });
      adminStaffId = adminStaff.id;

      const memberStaff = await prisma.adminUser.create({
        data: {
          email: `hr-sales-${suffix}@example.com`,
          fullName: "HR Test Advisor",
          passwordHash: "hash",
          role: "STAFF",
          staffLevel: 1,
          department: "SALES",
          employeeCode: `EMP-S-${suffix}`,
          designation: "Senior Sales Advisor",
          joiningDate: new Date("2026-06-01T00:00:00Z"),
          monthlySalary: 25000,
          commissionPercent: 10,
          commissionTarget: 50000,
          commissionConditions: "10% on paid conversions above ₹50,000 target",
        },
      });
      memberStaffId = memberStaff.id;

      const monthKey = "2026-12";
      const payrollRes = await generateMonthlyPayrollForAllStaff({
        monthKey,
        actorAdminId: adminStaff.id,
      });
      expect(payrollRes.createdOrUpdated).toBeGreaterThanOrEqual(2);

      const entry = await prisma.staffPayrollEntry.findUnique({
        where: { staffId_monthKey: { staffId: memberStaff.id, monthKey } },
      });
      expect(entry?.baseSalary).toBe(25000);
      expect(entry?.commissionRate).toBe(10);
      expect(entry?.netPayable).toBeGreaterThanOrEqual(25000);

      const hrXlsx = buildHrPayrollExcelBuffer({
        monthKey,
        staffRows: [
          {
            employeeCode: memberStaff.employeeCode,
            fullName: memberStaff.fullName,
            email: memberStaff.email,
            department: memberStaff.department,
            designation: memberStaff.designation,
            hierarchyRole: memberStaff.hierarchyRole,
            joiningDate: memberStaff.joiningDate,
            employmentType: memberStaff.employmentType,
            monthlySalary: memberStaff.monthlySalary,
            commissionPercent: memberStaff.commissionPercent,
            commissionTarget: memberStaff.commissionTarget,
            commissionConditions: memberStaff.commissionConditions,
            bankAccountDetails: memberStaff.bankAccountDetails,
          },
        ],
        payrollRows: [
          {
            staffName: memberStaff.fullName,
            monthKey,
            baseSalary: 25000,
            salesAchieved: 0,
            commissionRate: 10,
            commissionAmount: 0,
            bonusAmount: 0,
            deductions: 0,
            netPayable: 25000,
            approvedLeaves: 0,
            status: "PENDING",
          },
        ],
      });
      expect(hrXlsx.subarray(0, 2).toString("utf8")).toBe("PK");

      const group = await prisma.staffChatGroup.create({
        data: {
          name: `Sales Morning Huddle ${suffix}`,
          description: "Daily targets discussion",
          groupType: "GROUP",
          createdById: adminStaff.id,
          members: {
            create: [
              { staffId: adminStaff.id, role: "ADMIN" },
              { staffId: memberStaff.id, role: "MEMBER" },
            ],
          },
          messages: {
            create: [
              {
                senderId: adminStaff.id,
                messageType: "TEXT",
                body: "Please follow up on all fresh Nifty Options leads today.",
              },
              {
                senderId: memberStaff.id,
                messageType: "TEXT",
                body: "Acknowledged, 4 follow-ups scheduled for 11 AM.",
              },
            ],
          },
        },
        include: {
          messages: { include: { sender: true }, orderBy: { createdAt: "asc" } },
        },
      });
      chatGroupId = group.id;

      const txtTranscript = buildChatHistoryTxt(
        group.name,
        group.messages.map((m) => ({
          createdAt: m.createdAt,
          senderName: m.sender.fullName,
          senderRole: m.sender.role,
          senderDepartment: m.sender.department,
          messageType: m.messageType,
          body: m.body,
        }))
      );
      expect(txtTranscript).toContain(group.name);
      expect(txtTranscript).toContain("Nifty Options leads today");

      const chatXlsx = buildChatHistoryExcelBuffer(
        group.name,
        group.messages.map((m) => ({
          createdAt: m.createdAt,
          senderName: m.sender.fullName,
          senderRole: m.sender.role,
          senderDepartment: m.sender.department,
          messageType: m.messageType,
          body: m.body,
        }))
      );
      expect(chatXlsx.subarray(0, 2).toString("utf8")).toBe("PK");
    } finally {
      if (chatGroupId) {
        await prisma.staffChatGroup.deleteMany({ where: { id: chatGroupId } });
      }
      if (memberStaffId) {
        await prisma.staffPayrollEntry.deleteMany({ where: { staffId: memberStaffId } });
        await prisma.adminUser.deleteMany({ where: { id: memberStaffId } });
      }
      if (adminStaffId) {
        await prisma.staffPayrollEntry.deleteMany({ where: { staffId: adminStaffId } });
        await prisma.adminUser.deleteMany({ where: { id: adminStaffId } });
      }
    }
  });

  it("enforces Admin-configured Client Self-Pause rules and computes Trade Journal metrics", () => {
    const futureEnd = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);

    // Fails when self-pause is disabled by Admin
    const disabledCheck = validateClientPauseEligibility({
      subscription: {
        isDraft: false,
        isPaused: false,
        endDate: futureEnd,
        pausedCount: 0,
        totalPausedDays: 0,
        pauseHistoryJson: null,
      },
      rules: { ...DEFAULT_CLIENT_PAUSE_RULES, allowClientSelfPause: false },
      reason: "Vacation trip",
    });
    expect(disabledCheck.ok).toBe(false);

    // Fails when max pauses reached
    const limitCheck = validateClientPauseEligibility({
      subscription: {
        isDraft: false,
        isPaused: false,
        endDate: futureEnd,
        pausedCount: 2,
        totalPausedDays: 4,
        pauseHistoryJson: null,
      },
      rules: { ...DEFAULT_CLIENT_PAUSE_RULES, maxPausesPerSubscription: 2 },
      reason: "Family event",
    });
    expect(limitCheck.ok).toBe(false);

    // Passes valid eligible subscription
    const validCheck = validateClientPauseEligibility({
      subscription: {
        isDraft: false,
        isPaused: false,
        endDate: futureEnd,
        pausedCount: 0,
        totalPausedDays: 0,
        pauseHistoryJson: null,
      },
      rules: DEFAULT_CLIENT_PAUSE_RULES,
      reason: "Out of station for work",
    });
    expect(validCheck.ok).toBe(true);

    // Computes Trade Journal metrics & cumulative equity curve
    const stats = computeTradeJournalStats([
      {
        tradeDate: "2026-11-01T10:00:00Z",
        symbol: "NIFTY CE",
        status: "CLOSED",
        pnl: 4500,
        entryPrice: 120,
        exitPrice: 180,
        quantity: 75,
        side: "BUY",
      },
      {
        tradeDate: "2026-11-02T10:00:00Z",
        symbol: "BANKNIFTY PE",
        status: "CLOSED",
        pnl: -1500,
        entryPrice: 200,
        exitPrice: 150,
        quantity: 30,
        side: "BUY",
      },
    ]);
    expect(stats.totalTrades).toBe(2);
    expect(stats.wins).toBe(1);
    expect(stats.losses).toBe(1);
    expect(stats.winRatePct).toBe(50);
    expect(stats.totalPnl).toBe(3000);
    expect(stats.bestTradePnl).toBe(4500);
    expect(stats.worstTradePnl).toBe(-1500);
    expect(stats.equityCurve).toHaveLength(2);
    expect(stats.equityCurve[1].cumulativePnl).toBe(3000);
  });

  it("blocks unapproved Affiliate links and tracks clicks, complete/incomplete signups & commissions once approved", async () => {
    const suffix = Date.now().toString(36).toUpperCase();
    let partnerId = "";
    let clientId = "";
    try {
      const partner = await prisma.affiliatePartner.create({
        data: {
          affiliateCode: `AFF-${suffix}`,
          fullName: `Partner ${suffix}`,
          email: `partner-${suffix.toLowerCase()}@test.snstrades.in`,
          mobile: "9898981234",
          status: "PENDING",
          commissionType: "PERCENTAGE",
          commissionRate: 20,
        },
      });
      partnerId = partner.id;

      // Pending affiliate MUST NOT resolve or record clicks
      expect(await resolveApprovedAffiliate(partner.affiliateCode)).toBeNull();
      const blockedTouch = await recordAffiliateTouch({
        code: partner.affiliateCode,
        eventType: "CLICK",
        ipAddress: "203.0.113.10",
      });
      expect(blockedTouch.ok).toBe(false);

      // Postback SSRF guard rejects loopback URLs
      expect(sanitizePostbackUrl("http://127.0.0.1:8080/hook")).toBeNull();
      expect(sanitizePostbackUrl("https://tracker.example.com/postback?e={event}")).not.toBeNull();

      // Approve partner -> now tracking, incomplete/complete registration & commission credit work
      await prisma.affiliatePartner.update({
        where: { id: partner.id },
        data: { status: "APPROVED", approvedAt: new Date() },
      });

      const activeTouch = await recordAffiliateTouch({
        code: partner.affiliateCode,
        eventType: "CLICK",
        ipAddress: "203.0.113.25",
        referrerUrl: "https://youtube.com",
      });
      expect(activeTouch.ok).toBe(true);

      const user = await prisma.user.create({
        data: {
          email: `aff-client-${suffix.toLowerCase()}@test.snstrades.in`,
          mobile: `97${Math.floor(10000000 + Math.random() * 89999999)}`.slice(0, 10),
          fullName: `Aff Client ${suffix}`,
        },
      });
      const client = await prisma.client.create({
        data: {
          registrationId: `SNS-AFF-${suffix}`,
          userId: user.id,
          fullName: user.fullName,
          email: user.email,
          mobile: user.mobile,
        },
      });
      clientId = client.id;

      await attributeAffiliateRegistration({
        affiliateCode: partner.affiliateCode,
        clickEventId: activeTouch.ok ? activeTouch.clickEvent.id : undefined,
        clientId: client.id,
        stage: "COMPLETE_REGISTRATION",
        fullName: client.fullName,
        email: client.email,
        mobile: client.mobile,
      });

      const payment = await prisma.payment.create({
        data: {
          clientId: client.id,
          amountPaid: 10000,
          paymentStatus: "PAID",
          paymentMode: "UPI",
        },
      });

      const commission = await creditAffiliateCommissionForPayment({
        clientId: client.id,
        paymentId: payment.id,
        grossAmount: 10000,
        packageName: "Nifty Pro",
      });
      expect(commission).not.toBeNull();
      expect(commission?.commissionAmount).toBe(2000);

      // Idempotency: second call on same paymentId returns same commission without duplicating
      const duplicate = await creditAffiliateCommissionForPayment({
        clientId: client.id,
        paymentId: payment.id,
        grossAmount: 10000,
      });
      expect(duplicate?.id).toBe(commission?.id);
    } finally {
      if (clientId) {
        const cl = await prisma.client.findUnique({ where: { id: clientId } });
        await prisma.affiliateCommission.deleteMany({ where: { clientId } });
        await prisma.payment.deleteMany({ where: { clientId } });
        await prisma.client.deleteMany({ where: { id: clientId } });
        if (cl?.userId) await prisma.user.deleteMany({ where: { id: cl.userId } });
      }
      if (partnerId) {
        await prisma.affiliatePartner.deleteMany({ where: { id: partnerId } });
      }
    }
  });

  it("produces read-only organizational intelligence for seasons, segments, returning clients & staff incentives", () => {
    const analysis = buildOrganizationAnalysis({
      clients: [
        {
          id: "c1",
          status: "ACTIVE",
          kycCompleted: true,
          agreementSigned: true,
          clientCategory: "HNI",
          createdAt: new Date("2026-01-10T10:00:00Z"),
        },
        {
          id: "c2",
          status: "ACTIVE",
          kycCompleted: false,
          agreementSigned: false,
          clientCategory: "RETAIL",
          createdAt: new Date("2026-02-12T10:00:00Z"),
        },
      ],
      subscriptions: [
        {
          id: "s1",
          clientId: "c1",
          packageName: "Nifty Elite",
          segment: "Nifty Options",
          amount: 20000,
          totalPayable: 23600,
          isDraft: false,
          isPaused: false,
          pausedCount: 0,
          createdAt: new Date("2026-01-11T10:00:00Z"),
        },
        {
          id: "s2",
          clientId: "c1",
          packageName: "Nifty Elite",
          segment: "Nifty Options",
          amount: 20000,
          totalPayable: 23600,
          isDraft: false,
          isPaused: false,
          pausedCount: 0,
          createdAt: new Date("2026-02-15T10:00:00Z"),
        },
      ],
      payments: [
        {
          id: "p1",
          clientId: "c1",
          amountPaid: 23600,
          refundedAmount: 0,
          paymentStatus: "PAID",
          paymentDate: new Date("2026-01-11T10:00:00Z"),
          createdAt: new Date("2026-01-11T10:00:00Z"),
          recordedByAdminId: "st1",
        },
        {
          id: "p2",
          clientId: "c1",
          amountPaid: 23600,
          refundedAmount: 0,
          paymentStatus: "PAID",
          paymentDate: new Date("2026-02-15T10:00:00Z"),
          createdAt: new Date("2026-02-15T10:00:00Z"),
          recordedByAdminId: "st1",
        },
      ],
      leads: [
        {
          id: "l1",
          status: "CONVERTED",
          callStatus: "CONVERTED",
          adPlatform: "AFFILIATE",
          source: "AFFILIATE",
          segmentInterest: "Nifty Options",
          assignedToAdminId: "st1",
          clientId: "c1",
          expectedValue: 23600,
          createdAt: new Date("2026-01-09T10:00:00Z"),
        },
        {
          id: "l2",
          status: "CONVERTED",
          callStatus: "CONVERTED",
          adPlatform: "GOOGLE_ADS",
          source: "GOOGLE_ADS",
          segmentInterest: "Nifty Options",
          assignedToAdminId: "st1",
          clientId: "c2",
          expectedValue: 15000,
          createdAt: new Date("2026-02-10T10:00:00Z"),
        },
      ],
      staff: [
        {
          id: "st1",
          fullName: "Aarav Advisor",
          email: "aarav@snstrades.in",
          role: "STAFF",
          staffLevel: 2,
          hierarchyRole: "TEAM_LEADER",
          designation: "Senior Advisor",
          monthlySalary: 15000,
          commissionPercent: 10,
          commissionTarget: 30000,
          commissionConditions: "Above 30k",
          isActive: true,
        },
      ],
      tips: [
        {
          id: "t1",
          marketCategory: "NIFTY",
          outcomeStatus: "TARGET_1_HIT",
          profitLossAmount: 5000,
          dispatchedAt: new Date("2026-02-01T10:00:00Z"),
        },
      ],
      affiliates: [{ id: "a1", status: "APPROVED" }],
    });

    expect(analysis.readOnly).toBe(true);
    expect(analysis.overview.netRevenueInr).toBe(47200);
    expect(analysis.overview.returningCustomers).toBe(1);
    expect(analysis.overview.returningCustomerRatePct).toBe(100);
    expect(analysis.topPlans[0].packageName).toBe("Nifty Elite");
    expect(analysis.staffLeaderboard[0].estimatedIncentiveInr).toBe(4720);
    expect(analysis.staffLeaderboard[0].promotionReadiness).toBe("PROMOTE");
    expect(analysis.goodFindings.length).toBeGreaterThan(0);
    expect(analysis.newGrowthIdeas.length).toBeGreaterThan(0);
  });

  it("validates 300x250 affiliate banner image uploads and routes external asset links when approved", async () => {
    const suffix = Date.now().toString(36).toUpperCase();
    // Minimal 1x1 PNG magic-byte header + content
    const pngBuf = Buffer.from(
      "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
      "hex"
    );
    expect(validateBannerImageBuffer(pngBuf, "image/png").valid).toBe(true);
    expect(validateBannerImageBuffer(Buffer.from("not-an-image"), "image/png").valid).toBe(false);

    const saved = savePrivateFile("banners", "300x250_test.png", pngBuf);
    let partnerId = "";
    let assetId = "";
    try {
      const readBack = readPrivateFile(saved.storageKey);
      expect(readBack.subarray(0, 4).toString("hex")).toBe("89504e47");

      const partner = await prisma.affiliatePartner.create({
        data: {
          affiliateCode: `AFF-BNR-${suffix}`,
          fullName: `Banner Partner ${suffix}`,
          email: `bnr-${suffix.toLowerCase()}@test.snstrades.in`,
          mobile: "9797971234",
          status: "APPROVED",
          commissionType: "PERCENTAGE",
          commissionRate: 15,
          approvedAt: new Date(),
        },
      });
      partnerId = partner.id;

      const asset = await prisma.affiliateAsset.create({
        data: {
          title: "300x250 Nifty Test Banner",
          assetType: "BANNER",
          targetPath: "https://snstrades.com/register?plan=nifty",
          bannerImageUrl: `/api/affiliate/banner/${path.posix.basename(saved.storageKey)}`,
          bannerWidth: 300,
          bannerHeight: 250,
          isActive: true,
        },
      });
      assetId = asset.id;

      const touch = await recordAffiliateTouch({
        code: partner.affiliateCode,
        assetId: asset.id,
        eventType: "CLICK",
        ipAddress: "203.0.113.88",
      });
      expect(touch.ok).toBe(true);
      if (touch.ok) {
        expect(touch.targetUrl).toBe("https://snstrades.com/register?plan=nifty");
      }
    } finally {
      if (assetId) await prisma.affiliateAsset.deleteMany({ where: { id: assetId } });
      if (partnerId) await prisma.affiliatePartner.deleteMany({ where: { id: partnerId } });
      const diskPath = path.resolve(process.cwd(), "storage", saved.storageKey);
      if (fs.existsSync(diskPath)) fs.unlinkSync(diskPath);
    }
  });

  it("enforces strict location, noise-filtering, and contact extraction in scraper-engine", () => {
    expect(isNoiseNewsUrl("https://economictimes.indiatimes.com/markets/stocks/news")).toBe(true);
    expect(isNoiseNewsUrl("https://mumbai-advisors.in/directory")).toBe(false);

    const mobiles = extractValidIndianMobilesFromText(
      "Dummy: 9876543210, Repeated: 9999999999, Real Mumbai Desk: +91 9820112233"
    );
    expect(mobiles).toEqual(["9820112233"]);

    const emails = extractValidEmailsFromText(
      "Ignore noreply@example.com support@linkedin.com Valid: rohan.shah@finwealth.in"
    );
    expect(emails).toEqual(["rohan.shah@finwealth.in"]);

    expect(matchesStrictLocation("Senior Trader based in Mumbai, Maharashtra", "Mumbai", true)).toBe(true);
    expect(matchesStrictLocation("Senior Trader based in Jaipur", "Mumbai", true)).toBe(false);
    expect(satisfiesContactRule("9820112233", null, "MOBILE_AND_EMAIL")).toBe(false);
    expect(satisfiesContactRule("9820112233", "rohan@finwealth.in", "MOBILE_AND_EMAIL")).toBe(true);

    const sampleHtml = `
      <html><head><title>Mumbai Wealth Directory</title></head><body>
        <script type="application/ld+json">
          {"@type":"Person","name":"Rohan Deshmukh","telephone":"+91-9820144556","email":"rohan@deshmukhcap.in","address":{"addressLocality":"Mumbai"}}
        </script>
        <div class="card">Delhi Trader · +91 9811099887 · delhi@example.org · Delhi</div>
      </body></html>
    `;
    const prospects = extractStructuredContactsFromHtml({
      html: sampleHtml,
      pageUrl: "https://advisors.example.in/mumbai",
      location: "Mumbai",
      strictLocation: true,
      contactMode: "MOBILE_AND_EMAIL",
      segmentInterest: "Nifty Options",
      excludeTerms: ["news"],
      limit: 10,
    });
    expect(prospects.length).toBe(1);
    expect(prospects[0].fullName).toBe("Rohan Deshmukh");
    expect(prospects[0].mobile).toBe("9820144556");
    expect(prospects[0].email).toBe("rohan@deshmukhcap.in");
  });

  it("builds human-like SSML, Vapi overrides, and multi-turn dialogues in voice-agent-engine", () => {
    const ssml = buildVoiceSsml(
      "Hi Rahul, Riya calling from SNS Trades. Good time for 30 seconds?",
      DEFAULT_VOICE_AGENT_SETTINGS
    );
    expect(ssml).toContain('Polly.Kajal-Neural');
    expect(ssml).toContain('<prosody rate="96%"');
    expect(ssml).toContain('<break time="');

    const vapi = buildVapiAssistantOverrides({
      firstMessage: "Hello Rahul ji",
      recipientName: "Rahul Verma",
      segmentOrPackage: "Nifty Options",
      callType: "INTRO_CALL",
      settings: DEFAULT_VOICE_AGENT_SETTINGS,
    });
    expect(vapi.transcriber.language).toBe("en-IN");
    expect(vapi.stopSpeakingPlan.numWords).toBe(2);
    expect(vapi.model.messages[0].content).toContain("Riya Sharma");
    expect(vapi.model.messages[0].content).toContain("Stage 5 (Micro-Close)");

    const phonetic = renderNaturalPhoneticText(
      "SEBI registered BankNifty research with ₹5000 cap & SL discipline."
    );
    expect(phonetic).toContain("Sebi");
    expect(phonetic).toContain("Bank Nifty");
    expect(phonetic).toContain("rupees 5000");
    expect(phonetic).toContain("stop loss");

    const segments = convertToHumanSpeechSegments(
      "Hi Rahul ji, 30 seconds milenge? Main Riya bol rahi hoon.",
      DEFAULT_VOICE_AGENT_SETTINGS
    );
    expect(segments.length).toBe(3);
    expect(segments[1].pauseAfterMs).toBeGreaterThan(250);

    const sim = simulateHumanConversation({
      recipientName: "Rahul Verma",
      segmentOrPackage: "Nifty Options",
      callType: "INTRO_CALL",
      openingLine: "Hello Rahul ji, Riya bol rahi hoon",
      settings: DEFAULT_VOICE_AGENT_SETTINGS,
      scenario: "BUSY_CALLBACK",
    });
    expect(sim.outcome).toBe("CALLBACK_REQUESTED");
    expect(sim.sentiment).toBe("NEUTRAL");
    expect(sim.transcript).toContain("4:15 PM");
  });

  it("logs multi-step TipFollowUpLog partial profit booking and target achievement synced to MarketTip", async () => {
    const suffix = Date.now().toString(36).toUpperCase();
    let tipId = "";
    try {
      const tip = await prisma.marketTip.create({
        data: {
          tipCode: `TIP-TEST-${suffix}`,
          packageName: "Nifty Options Pro",
          marketCategory: "INDEX_FO",
          tradeType: "INTRADAY",
          action: "BUY",
          exchange: "NFO",
          symbol: "NIFTY 24500 CE",
          entryPrice: 100,
          stopLoss: 80,
          target1: 120,
          target2: 140,
          quantityOrLot: 100,
          channelsJson: JSON.stringify(["TELEGRAM"]),
        },
      });
      tipId = tip.id;

      // Step 1: 50% partial profit @ 120 (+1000 INR) & trail SL to cost (100)
      const step1Pnl = computeTipPnlAmount({
        action: "BUY",
        entryPrice: 100,
        exitPrice: 120,
        quantityOrLot: 50,
      });
      expect(step1Pnl).toBe(1000);

      const alert = formatTipFollowUpAlert({
        tipCode: tip.tipCode,
        action: tip.action,
        symbol: tip.symbol,
        tradeType: tip.tradeType,
        eventType: "PARTIAL_PROFIT",
        headline: "Book 50% Partial Profit @ ₹120",
        message: "Trail SL to cost ₹100",
        currentPrice: 120,
        updatedStopLoss: 100,
        partialBookPct: 50,
        stepPnlAmount: step1Pnl,
        cumulativePnl: step1Pnl,
      });
      expect(alert.richText).toContain("PARTIAL PROFIT (50% Qty)");
      expect(alert.richText).toContain("Revised SL: ₹100");

      await prisma.tipFollowUpLog.create({
        data: {
          tipId: tip.id,
          eventType: "PARTIAL_PROFIT",
          headline: "Book 50% Partial Profit @ ₹120",
          message: "Trail SL to cost ₹100",
          currentPrice: 120,
          updatedStopLoss: 100,
          partialBookPct: 50,
          bookedQty: 50,
          bookedPnlAmount: step1Pnl,
          cumulativePnl: step1Pnl,
          isClosingEvent: false,
        },
      });
      await prisma.marketTip.update({
        where: { id: tip.id },
        data: { outcomeStatus: "PARTIAL_PROFIT", stopLoss: 100, profitLossAmount: step1Pnl },
      });

      const reloaded = await prisma.marketTip.findUnique({
        where: { id: tip.id },
        include: { followUps: true },
      });
      expect(reloaded?.outcomeStatus).toBe("PARTIAL_PROFIT");
      expect(reloaded?.stopLoss).toBe(100);
      expect(reloaded?.profitLossAmount).toBe(1000);
      expect(reloaded?.followUps.length).toBe(1);
    } finally {
      if (tipId) await prisma.marketTip.deleteMany({ where: { id: tipId } });
    }
  });
});
