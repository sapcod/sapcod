import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, hasRequiredRole, requireAdmin } from "@/lib/auth";
import {
  buildCampaignTrackingUrl,
  generateAdCampaignCode,
  getAdsRoutingConfig,
  saveAdsRoutingConfig,
  syncPlatformAds,
} from "@/lib/integrations/ads-platform";
import {
  getEffectiveIntegrationConfigs,
  saveIntegrationConfig,
} from "@/lib/integrations/runtime-config";
import { getRecentPixelLogs, trackServerConversionEvent } from "@/lib/integrations/ad-pixels";
import { getStaffLevelPermissions, normalizeStaffLevel } from "@/lib/staff-levels";
import { recordAuditLog } from "@/lib/audit";

const createAdSchema = z.object({
  platform: z.enum(["GOOGLE_ADS", "META_ADS"]),
  name: z.string().trim().min(3, "Campaign name required").max(160),
  objective: z.enum(["LEADS", "TRAFFIC", "CONVERSIONS"]).default("LEADS"),
  targetSegment: z.string().trim().min(2).max(80).default("Nifty Options"),
  dailyBudget: z.coerce.number().min(100).max(5000000).default(1500),
  landingPath: z.enum(["/free-trial", "/", "/register"]).default("/free-trial"),
  utmCampaign: z.string().trim().max(100).optional(),
  utmContent: z.string().trim().max(100).optional(),
  headline: z.string().trim().max(200).optional(),
  adCopy: z.string().trim().max(600).optional(),
  ctaLabel: z.string().trim().max(80).default("Start 7-Day Free Trial"),
  assignedCoordinatorId: z.string().optional().nullable(),
  status: z.enum(["ACTIVE", "PAUSED", "DRAFT"]).default("ACTIVE"),
});

const patchAdSchema = z.object({
  action: z.enum([
    "sync_platform",
    "toggle_status",
    "save_routing_config",
    "assign_telecaller",
    "save_pixel_config",
    "test_pixel_event",
  ]),
  platform: z.enum(["ALL", "GOOGLE_ADS", "META_ADS"]).optional(),
  campaignId: z.string().optional(),
  nextStatus: z.enum(["ACTIVE", "PAUSED", "ENDED"]).optional(),
  coordinatorAdminId: z.string().nullable().optional(),
  routeAdLeadsToCoordinator: z.boolean().optional(),
  routeOrganicLeadsToCoordinator: z.boolean().optional(),
  defaultTargetLevel: z.coerce.number().int().min(1).max(4).optional(),
  leadId: z.string().optional(),
  telecallerAdminId: z.string().nullable().optional(),
  gtagId: z.string().trim().max(80).optional(),
  conversionLabel: z.string().trim().max(120).optional(),
  ga4MeasurementId: z.string().trim().max(80).optional(),
  ga4ApiSecret: z.string().trim().max(200).optional(),
  metaPixelId: z.string().trim().max(80).optional(),
  metaAccessToken: z.string().trim().max(500).optional(),
  metaTestEventCode: z.string().trim().max(80).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const user = await requireAdmin("STAFF");
    const isManager = hasRequiredRole(user.role, "ADMIN");
    const level = normalizeStaffLevel(user.staffLevel ?? 1);
    const permMap = await getStaffLevelPermissions();
    const perms = permMap[level];

    if (!isManager && !perms.canReassignLeads) {
      return NextResponse.json(
        { error: "Admin or Dedicated Lead Coordinator permission required." },
        { status: 403 }
      );
    }

    const sp = req.nextUrl.searchParams;
    const campPage = Math.max(1, parseInt(sp.get("campPage") || "1", 10));
    const leadPage = Math.max(1, parseInt(sp.get("leadPage") || "1", 10));
    const pageSize = 20; // Enforced max 20 rows per page

    const platformFilter = sp.get("platform") || "ALL"; // ALL | GOOGLE_ADS | META_ADS | ORGANIC_DIRECT
    const campaignFilter = sp.get("campaignId") || "";
    const statusFilter = sp.get("status") || "ALL";
    const assignedFilter = sp.get("assignedTo") || "ALL";
    const search = (sp.get("search") || "").trim();

    const campWhere: Record<string, unknown> = {};
    if (platformFilter === "GOOGLE_ADS" || platformFilter === "META_ADS") {
      campWhere.platform = platformFilter;
    }
    if (statusFilter !== "ALL") campWhere.status = statusFilter;

    const leadWhere: Record<string, unknown> = {};
    if (platformFilter !== "ALL") {
      leadWhere.adPlatform = platformFilter;
    }
    if (campaignFilter) {
      leadWhere.adCampaignId = campaignFilter;
    }
    if (assignedFilter === "UNASSIGNED") {
      leadWhere.assignedToAdminId = null;
    } else if (assignedFilter !== "ALL") {
      leadWhere.assignedToAdminId = assignedFilter;
    }
    if (search) {
      leadWhere.OR = [
        { fullName: { contains: search } },
        { mobile: { contains: search } },
        { leadCode: { contains: search } },
        { utmCampaign: { contains: search } },
        { segmentInterest: { contains: search } },
      ];
    }

    const [
      allCampaigns,
      totalCampaigns,
      paginatedCampaigns,
      allLeadsMetrics,
      totalAttributedLeads,
      paginatedLeads,
      staffList,
      routingConfig,
      cfg,
    ] = await Promise.all([
      prisma.adCampaign.findMany({
        select: {
          id: true,
          campaignCode: true,
          name: true,
          platform: true,
          status: true,
          spendInr: true,
          impressions: true,
          clicks: true,
          conversions: true,
          targetSegment: true,
        },
      }),
      prisma.adCampaign.count({ where: campWhere }),
      prisma.adCampaign.findMany({
        where: campWhere,
        orderBy: [{ createdAt: "desc" }],
        skip: (campPage - 1) * pageSize,
        take: pageSize,
        include: {
          assignedCoordinator: { select: { id: true, fullName: true, staffLevel: true } },
          leads: {
            select: { id: true, status: true, expectedValue: true },
          },
        },
      }),
      prisma.crmLead.findMany({
        select: {
          id: true,
          adPlatform: true,
          adCampaignId: true,
          source: true,
          status: true,
          expectedValue: true,
          segmentInterest: true,
          assignedToAdminId: true,
        },
      }),
      prisma.crmLead.count({ where: leadWhere }),
      prisma.crmLead.findMany({
        where: leadWhere,
        orderBy: [{ createdAt: "desc" }],
        skip: (leadPage - 1) * pageSize,
        take: pageSize,
        include: {
          assignedToAdmin: { select: { id: true, fullName: true, staffLevel: true } },
          adCampaign: {
            select: { id: true, campaignCode: true, name: true, platform: true },
          },
          _count: { select: { activities: true } },
        },
      }),
      prisma.adminUser.findMany({
        where: { isActive: true, deletedAt: null },
        orderBy: [{ staffLevel: "asc" }, { fullName: "asc" }],
        select: { id: true, fullName: true, email: true, staffLevel: true, department: true },
      }),
      getAdsRoutingConfig(),
      getEffectiveIntegrationConfigs(),
    ]);

    const appUrl = process.env.APP_URL || "http://localhost:3000";

    const totalSpend = Math.round(
      allCampaigns.reduce((acc, c) => acc + Number(c.spendInr || 0), 0)
    );
    const totalClicks = allCampaigns.reduce((acc, c) => acc + Number(c.clicks || 0), 0);
    const totalImpressions = allCampaigns.reduce((acc, c) => acc + Number(c.impressions || 0), 0);

    const googleLeads = allLeadsMetrics.filter(
      (l) => l.adPlatform === "GOOGLE_ADS" || l.source === "GOOGLE_ADS"
    );
    const metaLeads = allLeadsMetrics.filter(
      (l) => l.adPlatform === "META_ADS" || l.source === "META_ADS"
    );
    const organicLeads = allLeadsMetrics.filter(
      (l) =>
        l.adPlatform !== "GOOGLE_ADS" &&
        l.adPlatform !== "META_ADS" &&
        l.source !== "GOOGLE_ADS" &&
        l.source !== "META_ADS"
    );

    const paidAdLeadsCount = googleLeads.length + metaLeads.length;
    const paidAdWon = [...googleLeads, ...metaLeads].filter((l) => l.status === "CONVERTED");
    const paidAdRevenue = Math.round(
      paidAdWon.reduce((acc, l) => acc + Number(l.expectedValue || 0), 0)
    );
    const avgCpl = paidAdLeadsCount > 0 ? Math.round(totalSpend / paidAdLeadsCount) : 0;
    const roas = totalSpend > 0 ? Number((paidAdRevenue / totalSpend).toFixed(2)) : 0;

    // Campaign attribution map across all leads
    const campStatsMap = new Map<string, { leads: number; won: number; revenue: number }>();
    const segMap = new Map<string, { segment: string; count: number; value: number }>();

    for (const l of allLeadsMetrics) {
      if (l.adCampaignId) {
        const prev = campStatsMap.get(l.adCampaignId) || { leads: 0, won: 0, revenue: 0 };
        prev.leads += 1;
        if (l.status === "CONVERTED") {
          prev.won += 1;
          prev.revenue += Math.round(Number(l.expectedValue || 0));
        }
        campStatsMap.set(l.adCampaignId, prev);
      }
      if (l.adPlatform === "GOOGLE_ADS" || l.adPlatform === "META_ADS") {
        const seg = (l.segmentInterest || "General Inquiry").trim();
        const prevSeg = segMap.get(seg) || { segment: seg, count: 0, value: 0 };
        prevSeg.count += 1;
        prevSeg.value += Math.round(Number(l.expectedValue || 0));
        segMap.set(seg, prevSeg);
      }
    }

    const enrichedCampaigns = paginatedCampaigns.map((c) => {
      const liveStats = campStatsMap.get(c.id) || {
        leads: c.leads.length,
        won: c.leads.filter((x) => x.status === "CONVERTED").length,
        revenue: Math.round(
          c.leads
            .filter((x) => x.status === "CONVERTED")
            .reduce((s, x) => s + Number(x.expectedValue || 0), 0)
        ),
      };
      const effectiveLeads = Math.max(liveStats.leads, c.conversions || 0);
      const cpl = effectiveLeads > 0 ? Math.round((c.spendInr || 0) / effectiveLeads) : 0;
      const cRoas = c.spendInr > 0 ? Number((liveStats.revenue / c.spendInr).toFixed(2)) : 0;
      const ctr =
        c.impressions > 0 ? Number(((c.clicks / c.impressions) * 100).toFixed(2)) : 0;

      return {
        ...c,
        leadsCount: effectiveLeads,
        crmMatchedLeads: liveStats.leads,
        wonCount: liveStats.won,
        wonRevenue: liveStats.revenue,
        cpl,
        roas: cRoas,
        ctr,
        trackingUrl: buildCampaignTrackingUrl(appUrl, c),
      };
    });

    const topCampaignBars = allCampaigns
      .map((c) => {
        const stats = campStatsMap.get(c.id) || { leads: c.conversions || 0, won: 0, revenue: 0 };
        return {
          key: c.id,
          label: c.name.length > 14 ? `${c.name.slice(0, 12)}…` : c.name,
          count: Math.max(stats.leads, c.conversions || 0),
          amount: Math.round(stats.revenue || c.spendInr || 0),
          color: c.platform === "GOOGLE_ADS" ? "#0B5D6B" : "#0668e1",
          filterKey: c.id,
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const googleMode =
      cfg.google_ads.provider === "none"
        ? "NOT_CONFIGURED"
        : cfg.google_ads.provider === "google_ads" &&
            cfg.google_ads.customerId &&
            cfg.google_ads.refreshToken
          ? "LIVE"
          : "SANDBOX";
    const metaMode =
      cfg.meta_ads.provider === "none"
        ? "NOT_CONFIGURED"
        : cfg.meta_ads.provider === "meta_ads" &&
            cfg.meta_ads.adAccountId &&
            cfg.meta_ads.accessToken
          ? "LIVE"
          : "SANDBOX";

    const pixelLogs = await getRecentPixelLogs();
    const pixelConfig = {
      gtagId: cfg.google_ads.gtagId,
      conversionLabel: cfg.google_ads.conversionLabel,
      ga4MeasurementId: cfg.google_ads.ga4MeasurementId,
      hasGa4ApiSecret: Boolean(cfg.google_ads.ga4ApiSecret),
      metaPixelId: cfg.meta_ads.pixelId,
      hasMetaAccessToken: Boolean(cfg.meta_ads.accessToken),
      metaTestEventCode: cfg.meta_ads.testEventCode,
      googlePixelMode:
        cfg.google_ads.gtagId || (cfg.google_ads.ga4MeasurementId && cfg.google_ads.ga4ApiSecret)
          ? "ACTIVE"
          : cfg.google_ads.provider === "sandbox"
            ? "SANDBOX"
            : "NOT_CONFIGURED",
      metaPixelMode:
        cfg.meta_ads.pixelId && cfg.meta_ads.accessToken
          ? "CAPI_LIVE"
          : cfg.meta_ads.pixelId
            ? "BROWSER_ONLY"
            : cfg.meta_ads.provider === "sandbox"
              ? "SANDBOX"
              : "NOT_CONFIGURED",
    };

    return NextResponse.json({
      kpis: {
        totalSpend,
        totalClicks,
        totalImpressions,
        paidAdLeadsCount,
        organicLeadsCount: organicLeads.length,
        googleLeadsCount: googleLeads.length,
        googleWonCount: googleLeads.filter((l) => l.status === "CONVERTED").length,
        metaLeadsCount: metaLeads.length,
        metaWonCount: metaLeads.filter((l) => l.status === "CONVERTED").length,
        paidAdWonCount: paidAdWon.length,
        paidAdRevenue,
        avgCpl,
        roas,
        activeCampaignsCount: allCampaigns.filter((c) => c.status === "ACTIVE").length,
        totalCampaignsCount: allCampaigns.length,
      },
      analytics: {
        originBreakdown: [
          {
            key: "GOOGLE_ADS",
            label: "Google Ads",
            value: googleLeads.length,
            sublabel: `${googleLeads.filter((l) => l.status === "CONVERTED").length} won`,
            color: "#0B5D6B",
          },
          {
            key: "META_ADS",
            label: "Meta Ads (FB/IG)",
            value: metaLeads.length,
            sublabel: `${metaLeads.filter((l) => l.status === "CONVERTED").length} won`,
            color: "#45C4D6",
          },
          {
            key: "ORGANIC_DIRECT",
            label: "Organic / Direct",
            value: organicLeads.length,
            sublabel: "No ad clash",
            color: "#059669",
          },
        ],
        segmentBreakdown: Array.from(segMap.values())
          .sort((a, b) => b.count - a.count)
          .slice(0, 6),
        topCampaignBars,
      },
      campaigns: enrichedCampaigns,
      campaignPagination: {
        page: campPage,
        pageSize,
        total: totalCampaigns,
        totalPages: Math.max(1, Math.ceil(totalCampaigns / pageSize)),
      },
      attributedLeads: paginatedLeads,
      leadPagination: {
        page: leadPage,
        pageSize,
        total: totalAttributedLeads,
        totalPages: Math.max(1, Math.ceil(totalAttributedLeads / pageSize)),
      },
      staffList,
      routingConfig,
      modes: { googleMode, metaMode },
      pixelConfig,
      pixelLogs,
      isManager,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/ads error:", err);
    return NextResponse.json({ error: "Failed to load Ads Command Center" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const parsed = createAdSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid campaign fields" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const code = await generateAdCampaignCode();
    const utmSource = d.platform === "GOOGLE_ADS" ? "google" : "meta";
    const utmMedium = d.platform === "GOOGLE_ADS" ? "cpc" : "paid_social";
    const utmCampaign =
      d.utmCampaign?.trim() ||
      `${utmSource}_${d.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "")
        .slice(0, 32)}_${code.slice(-4).toLowerCase()}`;

    const routing = await getAdsRoutingConfig();
    const cfg = await getEffectiveIntegrationConfigs();

    let externalCampaignId: string | null = null;
    let externalAccountId: string | null = null;
    let remoteNote = "Created & ready with auto-attribution UTM tracking link.";

    // Attempt live Meta campaign creation if LIVE token configured
    if (
      d.platform === "META_ADS" &&
      cfg.meta_ads.provider === "meta_ads" &&
      cfg.meta_ads.adAccountId &&
      cfg.meta_ads.accessToken
    ) {
      const cleanAct = cfg.meta_ads.adAccountId.replace(/^act_/, "");
      externalAccountId = `act_${cleanAct}`;
      try {
        const res = await fetch(
          `https://graph.facebook.com/v21.0/act_${encodeURIComponent(cleanAct)}/campaigns`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${cfg.meta_ads.accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              name: d.name,
              objective: d.objective === "TRAFFIC" ? "OUTCOME_TRAFFIC" : "OUTCOME_LEADS",
              status: d.status === "ACTIVE" ? "ACTIVE" : "PAUSED",
              special_ad_categories: [],
            }),
          }
        );
        const j = (await res.json()) as { id?: string; error?: { message?: string } };
        if (res.ok && j.id) {
          externalCampaignId = `meta_${j.id}`;
          remoteNote = `Published directly to Meta Ads (${j.id}).`;
        } else {
          remoteNote = `Saved locally; Meta API notice: ${j.error?.message || `HTTP ${res.status}`}`;
        }
      } catch {
        remoteNote = "Saved locally; Meta Graph API unreachable.";
      }
    }

    const created = await prisma.adCampaign.create({
      data: {
        campaignCode: code,
        platform: d.platform,
        externalAccountId,
        externalCampaignId,
        name: d.name,
        objective: d.objective,
        status: d.status,
        syncSource: "CREATED_HERE",
        dailyBudget: d.dailyBudget,
        targetSegment: d.targetSegment,
        landingPath: d.landingPath,
        utmSource,
        utmMedium,
        utmCampaign,
        utmContent: d.utmContent || null,
        headline: d.headline || null,
        adCopy: d.adCopy || null,
        ctaLabel: d.ctaLabel,
        assignedCoordinatorId: d.assignedCoordinatorId || routing.coordinatorAdminId || null,
        lastSyncedAt: new Date(),
      },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "AD_CAMPAIGN_CREATED",
      entityType: "AdCampaign",
      entityId: created.id,
      details: { campaignCode: code, platform: d.platform, utmCampaign, remoteNote },
    });

    const appUrl = process.env.APP_URL || "http://localhost:3000";
    return NextResponse.json(
      {
        success: true,
        campaign: created,
        trackingUrl: buildCampaignTrackingUrl(appUrl, created),
        note: remoteNote,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/ads error:", err);
    return NextResponse.json({ error: "Failed to create campaign" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const user = await requireAdmin("STAFF");
    const isManager = hasRequiredRole(user.role, "ADMIN");
    const level = normalizeStaffLevel(user.staffLevel ?? 1);
    const permMap = await getStaffLevelPermissions();
    const perms = permMap[level];

    const parsed = patchAdSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request" },
        { status: 400 }
      );
    }

    const d = parsed.data;

    if (d.action === "assign_telecaller") {
      if (!isManager && !perms.canReassignLeads) {
        return NextResponse.json({ error: "Coordinator/Manager permission required" }, { status: 403 });
      }
      if (!d.leadId) {
        return NextResponse.json({ error: "leadId required" }, { status: 400 });
      }
      const target = d.telecallerAdminId
        ? await prisma.adminUser.findFirst({
            where: { id: d.telecallerAdminId, isActive: true, deletedAt: null },
            select: { id: true, fullName: true, staffLevel: true },
          })
        : null;

      await prisma.crmLead.update({
        where: { id: d.leadId },
        data: {
          assignedToAdminId: target?.id ?? null,
          assignedLevel: target?.staffLevel ?? 1,
          assignedAt: new Date(),
        },
      });
      await prisma.crmLeadActivity.create({
        data: {
          leadId: d.leadId,
          actorAdminId: user.adminId,
          activityType: "ASSIGNMENT",
          summary: target
            ? `Coordinator assigned lead to ${target.fullName} (L${target.staffLevel}).`
            : "Returned lead to unassigned queue.",
        },
      });
      return NextResponse.json({ success: true });
    }

    if (!isManager) {
      return NextResponse.json({ error: "Admin role required for campaign controls" }, { status: 403 });
    }

    if (d.action === "sync_platform") {
      const syncRes = await syncPlatformAds({
        platform: d.platform || "ALL",
        adminId: user.adminId,
      });
      return NextResponse.json({ success: true, ...syncRes });
    }

    if (d.action === "save_routing_config") {
      const routingConfig = await saveAdsRoutingConfig(
        {
          coordinatorAdminId: d.coordinatorAdminId,
          routeAdLeadsToCoordinator: d.routeAdLeadsToCoordinator,
          routeOrganicLeadsToCoordinator: d.routeOrganicLeadsToCoordinator,
          defaultTargetLevel: d.defaultTargetLevel,
        },
        user.adminId
      );
      return NextResponse.json({ success: true, routingConfig });
    }

    if (d.action === "toggle_status" && d.campaignId && d.nextStatus) {
      const updated = await prisma.adCampaign.update({
        where: { id: d.campaignId },
        data: { status: d.nextStatus },
      });
      return NextResponse.json({ success: true, campaign: updated });
    }

    if (d.action === "save_pixel_config") {
      const cfg = await getEffectiveIntegrationConfigs();
      const gProv =
        cfg.google_ads.provider === "none" && (d.gtagId || d.ga4MeasurementId)
          ? "google_ads"
          : cfg.google_ads.provider;
      const mProv =
        cfg.meta_ads.provider === "none" && d.metaPixelId ? "meta_ads" : cfg.meta_ads.provider;

      await saveIntegrationConfig({
        key: "google_ads",
        values: {
          provider: gProv,
          gtagId: d.gtagId ?? "",
          conversionLabel: d.conversionLabel ?? "",
          ga4MeasurementId: d.ga4MeasurementId ?? "",
          ...(d.ga4ApiSecret ? { ga4ApiSecret: d.ga4ApiSecret } : {}),
        },
        adminId: user.adminId,
        adminEmail: user.email,
      });

      await saveIntegrationConfig({
        key: "meta_ads",
        values: {
          provider: mProv,
          pixelId: d.metaPixelId ?? "",
          testEventCode: d.metaTestEventCode ?? "",
          ...(d.metaAccessToken ? { accessToken: d.metaAccessToken } : {}),
        },
        adminId: user.adminId,
        adminEmail: user.email,
      });

      return NextResponse.json({ success: true });
    }

    if (d.action === "test_pixel_event") {
      const pixelTestResult = await trackServerConversionEvent({
        eventName: "Lead",
        email: user.email,
        fullName: user.fullName,
        valueInr: 5000,
        contentName: "Admin Pixel & CAPI Diagnostic Test",
        adPlatform: "SYSTEM_TEST",
        sourceUrl: "/free-trial",
        clientIp: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
        userAgent: req.headers.get("user-agent"),
      });
      return NextResponse.json({ success: true, pixelTestResult });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/admin/ads error:", err);
    return NextResponse.json({ error: "Failed to update Ads config" }, { status: 500 });
  }
}
