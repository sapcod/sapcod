import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  computeTradeJournalStats,
  getClientPauseRules,
  saveClientPauseRules,
} from "@/lib/client-portal-service";
import {
  computeSubscriptionPauseState,
  computeSubscriptionResumeState,
  parsePauseHistory,
} from "@/lib/subscription-utils";
import { signClientProfileImageUrl } from "@/lib/client-profile-image";
import {
  extractValidSupportAttachment,
  mapSupportMessageAttachments,
} from "@/lib/chat-attachments";

const rulesSchema = z.object({
  allowClientSelfPause: z.boolean(),
  allowClientSelfResume: z.boolean(),
  maxPausesPerSubscription: z.coerce.number().int().min(0).max(20),
  maxTotalPausedDays: z.coerce.number().int().min(0).max(365),
  minRemainingDaysRequired: z.coerce.number().int().min(1).max(60),
  cooldownDaysBetweenPauses: z.coerce.number().int().min(0).max(90),
  requireReason: z.boolean(),
});

async function sendRealtimeClientPush(params: {
  clientId: string;
  title: string;
  message: string;
  category: string;
  ctaLabel: string;
  ctaUrl: string;
  adminId: string;
}) {
  try {
    await prisma.pushNotification.create({
      data: {
        title: params.title,
        message: params.message,
        category: params.category,
        targetAudience: "SPECIFIC_CLIENTS",
        ctaLabel: params.ctaLabel,
        ctaUrl: params.ctaUrl,
        priority: "HIGH",
        totalRecipients: 1,
        sentByAdminId: params.adminId,
        recipients: {
          create: {
            recipientType: "CLIENT",
            clientId: params.clientId,
          },
        },
      },
    });
  } catch (err) {
    console.warn("sendRealtimeClientPush non-fatal warning:", err);
  }
}

export async function GET() {
  try {
    await requireAdmin("ADMIN");
    const nowUtc = Date.UTC(
      new Date().getUTCFullYear(),
      new Date().getUTCMonth(),
      new Date().getUTCDate()
    );

    const [pauseRules, threads, journalEntries, rawSubs, pauseAuditLogs, activeClients] =
      await Promise.all([
        getClientPauseRules(),
        prisma.clientSupportThread.findMany({
          orderBy: [{ status: "asc" }, { lastMessageAt: "desc" }],
          take: 150,
          include: {
            client: {
              select: {
                id: true,
                registrationId: true,
                fullName: true,
                mobile: true,
                email: true,
                status: true,
                profileImageKey: true,
                panVerified: true,
                kycCompleted: true,
                agreementSigned: true,
                subscriptions: {
                  where: { isDraft: false },
                  orderBy: { createdAt: "desc" },
                  take: 1,
                  select: {
                    id: true,
                    packageName: true,
                    isPaused: true,
                    endDate: true,
                  },
                },
              },
            },
            messages: { orderBy: { createdAt: "asc" } },
          },
        }),
        prisma.clientTradeJournal.findMany({
          orderBy: [{ tradeDate: "desc" }, { createdAt: "desc" }],
          take: 250,
          include: {
            client: {
              select: {
                id: true,
                fullName: true,
                registrationId: true,
                mobile: true,
                profileImageKey: true,
              },
            },
          },
        }),
        prisma.subscription.findMany({
          where: { isDraft: false },
          orderBy: [{ isPaused: "desc" }, { endDate: "asc" }],
          take: 150,
          include: {
            client: {
              select: {
                id: true,
                registrationId: true,
                fullName: true,
                mobile: true,
                email: true,
                status: true,
                profileImageKey: true,
                pauseLimitOverrideJson: true,
              },
            },
          },
        }),
        prisma.auditLog.findMany({
          where: {
            action: {
              in: [
                "CLIENT_SELF_PAUSED_PLAN",
                "CLIENT_SELF_RESUMED_PLAN",
                "ADMIN_PAUSED_PLAN",
                "ADMIN_RESUMED_PLAN",
                "CLIENT_PAUSE_RULES_UPDATED",
                "CLIENT_PAUSE_OVERRIDE_UPDATED",
              ],
            },
          },
          orderBy: { createdAt: "desc" },
          take: 40,
        }),
        prisma.client.findMany({
          where: { deletedAt: null },
          orderBy: { createdAt: "desc" },
          take: 200,
          select: {
            id: true,
            registrationId: true,
            fullName: true,
            mobile: true,
            email: true,
            status: true,
            profileImageKey: true,
          },
        }),
      ]);

    const subscriptions = rawSubs.map((s) => {
      let daysRemaining: number | null = s.pausedRemainingDays ?? null;
      if (!s.isPaused && s.endDate) {
        const endUtc = Date.UTC(
          s.endDate.getUTCFullYear(),
          s.endDate.getUTCMonth(),
          s.endDate.getUTCDate()
        );
        daysRemaining = Math.floor((endUtc - nowUtc) / (24 * 60 * 60 * 1000)) + 1;
      }
      return {
        id: s.id,
        clientId: s.clientId,
        packageName: s.packageName,
        segment: s.segment,
        durationLabel: s.durationLabel,
        commencementDate: s.commencementDate,
        endDate: s.endDate,
        isPaused: s.isPaused,
        pausedAt: s.pausedAt,
        pausedRemainingDays: s.pausedRemainingDays,
        pausedCount: s.pausedCount || 0,
        totalPausedDays: s.totalPausedDays || 0,
        pauseReason: s.pauseReason,
        pauseHistory: parsePauseHistory(s.pauseHistoryJson),
        daysRemaining,
        client: {
          ...s.client,
          profileImageUrl: signClientProfileImageUrl(s.client.profileImageKey),
        },
      };
    });

    const mappedThreads = threads.map((th) => ({
      ...th,
      messages: mapSupportMessageAttachments(th.messages),
      client: {
        ...th.client,
        profileImageUrl: signClientProfileImageUrl(th.client.profileImageKey),
      },
    }));

    const mappedJournals = journalEntries.map((j) => ({
      ...j,
      client: {
        ...j.client,
        profileImageUrl: signClientProfileImageUrl(j.client.profileImageKey),
      },
    }));

    const mappedActiveClients = activeClients.map((c) => ({
      ...c,
      profileImageUrl: signClientProfileImageUrl(c.profileImageKey),
    }));

    const journalStats = computeTradeJournalStats(journalEntries);
    const uniqueTraders = new Set(journalEntries.map((j) => j.clientId)).size;

    return NextResponse.json({
      pauseRules,
      supportThreads: mappedThreads,
      subscriptions,
      pauseAuditLogs,
      recentClientTrades: mappedJournals,
      journalStats: { ...journalStats, uniqueTraders },
      activeClients: mappedActiveClients,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/client-portal error:", err);
    return NextResponse.json({ error: "Failed to load Client Portal management." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const admin = await requireAdmin("ADMIN");
    const raw = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(raw.action || "");

    if (action === "save_pause_rules") {
      const parsed = rulesSchema.safeParse(raw.rules || raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid pause rules." },
          { status: 400 }
        );
      }
      const saved = await saveClientPauseRules({
        rules: parsed.data,
        adminId: admin.adminId,
        adminEmail: admin.email,
      });
      return NextResponse.json({ success: true, pauseRules: saved });
    }

    if (action === "save_client_pause_override") {
      const clientId = String(raw.clientId || "");
      const resetToDefault = Boolean(raw.resetToDefault);
      if (!clientId) {
        return NextResponse.json({ error: "Client ID is required." }, { status: 400 });
      }
      let overrideJson: string | null = null;
      if (!resetToDefault) {
        const parsed = rulesSchema.partial().safeParse(raw.override || {});
        if (!parsed.success) {
          return NextResponse.json({ error: "Invalid override parameters." }, { status: 400 });
        }
        overrideJson = JSON.stringify(parsed.data);
      }
      await prisma.client.update({
        where: { id: clientId },
        data: { pauseLimitOverrideJson: overrideJson },
      });
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "CLIENT_PAUSE_OVERRIDE_UPDATED",
        entityType: "Client",
        entityId: clientId,
        clientId,
        details: { resetToDefault, overrideJson },
      });
      return NextResponse.json({
        success: true,
        message: resetToDefault
          ? "Client override cleared — now uses global pause rules."
          : "Custom pause override saved for client.",
      });
    }

    if (action === "admin_pause_subscription") {
      const subscriptionId = String(raw.subscriptionId || "");
      const reason = String(raw.reason || "").trim() || "Paused by Admin Operations";
      const sub = await prisma.subscription.findUnique({
        where: { id: subscriptionId },
        include: { client: { select: { id: true, registrationId: true, fullName: true } } },
      });
      if (!sub) {
        return NextResponse.json({ error: "Subscription not found." }, { status: 404 });
      }
      const pauseCalc = computeSubscriptionPauseState({
        subscription: sub,
        reason,
        adminEmail: admin.email,
      });
      if (!pauseCalc.ok) {
        return NextResponse.json({ error: pauseCalc.error }, { status: 400 });
      }
      await prisma.subscription.update({
        where: { id: sub.id },
        data: {
          isPaused: true,
          pausedAt: new Date(),
          pausedRemainingDays: pauseCalc.remainingDays,
          pausedCount: { increment: 1 },
          pauseReason: reason,
          pauseHistoryJson: pauseCalc.pauseHistoryJson,
        },
      });
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "ADMIN_PAUSED_PLAN",
        entityType: "Subscription",
        entityId: sub.id,
        clientId: sub.clientId,
        details: { packageName: sub.packageName, remainingDays: pauseCalc.remainingDays, reason },
      });
      await sendRealtimeClientPush({
        clientId: sub.clientId,
        title: `Plan Paused (${sub.packageName})`,
        message: `Admin paused your ${sub.packageName} plan with ${pauseCalc.remainingDays} day(s) preserved. Reason: ${reason}`,
        category: "COMPLIANCE",
        ctaLabel: "View My Plans",
        ctaUrl: "/client?tab=plans",
        adminId: admin.adminId,
      });
      return NextResponse.json({
        success: true,
        message: `Paused ${sub.client.fullName}'s ${sub.packageName} plan (${pauseCalc.remainingDays} days preserved).`,
      });
    }

    if (action === "admin_resume_subscription") {
      const subscriptionId = String(raw.subscriptionId || "");
      const reason = String(raw.reason || "").trim() || "Resumed by Admin Operations";
      const sub = await prisma.subscription.findUnique({
        where: { id: subscriptionId },
        include: { client: { select: { id: true, registrationId: true, fullName: true } } },
      });
      if (!sub) {
        return NextResponse.json({ error: "Subscription not found." }, { status: 404 });
      }
      const resumeCalc = computeSubscriptionResumeState({
        subscription: sub,
        reason,
        adminEmail: admin.email,
      });
      if (!resumeCalc.ok) {
        return NextResponse.json({ error: resumeCalc.error }, { status: 400 });
      }
      await prisma.subscription.update({
        where: { id: sub.id },
        data: {
          isPaused: false,
          pausedAt: null,
          pausedRemainingDays: null,
          pauseReason: null,
          totalPausedDays: resumeCalc.totalPausedDays,
          endDate: resumeCalc.newEndDate,
          pauseHistoryJson: resumeCalc.pauseHistoryJson,
        },
      });
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "ADMIN_RESUMED_PLAN",
        entityType: "Subscription",
        entityId: sub.id,
        clientId: sub.clientId,
        details: {
          packageName: sub.packageName,
          newEndDate: resumeCalc.newEndDate.toISOString().slice(0, 10),
          reason,
        },
      });
      await sendRealtimeClientPush({
        clientId: sub.clientId,
        title: `Plan Resumed (${sub.packageName})`,
        message: `Your ${sub.packageName} subscription is active again! New expiry date extended to ${resumeCalc.newEndDate.toISOString().slice(0, 10)}.`,
        category: "ANNOUNCEMENT",
        ctaLabel: "Open Client Portal",
        ctaUrl: "/client?tab=plans",
        adminId: admin.adminId,
      });
      return NextResponse.json({
        success: true,
        message: `Resumed ${sub.client.fullName}'s plan (new end date: ${resumeCalc.newEndDate.toISOString().slice(0, 10)}).`,
      });
    }

    if (action === "create_admin_support_thread") {
      const clientId = String(raw.clientId || "");
      const subject = String(raw.subject || "").trim();
      const body = String(raw.body || "").trim();
      const category = String(raw.category || "GENERAL").toUpperCase();
      const attCheck = extractValidSupportAttachment(raw);
      if (!attCheck.ok) {
        return NextResponse.json({ error: attCheck.error }, { status: 400 });
      }
      const hasAttachment = Boolean(attCheck.attachment.attachmentStorageKey);
      if (!clientId || subject.length < 3 || (body.length < 2 && !hasAttachment)) {
        return NextResponse.json(
          { error: "Select client, enter subject, and provide a message or attachment (max 5 MB)." },
          { status: 400 }
        );
      }
      const created = await prisma.clientSupportThread.create({
        data: {
          clientId,
          subject,
          category,
          status: "IN_PROGRESS",
          assignedAdminId: admin.adminId,
          lastMessageAt: new Date(),
          messages: {
            create: {
              senderType: "ADMIN",
              senderId: admin.adminId,
              senderName: `${admin.fullName} (Admin Support)`,
              body,
              ...attCheck.attachment,
            },
          },
        },
      });
      await sendRealtimeClientPush({
        clientId,
        title: `New Support Message: ${subject}`,
        message:
          body.slice(0, 220) ||
          `Sent an attachment: ${attCheck.attachment.attachmentFileName || "file"}`,
        category: "ANNOUNCEMENT",
        ctaLabel: "Reply in Support Chat",
        ctaUrl: "/client?tab=support",
        adminId: admin.adminId,
      });
      return NextResponse.json({ success: true, threadId: created.id });
    }

    if (action === "reply_support_thread") {
      const threadId = String(raw.threadId || "");
      const body = String(raw.body || "").trim();
      const status = typeof raw.status === "string" ? raw.status : undefined;
      const attCheck = extractValidSupportAttachment(raw);
      if (!attCheck.ok) {
        return NextResponse.json({ error: attCheck.error }, { status: 400 });
      }
      const hasAttachment = Boolean(attCheck.attachment.attachmentStorageKey);
      if (!threadId || (!body && !status && !hasAttachment)) {
        return NextResponse.json(
          { error: "Thread ID and message, attachment, or status required." },
          { status: 400 }
        );
      }
      const thread = await prisma.clientSupportThread.findUnique({
        where: { id: threadId },
        select: { id: true, clientId: true, subject: true },
      });
      if (!thread) {
        return NextResponse.json({ error: "Support thread not found." }, { status: 404 });
      }
      if (body || hasAttachment) {
        await prisma.clientSupportMessage.create({
          data: {
            threadId,
            senderType: "ADMIN",
            senderId: admin.adminId,
            senderName: `${admin.fullName} (Admin Support)`,
            body,
            ...attCheck.attachment,
          },
        });
      }
      await prisma.clientSupportThread.update({
        where: { id: threadId },
        data: {
          lastMessageAt: new Date(),
          assignedAdminId: admin.adminId,
          ...(status ? { status } : { status: "IN_PROGRESS" }),
        },
      });
      await sendRealtimeClientPush({
        clientId: thread.clientId,
        title:
          status === "RESOLVED"
            ? `Ticket Resolved: ${thread.subject}`
            : `Support Reply: ${thread.subject}`,
        message:
          body.slice(0, 220) ||
          (attCheck.attachment.attachmentFileName
            ? `Attachment shared: ${attCheck.attachment.attachmentFileName}`
            : "Admin marked your support conversation as Resolved. Thank you for reaching out!"),
        category: "ANNOUNCEMENT",
        ctaLabel: "Open Support Chat",
        ctaUrl: "/client?tab=support",
        adminId: admin.adminId,
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/admin/client-portal error:", err);
    return NextResponse.json({ error: "Client Portal management update failed." }, { status: 500 });
  }
}
