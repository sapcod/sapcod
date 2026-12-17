import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireClientPortalSession } from "@/lib/auth";
import { signFileToken } from "@/lib/crypto";
import { recordAuditLog } from "@/lib/audit";
import {
  computeSubscriptionPauseState,
  computeSubscriptionResumeState,
  parsePauseHistory,
} from "@/lib/subscription-utils";
import {
  addIgnoredAutoTipCode,
  computeTradeJournalStats,
  getClientPauseRules,
  resolveEffectivePauseRules,
  syncSubscribedTipsToJournal,
  validateClientPauseEligibility,
} from "@/lib/client-portal-service";
import { signClientProfileImageUrl } from "@/lib/client-profile-image";
import { buildActiveOnboardingLink } from "@/lib/portal-links";
import { recordPaymentTxLog, type CompanyBankWireDetails } from "@/lib/payment-links";
import {
  extractValidSupportAttachment,
  mapSupportMessageAttachments,
} from "@/lib/chat-attachments";

async function resolveSubscribedTipsForClient(params: {
  clientId: string;
  subscriptions: Array<{
    isDraft: boolean;
    packageId: string | null;
    packageName: string;
    selectedPackageIdsJson: string | null;
  }>;
}) {
  const subscribedPackageIds = new Set<string>();
  for (const s of params.subscriptions) {
    if (s.isDraft) continue;
    if (s.packageId) subscribedPackageIds.add(s.packageId);
    if (s.selectedPackageIdsJson) {
      try {
        const parsedIds = JSON.parse(s.selectedPackageIdsJson);
        if (Array.isArray(parsedIds)) {
          for (const id of parsedIds) {
            if (typeof id === "string") subscribedPackageIds.add(id);
          }
        }
      } catch {
        // ignore
      }
    }
  }

  const recentTipLogs = await prisma.tipDeliveryLog.findMany({
    where: { clientId: params.clientId },
    select: { tipId: true, channel: true, status: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 150,
  });
  const deliveredTipIds = new Set(recentTipLogs.map((l) => l.tipId));
  const deliveredByTip = new Map<string, string[]>();
  for (const l of recentTipLogs) {
    const prev = deliveredByTip.get(l.tipId) || [];
    if (!prev.includes(l.channel)) prev.push(l.channel);
    deliveredByTip.set(l.tipId, prev);
  }

  const allRecentTips = await prisma.marketTip.findMany({
    orderBy: { dispatchedAt: "desc" },
    take: 150,
    include: {
      followUps: { orderBy: { createdAt: "desc" } },
    },
  });

  const matchedTips = allRecentTips.filter((t) => {
    if (deliveredTipIds.has(t.id)) return true;
    if (subscribedPackageIds.size === 0) return false;
    if (t.packageId && subscribedPackageIds.has(t.packageId)) return true;
    if (t.targetPackageIdsJson) {
      try {
        const arr = JSON.parse(t.targetPackageIdsJson) as string[];
        if (Array.isArray(arr) && arr.some((id) => subscribedPackageIds.has(id))) return true;
      } catch {
        // ignore
      }
    }
    return t.packageName.toLowerCase().includes("all");
  });

  return { matchedTips, deliveredByTip };
}

function makeSignedDownload(
  storageKey: string | null | undefined,
  fileName: string,
  mimeType: string,
  inline = false
): string | null {
  if (!storageKey) return null;
  const tok = signFileToken({
    storageKey,
    fileName,
    mimeType,
    ttlSeconds: 3600,
  });
  return `/api/files/download?token=${encodeURIComponent(tok)}${inline ? "&inline=1" : ""}`;
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireClientPortalSession();

    const [
      client,
      globalPauseRules,
      pushRecipients,
      affiliateAssets,
      allPackages,
    ] = await Promise.all([
      prisma.client.findFirst({
        where: { id: session.clientId, deletedAt: null },
        include: {
          subscriptions: { orderBy: { createdAt: "desc" } },
          payments: { orderBy: { createdAt: "desc" } },
          paymentTxLogs: { orderBy: { createdAt: "desc" }, take: 150 },
          invoices: { orderBy: [{ paymentDate: "desc" }, { createdAt: "desc" }] },
          kycRecords: {
            orderBy: { createdAt: "desc" },
            take: 1,
            include: {
              providerLogs: {
                where: { action: { in: ["NEW_KYC_INITIATED", "DIGIO_KYC_SESSION_CREATED"] } },
                orderBy: { createdAt: "desc" },
                take: 3,
              },
            },
          },
          onboardingTokens: {
            where: { revokedAt: null, expiresAt: { gt: new Date() } },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
          panVerificationLogs: { orderBy: { createdAt: "desc" }, take: 1 },
          agreements: {
            orderBy: { createdAt: "desc" },
            take: 1,
            include: {
              versions: { orderBy: { versionNumber: "desc" }, take: 1 },
              signingRequests: { orderBy: { createdAt: "desc" }, take: 1 },
            },
          },
          tradeJournalEntries: { orderBy: { tradeDate: "desc" }, take: 200 },
          supportThreads: {
            orderBy: { lastMessageAt: "desc" },
            include: { messages: { orderBy: { createdAt: "asc" } } },
          },
          affiliatePartner: {
            include: {
              clicks: { orderBy: { createdAt: "desc" }, take: 100 },
              commissions: { orderBy: { createdAt: "desc" }, take: 50 },
            },
          },
        },
      }),
      getClientPauseRules(),
      prisma.pushNotificationRecipient.findMany({
        where: { recipientType: "CLIENT", clientId: session.clientId },
        include: { notification: true },
        orderBy: { deliveredAt: "desc" },
        take: 100,
      }),
      prisma.affiliateAsset.findMany({
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.package.findMany({
        where: { isActive: true },
        select: { id: true, name: true, segment: true },
      }),
    ]);

    if (!client) {
      return NextResponse.json({ error: "Client profile not found." }, { status: 404 });
    }

    const effectivePauseRules = resolveEffectivePauseRules(
      globalPauseRules,
      client.pauseLimitOverrideJson
    );

    const kyc = client.kycRecords[0] || null;
    const latestAgreement = client.agreements[0] || null;
    const latestVersion = latestAgreement?.versions[0] || null;
    const latestSign = latestAgreement?.signingRequests[0] || null;
    const activeOnboardingLink = buildActiveOnboardingLink(
      client.onboardingTokens[0],
      req
    );

    let kycAuthorizationUrl: string | null = null;
    if (kyc && !client.kycCompleted && kyc.providerLogs?.length) {
      for (const log of kyc.providerLogs) {
        if (!log.payloadMetaJson) continue;
        try {
          const meta = JSON.parse(log.payloadMetaJson) as { authorizationUrl?: string | null };
          if (meta.authorizationUrl) {
            kycAuthorizationUrl = meta.authorizationUrl;
            break;
          }
        } catch {
          // ignore
        }
      }
    }

    const { matchedTips, deliveredByTip } = await resolveSubscribedTipsForClient({
      clientId: client.id,
      subscriptions: client.subscriptions,
    });

    // Auto-sync subscribed Market Tips & their live outcomes into ClientTradeJournal
    const syncStats = await syncSubscribedTipsToJournal({
      clientId: client.id,
      tips: matchedTips,
    });
    const latestJournalEntries =
      syncStats.created > 0 || syncStats.updated > 0
        ? await prisma.clientTradeJournal.findMany({
            where: { clientId: client.id },
            orderBy: { tradeDate: "desc" },
            take: 200,
          })
        : client.tradeJournalEntries;

    const visibleTips = matchedTips.map((t) => ({
        id: t.id,
        tipCode: t.tipCode,
        packageName: t.packageName,
        marketCategory: t.marketCategory,
        tradeType: t.tradeType,
        action: t.action,
        exchange: t.exchange,
        symbol: t.symbol,
        entryPrice: t.entryPrice,
        entryRangeText: t.entryRangeText,
        stopLoss: t.stopLoss,
        target1: t.target1,
        target2: t.target2,
        quantityOrLot: t.quantityOrLot,
        rationale: t.rationale,
        chartImageUrl: t.chartImageUrl,
        outcomeStatus: t.outcomeStatus,
        exitPrice: t.exitPrice,
        profitLossAmount: t.profitLossAmount,
        performanceNotes: t.performanceNotes,
        dispatchedAt: t.dispatchedAt,
        closedAt: t.closedAt,
        deliveredChannels: deliveredByTip.get(t.id) || [],
        followUps: (t.followUps || []).map((f) => ({
          id: f.id,
          eventType: f.eventType,
          headline: f.headline,
          message: f.message,
          currentPrice: f.currentPrice,
          updatedStopLoss: f.updatedStopLoss,
          partialBookPct: f.partialBookPct,
          bookedQty: f.bookedQty,
          bookedPnlAmount: f.bookedPnlAmount,
          cumulativePnl: f.cumulativePnl,
          isClosingEvent: f.isClosingEvent,
          createdByName: f.createdByName,
          createdAt: f.createdAt,
        })),
      }));

    // Payments Summary
    const paidPayments = client.payments.filter((p) =>
      ["PAID", "PARTIAL"].includes(p.paymentStatus)
    );
    const totalPaid = paidPayments.reduce((acc, p) => acc + (p.amountPaid || 0), 0);
    const totalRefunded = client.payments.reduce((acc, p) => acc + (p.refundedAmount || 0), 0);

    const subscriptionsWithPauseMeta = client.subscriptions.map((s) => {
      const eligibility = validateClientPauseEligibility({
        subscription: {
          isDraft: s.isDraft,
          isPaused: s.isPaused,
          endDate: s.endDate,
          pausedCount: s.pausedCount || 0,
          totalPausedDays: s.totalPausedDays || 0,
          pauseHistoryJson: s.pauseHistoryJson,
        },
        rules: effectivePauseRules,
        reason: "Eligibility preview",
      });
      const nowUtc = Date.UTC(
        new Date().getUTCFullYear(),
        new Date().getUTCMonth(),
        new Date().getUTCDate()
      );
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
        ...s,
        amount: s.totalPayable || s.agreedFee || 0,
        startDate: s.commencementDate,
        daysRemaining,
        pauseHistory: parsePauseHistory(s.pauseHistoryJson),
        canSelfPause: eligibility.ok,
        pauseBlockReason: eligibility.ok ? null : eligibility.error,
        canSelfResume: s.isPaused && effectivePauseRules.allowClientSelfResume,
      };
    });

    const profileImageUrl = signClientProfileImageUrl(client.profileImageKey);

    const kycArtifactsRaw = kyc
      ? await prisma.auditLog.findMany({
          where: {
            clientId: client.id,
            action: { in: ["KRA_DOC_DOWNLOADED", "KYC_ARTIFACT_SAVED"] },
          },
          orderBy: { createdAt: "desc" },
          take: 10,
        })
      : [];

    const kycDocuments = kycArtifactsRaw
      .map((a) => {
        try {
          const d = JSON.parse(a.detailsJson || "{}") as {
            storageKey?: string;
            fileName?: string;
            mimeType?: string;
            label?: string;
          };
          if (!d.storageKey) return null;
          return {
            id: a.id,
            label: d.label || d.fileName || a.action,
            fileName: d.fileName || "kyc-doc.pdf",
            createdAt: a.createdAt,
            downloadUrl: makeSignedDownload(
              d.storageKey,
              d.fileName || "kyc-doc.pdf",
              d.mimeType || "application/pdf"
            ),
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    const aff = client.affiliatePartner;
    const affiliateSummary = aff
      ? {
          id: aff.id,
          affiliateCode: aff.affiliateCode,
          status: aff.status,
          commissionType: aff.commissionType,
          commissionRate: aff.commissionRate,
          approvedAt: aff.approvedAt,
          rejectionReason: aff.rejectionReason,
          totalClicks: aff.clicks.filter((c) => c.eventType === "CLICK").length,
          totalImpressions: aff.clicks.filter((c) => c.eventType === "IMPRESSION").length,
          completeRegistrations: aff.clicks.filter(
            (c) =>
              c.registrationStage === "COMPLETE_REGISTRATION" ||
              c.registrationStage === "CONVERTED_PAID"
          ).length,
          incompleteRegistrations: aff.clicks.filter(
            (c) => c.registrationStage === "INCOMPLETE_LEAD"
          ).length,
          totalCommissionEarned: aff.commissions.reduce(
            (acc, cm) => acc + (cm.status !== "CANCELLED" ? cm.commissionAmount : 0),
            0
          ),
          totalCommissionPaid: aff.commissions
            .filter((cm) => cm.status === "PAID")
            .reduce((acc, cm) => acc + cm.commissionAmount, 0),
          recentClicks: aff.clicks.slice(0, 20),
          commissions: aff.commissions,
        }
      : null;

    const mappedPayments = client.payments.map((p) => {
      let wireDetails: CompanyBankWireDetails | null = null;
      if (p.wireDetailsJson) {
        try {
          wireDetails = JSON.parse(p.wireDetailsJson) as CompanyBankWireDetails;
        } catch {
          wireDetails = null;
        }
      }
      return {
        id: p.id,
        orderId: p.gatewayOrderId || p.transactionReference || p.id,
        amountPaid: p.amountPaid,
        remainingAmount: p.remainingAmount,
        refundedAmount: p.refundedAmount,
        paymentMode: p.paymentMode || p.gatewayProvider || "Gateway",
        paymentStatus: p.paymentStatus,
        gatewayProvider: p.gatewayProvider || null,
        paymentLinkId: p.paymentLinkId || null,
        paymentLinkUrl: p.paymentLinkUrl || null,
        paymentLinkStatus: p.paymentLinkStatus || null,
        wireUtrNumber: p.wireUtrNumber || null,
        wireDetails,
        failureCode: p.failureCode || null,
        failureReason: p.failureReason || null,
        postSuccessFailed: p.postSuccessFailed,
        createdAt: p.createdAt,
        completedAt: p.paymentDate,
      };
    });

    const activePaymentLink =
      mappedPayments.find(
        (p) =>
          p.paymentStatus !== "PAID" ||
          p.postSuccessFailed ||
          Boolean(p.paymentLinkUrl)
      ) || null;

    return NextResponse.json({
      client: {
        id: client.id,
        registrationId: client.registrationId,
        fullName: client.fullName,
        mobile: client.mobile,
        email: client.email,
        address: client.address,
        clientCategory: client.clientCategory,
        status: client.status,
        panMasked: client.panMasked,
        panVerified: client.panVerified,
        panVerifiedAt: client.panVerifiedAt,
        kycCompleted: client.kycCompleted,
        kycCompletedAt: client.kycCompletedAt,
        agreementSigned: client.agreementSigned,
        agreementSignedAt: client.agreementSignedAt,
        activatedAt: client.activatedAt,
        profileImageUrl,
        createdAt: client.createdAt,
      },
      pauseRules: effectivePauseRules,
      subscriptions: subscriptionsWithPauseMeta,
      paymentsSummary: {
        totalPaid: Number(totalPaid.toFixed(2)),
        totalRefunded: Number(totalRefunded.toFixed(2)),
        netPaid: Number(Math.max(0, totalPaid - totalRefunded).toFixed(2)),
        paymentsCount: client.payments.length,
      },
      payments: mappedPayments,
      activePaymentLink,
      paymentTxLogs: client.paymentTxLogs,
      invoices: client.invoices
        .filter((inv) => inv.status === "VERIFIED" || inv.status === "SENT")
        .map((inv) => ({
          id: inv.id,
          invoiceNumber: inv.invoiceNumber,
          paymentDate: inv.paymentDate,
          totalAmount: inv.totalAmount,
          gstAmount: inv.gstAmount,
          baseAmount: inv.baseAmount,
          status: inv.status,
          downloadUrl: makeSignedDownload(
            inv.storageKey,
            `${inv.invoiceNumber}.pdf`,
            "application/pdf"
          ),
        })),
      kyc: kyc
        ? {
            panStatus: kyc.panVerificationStatus,
            kraProvider: kyc.kraProvider,
            kraStatus: kyc.kraStatus,
            kraReference: kyc.kraReference,
            newKycMethod: kyc.newKycMethod,
            newKycStatus: kyc.newKycStatus,
            authorizationUrl: kycAuthorizationUrl,
            completedAt: kyc.completedAt,
            documents: kycDocuments,
          }
        : null,
      activeOnboardingLink,
      agreement: latestAgreement
        ? {
            agreementCode: latestAgreement.agreementCode,
            status: latestAgreement.status,
            agreementDate: latestAgreement.agreementDate,
            currentVersion: latestAgreement.currentVersion,
            signedAt: latestSign?.completedAt || client.agreementSignedAt,
            digioDocumentId: latestSign?.digioDocumentId || null,
            signingUrl:
              !client.agreementSigned && latestAgreement.status === "SENT_FOR_SIGNING"
                ? latestSign?.signingUrl || null
                : null,
            auditTrailUrl: latestSign?.auditTrailUrl || null,
            downloadUrl: makeSignedDownload(
              latestVersion?.signedStorageKey || latestVersion?.unsignedStorageKey,
              `${latestAgreement.agreementCode}.pdf`,
              "application/pdf"
            ),
          }
        : null,
      tips: visibleTips,
      tradeJournal: latestJournalEntries,
      tradeJournalStats: computeTradeJournalStats(latestJournalEntries),
      affiliate: affiliateSummary,
      affiliateAssets: affiliateAssets.map((a) => ({
        id: a.id,
        title: a.title,
        assetType: a.assetType,
        bannerText: a.bannerHeadline,
        bannerCtaText: a.bannerCtaText,
        targetUrl: a.targetPath,
        bannerWidth: a.bannerWidth,
        bannerHeight: a.bannerHeight,
        dimensions: `${a.bannerWidth}x${a.bannerHeight}`,
        imageUrl: a.bannerImageUrl,
        utmCampaign: a.utmCampaign,
      })),
      supportThreads: client.supportThreads.map((th) => ({
        ...th,
        messages: mapSupportMessageAttachments(th.messages),
      })),
      unreadNotificationsCount: pushRecipients.filter((r) => !r.isRead).length,
      notifications: pushRecipients.map((r) => ({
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
      packages: allPackages,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/client/portal error:", err);
    return NextResponse.json({ error: "Failed to load client portal." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const session = await requireClientPortalSession();
    const client = await prisma.client.findFirst({
      where: { id: session.clientId, deletedAt: null },
    });
    if (!client) {
      return NextResponse.json({ error: "Client not found." }, { status: 404 });
    }

    const raw = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(raw.action || "");

    if (action === "update_profile") {
      const schema = z.object({
        address: z.string().trim().max(500).optional(),
        clientCategory: z.string().trim().max(60).optional(),
        fullName: z.string().trim().min(2).max(120).optional(),
      });
      const parsed = schema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid profile update." },
          { status: 400 }
        );
      }
      const allowNameChange = !client.panVerified && !client.agreementSigned;
      await prisma.client.update({
        where: { id: client.id },
        data: {
          ...(parsed.data.address !== undefined ? { address: parsed.data.address || null } : {}),
          ...(parsed.data.clientCategory ? { clientCategory: parsed.data.clientCategory } : {}),
          ...(parsed.data.fullName && allowNameChange
            ? { fullName: parsed.data.fullName }
            : {}),
        },
      });
      await recordAuditLog({
        actorType: "CLIENT",
        actorId: client.id,
        actorEmail: client.email,
        action: "CLIENT_PORTAL_PROFILE_UPDATED",
        entityType: "Client",
        entityId: client.id,
        clientId: client.id,
      });
      return NextResponse.json({ success: true });
    }

    if (action === "pause_plan") {
      const subscriptionId = String(raw.subscriptionId || "");
      const reason = String(raw.reason || "").trim();
      const sub = await prisma.subscription.findFirst({
        where: { id: subscriptionId, clientId: client.id },
      });
      if (!sub) {
        return NextResponse.json({ error: "Subscription plan not found." }, { status: 404 });
      }
      const globalRules = await getClientPauseRules();
      const rules = resolveEffectivePauseRules(globalRules, client.pauseLimitOverrideJson);
      const check = validateClientPauseEligibility({
        subscription: {
          isDraft: sub.isDraft,
          isPaused: sub.isPaused,
          endDate: sub.endDate,
          pausedCount: sub.pausedCount || 0,
          totalPausedDays: sub.totalPausedDays || 0,
          pauseHistoryJson: sub.pauseHistoryJson,
        },
        rules,
        reason,
      });
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }

      const pauseCalc = computeSubscriptionPauseState({
        subscription: sub,
        reason: reason || "Paused by Client via Portal",
        adminEmail: `CLIENT:${client.registrationId}`,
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
          pauseReason: reason || "Paused via Client Portal",
          pauseHistoryJson: pauseCalc.pauseHistoryJson,
        },
      });

      await recordAuditLog({
        actorType: "CLIENT",
        actorId: client.id,
        actorEmail: client.email,
        action: "CLIENT_SELF_PAUSED_PLAN",
        entityType: "Subscription",
        entityId: sub.id,
        clientId: client.id,
        details: {
          packageName: sub.packageName,
          remainingDays: pauseCalc.remainingDays,
          reason,
        },
      });

      return NextResponse.json({
        success: true,
        remainingDays: pauseCalc.remainingDays,
      });
    }

    if (action === "resume_plan") {
      const subscriptionId = String(raw.subscriptionId || "");
      const sub = await prisma.subscription.findFirst({
        where: { id: subscriptionId, clientId: client.id },
      });
      if (!sub) {
        return NextResponse.json({ error: "Subscription plan not found." }, { status: 404 });
      }
      const globalRules = await getClientPauseRules();
      const rules = resolveEffectivePauseRules(globalRules, client.pauseLimitOverrideJson);
      if (!rules.allowClientSelfResume) {
        return NextResponse.json(
          { error: "Self-resume is locked by Admin. Message Support Chat to resume your plan." },
          { status: 403 }
        );
      }

      const resumeCalc = computeSubscriptionResumeState({
        subscription: sub,
        reason: String(raw.reason || "Resumed by Client via Portal"),
        adminEmail: `CLIENT:${client.registrationId}`,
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
        actorType: "CLIENT",
        actorId: client.id,
        actorEmail: client.email,
        action: "CLIENT_SELF_RESUMED_PLAN",
        entityType: "Subscription",
        entityId: sub.id,
        clientId: client.id,
        details: {
          packageName: sub.packageName,
          newEndDate: resumeCalc.newEndDate.toISOString().slice(0, 10),
        },
      });

      return NextResponse.json({
        success: true,
        newEndDate: resumeCalc.newEndDate.toISOString().slice(0, 10),
      });
    }

    if (action === "add_trade_journal") {
      const schema = z.object({
        symbol: z.string().trim().min(1).max(60),
        segment: z.string().trim().min(1).max(60).default("Nifty Options"),
        side: z.enum(["BUY", "SELL"]).default("BUY"),
        entryPrice: z.coerce.number().positive(),
        exitPrice: z.coerce.number().positive().optional().nullable(),
        quantity: z.coerce.number().int().min(1).default(1),
        status: z.enum(["OPEN", "CLOSED"]).default("CLOSED"),
        strategyTag: z.string().trim().max(80).optional().or(z.literal("")),
        tipCode: z.string().trim().max(40).optional().or(z.literal("")),
        notes: z.string().trim().max(1000).optional().or(z.literal("")),
        tradeDate: z.string().optional(),
      });
      const parsed = schema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid trade entry." },
          { status: 400 }
        );
      }
      const d = parsed.data;
      const computedPnl =
        d.exitPrice && d.status === "CLOSED"
          ? Number(
              (
                (d.exitPrice - d.entryPrice) *
                d.quantity *
                (d.side === "BUY" ? 1 : -1)
              ).toFixed(2)
            )
          : 0;

      const created = await prisma.clientTradeJournal.create({
        data: {
          clientId: client.id,
          tradeDate: d.tradeDate ? new Date(`${d.tradeDate}T09:15:00.000+05:30`) : new Date(),
          symbol: d.symbol.toUpperCase(),
          segment: d.segment,
          side: d.side,
          entryPrice: d.entryPrice,
          exitPrice: d.exitPrice || null,
          quantity: d.quantity,
          pnl: computedPnl,
          status: d.exitPrice ? d.status : "OPEN",
          strategyTag: d.strategyTag || null,
          tipCode: d.tipCode || null,
          notes: d.notes || null,
        },
      });
      return NextResponse.json({ success: true, entry: created }, { status: 201 });
    }

    if (action === "close_trade_journal") {
      const id = String(raw.id || "");
      const exitPrice = Number(raw.exitPrice);
      const entry = await prisma.clientTradeJournal.findFirst({
        where: { id, clientId: client.id },
      });
      if (!entry || !Number.isFinite(exitPrice) || exitPrice <= 0) {
        return NextResponse.json({ error: "Valid exit price and trade ID required." }, { status: 400 });
      }
      const pnl = Number(
        (
          (exitPrice - entry.entryPrice) *
          entry.quantity *
          (entry.side === "BUY" ? 1 : -1)
        ).toFixed(2)
      );
      await prisma.clientTradeJournal.update({
        where: { id: entry.id },
        data: { exitPrice, pnl, status: "CLOSED" },
      });
      return NextResponse.json({ success: true, pnl });
    }

    if (action === "delete_trade_journal") {
      const targetId = String(raw.id || "");
      const existingEntry = await prisma.clientTradeJournal.findFirst({
        where: { id: targetId, clientId: client.id },
        select: { id: true, tipCode: true, strategyTag: true },
      });
      if (existingEntry) {
        await prisma.clientTradeJournal.delete({ where: { id: existingEntry.id } });
        if (existingEntry.tipCode && (existingEntry.strategyTag || "").startsWith("AUTO_TIP")) {
          await addIgnoredAutoTipCode(client.id, existingEntry.tipCode);
        }
      }
      return NextResponse.json({ success: true });
    }

    if (action === "sync_tips_to_journal") {
      const subs = await prisma.subscription.findMany({
        where: { clientId: client.id },
        select: {
          isDraft: true,
          packageId: true,
          packageName: true,
          selectedPackageIdsJson: true,
        },
      });
      const { matchedTips } = await resolveSubscribedTipsForClient({
        clientId: client.id,
        subscriptions: subs,
      });
      const stats = await syncSubscribedTipsToJournal({
        clientId: client.id,
        tips: matchedTips,
        forceIncludeIgnored: true,
      });
      return NextResponse.json({
        success: true,
        synced: stats,
        message: `Synced ${matchedTips.length} subscribed call(s) (${stats.created} added, ${stats.updated} updated) into Trade Journal.`,
      });
    }

    if (action === "apply_affiliate") {
      const existing = await prisma.affiliatePartner.findFirst({
        where: { OR: [{ clientId: client.id }, { email: client.email }] },
      });
      if (existing) {
        return NextResponse.json({
          success: true,
          affiliate: existing,
          message: `Affiliate application already exists (${existing.status}).`,
        });
      }
      const code = `AFF-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
      const created = await prisma.affiliatePartner.create({
        data: {
          affiliateCode: code,
          fullName: client.fullName,
          email: client.email,
          mobile: client.mobile,
          clientId: client.id,
          source: "CLIENT_PORTAL",
          promotionPlan:
            String(raw.promotionPlan || "").trim() ||
            "Existing Client Portal one-click affiliate application",
          payoutMethod: String(raw.payoutMethod || "UPI / Bank Transfer"),
          payoutDetails: String(raw.payoutDetails || ""),
          status: "PENDING",
          commissionType: "PERCENTAGE",
          commissionRate: 15,
        },
      });
      await recordAuditLog({
        actorType: "CLIENT",
        actorId: client.id,
        actorEmail: client.email,
        action: "AFFILIATE_APPLIED_FROM_CLIENT_PORTAL",
        entityType: "AffiliatePartner",
        entityId: created.id,
        clientId: client.id,
      });
      return NextResponse.json({
        success: true,
        affiliate: created,
        message: "Affiliate application submitted! Your referral link activates as soon as Admin approves.",
      });
    }

    if (action === "create_support_thread") {
      const subject = String(raw.subject || "").trim();
      const body = String(raw.body || "").trim();
      const category = String(raw.category || "GENERAL").toUpperCase();
      const attCheck = extractValidSupportAttachment(raw);
      if (!attCheck.ok) {
        return NextResponse.json({ error: attCheck.error }, { status: 400 });
      }
      const hasAttachment = Boolean(attCheck.attachment.attachmentStorageKey);
      if (subject.length < 3 || (body.length < 2 && !hasAttachment)) {
        return NextResponse.json(
          { error: "Please enter a subject and a message or attach a file (max 5 MB)." },
          { status: 400 }
        );
      }
      const thread = await prisma.clientSupportThread.create({
        data: {
          clientId: client.id,
          subject,
          category,
          status: "OPEN",
          lastMessageAt: new Date(),
          messages: {
            create: {
              senderType: "CLIENT",
              senderId: client.id,
              senderName: client.fullName,
              body,
              ...attCheck.attachment,
            },
          },
        },
      });
      const admins = await prisma.adminUser.findMany({
        where: { isActive: true, deletedAt: null, role: { in: ["SUPER_ADMIN", "ADMIN"] } },
        select: { id: true },
        take: 10,
      });
      if (admins.length > 0) {
        await prisma.staffNotification.createMany({
          data: admins.map((a) => ({
            recipientAdminId: a.id,
            title: `New Client Support Ticket: ${client.fullName}`,
            message: `[${category}] ${subject} — ${
              body.slice(0, 140) ||
              `Attachment: ${attCheck.attachment.attachmentFileName || "file"}`
            }`,
          })),
        });
      }
      return NextResponse.json({ success: true, threadId: thread.id }, { status: 201 });
    }

    if (action === "submit_wire_utr") {
      const paymentId = String(raw.paymentId || "").trim();
      const utrNumber = String(raw.utrNumber || "").trim();
      const notes = String(raw.notes || "").trim();
      if (utrNumber.length < 5) {
        return NextResponse.json(
          { error: "Enter a valid Bank UTR / Transaction Reference (minimum 5 characters)." },
          { status: 400 }
        );
      }
      const targetPayment = paymentId
        ? await prisma.payment.findFirst({ where: { id: paymentId, clientId: client.id } })
        : await prisma.payment.findFirst({
            where: { clientId: client.id },
            orderBy: { createdAt: "desc" },
          });
      if (!targetPayment) {
        return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
      }
      await prisma.payment.update({
        where: { id: targetPayment.id },
        data: {
          wireUtrNumber: utrNumber,
          transactionReference: utrNumber,
          paymentLinkStatus: "WIRE_SUBMITTED",
          paymentMode: "Bank Wire Transfer (NEFT/RTGS/IMPS)",
          notes: notes ? `Wire UTR ${utrNumber}: ${notes}` : `Client submitted Wire UTR: ${utrNumber}`,
        },
      });
      await recordPaymentTxLog({
        clientId: client.id,
        paymentId: targetPayment.id,
        eventType: "WIRE_UTR_SUBMITTED",
        gateway: "BANK_WIRE",
        status: "WIRE_SUBMITTED",
        amount: targetPayment.remainingAmount || 0,
        orderId: targetPayment.gatewayOrderId,
        gatewayRef: utrNumber,
        paymentUrl: targetPayment.paymentLinkUrl,
        actorType: "CLIENT",
        actorLabel: client.email,
        meta: { utrNumber, notes: notes || null },
      });
      const admins = await prisma.adminUser.findMany({
        where: { isActive: true, deletedAt: null, role: { in: ["SUPER_ADMIN", "ADMIN"] } },
        select: { id: true },
        take: 10,
      });
      if (admins.length > 0) {
        await prisma.staffNotification.createMany({
          data: admins.map((a) => ({
            recipientAdminId: a.id,
            title: `Wire Transfer UTR Submitted: ${client.fullName}`,
            message: `${client.registrationId} submitted Bank Wire UTR ${utrNumber}. Open Client Dossier to verify & issue GST invoice.`,
          })),
        });
      }
      return NextResponse.json({
        success: true,
        message: "Bank Wire UTR submitted! Admin Compliance will verify and confirm shortly.",
      });
    }

    if (action === "send_support_message") {
      const threadId = String(raw.threadId || "");
      const body = String(raw.body || "").trim();
      const attCheck = extractValidSupportAttachment(raw);
      if (!attCheck.ok) {
        return NextResponse.json({ error: attCheck.error }, { status: 400 });
      }
      const hasAttachment = Boolean(attCheck.attachment.attachmentStorageKey);
      if (!threadId || (!body && !hasAttachment)) {
        return NextResponse.json(
          { error: "Thread ID and message or attachment (max 5 MB) required." },
          { status: 400 }
        );
      }
      const thread = await prisma.clientSupportThread.findFirst({
        where: { id: threadId, clientId: client.id },
      });
      if (!thread) {
        return NextResponse.json({ error: "Support thread not found." }, { status: 404 });
      }
      await prisma.clientSupportMessage.create({
        data: {
          threadId: thread.id,
          senderType: "CLIENT",
          senderId: client.id,
          senderName: client.fullName,
          body,
          ...attCheck.attachment,
        },
      });
      await prisma.clientSupportThread.update({
        where: { id: thread.id },
        data: {
          lastMessageAt: new Date(),
          status: thread.status === "RESOLVED" || thread.status === "IN_PROGRESS" ? "OPEN" : thread.status,
        },
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unsupported portal action." }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/client/portal error:", err);
    return NextResponse.json({ error: "Client portal action failed." }, { status: 500 });
  }
}
