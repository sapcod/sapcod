import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, requireAdminRoleIn } from "@/lib/auth";
import { getAdminIntegrationViews, getEffectiveIntegrationConfigs } from "@/lib/integrations/runtime-config";
import { getExpiringSubscriptions, runAutoFiveDayExpiryReminders } from "@/lib/reminders";
import { getRecentPixelLogs } from "@/lib/integrations/ad-pixels";
import { computeTipsPerformanceSummary } from "@/lib/tips-performance";

export async function GET() {
  try {
    await requireAdminRoleIn(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER"]);

    // Automatically dispatch 5-day expiry reminders once per cycle if any active subscriptions are due
    try {
      await runAutoFiveDayExpiryReminders();
    } catch (e) {
      console.warn("Auto 5-day expiry reminder check failed:", e);
    }

    const baseWhere = { deletedAt: null };

    const [
      totalRegistrations,
      newRegistrations,
      pendingAdminReview,
      pendingPayment,
      pendingPanVerification,
      pendingKyc,
      pendingAgreement,
      agreementSent,
      agreementSigned,
      activeClients,
      rejectedOrFailed,
      recentClients,
      recentAuditLogs,
      paymentAgg,
      pendingReceivableAgg,
      subscriptionsList,
      paidClientsCount,
      kycVerifiedCount,
      signedCount,
      actionQueueClients,
      crmLeadsAll,
      recentLeadActivities,
      adCampaignsAll,
      marketTipsAll,
      manualSubscribersCount,
      digioKycCount,
      cvlKraCount,
      digioSignedCount,
      fiveYearKycVault,
      fiveYearSignVault,
      researchArchiveCount,
      openComplaintsCount,
      nismAlertsCount,
      pendingFilingsCount,
      expenseAgg,
      effCfg,
      pixelLogs,
      affiliatePartnersAll,
      affiliateClicksCount,
      affiliateCommissionAgg,
      openSupportThreadsCount,
      pausedSubsCount,
      clientJournalCount,
      activeStaffRows,
      pendingLeavesCount,
      chatGroupsCount,
      scraperJobsCount,
      voiceCallsCount,
      emailCampaignsCount,
      pushBroadcastsCount,
    ] = await Promise.all([
      prisma.client.count({ where: baseWhere }),
      prisma.client.count({ where: { ...baseWhere, status: "NEW_REGISTRATION" } }),
      prisma.client.count({
        where: { ...baseWhere, status: { in: ["NEW_REGISTRATION", "PENDING_ADMIN_REVIEW"] } },
      }),
      prisma.client.count({
        where: {
          ...baseWhere,
          payments: { some: { paymentStatus: { in: ["PENDING", "PARTIAL"] } } },
        },
      }),
      prisma.client.count({
        where: {
          ...baseWhere,
          status: { in: ["PAN_PENDING", "PAN_VERIFICATION_PENDING"] },
        },
      }),
      prisma.client.count({
        where: {
          ...baseWhere,
          status: { in: ["KYC_PENDING", "NEW_KYC_IN_PROGRESS", "PAN_VERIFIED"] },
        },
      }),
      prisma.client.count({
        where: {
          ...baseWhere,
          status: {
            in: [
              "KYC_COMPLETED",
              "KYC_EXISTING_FOUND",
              "AGREEMENT_GENERATION_PENDING",
              "AGREEMENT_GENERATED",
            ],
          },
        },
      }),
      prisma.client.count({ where: { ...baseWhere, status: "AGREEMENT_SENT_FOR_SIGNING" } }),
      prisma.client.count({
        where: { ...baseWhere, status: { in: ["AGREEMENT_SIGNED", "ACTIVATION_PENDING"] } },
      }),
      prisma.client.count({ where: { ...baseWhere, status: "ACTIVE" } }),
      prisma.client.count({
        where: { ...baseWhere, status: { in: ["REJECTED", "FAILED", "SUSPENDED", "EXPIRED"] } },
      }),
      prisma.client.findMany({
        where: baseWhere,
        orderBy: { createdAt: "desc" },
        take: 8,
        select: {
          id: true,
          registrationId: true,
          fullName: true,
          mobile: true,
          email: true,
          panMasked: true,
          status: true,
          registrationSource: true,
          createdAt: true,
          subscriptions: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { packageName: true, segment: true, totalPayable: true },
          },
          payments: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { paymentStatus: true, amountPaid: true },
          },
        },
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.payment.aggregate({
        where: { client: baseWhere },
        _sum: { amountPaid: true },
      }),
      prisma.payment.aggregate({
        where: { client: baseWhere, paymentStatus: { in: ["PENDING", "PARTIAL"] } },
        _sum: { remainingAmount: true },
      }),
      prisma.subscription.findMany({
        where: { client: baseWhere },
        select: { packageName: true, segment: true, totalPayable: true },
      }),
      prisma.client.count({
        where: { ...baseWhere, payments: { some: { paymentStatus: "PAID" } } },
      }),
      prisma.client.count({
        where: { ...baseWhere, kycCompleted: true },
      }),
      prisma.client.count({
        where: { ...baseWhere, agreementSigned: true },
      }),
      prisma.client.findMany({
        where: {
          ...baseWhere,
          OR: [
            {
              status: {
                in: [
                  "NEW_REGISTRATION",
                  "PENDING_ADMIN_REVIEW",
                  "PENDING_MANUAL_VERIFICATION",
                  "AGREEMENT_SIGNED",
                  "ACTIVATION_PENDING",
                ],
              },
            },
            { payments: { some: { paymentStatus: { in: ["PENDING", "PARTIAL"] } } } },
          ],
        },
        orderBy: { updatedAt: "desc" },
        take: 6,
        select: {
          id: true,
          registrationId: true,
          fullName: true,
          mobile: true,
          status: true,
          createdAt: true,
          payments: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { paymentStatus: true, remainingAmount: true },
          },
        },
      }),
      prisma.crmLead.findMany({
        select: {
          id: true,
          status: true,
          leadTemperature: true,
          leadScore: true,
          expectedValue: true,
          adPlatform: true,
          assignedToAdminId: true,
          nextFollowUpAt: true,
        },
      }),
      prisma.crmLeadActivity.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          activityType: true,
          summary: true,
          createdAt: true,
          lead: {
            select: {
              id: true,
              leadCode: true,
              fullName: true,
              mobile: true,
              status: true,
              leadTemperature: true,
              adPlatform: true,
            },
          },
          actorAdmin: {
            select: { fullName: true, staffLevel: true },
          },
        },
      }),
      prisma.adCampaign.findMany({
        select: { id: true, status: true, platform: true, spendInr: true },
      }),
      prisma.marketTip.findMany({
        orderBy: { dispatchedAt: "desc" },
        take: 120,
        select: {
          id: true,
          tipCode: true,
          symbol: true,
          action: true,
          marketCategory: true,
          tradeType: true,
          packageName: true,
          outcomeStatus: true,
          profitLossAmount: true,
          deliveredCount: true,
          totalRecipients: true,
          dispatchedAt: true,
          closedAt: true,
        },
      }),
      prisma.planSubscriber.count({
        where: { isActive: true, clientId: null },
      }),
      prisma.kycRecord.count({
        where: {
          OR: [
            { digioRequestId: { not: null } },
            { newKycMethod: "DIGIO_KYC" },
            { kraProvider: "DIGIO" },
          ],
        },
      }),
      prisma.kycRecord.count({
        where: { kraProvider: "CVL_KRA" },
      }),
      prisma.agreementSigningRequest.count({
        where: { provider: "DIGIO", status: "SIGNED" },
      }),
      prisma.kycRecord.count({
        where: { retentionUntil: { not: null } },
      }),
      prisma.agreementSigningRequest.count({
        where: { retentionUntil: { not: null } },
      }),
      prisma.researchArchiveRecord.count(),
      prisma.complaintRecord.count({
        where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
      }),
      prisma.adminUser.count({
        where: {
          deletedAt: null,
          isActive: true,
          nismStatus: { in: ["EXPIRED", "EXPIRING_SOON"] },
        },
      }),
      prisma.periodicFilingRecord.count({
        where: { status: { in: ["PENDING", "OVERDUE"] } },
      }),
      prisma.companyExpense.aggregate({
        _sum: { amount: true },
      }),
      getEffectiveIntegrationConfigs(),
      getRecentPixelLogs(),
      prisma.affiliatePartner.findMany({ select: { status: true } }),
      prisma.affiliateClickEvent.count(),
      prisma.affiliateCommission.aggregate({
        where: { status: { not: "CANCELLED" } },
        _sum: { commissionAmount: true },
      }),
      prisma.clientSupportThread.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
      prisma.subscription.count({ where: { isDraft: false, isPaused: true } }),
      prisma.clientTradeJournal.count(),
      prisma.adminUser.findMany({
        where: { deletedAt: null, isActive: true },
        select: { id: true, monthlySalary: true },
      }),
      prisma.staffLeave.count({ where: { status: "PENDING" } }),
      prisma.staffChatGroup.count({ where: { isArchived: false } }),
      prisma.dataScraperJob.count(),
      prisma.aiVoiceCallLog.count(),
      prisma.adminCustomEmailLog.count(),
      prisma.pushNotification.count(),
    ]);

    const totalCollectedRevenue = Number(paymentAgg._sum.amountPaid || 0);
    const pendingReceivables = Number(pendingReceivableAgg._sum.remainingAmount || 0);
    const totalContractedValue = subscriptionsList.reduce(
      (sum, item) => sum + Number(item.totalPayable || 0),
      0
    );
    const avgTicketSize =
      subscriptionsList.length > 0
        ? Math.round(totalContractedValue / subscriptionsList.length)
        : 0;
    const conversionRate =
      totalRegistrations > 0
        ? Math.round((activeClients / totalRegistrations) * 1000) / 10
        : 0;

    // Aggregate top advisory packages
    const pkgMap = new Map<string, { name: string; segment: string; count: number; revenue: number }>();
    for (const sub of subscriptionsList) {
      const existing = pkgMap.get(sub.packageName) || {
        name: sub.packageName,
        segment: sub.segment,
        count: 0,
        revenue: 0,
      };
      existing.count += 1;
      existing.revenue += Number(sub.totalPayable || 0);
      pkgMap.set(sub.packageName, existing);
    }
    const packageBreakdown = Array.from(pkgMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const funnelStages = [
      { label: "Registered", count: totalRegistrations },
      { label: "Payment Settled", count: paidClientsCount },
      { label: "PAN & KYC Complete", count: kycVerifiedCount },
      { label: "Agreement Signed", count: signedCount },
      { label: "Active Advisory", count: activeClients },
    ];

    // CRM & Attribution Intelligence
    const now = new Date();
    const openLeadsList = crmLeadsAll.filter((l) => !["CONVERTED", "LOST"].includes(l.status));
    const convertedLeadsList = crmLeadsAll.filter((l) => l.status === "CONVERTED");
    const hotLeads = openLeadsList.filter((l) => l.leadTemperature === "HOT").length;
    const warmLeads = openLeadsList.filter((l) => l.leadTemperature === "WARM").length;
    const coldLeads = openLeadsList.filter((l) => l.leadTemperature === "COLD").length;
    const unassignedLeads = openLeadsList.filter((l) => !l.assignedToAdminId).length;
    const dueFollowUps = openLeadsList.filter(
      (l) => l.nextFollowUpAt && new Date(l.nextFollowUpAt) <= now
    ).length;
    const weightedPipelineInr = Math.round(
      openLeadsList.reduce((sum, l) => sum + (Number(l.expectedValue) * (l.leadScore || 50)) / 100, 0)
    );
    const crmWinRatePct =
      crmLeadsAll.length > 0
        ? Math.round((convertedLeadsList.length / crmLeadsAll.length) * 1000) / 10
        : 0;

    // Google Ads, Meta Ads & Organic Isolation + Pixels/CAPI
    const googleLeads = crmLeadsAll.filter((l) => l.adPlatform === "GOOGLE_ADS").length;
    const metaLeads = crmLeadsAll.filter((l) => l.adPlatform === "META_ADS").length;
    const affiliateLeads = crmLeadsAll.filter((l) => l.adPlatform === "AFFILIATE").length;
    const organicLeads = crmLeadsAll.filter(
      (l) =>
        l.adPlatform !== "GOOGLE_ADS" &&
        l.adPlatform !== "META_ADS" &&
        l.adPlatform !== "AFFILIATE"
    ).length;
    const paidAdLeads = googleLeads + metaLeads;
    const totalSpendInr = Math.round(
      adCampaignsAll.reduce((sum, c) => sum + Number(c.spendInr || 0), 0)
    );
    const paidAdRevenueInr = Math.round(
      crmLeadsAll
        .filter(
          (l) =>
            l.status === "CONVERTED" &&
            (l.adPlatform === "GOOGLE_ADS" || l.adPlatform === "META_ADS")
        )
        .reduce((sum, l) => sum + Number(l.expectedValue || 0), 0)
    );
    const roas =
      totalSpendInr > 0 ? Math.round((paidAdRevenueInr / totalSpendInr) * 100) / 100 : 0;

    // Tips Desk Summary
    const tipsPerf = computeTipsPerformanceSummary(marketTipsAll);
    const tipsWinRatePct =
      tipsPerf.winCalls + tipsPerf.lossCalls > 0
        ? Math.round((tipsPerf.winCalls / (tipsPerf.winCalls + tipsPerf.lossCalls)) * 1000) / 10
        : 0;

    const totalExpensesInr = Math.round(Number(expenseAgg._sum.amount || 0));

    return NextResponse.json({
      stats: {
        totalRegistrations,
        newRegistrations,
        pendingAdminReview,
        pendingPayment,
        pendingPanVerification,
        pendingKyc,
        pendingAgreement,
        agreementSent,
        agreementSigned,
        activeClients,
        rejectedOrFailed,
      },
      analytics: {
        totalCollectedRevenue,
        totalContractedValue,
        pendingReceivables,
        conversionRate,
        avgTicketSize,
        packageBreakdown,
        funnelStages,
        actionQueue: actionQueueClients,
      },
      crmIntelligence: {
        totalLeads: crmLeadsAll.length,
        openLeads: openLeadsList.length,
        hotLeads,
        warmLeads,
        coldLeads,
        convertedLeads: convertedLeadsList.length,
        unassignedLeads,
        dueFollowUps,
        weightedPipelineInr,
        winRatePct: crmWinRatePct,
        recentActivities: recentLeadActivities,
      },
      adsAndPixels: {
        activeCampaigns: adCampaignsAll.filter((c) => c.status === "ACTIVE").length,
        totalCampaigns: adCampaignsAll.length,
        totalSpendInr,
        paidAdLeads,
        googleLeads,
        metaLeads,
        affiliateLeads,
        organicLeads,
        paidAdRevenueInr,
        roas,
        googlePixelMode:
          effCfg.google_ads.gtagId ||
          (effCfg.google_ads.ga4MeasurementId && effCfg.google_ads.ga4ApiSecret)
            ? "ACTIVE"
            : effCfg.google_ads.provider === "sandbox"
              ? "SANDBOX"
              : "NOT_CONFIGURED",
        metaPixelMode:
          effCfg.meta_ads.pixelId && effCfg.meta_ads.accessToken
            ? "CAPI_LIVE"
            : effCfg.meta_ads.pixelId
              ? "BROWSER_ONLY"
              : effCfg.meta_ads.provider === "sandbox"
                ? "SANDBOX"
                : "NOT_CONFIGURED",
        totalPixelEvents: pixelLogs.length,
        recentPixelLogs: pixelLogs.slice(0, 5),
      },
      tipsDesk: {
        totalCalls: tipsPerf.totalCalls,
        openCalls: tipsPerf.openCalls,
        winCalls: tipsPerf.winCalls,
        lossCalls: tipsPerf.lossCalls,
        winRatePct: tipsWinRatePct,
        netPnlAmount: tipsPerf.netProfitLossAmount,
        todayNetPnlAmount: tipsPerf.todayNetPnlAmount,
        activeSubscribersCount: activeClients + manualSubscribersCount,
        recentTips: marketTipsAll.slice(0, 5),
      },
      complianceAndDigio: {
        digioKycCount,
        cvlKraCount,
        digioSignedCount,
        fiveYearVaultCount: fiveYearKycVault + fiveYearSignVault + researchArchiveCount,
        researchArchiveCount,
        openComplaintsCount,
        nismAlertsCount,
        pendingFilingsCount,
      },
      companyFinance: {
        totalExpensesInr,
        netOperatingProfitInr: Math.round(totalCollectedRevenue - totalExpensesInr),
      },
      platformPulse: {
        pendingAffiliateApprovals: affiliatePartnersAll.filter((p) => p.status === "PENDING").length,
        approvedAffiliates: affiliatePartnersAll.filter((p) => p.status === "APPROVED").length,
        affiliateClicks: affiliateClicksCount,
        affiliateCommissionInr: Math.round(Number(affiliateCommissionAgg._sum.commissionAmount || 0)),
        openSupportThreadsCount,
        pausedSubscriptionsCount: pausedSubsCount,
        clientJournalTradesCount: clientJournalCount,
        activeStaffCount: activeStaffRows.length,
        monthlySalaryLiabilityInr: Math.round(
          activeStaffRows.reduce((s, r) => s + Number(r.monthlySalary || 0), 0)
        ),
        pendingLeavesCount,
        chatGroupsCount,
        scraperJobsCount,
        voiceCallsCount,
        customEmailCampaignsCount: emailCampaignsCount,
        pushBroadcastsCount,
      },
      recentClients,
      recentAuditLogs,
      integrations: await getAdminIntegrationViews(),
      expiringSubscriptions: await getExpiringSubscriptions(5),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Dashboard API error:", err);
    return NextResponse.json({ error: "Failed to load dashboard metrics." }, { status: 500 });
  }
}
