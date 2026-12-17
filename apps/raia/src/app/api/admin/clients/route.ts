import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin, requireAdminRoleIn } from "@/lib/auth";
import { adminCreateClientSchema } from "@/lib/validation";
import { DEFAULT_DELIVERY_CHANNEL } from "@/lib/subscription-utils";
import { generateRegistrationId } from "@/lib/id-generator";
import { recordAuditLog } from "@/lib/audit";
import {
  resolveOrCreatePortalUser,
  syncCrmLeadFromTouchpoint,
} from "@/lib/crm-and-compliance";
import { computeDaysRemaining } from "@/lib/reminders";
import { notifyPaymentTransaction } from "@/lib/integrations/notifications";
import { signClientProfileImageUrl } from "@/lib/client-profile-image";
import { resolvePublicAppUrl } from "@/lib/app-url";
import {
  dispatchClientPaymentLink,
  getCompanyPaymentPolicy,
} from "@/lib/payment-links";
import { Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    await requireAdminRoleIn(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER"]);

    const sp = req.nextUrl.searchParams;
    const search = (sp.get("search") || "").trim();
    const status = sp.get("status") || "";
    const packageFilter = sp.get("package") || "";
    const paymentStatus = sp.get("paymentStatus") || "";
    const kycStatus = sp.get("kycStatus") || "";
    const agreementStatus = sp.get("agreementStatus") || "";
    const expiryWindow = sp.get("expiryWindow") || "";
    const dateFrom = sp.get("dateFrom") || "";
    const dateTo = sp.get("dateTo") || "";
    const page = Math.max(1, parseInt(sp.get("page") || "1", 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(sp.get("pageSize") || "20", 10)));

    const where: Prisma.ClientWhereInput = {
      deletedAt: null,
      AND: [
        {
          OR: [
            { status: { not: "NEW_REGISTRATION" } },
            { registrationSource: "ADMIN_PANEL" },
            { crmLeads: { none: {} } },
            { crmLeads: { some: { status: { in: ["QUALIFIED", "CONVERTED"] } } } },
          ],
        },
      ],
    };

    if (search) {
      where.OR = [
        { fullName: { contains: search } },
        { mobile: { contains: search } },
        { email: { contains: search } },
        { registrationId: { contains: search } },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    if (packageFilter) {
      where.subscriptions = {
        some: {
          OR: [
            { packageId: packageFilter },
            { packageName: { contains: packageFilter } },
            { segment: { contains: packageFilter } },
          ],
        },
      };
    }

    if (paymentStatus) {
      where.payments = { some: { paymentStatus } };
    }

    if (kycStatus) {
      if (kycStatus === "COMPLETED") {
        where.kycCompleted = true;
      } else if (kycStatus === "PENDING") {
        where.kycCompleted = false;
      } else {
        where.kycRecords = { some: { newKycStatus: kycStatus } };
      }
    }

    if (agreementStatus) {
      where.agreements = { some: { status: agreementStatus } };
    }

    const now = new Date();
    const DAY_MS = 24 * 60 * 60 * 1000;
    const utcStartMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

    if (expiryWindow) {
      const d = (offset: number) => new Date(utcStartMs + offset * DAY_MS);
      const expirySubFilter: Record<string, Prisma.SubscriptionWhereInput> = {
        PAUSED: { isDraft: false, isPaused: true },
        EXPIRED: { isDraft: false, isPaused: false, endDate: { lt: d(0) } },
        DUE_5D: { isDraft: false, isPaused: false, endDate: { gte: d(0), lt: d(6) } },
        NEXT_15D: { isDraft: false, isPaused: false, endDate: { gte: d(6), lt: d(16) } },
        NEXT_30D: { isDraft: false, isPaused: false, endDate: { gte: d(16), lt: d(31) } },
        HEALTHY: { isDraft: false, isPaused: false, endDate: { gte: d(31) } },
        REMINDER_SENT: { isDraft: false, expiryReminderCount: { gt: 0 } },
        REMINDER_DUE: {
          isDraft: false,
          isPaused: false,
          endDate: { gte: d(0), lt: d(6) },
          expiryReminderSentAt: null,
        },
      };
      if (expirySubFilter[expiryWindow]) {
        where.subscriptions = { some: expirySubFilter[expiryWindow] };
      }
    }

    const [total, clients, allClientPlans] = await Promise.all([
      prisma.client.count({ where }),
      prisma.client.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          registrationId: true,
          fullName: true,
          mobile: true,
          email: true,
          address: true,
          clientCategory: true,
          registrationSource: true,
          profileImageKey: true,
          status: true,
          isDraft: true,
          panMasked: true, // Never expose encrypted/plaintext PAN in lists
          panVerified: true,
          kycCompleted: true,
          agreementSigned: true,
          activatedAt: true,
          blockedReason: true,
          rejectedReason: true,
          createdAt: true,
          updatedAt: true,
          subscriptions: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
          payments: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
          kycRecords: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              kraStatus: true,
              isExistingKycAcceptable: true,
              newKycStatus: true,
            },
          },
          agreements: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              id: true,
              agreementCode: true,
              status: true,
              currentVersion: true,
            },
          },
          onboardingTokens: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              id: true,
              expiresAt: true,
              revokedAt: true,
              resendCount: true,
            },
          },
        },
      }),
      prisma.client.findMany({
        where: { deletedAt: null },
        select: {
          status: true,
          isDraft: true,
          subscriptions: {
            where: { isDraft: false },
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              segment: true,
              endDate: true,
              totalPayable: true,
              expiryReminderSentAt: true,
              expiryReminderCount: true,
            },
          },
          payments: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              paymentStatus: true,
              amountPaid: true,
            },
          },
        },
      }),
    ]);

    const buckets = [
      { key: "EXPIRED", label: "Expired", count: 0, amount: 0, color: "#E11D48" },
      { key: "DUE_5D", label: "0-5d Due", count: 0, amount: 0, color: "#E11D48" },
      { key: "NEXT_15D", label: "6-15 Days", count: 0, amount: 0, color: "#0B5D6B" },
      { key: "NEXT_30D", label: "16-30 Days", count: 0, amount: 0, color: "#0B5D6B" },
      { key: "HEALTHY", label: "30+ Days Safe", count: 0, amount: 0, color: "#059669" },
    ];
    let totalWithPlans = 0;
    let totalRenewalValue = 0;
    let remindersSentTotal = 0;
    let remindersSentDueWindow = 0;
    let remindersPendingDueWindow = 0;

    let activeCount = 0;
    let pendingPaymentCount = 0;
    let onboardingKycCount = 0;
    let signedCount = 0;
    let rejectedCount = 0;
    let totalPaidRevenue = 0;
    const segmentMap = new Map<string, { segment: string; count: number; revenue: number }>();

    for (const row of allClientPlans) {
      const st = row.status;
      const latestPay = row.payments[0];
      if (st === "ACTIVE") activeCount += 1;
      else if (st === "AGREEMENT_SIGNED") signedCount += 1;
      else if (st === "REJECTED") rejectedCount += 1;
      else onboardingKycCount += 1;

      if (latestPay?.paymentStatus === "PENDING") {
        pendingPaymentCount += 1;
      } else if (latestPay?.paymentStatus === "PAID") {
        totalPaidRevenue += Math.round(Number(latestPay.amountPaid || 0));
      }

      const sub = row.subscriptions[0];
      if (!sub) continue;
      totalWithPlans += 1;
      const amt = Math.round(Number(sub.totalPayable || 0));
      totalRenewalValue += amt;
      if (sub.expiryReminderCount > 0) {
        remindersSentTotal += 1;
      }

      const segName = (sub.segment || "General Advisory").trim();
      const prevSeg = segmentMap.get(segName) || { segment: segName, count: 0, revenue: 0 };
      prevSeg.count += 1;
      prevSeg.revenue += amt;
      segmentMap.set(segName, prevSeg);

      if (!sub.endDate) continue;
      const days = computeDaysRemaining(sub.endDate, now);
      let idx = 4;
      if (days < 0) {
        idx = 0;
      } else if (days <= 5) {
        idx = 1;
        if (sub.expiryReminderSentAt) {
          remindersSentDueWindow += 1;
        } else {
          remindersPendingDueWindow += 1;
        }
      } else if (days <= 15) {
        idx = 2;
      } else if (days <= 30) {
        idx = 3;
      }
      buckets[idx].count += 1;
      buckets[idx].amount += amt;
    }

    const bySegment = Array.from(segmentMap.values())
      .sort((a, b) => b.count - a.count || b.revenue - a.revenue)
      .slice(0, 6);

    const mappedClients = clients.map((c) => ({
      ...c,
      profileImageUrl: signClientProfileImageUrl(c.profileImageKey),
    }));

    return NextResponse.json({
      clients: mappedClients,
      serverUtcMs: utcStartMs,
      summaryAnalytics: {
        totalClients: allClientPlans.length,
        activeCount,
        pendingPaymentCount,
        onboardingKycCount,
        signedCount,
        rejectedCount,
        totalPaidRevenue,
        bySegment,
      },
      expiryAnalytics: {
        totalWithPlans,
        totalRenewalValue,
        remindersSentTotal,
        remindersSentDueWindow,
        remindersPendingDueWindow,
        buckets,
      },
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/clients error:", err);
    return NextResponse.json({ error: "Failed to fetch clients" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const body = await req.json();

    const parsed = adminCreateClientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid client data" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Duplicate prevention
    const existing = await prisma.client.findFirst({
      where: {
        deletedAt: null,
        status: { notIn: ["REJECTED", "EXPIRED"] },
        OR: [{ mobile: data.mobile }, { email: data.email }],
      },
      select: { registrationId: true, status: true },
    });

    if (existing) {
      return NextResponse.json(
        {
          error: `Client already exists (${existing.registrationId}, status: ${existing.status}).`,
        },
        { status: 409 }
      );
    }

    const registrationId = await generateRegistrationId();

    const user = await resolveOrCreatePortalUser({
      email: data.email,
      mobile: data.mobile,
      fullName: data.fullName,
    });

    const initialStatus = data.isDraft ? "PENDING_ADMIN_REVIEW" : "APPROVED_BY_ADMIN";

    const client = await prisma.client.create({
      data: {
        registrationId,
        userId: user.id,
        fullName: data.fullName,
        mobile: data.mobile,
        email: data.email,
        address: data.address || null,
        clientCategory: data.clientCategory,
        registrationSource: data.registrationSource,
        status: initialStatus,
        isDraft: data.isDraft,
      },
    });

    await prisma.clientRegistration.create({
      data: {
        clientId: client.id,
        selectedPackageId: data.packageId || null,
        packageNameInput: data.packageName,
        preferredDuration: data.durationLabel,
        addressInput: data.address || null,
        source: data.registrationSource,
        reviewDecision: data.isDraft ? "PENDING" : "APPROVED",
        reviewedByAdminId: data.isDraft ? null : admin.adminId,
        reviewedAt: data.isDraft ? null : new Date(),
      },
    });

    const sub = await prisma.subscription.create({
      data: {
        clientId: client.id,
        packageId: data.packageId || null,
        packageName: data.packageName,
        segment: data.segment,
        durationLabel: data.durationLabel,
        commencementDate: data.commencementDate ? new Date(data.commencementDate) : null,
        endDate: data.endDate ? new Date(data.endDate) : null,
        agreedFee: data.agreedFee,
        gstAmount: data.gstAmount,
        totalPayable: data.totalPayable,
        deliveryChannel: data.deliveryChannel || DEFAULT_DELIVERY_CHANNEL,
        deliveryContact: data.deliveryContact || null,
        isDraft: data.isDraft,
        approvedByAdminId: data.isDraft ? null : admin.adminId,
        approvedAt: data.isDraft ? null : new Date(),
      },
    });

    const remainingAmount = Math.max(0, Number((data.totalPayable - data.amountPaid).toFixed(2)));

    await prisma.payment.create({
      data: {
        clientId: client.id,
        subscriptionId: sub.id,
        amountPaid: data.amountPaid,
        remainingAmount,
        paymentStatus: data.paymentStatus,
        paymentDate: data.paymentDate ? new Date(data.paymentDate) : null,
        paymentMode: data.paymentMode || null,
        transactionReference: data.transactionReference || null,
        notes: data.paymentNotes || null,
        recordedByAdminId: admin.adminId,
      },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: data.isDraft ? "ADMIN_CREATED_CLIENT_DRAFT" : "ADMIN_CREATED_CLIENT",
      entityType: "Client",
      entityId: client.id,
      clientId: client.id,
      details: { registrationId, packageName: data.packageName, totalPayable: data.totalPayable },
    });

    if (
      !data.isDraft &&
      data.email &&
      (data.paymentStatus === "PAID" || data.paymentStatus === "PARTIAL") &&
      data.amountPaid > 0
    ) {
      await notifyPaymentTransaction({
        clientId: client.id,
        registrationId,
        fullName: data.fullName,
        email: data.email,
        direction: "IN",
        amount: data.amountPaid,
        remainingAmount,
        packageName: data.packageName,
        paymentStatus: data.paymentStatus,
        paymentMode: data.paymentMode || "Manual / Verified",
        transactionReference: data.transactionReference || null,
        transactionDate: data.paymentDate ? new Date(data.paymentDate) : new Date(),
      }).catch(() => null);
    }

    await syncCrmLeadFromTouchpoint({
      fullName: data.fullName,
      mobile: data.mobile,
      email: data.email,
      source: "MANUAL",
      status: data.paymentStatus === "PAID" ? "CONVERTED" : "QUALIFIED",
      priority: "HIGH",
      interestedPackageId: data.packageId || null,
      interestedPackageName: data.packageName,
      preferredDuration: data.durationLabel,
      expectedValue: data.totalPayable,
      clientId: client.id,
      activitySummary: `Admin registered client ${registrationId} (${data.packageName}).`,
    });

    let autoLinkResult: Record<string, unknown> | null = null;
    if (
      !data.isDraft &&
      remainingAmount > 0 &&
      (data.paymentStatus === "PENDING" || data.paymentStatus === "PARTIAL")
    ) {
      const policy = await getCompanyPaymentPolicy();
      const explicitSend = body.sendPaymentLink;
      const shouldSend =
        explicitSend === true || (explicitSend !== false && policy.autoSendPaymentLinkOnSave);

      if (shouldSend) {
        const gatewayChoice =
          body.paymentGateway === "PINELABS" || body.paymentGateway === "BANK_WIRE"
            ? body.paymentGateway
            : body.paymentGateway === "CASHFREE"
              ? "CASHFREE"
              : policy.defaultGateway;
        const dispatchRes = await dispatchClientPaymentLink({
          clientId: client.id,
          gateway: gatewayChoice,
          amount: remainingAmount,
          wireOverride: body.wireDetails || null,
          includeKycLink:
            body.includeKycLink !== undefined
              ? Boolean(body.includeKycLink)
              : policy.autoIncludeKycWithPaymentLink,
          isAuto: explicitSend !== true,
          appUrl: resolvePublicAppUrl(req),
          actorAdmin: { adminId: admin.adminId, email: admin.email },
        }).catch(() => null);
        if (dispatchRes?.ok) {
          autoLinkResult = dispatchRes;
        }
      }
    }

    return NextResponse.json({ client, registrationId, paymentLink: autoLinkResult }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/clients error:", err);
    return NextResponse.json({ error: "Failed to create client" }, { status: 500 });
  }
}
