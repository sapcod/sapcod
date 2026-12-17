import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, hasRequiredRole, requireAdmin } from "@/lib/auth";
import { computeDaysRemaining, sendExpiryReminderForSubscription } from "@/lib/reminders";
import { computeCrmAnalytics } from "@/lib/crm-analytics";
import { getEffectiveIntegrationConfigs } from "@/lib/integrations/runtime-config";
import { recordAuditLog } from "@/lib/audit";
import { STAFF_LEVEL_META, StaffLevelNum } from "@/lib/staff-levels";
import { buildActiveOnboardingLink } from "@/lib/portal-links";
import { signStaffProfileImageUrl } from "@/lib/client-profile-image";
import { signClientProfileImageUrl } from "@/lib/client-profile-image";
import { buildStaffLeadScopeWhere, resolveStaffContext } from "@/lib/staff-workspace-auth";
import {
  applyCallStatusUpdate,
  CALL_STATUS_OPTIONS,
  computeLeadTabCounts,
} from "@/lib/crm-operations";
import {
  canActivateClientTrial,
  canManageLeaves,
  canMarkLeadAsPaid,
  normalizeHierarchyRole,
} from "@/lib/crm-auto-assign";
import { processDueTrialDailyReportsAndExpiries } from "@/lib/trial-and-lifecycle";
import { Prisma } from "@prisma/client";

const staffPatchSchema = z.object({
  leadId: z.string().optional(),
  subscriptionId: z.string().optional(),
  action: z.enum([
    "update_lead",
    "log_activity",
    "claim_unassigned",
    "escalate_level",
    "reassign_lead",
    "send_renewal_reminder",
    "update_call_status",
    "mark_alert_read",
    "mark_push_read",
  ]),
  callStatus: z.enum(CALL_STATUS_OPTIONS).optional(),
  segmentInterest: z.string().trim().max(80).optional().nullable(),
  capitalAmount: z.string().trim().max(80).optional().nullable(),
  alertId: z.string().optional(),
  recipientId: z.string().optional(),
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
  leadTemperature: z.enum(["HOT", "WARM", "COLD"]).optional(),
  nextFollowUpAt: z.string().optional().nullable(),
  expectedCloseDate: z.string().optional().nullable(),
  notes: z.string().max(1500).optional().nullable(),
  lostReason: z.string().max(240).optional().nullable(),
  activityType: z.enum(["CALL", "WHATSAPP", "NOTE", "FOLLOW_UP"]).optional(),
  callOutcome: z.string().trim().max(60).optional(),
  activitySummary: z.string().trim().min(2).max(300).optional(),
  activityDetails: z.string().trim().max(1500).optional(),
  reassignToAdminId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin("VIEWER");
    const { staffUser, level, permissions } = await resolveStaffContext(session.adminId);
    await processDueTrialDailyReportsAndExpiries().catch(() => null);

    const sp = req.nextUrl.searchParams;
    const statusFilter = sp.get("status") || "ALL";
    const tabFilter = (sp.get("tab") || "ALL").toUpperCase();
    const tempFilter = sp.get("temp") || "ALL";
    const segmentFilter = sp.get("segment") || "ALL";
    const closeWindow = sp.get("closeWindow") || "ALL";
    const viewMode = sp.get("view") || "MY"; // MY | POOL | TEAM
    const search = (sp.get("search") || "").trim();
    const page = Math.max(1, parseInt(sp.get("page") || "1", 10));
    const pageSize = Math.min(20, Math.max(1, parseInt(sp.get("pageSize") || "20", 10)));

    const nowFilter = new Date();
    const endOfToday = new Date(nowFilter);
    endOfToday.setHours(23, 59, 59, 999);
    const in3Days = new Date(nowFilter.getTime() + 3 * 24 * 60 * 60 * 1000);
    const in7Days = new Date(nowFilter.getTime() + 7 * 24 * 60 * 60 * 1000);
    const in30Days = new Date(nowFilter.getTime() + 30 * 24 * 60 * 60 * 1000);

    const baseScope = buildStaffLeadScopeWhere(
      staffUser.id,
      level,
      permissions.canViewLowerLevelLeads,
      permissions.canViewUnassignedPool,
      staffUser.hierarchyRole
    );

    const andFilters: Prisma.CrmLeadWhereInput[] = [baseScope];
    if (viewMode === "MY") {
      andFilters.push({ assignedToAdminId: staffUser.id });
    } else if (viewMode === "POOL") {
      if (!permissions.canViewUnassignedPool) {
        andFilters.push({ assignedToAdminId: "__NONE__" });
      } else {
        andFilters.push({ assignedToAdminId: null, assignedLevel: level });
      }
    }
    if (statusFilter !== "ALL") andFilters.push({ status: statusFilter });
    if (tempFilter !== "ALL") andFilters.push({ leadTemperature: tempFilter });
    if (segmentFilter !== "ALL") andFilters.push({ segmentInterest: segmentFilter });
    if (tabFilter === "TRIAL_RUNNING") {
      andFilters.push({
        OR: [{ status: "TRIAL_ACTIVE" }, { trials: { some: { status: "RUNNING" } } }],
      });
    } else if (tabFilter === "TRIAL_EXPIRED") {
      andFilters.push({
        trials: { some: { status: "EXPIRED" } },
        NOT: { status: { in: ["TRIAL_ACTIVE", "CONVERTED", "LOST"] } },
      });
    } else if (tabFilter === "FOLLOW_UP") {
      andFilters.push({
        OR: [
          { callStatus: { in: ["UNANSWERED", "SWITCH_OFF", "CALL_BACK"] } },
          { status: "FOLLOW_UP" },
        ],
      });
    } else if (tabFilter === "NOT_INTERESTED") {
      andFilters.push({
        OR: [{ callStatus: "NOT_INTERESTED" }, { status: "LOST" }],
      });
    } else if (tabFilter === "FRESH") {
      andFilters.push({ callStatus: "FRESH", status: "NEW" });
    }
    if (closeWindow === "TODAY") {
      andFilters.push({ expectedCloseDate: { lte: endOfToday }, status: { notIn: ["CONVERTED", "LOST"] } });
    } else if (closeWindow === "NEXT_3D") {
      andFilters.push({ expectedCloseDate: { gt: endOfToday, lte: in3Days }, status: { notIn: ["CONVERTED", "LOST"] } });
    } else if (closeWindow === "THIS_WEEK") {
      andFilters.push({ expectedCloseDate: { lte: in7Days }, status: { notIn: ["CONVERTED", "LOST"] } });
    } else if (closeWindow === "THIS_MONTH") {
      andFilters.push({ expectedCloseDate: { lte: in30Days }, status: { notIn: ["CONVERTED", "LOST"] } });
    }
    if (search) {
      andFilters.push({
        OR: [
          { fullName: { contains: search } },
          { mobile: { contains: search } },
          { leadCode: { contains: search } },
          { segmentInterest: { contains: search } },
        ],
      });
    }

    const [scopedAllLeads, filteredTotal, filteredLeads, allActiveStaff] = await Promise.all([
      prisma.crmLead.findMany({
        where: baseScope,
        orderBy: [{ leadScore: "desc" }, { updatedAt: "desc" }],
        include: {
          assignedToAdmin: { select: { id: true, fullName: true, staffLevel: true, department: true } },
          trials: { select: { id: true, status: true } },
          client: {
            select: {
              id: true,
              registrationId: true,
              email: true,
              address: true,
              clientCategory: true,
              profileImageKey: true,
              status: true,
              panMasked: true,
              kycCompleted: true,
              agreementSigned: true,
              onboardingTokens: {
                where: { revokedAt: null, expiresAt: { gt: new Date() } },
                orderBy: { createdAt: "desc" },
                take: 1,
                select: {
                  encryptedToken: true,
                  expiresAt: true,
                  revokedAt: true,
                  createdAt: true,
                  resendCount: true,
                },
              },
              subscriptions: {
                where: { isDraft: false },
                orderBy: { createdAt: "desc" },
                take: 1,
                select: {
                  id: true,
                  packageName: true,
                  segment: true,
                  endDate: true,
                  totalPayable: true,
                  expiryReminderCount: true,
                  expiryReminderSentAt: true,
                },
              },
              payments: {
                orderBy: { createdAt: "desc" },
                take: 1,
                select: {
                  id: true,
                  paymentStatus: true,
                  remainingAmount: true,
                  gatewayProvider: true,
                  paymentLinkUrl: true,
                  paymentLinkStatus: true,
                  postSuccessFailed: true,
                  failureReason: true,
                },
              },
            },
          },
        },
      }),
      prisma.crmLead.count({ where: { AND: andFilters } }),
      prisma.crmLead.findMany({
        where: { AND: andFilters },
        orderBy: [{ leadScore: "desc" }, { updatedAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          assignedToAdmin: { select: { id: true, fullName: true, staffLevel: true, department: true } },
          adCampaign: {
            select: { id: true, campaignCode: true, name: true, platform: true },
          },
          client: {
            select: { id: true, profileImageKey: true },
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
          staffLevel: true,
          hierarchyRole: true,
          teamLeaderId: true,
          department: true,
        },
      }),
    ]);

    const tabCounts = computeLeadTabCounts(scopedAllLeads);
    const [unreadAlerts, adminPushItems, payrollEntries] = await Promise.all([
      prisma.staffNotification.findMany({
        where: { recipientAdminId: staffUser.id, isRead: false },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      prisma.pushNotificationRecipient.findMany({
        where: { recipientType: "STAFF", staffId: staffUser.id },
        include: { notification: true },
        orderBy: { deliveredAt: "desc" },
        take: 20,
      }),
      prisma.staffPayrollEntry.findMany({
        where: { staffId: staffUser.id },
        orderBy: { monthKey: "desc" },
        take: 12,
      }),
    ]);
    const hRole = normalizeHierarchyRole(staffUser);

    const now = new Date();
    const myLeads = scopedAllLeads.filter((l) => l.assignedToAdminId === staffUser.id);
    const poolCount = permissions.canViewUnassignedPool
      ? scopedAllLeads.filter((l) => !l.assignedToAdminId && l.assignedLevel === level).length
      : 0;
    const dueToday = myLeads.filter(
      (l) =>
        !["CONVERTED", "LOST"].includes(l.status) &&
        l.nextFollowUpAt &&
        l.nextFollowUpAt.getTime() <= now.getTime() + 24 * 60 * 60 * 1000
    ).length;

    const assignedClients = permissions.canViewAssignedClients
      ? Array.from(
          new Map(
            scopedAllLeads
              .filter((l) => l.client)
              .map((l) => {
                const c = l.client!;
                const sub = c.subscriptions?.[0] || null;
                const daysRemaining = sub?.endDate ? computeDaysRemaining(sub.endDate, now) : null;
                return [
                  c.id,
                  {
                    id: c.id,
                    registrationId: c.registrationId,
                    fullName: l.fullName,
                    mobile: l.mobile,
                    email: c.email,
                    address: c.address,
                    clientCategory: c.clientCategory,
                    profileImageUrl: signClientProfileImageUrl(c.profileImageKey),
                    status: c.status,
                    panMasked: c.panMasked,
                    kycCompleted: c.kycCompleted,
                    agreementSigned: c.agreementSigned,
                    activeOnboardingLink: buildActiveOnboardingLink(c.onboardingTokens?.[0], req),
                    latestPayment: c.payments?.[0] || null,
                    assignedToName: l.assignedToAdmin?.fullName || "Unassigned Pool",
                    isMine: l.assignedToAdminId === staffUser.id,
                    subscription: sub
                      ? {
                          id: sub.id,
                          packageName: sub.packageName,
                          segment: sub.segment,
                          totalPayable: sub.totalPayable,
                          endDate: sub.endDate ? sub.endDate.toISOString() : null,
                          daysRemaining,
                          expiryReminderCount: sub.expiryReminderCount,
                          expiryReminderSentAt: sub.expiryReminderSentAt
                            ? sub.expiryReminderSentAt.toISOString()
                            : null,
                        }
                      : null,
                  },
                ];
              })
          ).values()
        )
      : [];

    const expiringClientsCount = assignedClients.filter(
      (c) =>
        c.subscription?.daysRemaining !== null &&
        c.subscription?.daysRemaining !== undefined &&
        c.subscription.daysRemaining <= 5
    ).length;

    const crmAnalytics = computeCrmAnalytics(scopedAllLeads, allActiveStaff, now);
    const intgCfg = await getEffectiveIntegrationConfigs();
    const googleWorkspace = {
      driveUrl:
        permissions.canAccessGoogleDrive && intgCfg.google_drive.provider !== "none"
          ? intgCfg.google_drive.folderUrl || "https://drive.google.com/drive/my-drive"
          : null,
      gmailAddress:
        permissions.canUseGmail && intgCfg.google_gmail.provider !== "none"
          ? intgCfg.google_gmail.workspaceEmail || "advisory@yourcompany.com"
          : null,
      meetUrl:
        permissions.canScheduleGoogleMeet && intgCfg.google_meet.provider !== "none"
          ? intgCfg.google_meet.defaultRoomUrl || "https://meet.google.com/new"
          : null,
      meetBookingUrl:
        permissions.canScheduleGoogleMeet && intgCfg.google_meet.provider !== "none"
          ? intgCfg.google_meet.bookingCalendarUrl || "https://calendar.google.com"
          : null,
      notesUrl:
        permissions.canUseGoogleNotes && intgCfg.google_notes.provider !== "none"
          ? intgCfg.google_notes.notesBoardUrl || "https://keep.google.com/"
          : null,
    };

    return NextResponse.json({
      staffProfile: {
        ...staffUser,
        profileImageUrl: signStaffProfileImageUrl(staffUser.profileImageKey),
        staffLevel: level,
        levelMeta: STAFF_LEVEL_META[level],
        nismValidTill: staffUser.nismValidTill
          ? staffUser.nismValidTill.toISOString().slice(0, 10)
          : null,
        isAdminAccount: hasRequiredRole(staffUser.role as "ADMIN", "ADMIN"),
        hierarchyRole: hRole,
        canActivateTrial: canActivateClientTrial(staffUser),
        canApproveLeave: canManageLeaves(staffUser),
        canMarkPaid: canMarkLeadAsPaid(staffUser),
      },
      tabCounts,
      unreadAlerts,
      adminPushNotifications: adminPushItems.map((r) => ({
        recipientId: r.id,
        id: r.notification.id,
        title: r.notification.title,
        message: r.notification.message,
        priority: r.notification.priority,
        category: r.notification.category,
        ctaLabel: r.notification.ctaLabel,
        ctaUrl: r.notification.ctaUrl,
        isRead: r.isRead,
        deliveredAt: r.deliveredAt,
      })),
      payrollEntries,
      permissions,
      googleWorkspace,
      kpis: {
        myTotal: myLeads.length,
        myOpen: myLeads.filter((l) => !["CONVERTED", "LOST"].includes(l.status)).length,
        myHot: myLeads.filter(
          (l) => l.leadTemperature === "HOT" && !["CONVERTED", "LOST"].includes(l.status)
        ).length,
        myConverted: myLeads.filter((l) => l.status === "CONVERTED").length,
        dueToday,
        poolCount,
        scopedTotal: scopedAllLeads.length,
        assignedClientsCount: assignedClients.length,
        expiringClientsCount,
      },
      summary: crmAnalytics.summary,
      analytics: crmAnalytics.analytics,
      leads: filteredLeads.map((fl) => ({
        ...fl,
        clientProfileImageUrl: signClientProfileImageUrl(fl.client?.profileImageKey),
      })),
      pagination: {
        page,
        pageSize,
        total: filteredTotal,
        totalPages: Math.max(1, Math.ceil(filteredTotal / pageSize)),
      },
      assignedClients,
      reassignablePeers: permissions.canReassignLeads
        ? allActiveStaff.filter((s) => s.staffLevel <= level)
        : [],
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/staff/workspace error:", err);
    return NextResponse.json({ error: "Failed to load staff workspace" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const session = await requireAdmin("VIEWER");
    const { staffUser, level, permissions } = await resolveStaffContext(session.adminId);
    const parsed = staffPatchSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;

    if (d.action === "mark_alert_read") {
      await prisma.staffNotification.updateMany({
        where: {
          recipientAdminId: staffUser.id,
          ...(d.alertId ? { id: d.alertId } : {}),
        },
        data: { isRead: true },
      });
      return NextResponse.json({ success: true });
    }

    if (d.action === "mark_push_read") {
      await prisma.pushNotificationRecipient.updateMany({
        where: {
          recipientType: "STAFF",
          staffId: staffUser.id,
          ...(d.recipientId ? { id: d.recipientId } : {}),
        },
        data: { isRead: true, readAt: new Date() },
      });
      return NextResponse.json({ success: true });
    }

    if (d.action === "send_renewal_reminder") {
      if (!permissions.canViewAssignedClients || !permissions.canManageRenewals) {
        return NextResponse.json(
          { error: `Level ${level} is not permitted by Admin to dispatch renewal reminders.` },
          { status: 403 }
        );
      }
      if (!d.subscriptionId) {
        return NextResponse.json({ error: "subscriptionId is required." }, { status: 400 });
      }
      // Verify the client belongs to a lead inside this staff member's scope
      const sub = await prisma.subscription.findUnique({
        where: { id: d.subscriptionId },
        select: { clientId: true },
      });
      if (!sub) {
        return NextResponse.json({ error: "Subscription not found." }, { status: 404 });
      }
      const permittedLead = await prisma.crmLead.findFirst({
        where: {
          clientId: sub.clientId,
          AND: [
            buildStaffLeadScopeWhere(
              staffUser.id,
              level,
              permissions.canViewLowerLevelLeads,
              permissions.canViewUnassignedPool
            ),
          ],
        },
        select: { id: true },
      });
      if (!permittedLead) {
        return NextResponse.json(
          { error: "This client is not assigned within your staff level scope." },
          { status: 403 }
        );
      }
      const result = await sendExpiryReminderForSubscription({
        subscriptionId: d.subscriptionId,
        isAuto: false,
        adminActor: { adminId: staffUser.id, email: staffUser.email },
      });
      return NextResponse.json({ success: true, result });
    }

    if (!d.leadId) {
      return NextResponse.json({ error: "leadId is required." }, { status: 400 });
    }

    const lead = await prisma.crmLead.findUnique({ where: { id: d.leadId } });
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    const hRole = normalizeHierarchyRole(staffUser);
    const isMine = lead.assignedToAdminId === staffUser.id;
    const isTeamMemberLead =
      hRole === "TEAM_LEADER" &&
      (lead.teamLeaderId === staffUser.id ||
        (lead.assignedToAdminId
          ? Boolean(
              await prisma.adminUser.findFirst({
                where: { id: lead.assignedToAdminId, teamLeaderId: staffUser.id },
                select: { id: true },
              })
            )
          : false));
    const isPermittedPool =
      permissions.canViewUnassignedPool && !lead.assignedToAdminId && lead.assignedLevel === level;
    const isPermittedLower =
      permissions.canViewLowerLevelLeads && lead.assignedLevel < level;

    if (!isMine && !isTeamMemberLead && !isPermittedPool && !isPermittedLower) {
      return NextResponse.json(
        { error: "You are not authorized to access or update a lead outside your level assignment." },
        { status: 403 }
      );
    }

    if (d.action === "update_call_status") {
      if (!d.callStatus) {
        return NextResponse.json({ error: "callStatus is required." }, { status: 400 });
      }
      const updated = await applyCallStatusUpdate({
        leadId: lead.id,
        actorAdminId: staffUser.id,
        actorName: staffUser.fullName,
        callStatus: d.callStatus,
        segmentInterest: d.segmentInterest,
        capitalAmount: d.capitalAmount,
        nextFollowUpAt: d.nextFollowUpAt,
        notes: d.notes,
      });
      return NextResponse.json({ success: true, lead: updated });
    }

    if (d.action === "claim_unassigned") {
      if (!permissions.canViewUnassignedPool || lead.assignedToAdminId) {
        return NextResponse.json(
          { error: "Lead cannot be claimed from pool." },
          { status: 403 }
        );
      }
      await prisma.crmLead.update({
        where: { id: lead.id },
        data: { assignedToAdminId: staffUser.id, assignedLevel: level, assignedAt: new Date() },
      });
      await prisma.crmLeadActivity.create({
        data: {
          leadId: lead.id,
          actorAdminId: staffUser.id,
          activityType: "ASSIGNMENT",
          summary: `Claimed from Level ${level} pool by ${staffUser.fullName}`,
        },
      });
      return NextResponse.json({ success: true });
    }

    if (d.action === "escalate_level") {
      if (!permissions.canEscalateLevel) {
        return NextResponse.json(
          { error: `Level ${level} escalation is disabled by Admin.` },
          { status: 403 }
        );
      }
      const nextLevel = Math.min(4, level + 1) as StaffLevelNum;
      const targetStaff = await prisma.adminUser.findFirst({
        where: { isActive: true, deletedAt: null, staffLevel: nextLevel },
        orderBy: { assignedLeads: { _count: "asc" } },
        select: { id: true, fullName: true },
      });
      await prisma.crmLead.update({
        where: { id: lead.id },
        data: {
          assignedLevel: nextLevel,
          assignedToAdminId: targetStaff ? targetStaff.id : null,
          assignedAt: new Date(),
        },
      });
      await prisma.crmLeadActivity.create({
        data: {
          leadId: lead.id,
          actorAdminId: staffUser.id,
          activityType: "ASSIGNMENT",
          summary: `Escalated L${level} -> L${nextLevel}${
            targetStaff ? ` (${targetStaff.fullName})` : " (Next level queue)"
          } by ${staffUser.fullName}`,
        },
      });
      return NextResponse.json({ success: true, nextLevel });
    }

    if (d.action === "reassign_lead") {
      if (!permissions.canReassignLeads) {
        return NextResponse.json(
          { error: `Level ${level} is not permitted to reassign leads.` },
          { status: 403 }
        );
      }
      if (!d.reassignToAdminId) {
        return NextResponse.json({ error: "Select target staff member." }, { status: 400 });
      }
      const peer = await prisma.adminUser.findFirst({
        where: { id: d.reassignToAdminId, isActive: true, deletedAt: null },
        select: { id: true, fullName: true, staffLevel: true },
      });
      if (!peer || peer.staffLevel > level) {
        return NextResponse.json(
          { error: "Cannot reassign to inactive or higher-level user." },
          { status: 403 }
        );
      }
      await prisma.crmLead.update({
        where: { id: lead.id },
        data: {
          assignedToAdminId: peer.id,
          assignedLevel: peer.staffLevel,
          assignedAt: new Date(),
        },
      });
      await prisma.crmLeadActivity.create({
        data: {
          leadId: lead.id,
          actorAdminId: staffUser.id,
          activityType: "ASSIGNMENT",
          summary: `Reassigned to ${peer.fullName} (L${peer.staffLevel}) by ${staffUser.fullName}`,
        },
      });
      return NextResponse.json({ success: true });
    }

    if (d.action === "log_activity") {
      const summary = d.activitySummary?.trim();
      if (!summary) {
        return NextResponse.json({ error: "Activity summary is required." }, { status: 400 });
      }
      const outcomePrefix = d.callOutcome ? `[${d.callOutcome}] ` : "";
      await prisma.crmLeadActivity.create({
        data: {
          leadId: lead.id,
          actorAdminId: staffUser.id,
          activityType: d.activityType || "CALL",
          summary: `${outcomePrefix}${summary}`,
          details: d.activityDetails || null,
        },
      });
      if (d.nextFollowUpAt !== undefined) {
        await prisma.crmLead.update({
          where: { id: lead.id },
          data: { nextFollowUpAt: d.nextFollowUpAt ? new Date(d.nextFollowUpAt) : null },
        });
      }
      return NextResponse.json({ success: true });
    }

    // update_lead
    if (level === 1 && d.status === "CONVERTED") {
      return NextResponse.json(
        { error: "Level 1 callers cannot mark deals CONVERTED directly. Escalate to Level 2+." },
        { status: 403 }
      );
    }

    const updateData: Prisma.CrmLeadUpdateInput = {};
    if (d.status !== undefined) {
      updateData.status = d.status;
      if (d.status === "CONVERTED" && !lead.convertedAt) {
        updateData.convertedAt = new Date();
      }
    }
    if (d.leadTemperature !== undefined) updateData.leadTemperature = d.leadTemperature;
    if (d.notes !== undefined) updateData.notes = d.notes;
    if (d.lostReason !== undefined) updateData.lostReason = d.lostReason;
    if (d.nextFollowUpAt !== undefined) {
      updateData.nextFollowUpAt = d.nextFollowUpAt ? new Date(d.nextFollowUpAt) : null;
    }
    if (d.expectedCloseDate !== undefined) {
      updateData.expectedCloseDate = d.expectedCloseDate ? new Date(d.expectedCloseDate) : null;
    }

    await prisma.crmLead.update({ where: { id: lead.id }, data: updateData });
    await prisma.crmLeadActivity.create({
      data: {
        leadId: lead.id,
        actorAdminId: staffUser.id,
        activityType: d.status && d.status !== lead.status ? "STATUS_CHANGE" : "NOTE",
        summary: `Updated by L${level} (${staffUser.fullName})${
          d.status ? `: ${d.status}` : ""
        }${d.leadTemperature ? ` · ${d.leadTemperature}` : ""}`,
      },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: staffUser.id,
      actorEmail: staffUser.email,
      action: "STAFF_LEAD_UPDATED",
      entityType: "CrmLead",
      entityId: lead.id,
      details: { level, status: d.status, temp: d.leadTemperature },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/staff/workspace error:", err);
    return NextResponse.json({ error: "Failed to update staff lead" }, { status: 500 });
  }
}
