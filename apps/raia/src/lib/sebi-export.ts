import * as XLSX from "xlsx";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { prisma } from "./db";
import { buildFinancialReport } from "./finance-utils";
import {
  computeNismStatus,
  evaluateSebiFeeCap,
  getRequiredDepositForClientCount,
  getSebiComplianceProfile,
  SEBI_FEE_CAP_INDIVIDUAL_HUF,
} from "./crm-and-compliance";
import { getPublishedResearchReportCodes } from "./research-report-pdf";

function pdfSafe(input: unknown): string {
  return String(input ?? "")
    .replace(/₹/g, "Rs. ")
    .replace(/→/g, "->")
    .replace(/[•·]/g, "-")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function buildSebiAuditSnapshot(params?: {
  from?: string | null;
  to?: string | null;
}) {
  const [
    profile,
    staffUsers,
    clients,
    researchRecords,
    marketTips,
    personalTrades,
    complaints,
    ads,
    filings,
    financialReport,
    publishedReportCodes,
  ] = await Promise.all([
    getSebiComplianceProfile(),
    prisma.adminUser.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: [{ staffLevel: "asc" }, { fullName: "asc" }],
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        staffLevel: true,
        department: true,
        nismCertNumber: true,
        nismValidTill: true,
      },
    }),
    prisma.client.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      include: {
        kycRecords: { orderBy: { createdAt: "desc" }, take: 1 },
        agreements: { orderBy: { createdAt: "desc" }, take: 1 },
        payments: { orderBy: { createdAt: "desc" } },
        subscriptions: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    }),
    prisma.researchArchiveRecord.findMany({
      orderBy: { recommendationDate: "desc" },
    }),
    prisma.marketTip.findMany({
      orderBy: { dispatchedAt: "desc" },
      take: 250,
    }),
    prisma.personalTradeRecord.findMany({
      orderBy: { tradeDate: "desc" },
    }),
    prisma.complaintRecord.findMany({
      orderBy: { receivedDate: "desc" },
    }),
    prisma.advertisementRecord.findMany({
      orderBy: { publishedDate: "desc" },
    }),
    prisma.periodicFilingRecord.findMany({
      orderBy: { dueDate: "desc" },
    }),
    buildFinancialReport({ from: params?.from, to: params?.to }),
    getPublishedResearchReportCodes(),
  ]);

  const activeClientCount = clients.filter((c) => c.status === "ACTIVE").length;
  const depositSlab = getRequiredDepositForClientCount(activeClientCount);

  const staffNism = staffUsers.map((u) => ({
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    staffLevel: u.staffLevel,
    department: u.department,
    nismCertNumber: u.nismCertNumber || "NOT_SET",
    nismValidTill: u.nismValidTill ? u.nismValidTill.toISOString().slice(0, 10) : "—",
    nismStatus: computeNismStatus(u.nismValidTill),
  }));

  const clientAuditRows = clients.map((c) => {
    const kyc = c.kycRecords[0];
    const agr = c.agreements[0];
    const paidPayments = c.payments.filter((p) => p.amountPaid > 0);
    const totalBasePaid = paidPayments.reduce((s, p) => {
      const net = Math.max(0, p.amountPaid - (p.refundedAmount || 0));
      return s + net / 1.18;
    }, 0);
    const firstPaidAt = paidPayments
      .map((p) => p.paymentDate || p.createdAt)
      .sort((a, b) => a.getTime() - b.getTime())[0];
    const mitcAt = paidPayments.find((p) => p.mitcConsentedAt)?.mitcConsentedAt ?? null;
    const capStatus = evaluateSebiFeeCap({
      clientCategory: c.clientCategory,
      existingAnnualBasePaid: totalBasePaid,
      newBaseFee: 0,
    });

    const isPaying = paidPayments.length > 0 || c.status === "ACTIVE";
    const missingPreConditions: string[] = [];
    if (isPaying && !c.panVerified) missingPreConditions.push("PAN Unverified");
    if (isPaying && !c.kycCompleted) missingPreConditions.push("KYC Incomplete");
    if (isPaying && !c.agreementSigned) missingPreConditions.push("Agreement Not Signed");
    if (isPaying && !mitcAt && !c.agreementSigned) missingPreConditions.push("MITC Consent Missing");
    if (capStatus.exceedsCap) missingPreConditions.push("Fee Cap Exceeded");

    return {
      clientId: c.id,
      registrationId: c.registrationId,
      fullName: c.fullName,
      category: c.clientCategory,
      status: c.status,
      panMasked: c.panMasked || "—",
      panVerified: c.panVerified,
      kraStatus: kyc?.kraStatus || "NOT_CHECKED",
      kycCompleted: c.kycCompleted,
      agreementCode: agr?.agreementCode || "—",
      agreementSigned: c.agreementSigned,
      agreementSignedAt: c.agreementSignedAt ? c.agreementSignedAt.toISOString().slice(0, 10) : "—",
      mitcConsentedAt: mitcAt ? mitcAt.toISOString().slice(0, 10) : "—",
      firstPaidAt: firstPaidAt ? firstPaidAt.toISOString().slice(0, 10) : "—",
      annualBaseFeePaid: Number(totalBasePaid.toFixed(2)),
      capLimit: capStatus.applies ? SEBI_FEE_CAP_INDIVIDUAL_HUF : 0,
      capCompliant: !capStatus.exceedsCap,
      complianceVerdict:
        missingPreConditions.length === 0 ? "COMPLIANT" : missingPreConditions.join("; "),
    };
  });

  // Monthly Complaint Summary Table (Group by YYYY-MM + always include current month)
  const currentMonth = new Date().toISOString().slice(0, 7);
  const complaintMonthMap = new Map<
    string,
    { month: string; pendingStart: number; received: number; resolved: number; pendingEnd: number }
  >();
  complaintMonthMap.set(currentMonth, {
    month: currentMonth,
    pendingStart: 0,
    received: 0,
    resolved: 0,
    pendingEnd: 0,
  });

  for (const comp of complaints) {
    const m = comp.complaintMonth || comp.receivedDate.toISOString().slice(0, 7);
    if (!complaintMonthMap.has(m)) {
      complaintMonthMap.set(m, {
        month: m,
        pendingStart: 0,
        received: 0,
        resolved: 0,
        pendingEnd: 0,
      });
    }
    const row = complaintMonthMap.get(m)!;
    row.received += 1;
    if (comp.status === "RESOLVED") row.resolved += 1;
    else row.pendingEnd += 1;
  }

  const monthlyComplaints = Array.from(complaintMonthMap.values()).sort((a, b) =>
    b.month.localeCompare(a.month),
  );

  // Merge tips into 5-year research audit coverage check
  const linkedTipIds = new Set(researchRecords.map((r) => r.tipId).filter(Boolean));
  const tipsWithoutFormalReport = marketTips.filter(
    (t) => !linkedTipIds.has(t.id) && (!t.rationale || t.rationale.trim().length < 10),
  ).length;

  const conflictTrades = personalTrades.filter(
    (t) => t.restrictionCheckStatus === "CONFLICT_30D_WINDOW",
  ).length;

  const cashPaymentsCount = financialReport.transactions.filter((t) => t.isCashMode).length;
  const nonCompliantClients = clientAuditRows.filter(
    (c) => c.complianceVerdict !== "COMPLIANT",
  ).length;
  const expiredNismStaff = staffNism.filter(
    (s) => s.nismStatus === "EXPIRED" || s.nismStatus === "NOT_SET",
  ).length;
  const unapprovedAds = ads.filter(
    (a) => a.approvalStatus === "PENDING_APPROVAL" || !a.noGuaranteedReturnOk || !a.standardDisclaimerOk,
  ).length;

  const checklist = [
    {
      pillar: "1. Registration, NISM XV & RAASB Deposit",
      status:
        profile.raasbEnlistmentNo &&
        profile.depositLienMarked &&
        profile.depositAmount >= depositSlab.requiredAmount &&
        expiredNismStaff === 0
          ? "COMPLIANT"
          : "ACTION_REQUIRED",
      detail: `RA ${profile.raRegistrationNo} | Deposit Rs.${profile.depositAmount.toLocaleString("en-IN")} (Req: Rs.${depositSlab.requiredAmount.toLocaleString("en-IN")} for ${depositSlab.slabLabel}) | NISM missing/expired: ${expiredNismStaff}`,
    },
    {
      pillar: "2. Client KYC, KRA & MITC Signed Consent",
      status: nonCompliantClients === 0 ? "COMPLIANT" : "ACTION_REQUIRED",
      detail: `${clients.length} total clients | ${nonCompliantClients} client(s) missing pre-service KYC/Agreement/MITC`,
    },
    {
      pillar: "3. Fee Cap (Rs.1,51,000 + GST) & Non-Cash Billing",
      status:
        cashPaymentsCount === 0 && clientAuditRows.every((c) => c.capCompliant)
          ? "COMPLIANT"
          : "ACTION_REQUIRED",
      detail: `Cash receipts: ${cashPaymentsCount} (Must be 0) | Refunds logged: ${financialReport.summary.refundedCount}`,
    },
    {
      pillar: "4. Research Reports & 5-Year Record Retention (Reg 25)",
      status: tipsWithoutFormalReport === 0 ? "COMPLIANT" : "ACTION_REQUIRED",
      detail: `${researchRecords.length} signed rationale archives | ${marketTips.length} tips (${tipsWithoutFormalReport} lacking detailed rationale)`,
    },
    {
      pillar: "5. Personal Trading (30-Day Window) & Segregation",
      status:
        conflictTrades === 0 && profile.distributionSegregationConfirmed
          ? "COMPLIANT"
          : "ACTION_REQUIRED",
      detail: `${personalTrades.length} personal trades logged | ${conflictTrades} within 30-day conflict window`,
    },
    {
      pillar: "6. Website, Investor Charter & Monthly Complaints (7th Due)",
      status: complaints.filter((c) => c.status !== "RESOLVED").length === 0 ? "COMPLIANT" : "OPEN_COMPLAINTS",
      detail: `${monthlyComplaints.length} month(s) disclosed on public Investor Complaint Board`,
    },
    {
      pillar: "7. Advertisement RAASB Approvals & AI Disclosures",
      status: unapprovedAds === 0 ? "COMPLIANT" : "ACTION_REQUIRED",
      detail: `${ads.length} ad records (${unapprovedAds} pending/flagged) | AI used: ${profile.aiToolsUsedInResearch ? "YES (Disclosed)" : "NO"}`,
    },
    {
      pillar: "8. Half-Yearly RAASB & Reg 25(3) Annual Audit Timelines",
      status:
        filings.some((f) => f.status === "OVERDUE") || filings.length === 0
          ? "ACTION_REQUIRED"
          : "COMPLIANT",
      detail: `${filings.filter((f) => f.status === "FILED" || f.status === "PUBLISHED").length}/${filings.length} periodic filings completed`,
    },
  ];

  const compliantCount = checklist.filter((c) => c.status === "COMPLIANT").length;
  const readinessScore = Math.round((compliantCount / checklist.length) * 100);

  return {
    generatedAt: new Date().toISOString(),
    readinessScore,
    activeClientCount,
    depositSlab,
    profile,
    checklist,
    staffNism,
    clientAuditRows,
    researchRecords,
    publishedReportCodes,
    marketTips,
    personalTrades,
    complaints,
    monthlyComplaints,
    ads,
    filings,
    financialReport,
  };
}

export async function generateSebiExcelWorkbook(params: {
  section?: string | null;
  from?: string | null;
  to?: string | null;
  year?: string | null;
  half?: string | null;
}): Promise<Buffer> {
  let effectiveFrom = params.from;
  let effectiveTo = params.to;
  if (params.year && /^\d{4}$/.test(params.year.trim())) {
    const yr = Number(params.year.trim());
    const h = (params.half || "ALL").toUpperCase();
    if (h === "H1" || h === "JAN_JUN") {
      effectiveFrom = `${yr}-01-01`;
      effectiveTo = `${yr}-06-30`;
    } else if (h === "H2" || h === "JUL_DEC") {
      effectiveFrom = `${yr}-07-01`;
      effectiveTo = `${yr}-12-31`;
    } else if (h === "FY_H1" || h === "APR_SEP") {
      effectiveFrom = `${yr}-04-01`;
      effectiveTo = `${yr}-09-30`;
    } else if (h === "FY_H2" || h === "OCT_MAR") {
      effectiveFrom = `${yr}-10-01`;
      effectiveTo = `${yr + 1}-03-31`;
    } else {
      effectiveFrom = `${yr}-01-01`;
      effectiveTo = `${yr}-12-31`;
    }
  }

  const snap = await buildSebiAuditSnapshot({ from: effectiveFrom, to: effectiveTo });
  const wb = XLSX.utils.book_new();
  const sec = (params.section || "all").toLowerCase();

  const fromDateObj = effectiveFrom ? new Date(`${effectiveFrom}T00:00:00.000Z`) : null;
  const toDateObj = effectiveTo ? new Date(`${effectiveTo}T23:59:59.999Z`) : null;
  const inRange = (d?: Date | string | null) => {
    if (!d) return !fromDateObj && !toDateObj;
    const dt = d instanceof Date ? d : new Date(d);
    if (Number.isNaN(dt.getTime())) return false;
    if (fromDateObj && dt < fromDateObj) return false;
    if (toDateObj && dt > toDateObj) return false;
    return true;
  };

  const append = (name: string, rows: Array<Record<string, unknown>>) => {
    const safeRows = rows.length > 0 ? rows : [{ Notice: "No records present in this register for selected filter." }];
    const ws = XLSX.utils.json_to_sheet(safeRows);
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  };

  if (sec === "all") {
    append(
      "Audit_Checklist",
      snap.checklist.map((c) => ({
        Pillar: c.pillar,
        Status: c.status,
        Details: c.detail,
        GeneratedAt: snap.generatedAt,
      })),
    );
    append("RA_Profile_Deposit", [
      {
        SEBI_Reg_No: snap.profile.raRegistrationNo,
        Registered_Name: snap.profile.raRegisteredName,
        RAASB: snap.profile.raasbName,
        RAASB_Enlistment_No: snap.profile.raasbEnlistmentNo,
        Continuation_Fee_Paid: snap.profile.continuationFeePaidDate,
        Active_Clients: snap.activeClientCount,
        Required_Deposit_INR: snap.depositSlab.requiredAmount,
        Actual_Deposit_INR: snap.profile.depositAmount,
        Lien_Marked: snap.profile.depositLienMarked ? "YES" : "NO",
        AI_Tools_Used: snap.profile.aiToolsUsedInResearch ? "YES" : "NO",
      },
    ]);
    append(
      "NISM_Staff",
      snap.staffNism.map((s) => ({
        Name: s.fullName,
        Email: s.email,
        Role: s.role,
        CRM_Level: `L${s.staffLevel}`,
        Department: s.department,
        NISM_XV_Cert_No: s.nismCertNumber,
        Valid_Till: s.nismValidTill,
        NISM_Status: s.nismStatus,
      })),
    );
  }

  if (sec === "all" || sec === "clients") {
    append(
      "Client_KYC_MITC",
      snap.clientAuditRows.map((c) => ({
        Reg_ID: c.registrationId,
        Client_Name: c.fullName,
        Category: c.category,
        Status: c.status,
        PAN_Masked: c.panMasked,
        PAN_Verified: c.panVerified ? "YES" : "NO",
        KRA_Status: c.kraStatus,
        KYC_Completed: c.kycCompleted ? "YES" : "NO",
        MITC_Consent_Date: c.mitcConsentedAt,
        Agreement_Code: c.agreementCode,
        Agreement_Signed: c.agreementSigned ? "YES" : "NO",
        Signed_Date: c.agreementSignedAt,
        First_Payment_Date: c.firstPaidAt,
        Annual_Base_Fee_INR: c.annualBaseFeePaid,
        Cap_Compliant_151K: c.capCompliant ? "YES" : "EXCEEDED",
        Audit_Verdict: c.complianceVerdict,
      })),
    );
  }

  if (sec === "all" || sec === "research") {
    append(
      "Research_5Yr_Archive",
      snap.researchRecords.map((r) => ({
        Report_Code: r.reportCode,
        Symbol: r.symbol,
        Segment: r.segment,
        Action: r.action,
        Title: r.title,
        Signed_By_Analyst: r.signedByAnalyst,
        Recommendation_Date: r.recommendationDate.toISOString().slice(0, 10),
        Retain_5Yr_Until: r.retentionUntil.toISOString().slice(0, 10),
        Disclosures_Included: r.disclosuresAdded ? "YES" : "NO",
        Channel_Archive_Ref: r.channelArchiveRef || "",
        Rationale: r.rationaleSummary,
      })),
    );
    append(
      "Published_Market_Tips",
      snap.marketTips.map((t) => ({
        Tip_Code: t.tipCode,
        Symbol: t.symbol,
        Category: t.marketCategory,
        Action: t.action,
        Entry: t.entryPrice,
        Stop_Loss: t.stopLoss,
        Target_1: t.target1,
        Outcome: t.outcomeStatus,
        PnL_INR: t.profitLossAmount,
        Dispatched_At: t.dispatchedAt.toISOString().slice(0, 10),
        Rationale: t.rationale || "",
      })),
    );
  }

  if (sec === "all" || sec === "trades") {
    append(
      "Personal_Trades_30D",
      snap.personalTrades.map((t) => ({
        Trader: t.traderName,
        Relation: t.relation,
        PAN_Masked: t.panMasked || "",
        Symbol: t.symbol,
        Exchange: t.exchange,
        Action: t.action,
        Qty: t.quantity,
        Trade_Value_INR: t.tradeValue,
        Trade_Date: t.tradeDate.toISOString().slice(0, 10),
        Restriction_Check: t.restrictionCheckStatus,
        Matched_Tip: t.matchedTipCode || "",
        Approval_Ref: t.approvalReference || "",
      })),
    );
  }

  if (sec === "all" || sec === "complaints") {
    append(
      "Monthly_Complaint_Board",
      snap.monthlyComplaints.map((m) => ({
        Month: m.month,
        Pending_Start: m.pendingStart,
        Received: m.received,
        Resolved: m.resolved,
        Pending_End: m.pendingEnd,
      })),
    );
    append(
      "Complaints_Detail",
      snap.complaints.map((c) => ({
        Month: c.complaintMonth,
        Source: c.source,
        Complainant: c.complainantName,
        Received_Date: c.receivedDate.toISOString().slice(0, 10),
        Subject: c.subject,
        Status: c.status,
        Resolved_Date: c.resolvedDate ? c.resolvedDate.toISOString().slice(0, 10) : "",
        Resolution: c.resolutionNotes || "",
      })),
    );
  }

  if (sec === "all" || sec === "ads") {
    append(
      "Ads_and_AI_Disclosures",
      snap.ads.map((a) => ({
        Title: a.title,
        Platform: a.platform,
        Published_Date: a.publishedDate.toISOString().slice(0, 10),
        RAASB_Approval_Ref: a.raasbApprovalRef || "",
        Approval_Status: a.approvalStatus,
        Disclaimer_OK: a.standardDisclaimerOk ? "YES" : "NO",
        No_Guaranteed_Return_OK: a.noGuaranteedReturnOk ? "YES" : "NO",
        AI_Tools_Disclosed: a.aiToolsDisclosed ? "YES" : "NO",
        Reference_URL: a.assetUrlOrRef || "",
      })),
    );
  }

  if (sec === "all" || sec === "filings") {
    append(
      "Periodic_Audits_Filings",
      snap.filings.map((f) => ({
        Filing_Type: f.filingType,
        Period: f.periodLabel,
        Due_Date: f.dueDate.toISOString().slice(0, 10),
        Filed_Date: f.filedDate ? f.filedDate.toISOString().slice(0, 10) : "",
        Auditor_Name: f.auditorName || "",
        Auditor_Qualification: f.auditorQualification || "",
        Auditor_Mem_No: f.auditorMembershipNo || "",
        Status: f.status,
        Website_Published: f.publishedOnWebsite ? "YES" : "NO",
        Shared_With_Clients: f.sharedWithClients ? "YES" : "NO",
        Ack_Ref: f.acknowledgementRef || "",
      })),
    );
  }

  if (sec === "all" || sec === "finance") {
    const fin = snap.financialReport;
    append("Revenue_PnL_Summary", [
      {
        Period_From: fin.range.from || "ALL_TIME",
        Period_To: fin.range.to || "TODAY",
        Gross_Collected_Incl_GST: fin.summary.grossCollectedInclGst,
        Refunds_ProRata: fin.summary.totalRefunds,
        Net_Revenue_Excl_GST: fin.summary.baseRevenueExclGst,
        GST_18_Percent: fin.summary.gstCollected,
        Gateway_PG_Fees: fin.summary.gatewayFees,
        Operating_Expenses: fin.summary.operatingExpenses,
        Net_Company_Profit: fin.summary.netCompanyProfit,
        Profit_Margin_Pct: fin.summary.profitMarginPct,
      },
    ]);
    append(
      "Transactions_Ledger",
      fin.transactions.map((t) => ({
        Date: t.paymentDate,
        Reg_ID: t.registrationId,
        Client: t.clientName,
        Category: t.clientCategory,
        Plan: t.packageName,
        Duration: t.durationLabel,
        Mode: t.paymentMode,
        Order_Or_Ref: t.gatewayOrderId !== "—" ? t.gatewayOrderId : t.transactionReference,
        Gross_Paid_INR: t.amountPaid,
        Refunded_INR: t.refundedAmount,
        Base_Revenue_INR: t.baseRevenue,
        GST_INR: t.gstAmount,
        PG_Fee_INR: t.gatewayFee,
        Net_Contribution_INR: t.netContribution,
        Status: t.paymentStatus,
        MITC_Consent: t.mitcConsentedAt,
      })),
    );
    append(
      "Company_Expenses",
      fin.expenses.map((e) => ({
        Date: e.expenseDate,
        Category: e.category,
        Title: e.title,
        Vendor: e.vendorName,
        Amount_INR: e.amount,
        GST_Input_INR: e.gstPaid,
        Mode: e.paymentMode,
        Ref: e.referenceNo,
      })),
    );
  }

  if (
    sec === "kyc_folder" ||
    sec === "agreement_folder" ||
    sec === "invoice_folder" ||
    sec === "rationale_folder" ||
    sec === "clients_year" ||
    sec === "client_register" ||
    sec === "trades_year" ||
    sec === "half_yearly"
  ) {
    const [
      clientsFull,
      invoicesFull,
      rationaleAttachments,
      researchAll,
      tipsAll,
      personalTradesAll,
    ] = await Promise.all([
      prisma.client.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        include: {
          kycRecords: { orderBy: { createdAt: "desc" }, take: 1 },
          agreements: {
            orderBy: { createdAt: "desc" },
            take: 1,
            include: {
              versions: { orderBy: { versionNumber: "desc" }, take: 1 },
              signingRequests: { orderBy: { createdAt: "desc" }, take: 1 },
            },
          },
          payments: { orderBy: { createdAt: "desc" } },
          subscriptions: { orderBy: { createdAt: "desc" }, take: 1 },
        },
      }),
      prisma.clientInvoice.findMany({
        orderBy: [{ paymentDate: "asc" }, { createdAt: "asc" }],
        include: {
          client: { select: { registrationId: true, fullName: true, mobile: true, email: true } },
          payment: {
            select: {
              paymentMode: true,
              paymentSourceCategory: true,
              paymentSourceName: true,
              transactionReference: true,
            },
          },
        },
      }),
      prisma.tradeRationaleAttachment.findMany({
        orderBy: { createdAt: "desc" },
        include: { createdByAdmin: { select: { fullName: true, email: true } } },
      }),
      prisma.researchArchiveRecord.findMany({ orderBy: { recommendationDate: "desc" } }),
      prisma.marketTip.findMany({ orderBy: { dispatchedAt: "desc" } }),
      prisma.personalTradeRecord.findMany({ orderBy: { tradeDate: "desc" } }),
    ]);

    if (sec === "kyc_folder") {
      append(
        "KYC_Folder",
        clientsFull
          .filter((c) => inRange(c.createdAt))
          .map((c) => {
            const kyc = c.kycRecords[0];
            return {
              Registration_ID: c.registrationId,
              Client_Name: c.fullName,
              Mobile: c.mobile,
              PAN_Masked: c.panMasked || "—",
              PAN_Verified: c.panVerified ? "YES" : "NO",
              KRA_Provider: kyc?.kraProvider || "—",
              KRA_Status: kyc?.kraStatus || "NOT_CHECKED",
              New_KYC_Method: kyc?.newKycMethod || "—",
              New_KYC_Status: kyc?.newKycStatus || "PENDING",
              KYC_Reference: kyc?.newKycReference || kyc?.kraReference || "—",
              KYC_Completed: c.kycCompleted ? "YES" : "NO",
              Registered_On: c.createdAt.toISOString().slice(0, 10),
            };
          })
      );
    }

    if (sec === "agreement_folder") {
      append(
        "Agreement_Folder",
        clientsFull
          .filter((c) => inRange(c.agreementSignedAt || c.createdAt))
          .map((c) => {
            const agr = c.agreements[0];
            const ver = agr?.versions[0];
            const sr = agr?.signingRequests[0];
            return {
              Registration_ID: c.registrationId,
              Client_Name: c.fullName,
              Agreement_Code: agr?.agreementCode || "—",
              Version: agr?.currentVersion || 0,
              Status: agr?.status || "NONE",
              Agreement_Signed: c.agreementSigned ? "YES" : "NO",
              Signed_Date: c.agreementSignedAt ? c.agreementSignedAt.toISOString().slice(0, 10) : "—",
              RA_Authorized: agr?.raSignatureAuthorized ? "YES" : "NO",
              Digio_Doc_ID: sr?.digioDocumentId || "—",
              Signed_Storage_Key: ver?.signedStorageKey || "—",
              Unsigned_Storage_Key: ver?.unsignedStorageKey || "—",
            };
          })
      );
    }

    if (sec === "invoice_folder") {
      append(
        "Invoice_Folder",
        invoicesFull
          .filter((inv) => inRange(inv.paymentDate))
          .map((inv) => ({
            Invoice_Number: inv.invoiceNumber,
            Payment_Date: inv.paymentDate.toISOString().slice(0, 10),
            Registration_ID: inv.client.registrationId,
            Client_Name: inv.client.fullName,
            Mobile: inv.client.mobile,
            Taxable_Base_INR: inv.baseAmount,
            GST_18_INR: inv.gstAmount,
            Total_Amount_INR: inv.totalAmount,
            Payment_Mode: inv.payment?.paymentMode || "—",
            Source_Category: inv.payment?.paymentSourceCategory || "COMPANY",
            Source_Name: inv.payment?.paymentSourceName || "—",
            Transaction_Ref: inv.payment?.transactionReference || "—",
            Status: inv.status,
            Generated_At: inv.generatedAt ? inv.generatedAt.toISOString().slice(0, 10) : "SCHEDULED",
          }))
      );
    }

    if (sec === "rationale_folder") {
      append(
        "All_Rationale_Folder",
        [
          ...rationaleAttachments
            .filter((r) => inRange(r.createdAt))
            .map((r) => ({
              Source: "POST_TRADE_RATIONALE_PDF",
              Code: r.tipCode,
              Title: r.title,
              Comment_Or_Summary: r.comment,
              Created_By: r.createdByAdmin?.fullName || r.createdByAdmin?.email || "Analyst",
              Emails_Sent: r.sentCount,
              PDF_Storage_Key: r.editedStorageKey || "—",
              SHA256: r.editedSha256 || "—",
              Date: r.createdAt.toISOString().slice(0, 10),
            })),
          ...researchAll
            .filter((r) => inRange(r.recommendationDate))
            .map((r) => ({
              Source: "RESEARCH_5YR_ARCHIVE",
              Code: r.reportCode,
              Title: r.title,
              Comment_Or_Summary: r.rationaleSummary,
              Created_By: r.signedByAnalyst,
              Emails_Sent: "-",
              PDF_Storage_Key: r.storageKey || "—",
              SHA256: "-",
              Date: r.recommendationDate.toISOString().slice(0, 10),
            })),
        ]
      );
    }

    if (sec === "clients_year" || sec === "half_yearly") {
      append(
        "Clients_Whole_Data",
        clientsFull
          .filter((c) => inRange(c.createdAt))
          .map((c) => {
            const sub = c.subscriptions[0];
            const totalPaid = c.payments.reduce((s, p) => s + Number(p.amountPaid || 0), 0);
            const firstPay = c.payments.find((p) => p.amountPaid > 0);
            return {
              Registration_ID: c.registrationId,
              Full_Name: c.fullName,
              Mobile: c.mobile,
              Email: c.email,
              Category: c.clientCategory,
              Status: c.status,
              Package_Name: sub?.packageName || "—",
              Segment: sub?.segment || "—",
              Duration: sub?.durationLabel || "—",
              Start_Date: sub?.commencementDate ? sub.commencementDate.toISOString().slice(0, 10) : "—",
              End_Date: sub?.endDate ? sub.endDate.toISOString().slice(0, 10) : "—",
              Total_Paid_INR: totalPaid,
              Payment_Source: firstPay?.paymentSourceName || firstPay?.paymentMode || "—",
              PAN_Masked: c.panMasked || "—",
              KYC_Completed: c.kycCompleted ? "YES" : "NO",
              Agreement_Signed: c.agreementSigned ? "YES" : "NO",
              Activated_At: c.activatedAt ? c.activatedAt.toISOString().slice(0, 10) : "—",
              Created_On: c.createdAt.toISOString().slice(0, 10),
            };
          })
      );
    }

    if (sec === "client_register" || sec === "half_yearly") {
      append(
        "Register_of_Clients",
        clientsFull
          .filter((c) => inRange(c.activatedAt || c.createdAt))
          .map((c, idx) => {
            const sub = c.subscriptions[0];
            const kyc = c.kycRecords[0];
            const agr = c.agreements[0];
            const totalPaid = c.payments.reduce((s, p) => s + Number(p.amountPaid || 0), 0);
            const baseExclGst = Math.round((totalPaid / 1.18) * 100) / 100;
            const gst = Math.round((totalPaid - baseExclGst) * 100) / 100;
            const firstPay = c.payments[0];
            return {
              Sl_No: idx + 1,
              Registration_ID: c.registrationId,
              Client_Name: c.fullName,
              Client_Category: c.clientCategory,
              PAN_Masked: c.panMasked || "—",
              KRA_Status: kyc?.kraStatus || "—",
              KYC_Status: c.kycCompleted ? "COMPLETED" : "PENDING",
              Agreement_Code: agr?.agreementCode || "—",
              Agreement_Signed_Date: c.agreementSignedAt ? c.agreementSignedAt.toISOString().slice(0, 10) : "—",
              MITC_Consent_Date: firstPay?.mitcConsentedAt ? firstPay.mitcConsentedAt.toISOString().slice(0, 10) : "—",
              Plan_Name: sub?.packageName || "—",
              Commencement_Date: sub?.commencementDate ? sub.commencementDate.toISOString().slice(0, 10) : "—",
              End_Date: sub?.endDate ? sub.endDate.toISOString().slice(0, 10) : "—",
              Base_Fee_INR: baseExclGst,
              GST_INR: gst,
              Total_Fee_INR: totalPaid,
              Payment_Mode: firstPay?.paymentMode || "—",
              Payment_Source: firstPay?.paymentSourceName || "—",
              Status: c.status,
            };
          })
      );
    }

    if (sec === "trades_year" || sec === "half_yearly") {
      append(
        "All_Trades_Given",
        [
          ...tipsAll
            .filter((t) => inRange(t.dispatchedAt))
            .map((t) => ({
              Ledger_Type: "PUBLISHED_CLIENT_SIGNAL",
              Code: t.tipCode,
              Date: t.dispatchedAt.toISOString().slice(0, 10),
              Symbol: t.symbol,
              Exchange: t.exchange,
              Segment: t.marketCategory,
              Trade_Type: t.tradeType,
              Action: t.action,
              Entry_Price: t.entryPrice,
              Stop_Loss: t.stopLoss,
              Target_1: t.target1,
              Target_2: t.target2 ?? "",
              Qty_Or_Lot: t.quantityOrLot,
              Exit_Price: t.exitPrice ?? "",
              Outcome: t.outcomeStatus,
              PnL_INR: t.profitLossAmount,
              Dispatched_Count: t.deliveredCount,
              Rationale: t.rationale || "",
            })),
          ...personalTradesAll
            .filter((pt) => inRange(pt.tradeDate))
            .map((pt) => ({
              Ledger_Type: "PERSONAL_TRADE_30D_CHECK",
              Code: pt.matchedTipCode || pt.id.slice(0, 8),
              Date: pt.tradeDate.toISOString().slice(0, 10),
              Symbol: pt.symbol,
              Exchange: pt.exchange,
              Segment: pt.relation,
              Trade_Type: pt.restrictionCheckStatus,
              Action: pt.action,
              Entry_Price: pt.tradeValue,
              Stop_Loss: "",
              Target_1: "",
              Target_2: "",
              Qty_Or_Lot: pt.quantity,
              Exit_Price: "",
              Outcome: pt.restrictionCheckStatus,
              PnL_INR: 0,
              Dispatched_Count: 0,
              Rationale: `${pt.traderName} (${pt.approvalReference || "No Ref"})`,
            })),
        ]
      );
    }

    if (sec === "half_yearly") {
      append("Half_Yearly_Summary", [
        {
          SEBI_RA_Registration: snap.profile.raRegistrationNo,
          Registered_Name: snap.profile.raRegisteredName,
          RAASB: snap.profile.raasbName,
          Period_From: effectiveFrom || "ALL_DATES",
          Period_To: effectiveTo || "ALL_DATES",
          Readiness_Score_Pct: snap.readinessScore,
          Active_Clients: snap.activeClientCount,
          Invoices_Count: invoicesFull.filter((inv) => inRange(inv.paymentDate)).length,
          Trades_Given_Count: tipsAll.filter((t) => inRange(t.dispatchedAt)).length,
          Rationale_PDFs_Count: rationaleAttachments.filter((r) => inRange(r.createdAt)).length,
          Complaints_Count: snap.complaints.filter((c) => inRange(c.receivedDate)).length,
        },
      ]);
      append(
        "Complaints_Grievances",
        snap.complaints
          .filter((c) => inRange(c.receivedDate))
          .map((c) => ({
            Month: c.complaintMonth,
            Source: c.source,
            Complainant: c.complainantName,
            Subject: c.subject,
            Status: c.status,
            Received: c.receivedDate.toISOString().slice(0, 10),
            Resolved: c.resolvedDate ? c.resolvedDate.toISOString().slice(0, 10) : "PENDING",
          }))
      );
    }
  }

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export async function generateSebiPdfReport(params: {
  section?: string | null;
  from?: string | null;
  to?: string | null;
}): Promise<Buffer> {
  const snap = await buildSebiAuditSnapshot({ from: params.from, to: params.to });
  const sec = (params.section || "all").toLowerCase();

  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const margin = 40;
  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - 48;

  const ensureSpace = (needed = 24) => {
    if (y - needed < 48) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - 48;
    }
  };

  const drawHeading = (text: string) => {
    ensureSpace(34);
    y -= 8;
    page.drawRectangle({
      x: margin,
      y: y - 4,
      width: pageWidth - margin * 2,
      height: 18,
      color: rgb(0.043, 0.478, 0.243),
    });
    page.drawText(pdfSafe(text), {
      x: margin + 6,
      y: y,
      size: 10,
      font: bold,
      color: rgb(1, 1, 1),
    });
    y -= 22;
  };

  const drawLine = (text: string, size = 8.5, isBold = false) => {
    const clean = pdfSafe(text);
    const maxChars = 98;
    const chunks: string[] = [];
    for (let i = 0; i < clean.length; i += maxChars) {
      chunks.push(clean.slice(i, i + maxChars));
    }
    if (chunks.length === 0) chunks.push("");
    for (const chunk of chunks) {
      ensureSpace(14);
      page.drawText(chunk, {
        x: margin,
        y,
        size,
        font: isBold ? bold : font,
        color: rgb(0.12, 0.16, 0.22),
      });
      y -= 13;
    }
  };

  // Document Banner
  page.drawText("YOUR COMPANY - SEBI RA AUDIT & FINANCIAL REPORT", {
    x: margin,
    y,
    size: 13,
    font: bold,
    color: rgb(0.043, 0.478, 0.243),
  });
  y -= 16;
  drawLine(
    `Reg No: ${snap.profile.raRegistrationNo} | RAASB: ${snap.profile.raasbName} | Generated: ${snap.generatedAt.slice(0, 19)}Z | Scope: ${sec.toUpperCase()}`,
    8.5,
  );
  drawLine(
    `Audit Readiness Score: ${snap.readinessScore}% | Active Clients: ${snap.activeClientCount} | Deposit Held: Rs.${snap.profile.depositAmount.toLocaleString("en-IN")} (Req: Rs.${snap.depositSlab.requiredAmount.toLocaleString("en-IN")})`,
    8.5,
    true,
  );

  const fin = snap.financialReport;
  if (sec === "all" || sec === "finance") {
    drawHeading("FINANCIAL REVENUE, GST & NET COMPANY PROFIT SUMMARY");
    drawLine(
      `Gross Collected (Incl GST): Rs.${fin.summary.grossCollectedInclGst.toLocaleString("en-IN")} | Refunds: Rs.${fin.summary.totalRefunds.toLocaleString("en-IN")} | Base Revenue (Excl GST): Rs.${fin.summary.baseRevenueExclGst.toLocaleString("en-IN")}`,
      8.5,
      true,
    );
    drawLine(
      `GST Collected: Rs.${fin.summary.gstCollected.toLocaleString("en-IN")} | Gateway Fees: Rs.${fin.summary.gatewayFees.toLocaleString("en-IN")} | Expenses: Rs.${fin.summary.operatingExpenses.toLocaleString("en-IN")} | NET PROFIT: Rs.${fin.summary.netCompanyProfit.toLocaleString("en-IN")} (${fin.summary.profitMarginPct}%)`,
      8.5,
      true,
    );
    for (const t of fin.transactions.slice(0, 60)) {
      drawLine(
        `${t.paymentDate} | ${t.registrationId} | ${t.clientName} | ${t.packageName} | Paid Rs.${t.amountPaid} (Base Rs.${t.baseRevenue} + GST Rs.${t.gstAmount}) | ${t.paymentMode} | ${t.paymentStatus}`,
        8,
      );
    }
  }

  if (sec === "all") {
    drawHeading("SEBI REGULATION 25(3) 8-PILLAR COMPLIANCE CHECKLIST");
    for (const item of snap.checklist) {
      drawLine(`[${item.status}] ${item.pillar} -> ${item.detail}`, 8.5);
    }

    drawHeading("NISM SERIES-XV STAFF CERTIFICATION REGISTER");
    for (const st of snap.staffNism) {
      drawLine(
        `${st.fullName} (L${st.staffLevel} ${st.department}) | Cert: ${st.nismCertNumber} | Valid Till: ${st.nismValidTill} | Status: ${st.nismStatus}`,
        8,
      );
    }

    drawHeading("CLIENT ONBOARDING, KRA KYC, MITC CONSENT & FEE CAP REGISTER");
    for (const cl of snap.clientAuditRows.slice(0, 80)) {
      drawLine(
        `${cl.registrationId} | ${cl.fullName} (${cl.category}) | PAN: ${cl.panMasked} | KRA: ${cl.kraStatus} | MITC: ${cl.mitcConsentedAt} | Agr: ${cl.agreementCode} | BasePaid: Rs.${cl.annualBaseFeePaid} | ${cl.complianceVerdict}`,
        8,
      );
    }

    drawHeading("RESEARCH REPORTS (5-YEAR ARCHIVE), PERSONAL TRADES, COMPLAINTS & FILINGS");
    drawLine(`Research Rationale Archives: ${snap.researchRecords.length} | Tips Logged: ${snap.marketTips.length}`, 8, true);
    for (const r of snap.researchRecords.slice(0, 30)) {
      drawLine(
        `${r.reportCode} | ${r.recommendationDate.toISOString().slice(0, 10)} | ${r.action} ${r.symbol} | Retain till: ${r.retentionUntil.toISOString().slice(0, 10)} | Analyst: ${r.signedByAnalyst}`,
        8,
      );
    }
    drawLine(`Personal Trade Conflict Register: ${snap.personalTrades.length} trade(s)`, 8, true);
    for (const pt of snap.personalTrades.slice(0, 25)) {
      drawLine(
        `${pt.tradeDate.toISOString().slice(0, 10)} | ${pt.traderName} (${pt.relation}) | ${pt.action} ${pt.symbol} Qty ${pt.quantity} | ${pt.restrictionCheckStatus}`,
        8,
      );
    }
    drawLine(`Monthly Complaint Disclosure Summary (${snap.monthlyComplaints.length} month rows)`, 8, true);
    for (const mc of snap.monthlyComplaints) {
      drawLine(
        `Month ${mc.month}: Pending Start=${mc.pendingStart}, Received=${mc.received}, Resolved=${mc.resolved}, Pending End=${mc.pendingEnd}`,
        8,
      );
    }
    drawLine(`Periodic RAASB / Annual Reg 25(3) Audit Filings (${snap.filings.length} entries)`, 8, true);
    for (const fl of snap.filings) {
      drawLine(
        `${fl.filingType} (${fl.periodLabel}) | Due: ${fl.dueDate.toISOString().slice(0, 10)} | Filed: ${fl.filedDate ? fl.filedDate.toISOString().slice(0, 10) : "PENDING"} | Auditor: ${fl.auditorName || "-"} | Status: ${fl.status}`,
        8,
      );
    }
  }

  const totalPages = pdfDoc.getPageCount();
  for (let i = 0; i < totalPages; i += 1) {
    const p = pdfDoc.getPage(i);
    p.drawText(
      `Your Company (SEBI RA DEMO-RA-2026001) - Audit & Compliance Export | Page ${i + 1} of ${totalPages}`,
      { x: margin, y: 20, size: 7.5, font, color: rgb(0.45, 0.5, 0.58) },
    );
  }

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}
