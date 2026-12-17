import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, hasRequiredRole, requireAdmin } from "@/lib/auth";
import {
  computeLeadScoreAndTemp,
  generateLeadCode,
  inferLeadSegment,
  resolveOrCreatePortalUser,
  syncCrmLeadFromTouchpoint,
} from "@/lib/crm-and-compliance";
import { computeCrmAnalytics } from "@/lib/crm-analytics";
import { INDIAN_MOBILE_REGEX, normalizeIndianMobile } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";
import { generateRegistrationId } from "@/lib/id-generator";
import {
  computeEndDateFromDuration,
  DEFAULT_DELIVERY_CHANNEL,
  getTodayIsoDate,
} from "@/lib/subscription-utils";
import { resolveTierFeeForDuration } from "@/lib/package-utils";
import { resolvePublicAppUrl } from "@/lib/app-url";
import { PAID_DURATION_OPTIONS } from "@/lib/subscription-utils";
import {
  addCustomPaymentSource,
  applyCallStatusUpdate,
  buildHierarchyLeadScopeWhere,
  computeLeadTabCounts,
  getPaymentSourceOptions,
  markLeadAsPaidManual,
  CALL_STATUS_OPTIONS,
} from "@/lib/crm-operations";
import { signStaffProfileImageUrl } from "@/lib/client-profile-image";
import {
  autoAssignFreshLeadsByAdminRule,
  canMarkLeadAsPaid,
  detectDuplicateNumberHistory,
  getCompanyHolidaysConfig,
  getFreshLeadQuotaRule,
  getFreshLeadTrackerAndHistory,
  isCompanyHoliday,
  normalizeHierarchyRole,
  notifyDuplicateTrialOwners,
  pickNextRoundRobinAssignee,
  saveCompanyHolidaysConfig,
  saveFreshLeadQuotaRule,
} from "@/lib/crm-auto-assign";
import {
  processDueTrialDailyReportsAndExpiries,
  processSubscriptionLifecycleSweeps,
} from "@/lib/trial-and-lifecycle";

async function ensureClientForQualifiedLead(lead: {
  id: string;
  clientId: string | null;
  fullName: string;
  mobile: string;
  email: string | null;
  interestedPackageId: string | null;
  preferredDuration: string | null;
}): Promise<string | null> {
  if (lead.clientId) return lead.clientId;

  const emailVal = (lead.email || "").trim().toLowerCase() || `${lead.mobile}@lead.yourcompany.com`;
  const existingClient = await prisma.client.findFirst({
    where: {
      deletedAt: null,
      status: { notIn: ["REJECTED", "EXPIRED"] },
      OR: [{ mobile: lead.mobile }, ...(lead.email ? [{ email: emailVal }] : [])],
    },
    select: { id: true },
  });

  if (existingClient) {
    await prisma.crmLead.update({
      where: { id: lead.id },
      data: { clientId: existingClient.id },
    });
    return existingClient.id;
  }

  const pkg =
    (lead.interestedPackageId
      ? await prisma.package.findUnique({ where: { id: lead.interestedPackageId } })
      : null) || (await prisma.package.findFirst({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }));

  const registrationId = await generateRegistrationId();
  const user = await resolveOrCreatePortalUser({
    email: emailVal,
    mobile: lead.mobile,
    fullName: lead.fullName,
  });

  const client = await prisma.client.create({
    data: {
      registrationId,
      userId: user.id,
      fullName: lead.fullName,
      mobile: lead.mobile,
      email: emailVal,
      registrationSource: "SELF_WEBSITE",
      status: "NEW_REGISTRATION",
      isDraft: false,
    },
  });

  if (pkg) {
    const durationLabel = lead.preferredDuration || pkg.durationLabel;
    const agreedFee = resolveTierFeeForDuration(pkg, durationLabel);
    const gstAmount = Number(((agreedFee * pkg.gstRate) / 100).toFixed(2));
    const totalPayable = Number((agreedFee + gstAmount).toFixed(2));
    const todayIso = getTodayIsoDate();
    const endIso = computeEndDateFromDuration(todayIso, durationLabel);

    const sub = await prisma.subscription.create({
      data: {
        clientId: client.id,
        packageId: pkg.id,
        packageName: pkg.name,
        segment: pkg.segment,
        durationLabel,
        commencementDate: new Date(`${todayIso}T00:00:00.000Z`),
        endDate: endIso ? new Date(`${endIso}T00:00:00.000Z`) : null,
        agreedFee,
        gstAmount,
        totalPayable,
        deliveryChannel: DEFAULT_DELIVERY_CHANNEL,
        isDraft: true,
      },
    });

    await prisma.payment.create({
      data: {
        clientId: client.id,
        subscriptionId: sub.id,
        amountPaid: 0,
        remainingAmount: totalPayable,
        paymentStatus: "PENDING",
      },
    });
  }

  await prisma.crmLead.update({
    where: { id: lead.id },
    data: { clientId: client.id },
  });

  return client.id;
}

const createLeadSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  mobile: z
    .string()
    .transform((v) => normalizeIndianMobile(v))
    .refine((v) => INDIAN_MOBILE_REGEX.test(v), "Enter a valid 10-digit Indian mobile number"),
  email: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
  source: z
    .enum(["FREE_TRIAL", "CONTACT_US", "WEBSITE_REGISTRATION", "CHECKOUT", "MANUAL", "WHATSAPP"])
    .default("MANUAL"),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]).default("MEDIUM"),
  leadTemperature: z.enum(["HOT", "WARM", "COLD"]).optional(),
  segmentInterest: z.string().trim().max(80).optional().or(z.literal("")),
  interestedPackageId: z.string().optional().nullable(),
  interestedPackageName: z.string().optional().nullable(),
  preferredDuration: z.string().optional().nullable(),
  expectedValue: z.coerce.number().min(0).default(0),
  expectedCloseDate: z.string().optional().nullable(),
  assignedLevel: z.coerce.number().int().min(1).max(4).default(1),
  assignedToAdminId: z.string().optional().nullable(),
  nextFollowUpAt: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  segmentInterest2: z.string().optional(),
  capitalAmount: z.string().trim().max(80).optional().nullable(),
  value1: z.string().trim().max(180).optional().nullable(),
  value2: z.string().trim().max(180).optional().nullable(),
  value3: z.string().trim().max(180).optional().nullable(),
  value4: z.string().trim().max(180).optional().nullable(),
  value5: z.string().trim().max(180).optional().nullable(),
  sourcePage: z.string().trim().max(300).optional().nullable(),
  confirmDuplicate: z.boolean().optional(),
});

const patchLeadSchema = z.object({
  id: z.string().optional(),
  action: z
    .enum([
      "update",
      "assign_staff",
      "auto_assign_level",
      "assign_by_rule",
      "log_activity",
      "bulk_auto_assign_unassigned",
      "escalate_hot_to_l2",
      "update_call_status",
      "mark_paid_manual",
      "add_payment_source",
      "mark_alert_read",
      "save_fresh_assign_rules",
      "save_company_holidays",
      "assign_by_admin_quota_rule",
    ])
    .default("update"),
  quotas: z
    .array(
      z.object({
        staffId: z.string(),
        quotaCount: z.coerce.number().int().min(0).max(500),
        quotaPercent: z.coerce.number().min(0).max(100).optional(),
        enabled: z.boolean(),
      })
    )
    .optional(),
  allocationMode: z.enum(["COUNT", "PERCENTAGE"]).optional(),
  overflowMode: z.enum(["CYCLE_BY_WEIGHT", "STOP_AT_CAP"]).optional(),
  respectHolidaysAndLeaves: z.boolean().optional(),
  bypassHolidayCheck: z.boolean().optional(),
  skipSundays: z.boolean().optional(),
  holidayDates: z
    .array(
      z.object({
        date: z.string(),
        label: z.string(),
      })
    )
    .optional(),
  callStatus: z.enum(CALL_STATUS_OPTIONS).optional(),
  capitalAmount: z.string().trim().max(80).optional().nullable(),
  alertId: z.string().optional(),
  // Paid conversion fields
  paymentDate: z.string().optional(),
  amountPaid: z.coerce.number().optional(),
  paymentSourceCategory: z.enum(["COMPANY", "OTHERS"]).optional(),
  paymentSourceName: z.string().trim().max(80).optional(),
  customSourceAdd: z.boolean().optional(),
  segment: z.string().trim().max(120).optional(),
  durationLabel: z.string().trim().max(80).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional().nullable(),
  transactionReference: z.string().trim().max(120).optional().nullable(),
  assignmentRule: z
    .enum([
      "ADMIN_QUOTA_RULE",
      "ROUND_ROBIN",
      "HOT_TO_SENIOR",
      "SEGMENT_SPECIALIST",
      "UNASSIGNED_TO_L1",
    ])
    .optional(),
  callOutcome: z.string().trim().max(60).optional(),
  status: z
    .enum([
      "NEW",
      "CONTACTED",
      "TRIAL_ACTIVE",
      "FOLLOW_UP",
      "QUALIFIED",
      "PAYMENT_PENDING",
      "CONVERTED",
      "LOST",
    ])
    .optional(),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]).optional(),
  leadTemperature: z.enum(["HOT", "WARM", "COLD"]).optional(),
  leadScore: z.coerce.number().int().min(1).max(100).optional(),
  segmentInterest: z.string().trim().max(80).optional().nullable(),
  expectedValue: z.coerce.number().min(0).optional(),
  expectedCloseDate: z.string().optional().nullable(),
  lostReason: z.string().trim().max(240).optional().nullable(),
  assignedLevel: z.coerce.number().int().min(1).max(4).optional(),
  assignedToAdminId: z.string().optional().nullable(),
  nextFollowUpAt: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  activityType: z
    .enum(["NOTE", "CALL", "WHATSAPP", "ASSIGNMENT", "STATUS_CHANGE", "FOLLOW_UP", "CONVERSION"])
    .optional(),
  activitySummary: z.string().trim().max(300).optional(),
  activityDetails: z.string().trim().max(1500).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdmin("VIEWER");
    const actorUser = await prisma.adminUser.findUnique({
      where: { id: admin.adminId },
      select: { id: true, role: true, staffLevel: true, hierarchyRole: true },
    });
    const resolvedActor = actorUser || {
      id: admin.adminId,
      role: admin.role,
      staffLevel: admin.staffLevel,
      hierarchyRole: null,
    };
    const hRole = normalizeHierarchyRole(resolvedActor);
    const isManager =
      hRole === "RESEARCH_ANALYST" ||
      hRole === "MANAGER" ||
      hasRequiredRole(admin.role, "ADMIN");

    await Promise.allSettled([
      processDueTrialDailyReportsAndExpiries(),
      processSubscriptionLifecycleSweeps(),
    ]);

    const url = req.nextUrl;
    const status = url.searchParams.get("status") || "";
    const tab = (url.searchParams.get("tab") || "ALL").toUpperCase();
    const level = url.searchParams.get("level") || "";
    const assignedTo = url.searchParams.get("assignedTo") || "";
    const temp = url.searchParams.get("temp") || "";
    const segment = url.searchParams.get("segment") || "";
    const closeWindow = url.searchParams.get("closeWindow") || "";
    const adPlatform = url.searchParams.get("adPlatform") || "";
    const search = (url.searchParams.get("search") || "").trim();
    const trackerFrom = url.searchParams.get("trackerFrom") || "";
    const trackerTo = url.searchParams.get("trackerTo") || "";
    const trackerStaff = url.searchParams.get("trackerStaff") || "ALL";
    const trackerMethod = url.searchParams.get("trackerMethod") || "ALL";
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
    const pageSize = Math.min(20, Math.max(1, parseInt(url.searchParams.get("pageSize") || "20", 10)));

    const now = new Date();
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const scopeWhere = buildHierarchyLeadScopeWhere(resolvedActor);
    const andWhere: Array<Record<string, unknown>> = [];
    if (Object.keys(scopeWhere).length > 0) andWhere.push(scopeWhere as Record<string, unknown>);
    if (status && status !== "ALL") andWhere.push({ status });
    if (level && level !== "ALL") andWhere.push({ assignedLevel: Number(level) });
    if (temp && temp !== "ALL") andWhere.push({ leadTemperature: temp });
    if (segment && segment !== "ALL") andWhere.push({ segmentInterest: segment });
    if (adPlatform && adPlatform !== "ALL") andWhere.push({ adPlatform });

    if (tab === "TRIAL_RUNNING") {
      andWhere.push({
        OR: [{ status: "TRIAL_ACTIVE" }, { trials: { some: { status: "RUNNING" } } }],
      });
    } else if (tab === "TRIAL_EXPIRED") {
      andWhere.push({
        trials: { some: { status: "EXPIRED" } },
        NOT: { status: { in: ["TRIAL_ACTIVE", "CONVERTED", "LOST"] } },
      });
    } else if (tab === "FOLLOW_UP") {
      andWhere.push({
        OR: [
          { callStatus: { in: ["UNANSWERED", "SWITCH_OFF", "CALL_BACK"] } },
          { status: "FOLLOW_UP" },
        ],
      });
    } else if (tab === "NOT_INTERESTED") {
      andWhere.push({
        OR: [{ callStatus: "NOT_INTERESTED" }, { status: "LOST" }],
      });
    } else if (tab === "FRESH") {
      andWhere.push({ callStatus: "FRESH", status: "NEW" });
    }

    if (closeWindow === "TODAY") {
      andWhere.push({ expectedCloseDate: { lte: endOfToday }, status: { notIn: ["CONVERTED", "LOST"] } });
    } else if (closeWindow === "THIS_WEEK") {
      andWhere.push({ expectedCloseDate: { lte: in7Days }, status: { notIn: ["CONVERTED", "LOST"] } });
    } else if (closeWindow === "THIS_MONTH") {
      andWhere.push({ expectedCloseDate: { lte: in30Days }, status: { notIn: ["CONVERTED", "LOST"] } });
    }

    if (assignedTo === "UNASSIGNED") {
      andWhere.push({ assignedToAdminId: null });
    } else if (assignedTo && assignedTo !== "ALL") {
      andWhere.push({ assignedToAdminId: assignedTo });
    }

    if (search) {
      andWhere.push({
        OR: [
          { fullName: { contains: search } },
          { mobile: { contains: search } },
          { email: { contains: search } },
          { leadCode: { contains: search } },
          { segmentInterest: { contains: search } },
        ],
      });
    }

    const where: Record<string, unknown> = andWhere.length > 0 ? { AND: andWhere } : {};

    // Ensure every non-deleted Client is linked & visible in CRM for team assignment
    const unlinkedClients = await prisma.client.findMany({
      where: { deletedAt: null, crmLeads: { none: {} } },
      include: { subscriptions: { orderBy: { createdAt: "desc" }, take: 1 } },
      take: 25,
    });
    for (const cl of unlinkedClients) {
      const sub = cl.subscriptions[0];
      await syncCrmLeadFromTouchpoint({
        fullName: cl.fullName,
        mobile: cl.mobile,
        email: cl.email,
        source: cl.registrationSource === "ADMIN_PANEL" ? "MANUAL" : "WEBSITE_REGISTRATION",
        status: cl.status === "ACTIVE" ? "CONVERTED" : "QUALIFIED",
        priority: "HIGH",
        interestedPackageId: sub?.packageId ?? null,
        interestedPackageName: sub?.packageName ?? null,
        preferredDuration: sub?.durationLabel ?? null,
        expectedValue: sub?.totalPayable ?? 0,
        clientId: cl.id,
        activitySummary: `Synced verified/active client ${cl.registrationId} into CRM.`,
      });
    }

    const [totalLeadsCount, leads, staffList, allLeads, recentActivities, followUpQueue] = await Promise.all([
      prisma.crmLead.count({ where }),
      prisma.crmLead.findMany({
        where,
        orderBy: [{ leadScore: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          client: {
            select: {
              id: true,
              registrationId: true,
              status: true,
              panVerified: true,
              kycCompleted: true,
              agreementSigned: true,
            },
          },
          assignedToAdmin: {
            select: { id: true, fullName: true, email: true, staffLevel: true, department: true },
          },
          adCampaign: {
            select: { id: true, campaignCode: true, name: true, platform: true },
          },
          affiliatePartner: {
            select: { id: true, affiliateCode: true, fullName: true, status: true },
          },
          activities: {
            orderBy: { createdAt: "desc" },
            take: 25,
            include: { actorAdmin: { select: { fullName: true, staffLevel: true } } },
          },
          trials: {
            orderBy: { createdAt: "desc" },
            take: 2,
            include: {
              dailyReports: { orderBy: { dayNumber: "asc" } },
              activatedBy: { select: { fullName: true } },
            },
          },
          _count: { select: { activities: true } },
        },
      }),
      prisma.adminUser.findMany({
        where: { isActive: true, deletedAt: null },
        orderBy: [{ staffLevel: "asc" }, { fullName: "asc" }],
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          staffLevel: true,
          hierarchyRole: true,
          teamLeaderId: true,
          department: true,
          profileImageKey: true,
          _count: { select: { assignedLeads: true } },
        },
      }),
      prisma.crmLead.findMany({
        where: scopeWhere,
        select: {
          id: true,
          status: true,
          callStatus: true,
          source: true,
          leadTemperature: true,
          leadScore: true,
          segmentInterest: true,
          interestedPackageName: true,
          assignedLevel: true,
          assignedToAdminId: true,
          expectedValue: true,
          expectedCloseDate: true,
          nextFollowUpAt: true,
          convertedAt: true,
          createdAt: true,
          trials: { select: { status: true } },
        },
      }),
      prisma.crmLeadActivity.findMany({
        where: !isManager ? { lead: scopeWhere } : undefined,
        orderBy: { createdAt: "desc" },
        take: 40,
        include: {
          lead: {
            select: {
              id: true,
              leadCode: true,
              fullName: true,
              mobile: true,
              status: true,
              leadTemperature: true,
              assignedLevel: true,
            },
          },
          actorAdmin: { select: { fullName: true, staffLevel: true } },
        },
      }),
      prisma.crmLead.findMany({
        where: {
          ...scopeWhere,
          nextFollowUpAt: { not: null },
          status: { notIn: ["CONVERTED", "LOST"] },
        },
        orderBy: { nextFollowUpAt: "asc" },
        take: 40,
        select: {
          id: true,
          leadCode: true,
          fullName: true,
          mobile: true,
          status: true,
          leadTemperature: true,
          segmentInterest: true,
          nextFollowUpAt: true,
          assignedLevel: true,
          assignedToAdmin: { select: { fullName: true, staffLevel: true } },
        },
      }),
    ]);

    const { summary, analytics } = computeCrmAnalytics(allLeads, staffList, now);
    const tabCounts = computeLeadTabCounts(allLeads);
    const [paymentSourceOptions, unreadAlerts, freshAssignRules, companyHolidays, holidayStatus, freshTracker] =
      await Promise.all([
        getPaymentSourceOptions(),
        prisma.staffNotification.findMany({
          where: { recipientAdminId: admin.adminId, isRead: false },
          orderBy: { createdAt: "desc" },
          take: 20,
        }),
        getFreshLeadQuotaRule(),
        getCompanyHolidaysConfig(),
        isCompanyHoliday(),
        getFreshLeadTrackerAndHistory({
          fromDateIso: trackerFrom,
          toDateIso: trackerTo,
          staffFilterId: trackerStaff,
          methodFilter: trackerMethod,
          isManager,
          scopeWhere: scopeWhere as Record<string, unknown>,
        }),
      ]);

    return NextResponse.json({
      leads,
      pagination: {
        page,
        pageSize,
        total: totalLeadsCount,
        totalPages: Math.max(1, Math.ceil(totalLeadsCount / pageSize)),
      },
      staffList: staffList.map((s) => ({
        ...s,
        profileImageUrl: signStaffProfileImageUrl(s.profileImageKey),
      })),
      summary,
      analytics,
      tabCounts,
      paymentSourceOptions,
      durationOptions: PAID_DURATION_OPTIONS,
      unreadAlerts,
      freshAssignRules,
      companyHolidays,
      holidayStatus,
      freshTracker,
      hierarchyRole: hRole,
      canMarkPaid: canMarkLeadAsPaid(resolvedActor),
      isManager,
      recentActivities,
      followUpQueue,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/crm error:", err);
    return NextResponse.json({ error: "Failed to load CRM pipeline" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("STAFF");
    const parsed = createLeadSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid lead data" },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const dupCheck = await detectDuplicateNumberHistory({
      mobile: d.mobile,
      actorAdminId: admin.adminId,
    });
    if (dupCheck.hasHistory && !d.confirmDuplicate) {
      return NextResponse.json(
        {
          requiresDuplicateConfirm: true,
          duplicateInfo: dupCheck,
          error: dupCheck.warningMessage,
        },
        { status: 409 }
      );
    }

    let assigneeId = d.assignedToAdminId || null;
    let level = d.assignedLevel;
    let teamLeaderId: string | null = null;

    if (assigneeId) {
      const target = await prisma.adminUser.findUnique({
        where: { id: assigneeId },
        select: { staffLevel: true, teamLeaderId: true, hierarchyRole: true },
      });
      if (target) {
        level = target.staffLevel;
        teamLeaderId =
          target.hierarchyRole === "TEAM_LEADER" ? assigneeId : target.teamLeaderId ?? null;
      }
    } else {
      const picked = await pickNextRoundRobinAssignee();
      if (picked) {
        assigneeId = picked.id;
        level = picked.staffLevel;
        teamLeaderId = picked.resolvedTeamLeaderId;
      }
    }

    const segmentInterest =
      d.segmentInterest?.trim() || inferLeadSegment(d.interestedPackageName || d.notes);
    const { leadScore, leadTemperature, defaultCloseDays } = computeLeadScoreAndTemp({
      source: d.source,
      status: "NEW",
      priority: d.priority,
      expectedValue: d.expectedValue,
    });
    const expClose = d.expectedCloseDate
      ? new Date(`${d.expectedCloseDate}T00:00:00.000Z`)
      : new Date(Date.now() + defaultCloseDays * 24 * 60 * 60 * 1000);

    const leadCode = await generateLeadCode();
    const lead = await prisma.crmLead.create({
      data: {
        leadCode,
        fullName: d.fullName,
        mobile: d.mobile,
        email: d.email || `${d.mobile}@lead.local`,
        source: d.source,
        status: "NEW",
        callStatus: "FRESH",
        capitalAmount: d.capitalAmount || null,
        priority: d.priority,
        leadTemperature: d.leadTemperature || leadTemperature,
        leadScore,
        segmentInterest,
        expectedCloseDate: expClose,
        interestedPackageId: d.interestedPackageId || null,
        interestedPackageName: d.interestedPackageName || null,
        preferredDuration: d.preferredDuration || null,
        expectedValue: d.expectedValue,
        assignedLevel: level,
        assignedToAdminId: assigneeId,
        teamLeaderId,
        assignedAt: assigneeId ? new Date() : null,
        value1: d.value1 || null,
        value2: d.value2 || null,
        value3: d.value3 || null,
        value4: d.value4 || null,
        value5: d.value5 || null,
        sourcePage: d.sourcePage || null,
        nextFollowUpAt: d.nextFollowUpAt ? new Date(d.nextFollowUpAt) : null,
        notes: d.notes || null,
      },
    });

    if (dupCheck.hasHistory && d.confirmDuplicate) {
      await notifyDuplicateTrialOwners({
        leadId: lead.id,
        mobile: d.mobile,
        clientName: d.fullName,
        actorAdminId: admin.adminId,
        actorName: admin.email,
        recipientOwnerIds: dupCheck.previousOwnerIds,
      });
    }

    await prisma.crmLeadActivity.create({
      data: {
        leadId: lead.id,
        actorAdminId: admin.adminId,
        activityType: "NOTE",
        summary: `Lead created manually (${leadCode}) at Level ${level} · ${segmentInterest}.`,
        details: d.notes || null,
      },
    });

    if (assigneeId) {
      const initStaff = await prisma.adminUser.findUnique({
        where: { id: assigneeId },
        select: { fullName: true, hierarchyRole: true },
      });
      await prisma.crmLeadActivity.create({
        data: {
          leadId: lead.id,
          actorAdminId: admin.adminId,
          activityType: "ASSIGNMENT",
          summary: `Initial auto-route on creation to ${initStaff?.fullName || "Staff"}`,
          details: JSON.stringify({
            method: d.assignedToAdminId ? "MANUAL" : "ROUND_ROBIN",
            assigneeId,
            assigneeName: initStaff?.fullName || "Staff",
            assigneeRole: initStaff?.hierarchyRole || "STAFF",
            previousAssigneeName: "New Lead",
          }),
        },
      });
    }

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "CRM_LEAD_CREATED",
      entityType: "CrmLead",
      entityId: lead.id,
      details: { leadCode, level, assigneeId, segmentInterest },
    });

    return NextResponse.json({ success: true, lead }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/crm error:", err);
    return NextResponse.json({ error: "Failed to create lead" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("STAFF");
    const parsed = patchLeadSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid CRM action" },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const isManager = hasRequiredRole(admin.role, "ADMIN") || (admin.staffLevel ?? 3) >= 3;

    // Bulk action 1: Auto-assign all unassigned open leads level-wise
    if (d.action === "bulk_auto_assign_unassigned") {
      if (!isManager) {
        return NextResponse.json({ error: "Manager permission required" }, { status: 403 });
      }
      const [unassigned, pool] = await Promise.all([
        prisma.crmLead.findMany({
          where: { assignedToAdminId: null, status: { not: "LOST" } },
        }),
        prisma.adminUser.findMany({
          where: { isActive: true, deletedAt: null, staffLevel: { in: [1, 2, 3] } },
          select: { id: true, fullName: true, staffLevel: true, _count: { select: { assignedLeads: true } } },
        }),
      ]);
      if (pool.length === 0) {
        return NextResponse.json({ error: "No active staff available for routing." }, { status: 400 });
      }
      let routed = 0;
      for (const lead of unassigned) {
        const levelPool = pool.filter((p) => p.staffLevel === lead.assignedLevel);
        const candidates = levelPool.length > 0 ? levelPool : pool;
        candidates.sort((a, b) => a._count.assignedLeads - b._count.assignedLeads);
        const chosen = candidates[0];
        if (!chosen) continue;
        chosen._count.assignedLeads += 1;
        await prisma.crmLead.update({
          where: { id: lead.id },
          data: {
            assignedToAdminId: chosen.id,
            assignedLevel: chosen.staffLevel,
            assignedAt: new Date(),
          },
        });
        await prisma.crmLeadActivity.create({
          data: {
            leadId: lead.id,
            actorAdminId: admin.adminId,
            activityType: "ASSIGNMENT",
            summary: `Bulk auto-assigned to ${chosen.fullName} (L${chosen.staffLevel}).`,
            details: JSON.stringify({
              method: "BULK_AUTO",
              assigneeId: chosen.id,
              assigneeName: chosen.fullName,
              assigneeRole: `L${chosen.staffLevel}`,
              previousAssigneeName: "Unassigned",
            }),
          },
        });
        routed += 1;
      }
      return NextResponse.json({ success: true, routed });
    }

    // Bulk action 2: Escalate HOT Level-1 leads to Level-2 Senior Advisors
    if (d.action === "escalate_hot_to_l2") {
      if (!isManager) {
        return NextResponse.json({ error: "Manager permission required" }, { status: 403 });
      }
      const [hotL1, l2Pool] = await Promise.all([
        prisma.crmLead.findMany({
          where: {
            leadTemperature: "HOT",
            assignedLevel: 1,
            status: { notIn: ["CONVERTED", "LOST"] },
          },
        }),
        prisma.adminUser.findMany({
          where: { isActive: true, deletedAt: null, staffLevel: 2 },
          select: { id: true, fullName: true, _count: { select: { assignedLeads: true } } },
        }),
      ]);
      if (l2Pool.length === 0) {
        return NextResponse.json(
          { error: "No Level 2 Senior Advisor found. Add Level 2 staff in Team tab first." },
          { status: 400 },
        );
      }
      let escalated = 0;
      for (const lead of hotL1) {
        l2Pool.sort((a, b) => a._count.assignedLeads - b._count.assignedLeads);
        const adv = l2Pool[0];
        adv._count.assignedLeads += 1;
        await prisma.crmLead.update({
          where: { id: lead.id },
          data: { assignedLevel: 2, assignedToAdminId: adv.id, assignedAt: new Date() },
        });
        await prisma.crmLeadActivity.create({
          data: {
            leadId: lead.id,
            actorAdminId: admin.adminId,
            activityType: "ASSIGNMENT",
            summary: `Escalated HOT lead to Level 2 Senior Advisor ${adv.fullName}.`,
          },
        });
        escalated += 1;
      }
      return NextResponse.json({ success: true, escalated });
    }

    // Save Admin Fresh Lead Quota Rules
    if (d.action === "save_fresh_assign_rules") {
      if (!isManager) {
        return NextResponse.json({ error: "Manager/Admin permission required" }, { status: 403 });
      }
      const saved = await saveFreshLeadQuotaRule({
        allocationMode: d.allocationMode || "COUNT",
        overflowMode: d.overflowMode || "CYCLE_BY_WEIGHT",
        respectHolidaysAndLeaves: d.respectHolidaysAndLeaves !== false,
        quotas: d.quotas || [],
      });
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "CRM_FRESH_QUOTA_RULE_SAVED",
        entityType: "SystemSetting",
        details: {
          allocationMode: saved.allocationMode,
          totalRules: saved.quotas.length,
          overflowMode: saved.overflowMode,
        },
      });
      return NextResponse.json({ success: true, freshAssignRules: saved });
    }

    // Save Company Holidays & Sunday rule
    if (d.action === "save_company_holidays") {
      if (!isManager) {
        return NextResponse.json({ error: "Manager/Admin permission required" }, { status: 403 });
      }
      await saveCompanyHolidaysConfig({
        skipSundays: Boolean(d.skipSundays),
        holidayDates: d.holidayDates || [],
      });
      return NextResponse.json({ success: true });
    }

    // Execute Admin Quota Rule Distribution (respecting Leave + Holiday rules)
    if (
      d.action === "assign_by_admin_quota_rule" ||
      (d.action === "assign_by_rule" && d.assignmentRule === "ADMIN_QUOTA_RULE")
    ) {
      if (!isManager) {
        return NextResponse.json({ error: "Manager permission required" }, { status: 403 });
      }
      const result = await autoAssignFreshLeadsByAdminRule({
        actorAdminId: admin.adminId,
        bypassHolidayCheck: Boolean(d.bypassHolidayCheck),
      });
      if (result.holidayBlocked) {
        return NextResponse.json(
          {
            error: `Auto-assign paused: ${result.holidayReason}. Enable override if you still wish to distribute today.`,
            holidayBlocked: true,
          },
          { status: 409 }
        );
      }
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "CRM_ADMIN_QUOTA_DISTRIBUTED",
        entityType: "CrmLead",
        details: result,
      });
      return NextResponse.json({ success: true, ...result });
    }

    // Bulk action 3: Rule-based smart assignment (single lead if d.id provided, else all unassigned open leads)
    if (d.action === "assign_by_rule") {
      if (!isManager) {
        return NextResponse.json({ error: "Manager permission required" }, { status: 403 });
      }
      const rule = d.assignmentRule || "ROUND_ROBIN";
      const [targets, pool] = await Promise.all([
        d.id
          ? prisma.crmLead.findMany({ where: { id: d.id } })
          : prisma.crmLead.findMany({
              where: { assignedToAdminId: null, status: { notIn: ["CONVERTED", "LOST"] } },
            }),
        prisma.adminUser.findMany({
          where: { isActive: true, deletedAt: null, staffLevel: { in: [1, 2, 3] } },
          select: {
            id: true,
            fullName: true,
            staffLevel: true,
            department: true,
            _count: { select: { assignedLeads: true } },
          },
        }),
      ]);
      if (pool.length === 0) {
        return NextResponse.json({ error: "No active staff available for routing." }, { status: 400 });
      }

      let routed = 0;
      for (const lead of targets) {
        let candidates = [...pool];
        if (rule === "HOT_TO_SENIOR") {
          const isHotOrHigh = lead.leadTemperature === "HOT" || (lead.expectedValue || 0) >= 15000;
          const desired = pool.filter((p) => (isHotOrHigh ? p.staffLevel >= 2 : p.staffLevel === 1));
          if (desired.length > 0) candidates = desired;
        } else if (rule === "SEGMENT_SPECIALIST") {
          const seg = `${lead.segmentInterest || ""} ${lead.interestedPackageName || ""}`.toLowerCase();
          const isComplex =
            seg.includes("option") ||
            seg.includes("future") ||
            seg.includes("hni") ||
            seg.includes("commodity") ||
            seg.includes("multi");
          const desired = pool.filter((p) =>
            isComplex ? p.department === "ADVISORY" || p.staffLevel >= 2 : p.staffLevel === 1
          );
          if (desired.length > 0) candidates = desired;
        } else if (rule === "UNASSIGNED_TO_L1") {
          const l1 = pool.filter((p) => p.staffLevel === 1);
          if (l1.length > 0) candidates = l1;
        }
        candidates.sort((a, b) => a._count.assignedLeads - b._count.assignedLeads);
        const chosen = candidates[0];
        if (!chosen) continue;
        chosen._count.assignedLeads += 1;

        await prisma.crmLead.update({
          where: { id: lead.id },
          data: {
            assignedToAdminId: chosen.id,
            assignedLevel: chosen.staffLevel,
            assignedAt: new Date(),
          },
        });
        await prisma.crmLeadActivity.create({
          data: {
            leadId: lead.id,
            actorAdminId: admin.adminId,
            activityType: "ASSIGNMENT",
            summary: `Rule (${rule}) routed to ${chosen.fullName} (L${chosen.staffLevel} · ${chosen.department})`,
            details: JSON.stringify({
              method: "SMART_RULE",
              rule,
              assigneeId: chosen.id,
              assigneeName: chosen.fullName,
              assigneeRole: `L${chosen.staffLevel}`,
              previousAssigneeName: "Unassigned",
            }),
          },
        });
        routed += 1;
      }

      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "CRM_RULE_ASSIGNMENT",
        entityType: "CrmLead",
        details: { rule, routed, singleLeadId: d.id || null },
      });

      return NextResponse.json({ success: true, routed, rule });
    }

    if (d.action === "mark_alert_read") {
      await prisma.staffNotification.updateMany({
        where: {
          recipientAdminId: admin.adminId,
          ...(d.alertId ? { id: d.alertId } : {}),
        },
        data: { isRead: true },
      });
      return NextResponse.json({ success: true });
    }

    if (d.action === "add_payment_source") {
      if (!isManager) {
        return NextResponse.json({ error: "Manager or Research Analyst access required" }, { status: 403 });
      }
      if (!d.paymentSourceName?.trim()) {
        return NextResponse.json({ error: "Payment source name is required" }, { status: 400 });
      }
      const nextOpts = await addCustomPaymentSource(
        d.paymentSourceCategory || "OTHERS",
        d.paymentSourceName,
        admin.adminId
      );
      return NextResponse.json({ success: true, paymentSourceOptions: nextOpts });
    }

    if (!d.id) {
      return NextResponse.json({ error: "Lead ID is required" }, { status: 400 });
    }

    const existing = await prisma.crmLead.findUnique({ where: { id: d.id } });
    if (!existing) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    if (d.action === "update_call_status") {
      if (!d.callStatus) {
        return NextResponse.json({ error: "callStatus is required" }, { status: 400 });
      }
      const actorRec = await prisma.adminUser.findUnique({
        where: { id: admin.adminId },
        select: { fullName: true },
      });
      const updated = await applyCallStatusUpdate({
        leadId: d.id,
        actorAdminId: admin.adminId,
        actorName: actorRec?.fullName || admin.email,
        callStatus: d.callStatus,
        segmentInterest: d.segmentInterest,
        capitalAmount: d.capitalAmount,
        nextFollowUpAt: d.nextFollowUpAt,
        notes: d.notes,
      });
      return NextResponse.json({ success: true, lead: updated });
    }

    if (d.action === "mark_paid_manual") {
      const actorRec = await prisma.adminUser.findUnique({
        where: { id: admin.adminId },
        select: { id: true, fullName: true, role: true, staffLevel: true, hierarchyRole: true },
      });
      if (!actorRec || (!canMarkLeadAsPaid(actorRec) && !isManager)) {
        return NextResponse.json(
          { error: "Only Research Analyst or Manager can mark Paid conversion." },
          { status: 403 }
        );
      }
      if (
        !d.paymentDate ||
        !d.amountPaid ||
        !d.paymentSourceName ||
        !d.segment ||
        !d.durationLabel ||
        !d.startDate
      ) {
        return NextResponse.json(
          { error: "Payment Date, Amount, Payment Source, Segment, Duration, and Start Date are mandatory." },
          { status: 400 }
        );
      }
      const res = await markLeadAsPaidManual({
        leadId: d.id,
        actorAdminId: admin.adminId,
        actorEmail: admin.email,
        actorName: actorRec.fullName,
        paymentDateIso: d.paymentDate,
        amountInclusiveGst: d.amountPaid,
        paymentSourceCategory: d.paymentSourceCategory || "COMPANY",
        paymentSourceName: d.paymentSourceName,
        customSourceAdd: d.customSourceAdd,
        segment: d.segment,
        durationLabel: d.durationLabel,
        startDateIso: d.startDate,
        endDateIso: d.endDate,
        transactionReference: d.transactionReference,
        notes: d.notes,
        appUrl: resolvePublicAppUrl(req),
      });
      return NextResponse.json(res);
    }

    if (d.action === "assign_staff" || d.action === "auto_assign_level") {
      if (!isManager) {
        return NextResponse.json(
          { error: "Only Level 3+ Managers or Admins can assign leads across staff." },
          { status: 403 },
        );
      }

      let targetStaffId = d.assignedToAdminId ?? null;
      let targetLevel = d.assignedLevel ?? existing.assignedLevel;

      if (d.action === "auto_assign_level") {
        const pool = await prisma.adminUser.findMany({
          where: { isActive: true, deletedAt: null, staffLevel: targetLevel },
          select: { id: true, fullName: true, _count: { select: { assignedLeads: true } } },
        });
        pool.sort((a, b) => a._count.assignedLeads - b._count.assignedLeads);
        if (pool.length === 0) {
          return NextResponse.json(
            { error: `No active Level ${targetLevel} staff found. Add staff in Team tab first.` },
            { status: 400 },
          );
        }
        targetStaffId = pool[0].id;
      } else if (targetStaffId) {
        const staff = await prisma.adminUser.findUnique({
          where: { id: targetStaffId },
          select: { id: true, fullName: true, staffLevel: true },
        });
        if (!staff) {
          return NextResponse.json({ error: "Target staff not found" }, { status: 404 });
        }
        targetLevel = staff.staffLevel;
      }

      const [prevAssignee, assignedStaff] = await Promise.all([
        existing.assignedToAdminId
          ? prisma.adminUser.findUnique({
              where: { id: existing.assignedToAdminId },
              select: { fullName: true },
            })
          : Promise.resolve(null),
        targetStaffId
          ? prisma.adminUser.findUnique({
              where: { id: targetStaffId },
              select: { fullName: true, staffLevel: true, hierarchyRole: true },
            })
          : Promise.resolve(null),
      ]);

      await prisma.crmLead.update({
        where: { id: d.id },
        data: {
          assignedToAdminId: targetStaffId,
          assignedLevel: targetLevel,
          assignedAt: new Date(),
        },
      });

      await prisma.crmLeadActivity.create({
        data: {
          leadId: d.id,
          actorAdminId: admin.adminId,
          activityType: "ASSIGNMENT",
          summary: assignedStaff
            ? `Assigned to ${assignedStaff.fullName} (Level ${assignedStaff.staffLevel})`
            : `Moved to Level ${targetLevel} unassigned queue`,
          details: JSON.stringify({
            method: d.action === "auto_assign_level" ? "LEVEL_AUTO" : "MANUAL",
            assigneeId: targetStaffId,
            assigneeName: assignedStaff?.fullName || "Unassigned",
            assigneeRole: assignedStaff?.hierarchyRole || `L${targetLevel}`,
            previousAssigneeName: prevAssignee?.fullName || "Unassigned",
          }),
        },
      });

      return NextResponse.json({ success: true });
    }

    if (d.action === "log_activity") {
      const outcomePrefix = d.callOutcome ? `[${d.callOutcome}] ` : "";
      await prisma.crmLeadActivity.create({
        data: {
          leadId: d.id,
          actorAdminId: admin.adminId,
          activityType: d.activityType || "CALL",
          summary: `${outcomePrefix}${d.activitySummary || "Follow-up logged"}`,
          details: d.activityDetails || null,
        },
      });
      await prisma.crmLead.update({
        where: { id: d.id },
        data: {
          ...(d.status ? { status: d.status } : {}),
          ...(d.status === "CONVERTED" && !existing.convertedAt ? { convertedAt: new Date() } : {}),
          ...(d.nextFollowUpAt ? { nextFollowUpAt: new Date(d.nextFollowUpAt) } : {}),
          ...(d.leadTemperature ? { leadTemperature: d.leadTemperature } : {}),
          ...(d.expectedCloseDate
            ? { expectedCloseDate: new Date(`${d.expectedCloseDate}T00:00:00.000Z`) }
            : {}),
        },
      });
      if (d.status === "QUALIFIED" || d.status === "CONVERTED") {
        await ensureClientForQualifiedLead(existing);
      }
      return NextResponse.json({ success: true });
    }

    // Standard update
    const updates: Record<string, unknown> = {};
    if (d.status !== undefined) {
      updates.status = d.status;
      if (d.status === "CONVERTED" && !existing.convertedAt) {
        updates.convertedAt = new Date();
        updates.leadScore = 100;
        updates.leadTemperature = "HOT";
      }
      if (d.status === "LOST") {
        updates.leadTemperature = "COLD";
        updates.leadScore = 10;
      }
    }
    if (d.priority !== undefined) updates.priority = d.priority;
    if (d.leadTemperature !== undefined) {
      updates.leadTemperature = d.leadTemperature;
      if (d.leadScore === undefined) {
        updates.leadScore =
          d.leadTemperature === "HOT" ? Math.max(85, existing.leadScore) : d.leadTemperature === "WARM" ? 55 : 25;
      }
    }
    if (d.leadScore !== undefined) updates.leadScore = d.leadScore;
    if (d.segmentInterest !== undefined) updates.segmentInterest = d.segmentInterest;
    if (d.expectedValue !== undefined) updates.expectedValue = d.expectedValue;
    if (d.lostReason !== undefined) updates.lostReason = d.lostReason;
    if (d.assignedLevel !== undefined) updates.assignedLevel = d.assignedLevel;
    if (d.notes !== undefined) updates.notes = d.notes;
    if (d.expectedCloseDate !== undefined) {
      updates.expectedCloseDate = d.expectedCloseDate
        ? new Date(`${d.expectedCloseDate}T00:00:00.000Z`)
        : null;
    }
    if (d.nextFollowUpAt !== undefined) {
      updates.nextFollowUpAt = d.nextFollowUpAt ? new Date(d.nextFollowUpAt) : null;
    }

    await prisma.crmLead.update({ where: { id: d.id }, data: updates });

    let linkedClientId = existing.clientId;
    if (d.status === "QUALIFIED" || d.status === "CONVERTED") {
      linkedClientId = await ensureClientForQualifiedLead(existing);
    }

    if (d.status && d.status !== existing.status) {
      await prisma.crmLeadActivity.create({
        data: {
          leadId: d.id,
          actorAdminId: admin.adminId,
          activityType: "STATUS_CHANGE",
          summary: `Status changed: ${existing.status} → ${d.status}`,
        },
      });
      if (d.status === "QUALIFIED" || d.status === "CONVERTED") {
        await recordAuditLog({
          actorType: "ADMIN",
          actorId: admin.adminId,
          actorEmail: admin.email,
          action: "CRM_LEAD_QUALIFIED",
          entityType: "CrmLead",
          entityId: d.id,
          clientId: linkedClientId ?? undefined,
          details: { previousStatus: existing.status, newStatus: d.status },
        });
      }
    }

    return NextResponse.json({ success: true, clientId: linkedClientId });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/admin/crm error:", err);
    return NextResponse.json({ error: "Failed to update lead" }, { status: 500 });
  }
}
