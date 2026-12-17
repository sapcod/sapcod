import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdminRoleIn } from "@/lib/auth";
import {
  detectPersonalTradeConflict,
  SEBI_COMPLIANCE_PROFILE_KEY,
} from "@/lib/crm-and-compliance";
import { buildSebiAuditSnapshot } from "@/lib/sebi-export";
import { setResearchReportWebsitePublished } from "@/lib/research-report-pdf";
import { recordAuditLog } from "@/lib/audit";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save_profile"),
    profile: z.record(z.string(), z.unknown()),
  }),
  z.object({
    action: z.literal("add_research_report"),
    tipId: z.string().optional().nullable(),
    symbol: z.string().trim().min(1),
    segment: z.string().trim().min(1).default("EQUITY"),
    actionSide: z.enum(["BUY", "SELL", "HOLD"]).default("BUY"),
    title: z.string().trim().min(2),
    rationaleSummary: z.string().trim().min(5),
    signedByAnalyst: z.string().trim().min(2),
    recommendationDate: z.string().min(8),
    disclosuresAdded: z.boolean().default(true),
    publishToWebsite: z.boolean().default(true),
    channelArchiveRef: z.string().trim().optional().or(z.literal("")),
  }),
  z.object({
    action: z.literal("toggle_publish_research"),
    reportCode: z.string().trim().min(2),
    publish: z.boolean(),
  }),
  z.object({
    action: z.literal("add_personal_trade"),
    traderName: z.string().trim().min(2),
    relation: z.enum(["SELF", "SPOUSE", "DEPENDENT", "RESEARCH_STAFF"]),
    panMasked: z.string().trim().optional().or(z.literal("")),
    symbol: z.string().trim().min(1),
    exchange: z.string().trim().default("NSE"),
    tradeAction: z.enum(["BUY", "SELL"]),
    quantity: z.coerce.number().int().positive(),
    tradeValue: z.coerce.number().min(0),
    tradeDate: z.string().min(8),
    approvalReference: z.string().trim().optional().or(z.literal("")),
    notes: z.string().trim().optional().or(z.literal("")),
  }),
  z.object({
    action: z.literal("add_complaint"),
    source: z.enum(["DIRECT", "SCORES", "SMART_ODR", "RAASB"]).default("DIRECT"),
    complainantName: z.string().trim().min(2),
    contactRef: z.string().trim().optional().or(z.literal("")),
    receivedDate: z.string().min(8),
    subject: z.string().trim().min(3),
  }),
  z.object({
    action: z.literal("resolve_complaint"),
    id: z.string().min(1),
    status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED"]),
    resolutionNotes: z.string().trim().optional().or(z.literal("")),
  }),
  z.object({
    action: z.literal("add_advertisement"),
    title: z.string().trim().min(2),
    platform: z.enum([
      "YOUTUBE",
      "INSTAGRAM",
      "META_ADS",
      "GOOGLE_ADS",
      "TELEGRAM",
      "WEBINAR",
      "WEBSITE",
    ]),
    publishedDate: z.string().min(8),
    raasbApprovalRef: z.string().trim().optional().or(z.literal("")),
    approvalStatus: z.enum(["APPROVED", "PENDING_APPROVAL", "EXEMPT_EDUCATIONAL"]).default("APPROVED"),
    standardDisclaimerOk: z.boolean().default(true),
    noGuaranteedReturnOk: z.boolean().default(true),
    aiToolsDisclosed: z.boolean().default(false),
    assetUrlOrRef: z.string().trim().optional().or(z.literal("")),
  }),
  z.object({
    action: z.literal("add_periodic_filing"),
    filingType: z.enum(["HALF_YEARLY_RAASB", "ANNUAL_AUDIT_REG_25_3", "CONTINUATION_FEE"]),
    periodLabel: z.string().trim().min(2),
    dueDate: z.string().min(8),
    filedDate: z.string().optional().or(z.literal("")),
    auditorName: z.string().trim().optional().or(z.literal("")),
    auditorQualification: z.string().trim().optional().or(z.literal("")),
    auditorMembershipNo: z.string().trim().optional().or(z.literal("")),
    status: z.enum(["PENDING", "FILED", "PUBLISHED", "OVERDUE"]).default("PENDING"),
    publishedOnWebsite: z.boolean().default(false),
    sharedWithClients: z.boolean().default(false),
    acknowledgementRef: z.string().trim().optional().or(z.literal("")),
  }),
]);

export async function GET() {
  try {
    await requireAdminRoleIn(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER"]);
    const snapshot = await buildSebiAuditSnapshot();
    return NextResponse.json(snapshot);
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/compliance error:", err);
    return NextResponse.json({ error: "Failed to build SEBI compliance snapshot" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const admin = await requireAdminRoleIn(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER"]);
    const parsed = actionSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid compliance submission" },
        { status: 400 },
      );
    }
    const d = parsed.data;

    if (d.action === "save_profile") {
      await prisma.systemSetting.upsert({
        where: { key: SEBI_COMPLIANCE_PROFILE_KEY },
        update: {
          valueJson: JSON.stringify(d.profile),
          updatedByAdminId: admin.adminId,
        },
        create: {
          key: SEBI_COMPLIANCE_PROFILE_KEY,
          valueJson: JSON.stringify(d.profile),
          category: "COMPLIANCE",
          updatedByAdminId: admin.adminId,
        },
      });
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "SEBI_PROFILE_UPDATED",
        entityType: "SystemSetting",
      });
      return NextResponse.json({ success: true });
    }

    if (d.action === "add_research_report") {
      const recDate = new Date(`${d.recommendationDate}T00:00:00.000Z`);
      const retentionUntil = new Date(recDate);
      retentionUntil.setFullYear(retentionUntil.getFullYear() + 5);
      const count = await prisma.researchArchiveRecord.count();
      const reportCode = `RR-${recDate.getFullYear()}-${String(count + 1).padStart(4, "0")}`;

      const record = await prisma.researchArchiveRecord.create({
        data: {
          reportCode,
          tipId: d.tipId || null,
          symbol: d.symbol.toUpperCase(),
          segment: d.segment,
          action: d.actionSide,
          title: d.title,
          rationaleSummary: d.rationaleSummary,
          signedByAnalyst: d.signedByAnalyst,
          recommendationDate: recDate,
          retentionUntil,
          disclosuresAdded: d.disclosuresAdded,
          channelArchiveRef: d.channelArchiveRef || null,
        },
      });
      if (d.publishToWebsite) {
        await setResearchReportWebsitePublished(record.reportCode, true, {
          adminId: admin.adminId,
          email: admin.email,
        });
      }
      return NextResponse.json({ success: true, record }, { status: 201 });
    }

    if (d.action === "toggle_publish_research") {
      const publishedCodes = await setResearchReportWebsitePublished(d.reportCode, d.publish, {
        adminId: admin.adminId,
        email: admin.email,
      });
      return NextResponse.json({ success: true, publishedCodes });
    }

    if (d.action === "add_personal_trade") {
      const tradeDt = new Date(`${d.tradeDate}T00:00:00.000Z`);
      const conflict = await detectPersonalTradeConflict({
        symbol: d.symbol,
        tradeDate: tradeDt,
      });
      const record = await prisma.personalTradeRecord.create({
        data: {
          traderName: d.traderName,
          relation: d.relation,
          panMasked: d.panMasked || null,
          symbol: d.symbol.toUpperCase(),
          exchange: d.exchange.toUpperCase(),
          action: d.tradeAction,
          quantity: d.quantity,
          tradeValue: d.tradeValue,
          tradeDate: tradeDt,
          restrictionCheckStatus: conflict.status,
          matchedTipCode: conflict.matchedTipCode,
          approvalReference: d.approvalReference || null,
          notes: d.notes || null,
        },
      });
      return NextResponse.json({ success: true, record, conflict }, { status: 201 });
    }

    if (d.action === "add_complaint") {
      const recDt = new Date(`${d.receivedDate}T00:00:00.000Z`);
      const record = await prisma.complaintRecord.create({
        data: {
          complaintMonth: recDt.toISOString().slice(0, 7),
          source: d.source,
          complainantName: d.complainantName,
          contactRef: d.contactRef || null,
          receivedDate: recDt,
          subject: d.subject,
          status: "OPEN",
        },
      });
      return NextResponse.json({ success: true, record }, { status: 201 });
    }

    if (d.action === "resolve_complaint") {
      const updated = await prisma.complaintRecord.update({
        where: { id: d.id },
        data: {
          status: d.status,
          resolvedDate: d.status === "RESOLVED" ? new Date() : null,
          resolutionNotes: d.resolutionNotes || null,
        },
      });
      return NextResponse.json({ success: true, record: updated });
    }

    if (d.action === "add_advertisement") {
      const record = await prisma.advertisementRecord.create({
        data: {
          title: d.title,
          platform: d.platform,
          publishedDate: new Date(`${d.publishedDate}T00:00:00.000Z`),
          raasbApprovalRef: d.raasbApprovalRef || null,
          approvalStatus: d.approvalStatus,
          standardDisclaimerOk: d.standardDisclaimerOk,
          noGuaranteedReturnOk: d.noGuaranteedReturnOk,
          aiToolsDisclosed: d.aiToolsDisclosed,
          assetUrlOrRef: d.assetUrlOrRef || null,
        },
      });
      return NextResponse.json({ success: true, record }, { status: 201 });
    }

    if (d.action === "add_periodic_filing") {
      const record = await prisma.periodicFilingRecord.create({
        data: {
          filingType: d.filingType,
          periodLabel: d.periodLabel,
          dueDate: new Date(`${d.dueDate}T00:00:00.000Z`),
          filedDate: d.filedDate ? new Date(`${d.filedDate}T00:00:00.000Z`) : null,
          auditorName: d.auditorName || null,
          auditorQualification: d.auditorQualification || null,
          auditorMembershipNo: d.auditorMembershipNo || null,
          status: d.status,
          publishedOnWebsite: d.publishedOnWebsite,
          sharedWithClients: d.sharedWithClients,
          acknowledgementRef: d.acknowledgementRef || null,
        },
      });
      return NextResponse.json({ success: true, record }, { status: 201 });
    }

    return NextResponse.json({ error: "Unsupported compliance action" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/compliance error:", err);
    return NextResponse.json({ error: "Failed to save compliance record" }, { status: 500 });
  }
}
