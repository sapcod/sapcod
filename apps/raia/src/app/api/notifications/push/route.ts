import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  AuthError,
  assertSameOrigin,
  getAdminSession,
  getClientPortalSession,
  requireAdmin,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const pushCreateSchema = z.object({
  title: z.string().trim().min(2, "Notification title is required").max(160),
  message: z.string().trim().min(2, "Notification message is required").max(2000),
  audienceType: z.enum([
    "ALL_CLIENTS",
    "SPECIFIC_CLIENTS",
    "PLAN_SUBSCRIBERS",
    "ALL_STAFF",
    "SPECIFIC_STAFF",
  ]),
  category: z.string().trim().max(40).default("ANNOUNCEMENT"),
  priority: z.enum(["NORMAL", "HIGH", "URGENT"]).default("NORMAL"),
  ctaLabel: z.string().trim().max(80).optional().or(z.literal("")),
  ctaUrl: z.string().trim().max(300).optional().or(z.literal("")),
  packageId: z.string().optional().nullable(),
  clientIds: z.array(z.string()).optional(),
  staffIds: z.array(z.string()).optional(),
});

export async function GET(req: NextRequest) {
  const scope = req.nextUrl.searchParams.get("scope") || "";

  if (scope === "staff") {
    const adminSession = await getAdminSession();
    if (!adminSession) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const items = await prisma.pushNotificationRecipient.findMany({
      where: { recipientType: "STAFF", staffId: adminSession.adminId },
      include: { notification: true },
      orderBy: { deliveredAt: "desc" },
      take: 60,
    });
    return NextResponse.json({
      unreadCount: items.filter((r) => !r.isRead).length,
      notifications: items.map((r) => ({
        recipientId: r.id,
        id: r.notification.id,
        title: r.notification.title,
        message: r.notification.message,
        category: r.notification.category,
        priority: r.notification.priority,
        ctaLabel: r.notification.ctaLabel,
        ctaUrl: r.notification.ctaUrl,
        isRead: r.isRead,
        readAt: r.readAt,
        deliveredAt: r.deliveredAt,
      })),
    });
  }

  if (scope === "client") {
    const clientSession = await getClientPortalSession();
    if (!clientSession) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const items = await prisma.pushNotificationRecipient.findMany({
      where: { recipientType: "CLIENT", clientId: clientSession.clientId },
      include: { notification: true },
      orderBy: { deliveredAt: "desc" },
      take: 100,
    });
    return NextResponse.json({
      unreadCount: items.filter((r) => !r.isRead).length,
      notifications: items.map((r) => ({
        recipientId: r.id,
        id: r.notification.id,
        title: r.notification.title,
        message: r.notification.message,
        category: r.notification.category,
        priority: r.notification.priority,
        ctaLabel: r.notification.ctaLabel,
        ctaUrl: r.notification.ctaUrl,
        isRead: r.isRead,
        readAt: r.readAt,
        deliveredAt: r.deliveredAt,
      })),
    });
  }

  try {
    await requireAdmin();
    const [broadcasts, clients, packages, staff, recipientStats] = await Promise.all([
      prisma.pushNotification.findMany({
        orderBy: { createdAt: "desc" },
        take: 60,
        include: {
          _count: { select: { recipients: true } },
        },
      }),
      prisma.client.findMany({
        where: { deletedAt: null },
        select: { id: true, registrationId: true, fullName: true, email: true, status: true },
        orderBy: { createdAt: "desc" },
        take: 300,
      }),
      prisma.package.findMany({
        where: { isActive: true },
        select: { id: true, name: true, segment: true },
        orderBy: { name: "asc" },
      }),
      prisma.adminUser.findMany({
        where: { deletedAt: null, isActive: true },
        select: { id: true, fullName: true, email: true, role: true, staffLevel: true },
        orderBy: { fullName: "asc" },
      }),
      prisma.pushNotificationRecipient.groupBy({
        by: ["notificationId", "isRead"],
        _count: { _all: true },
      }),
    ]);

    const pkgById = new Map(packages.map((p) => [p.id, p]));
    const readCounts = new Map<string, number>();
    for (const row of recipientStats) {
      if (row.isRead) {
        readCounts.set(row.notificationId, row._count._all);
      }
    }

    return NextResponse.json({
      broadcasts: broadcasts.map((b) => ({
        ...b,
        audienceType: b.targetAudience,
        totalSent: b.totalRecipients,
        package: b.targetPlanId ? pkgById.get(b.targetPlanId) || null : null,
        readCount: readCounts.get(b.id) || 0,
      })),
      clients,
      packages,
      staff,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load push notifications console." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin();
    const raw = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const parsed = pushCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid notification payload." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const recipientRows: Array<{
      recipientType: "CLIENT" | "STAFF";
      clientId?: string;
      staffId?: string;
    }> = [];

    if (d.audienceType === "ALL_CLIENTS") {
      const clients = await prisma.client.findMany({
        where: { deletedAt: null },
        select: { id: true },
      });
      for (const c of clients) {
        recipientRows.push({ recipientType: "CLIENT", clientId: c.id });
      }
    } else if (d.audienceType === "SPECIFIC_CLIENTS") {
      const ids = Array.from(new Set((d.clientIds || []).filter(Boolean)));
      if (ids.length === 0) {
        return NextResponse.json(
          { error: "Select at least one client recipient." },
          { status: 400 }
        );
      }
      const clients = await prisma.client.findMany({
        where: { id: { in: ids }, deletedAt: null },
        select: { id: true },
      });
      for (const c of clients) {
        recipientRows.push({ recipientType: "CLIENT", clientId: c.id });
      }
    } else if (d.audienceType === "PLAN_SUBSCRIBERS") {
      if (!d.packageId) {
        return NextResponse.json({ error: "Select a subscription package." }, { status: 400 });
      }
      const subs = await prisma.subscription.findMany({
        where: {
          isDraft: false,
          OR: [
            { packageId: d.packageId },
            { selectedPackageIdsJson: { contains: d.packageId } },
          ],
          client: { deletedAt: null },
        },
        select: { clientId: true },
      });
      const uniqueClientIds = Array.from(new Set(subs.map((s) => s.clientId)));
      for (const cid of uniqueClientIds) {
        recipientRows.push({ recipientType: "CLIENT", clientId: cid });
      }
    } else if (d.audienceType === "ALL_STAFF") {
      const staff = await prisma.adminUser.findMany({
        where: { deletedAt: null, isActive: true },
        select: { id: true },
      });
      for (const s of staff) {
        recipientRows.push({ recipientType: "STAFF", staffId: s.id });
      }
    } else if (d.audienceType === "SPECIFIC_STAFF") {
      const ids = Array.from(new Set((d.staffIds || []).filter(Boolean)));
      if (ids.length === 0) {
        return NextResponse.json({ error: "Select at least one staff recipient." }, { status: 400 });
      }
      const staff = await prisma.adminUser.findMany({
        where: { id: { in: ids }, deletedAt: null, isActive: true },
        select: { id: true },
      });
      for (const s of staff) {
        recipientRows.push({ recipientType: "STAFF", staffId: s.id });
      }
    }

    if (recipientRows.length === 0) {
      return NextResponse.json(
        { error: "No eligible recipients matched your selection." },
        { status: 400 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const notif = await tx.pushNotification.create({
        data: {
          title: d.title,
          message: d.message,
          targetAudience: d.audienceType,
          targetPlanId: d.audienceType === "PLAN_SUBSCRIBERS" ? d.packageId || null : null,
          category: d.category,
          priority: d.priority,
          ctaLabel: d.ctaLabel || null,
          ctaUrl: d.ctaUrl || null,
          sentByAdminId: admin.adminId,
          totalRecipients: recipientRows.length,
        },
      });

      await tx.pushNotificationRecipient.createMany({
        data: recipientRows.map((r) => ({
          notificationId: notif.id,
          recipientType: r.recipientType,
          clientId: r.clientId || null,
          staffId: r.staffId || null,
        })),
      });

      return notif;
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "PUSH_NOTIFICATION_BROADCAST",
      entityType: "PushNotification",
      entityId: created.id,
      details: { targetAudience: d.audienceType, totalRecipients: recipientRows.length },
    });

    return NextResponse.json(
      {
        success: true,
        notification: created,
        totalSent: recipientRows.length,
        message: `Real-time push notification delivered to ${recipientRows.length} recipient(s).`,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/notifications/push error:", err);
    return NextResponse.json({ error: "Failed to dispatch push notification." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const raw = (await req.json().catch(() => ({}))) as {
    action?: string;
    recipientId?: string;
  };
  const action = raw.action || "mark_read";

  const clientSession = await getClientPortalSession();
  const adminSession = await getAdminSession();

  if (!clientSession && !adminSession) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (clientSession) {
    if (action === "mark_all_read") {
      await prisma.pushNotificationRecipient.updateMany({
        where: { recipientType: "CLIENT", clientId: clientSession.clientId, isRead: false },
        data: { isRead: true, readAt: new Date() },
      });
      return NextResponse.json({ success: true });
    }
    if (raw.recipientId) {
      await prisma.pushNotificationRecipient.updateMany({
        where: {
          id: raw.recipientId,
          recipientType: "CLIENT",
          clientId: clientSession.clientId,
        },
        data: { isRead: true, readAt: new Date() },
      });
      return NextResponse.json({ success: true });
    }
  }

  if (adminSession) {
    if (action === "mark_all_read") {
      await prisma.pushNotificationRecipient.updateMany({
        where: { recipientType: "STAFF", staffId: adminSession.adminId, isRead: false },
        data: { isRead: true, readAt: new Date() },
      });
      return NextResponse.json({ success: true });
    }
    if (raw.recipientId) {
      await prisma.pushNotificationRecipient.updateMany({
        where: {
          id: raw.recipientId,
          recipientType: "STAFF",
          staffId: adminSession.adminId,
        },
        data: { isRead: true, readAt: new Date() },
      });
      return NextResponse.json({ success: true });
    }
  }

  return NextResponse.json({ error: "Missing recipientId" }, { status: 400 });
}
