import { prisma } from "../db";
import { getEffectiveIntegrationConfigs } from "./runtime-config";
import { recordAuditLog } from "../audit";

export const ADS_ROUTING_SETTING_KEY = "ads_routing_config";

export interface AdsRoutingConfig {
  coordinatorAdminId: string | null;
  routeAdLeadsToCoordinator: boolean;
  routeOrganicLeadsToCoordinator: boolean;
  defaultTargetLevel: number;
}

export const DEFAULT_ADS_ROUTING_CONFIG: AdsRoutingConfig = {
  coordinatorAdminId: null,
  routeAdLeadsToCoordinator: true,
  routeOrganicLeadsToCoordinator: false,
  defaultTargetLevel: 1,
};

export async function getAdsRoutingConfig(): Promise<AdsRoutingConfig> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: ADS_ROUTING_SETTING_KEY },
  });
  if (!row) return DEFAULT_ADS_ROUTING_CONFIG;
  try {
    const parsed = JSON.parse(row.valueJson) as Partial<AdsRoutingConfig>;
    return { ...DEFAULT_ADS_ROUTING_CONFIG, ...parsed };
  } catch {
    return DEFAULT_ADS_ROUTING_CONFIG;
  }
}

export async function saveAdsRoutingConfig(
  cfg: Partial<AdsRoutingConfig>,
  adminId: string
): Promise<AdsRoutingConfig> {
  const prev = await getAdsRoutingConfig();
  const next: AdsRoutingConfig = {
    coordinatorAdminId:
      cfg.coordinatorAdminId !== undefined ? cfg.coordinatorAdminId || null : prev.coordinatorAdminId,
    routeAdLeadsToCoordinator:
      cfg.routeAdLeadsToCoordinator !== undefined
        ? Boolean(cfg.routeAdLeadsToCoordinator)
        : prev.routeAdLeadsToCoordinator,
    routeOrganicLeadsToCoordinator:
      cfg.routeOrganicLeadsToCoordinator !== undefined
        ? Boolean(cfg.routeOrganicLeadsToCoordinator)
        : prev.routeOrganicLeadsToCoordinator,
    defaultTargetLevel:
      cfg.defaultTargetLevel !== undefined
        ? Math.min(4, Math.max(1, Number(cfg.defaultTargetLevel) || 1))
        : prev.defaultTargetLevel,
  };

  await prisma.systemSetting.upsert({
    where: { key: ADS_ROUTING_SETTING_KEY },
    update: {
      valueJson: JSON.stringify(next),
      updatedByAdminId: adminId,
    },
    create: {
      key: ADS_ROUTING_SETTING_KEY,
      category: "CRM",
      description: "Dedicated Lead Coordinator & Google/Meta Ads lead distribution settings",
      valueJson: JSON.stringify(next),
      updatedByAdminId: adminId,
    },
  });
  return next;
}

export async function generateAdCampaignCode(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `AD-${year}-`;
  const existing = await prisma.adCampaign.findMany({
    where: { campaignCode: { startsWith: prefix } },
    select: { campaignCode: true },
  });
  let maxSeq = 0;
  for (const row of existing) {
    const tail = Number(row.campaignCode.slice(prefix.length));
    if (Number.isFinite(tail) && tail > maxSeq) maxSeq = tail;
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;
}

export function buildCampaignTrackingUrl(
  baseAppUrl: string,
  campaign: {
    id: string;
    landingPath: string;
    utmSource: string;
    utmMedium: string;
    utmCampaign: string;
    utmContent?: string | null;
  }
): string {
  const cleanBase = baseAppUrl.replace(/\/+$/, "");
  const path = campaign.landingPath.startsWith("/") ? campaign.landingPath : `/${campaign.landingPath}`;
  const qs = new URLSearchParams({
    utm_source: campaign.utmSource,
    utm_medium: campaign.utmMedium || "cpc",
    utm_campaign: campaign.utmCampaign,
    ad_campaign_id: campaign.id,
  });
  if (campaign.utmContent) qs.set("utm_content", campaign.utmContent);
  return `${cleanBase}${path}?${qs.toString()}`;
}

export interface LeadAttributionInput {
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmContent?: string | null;
  gclid?: string | null;
  fbclid?: string | null;
  adCampaignId?: string | null;
  landingUrl?: string | null;
  fallbackSource?: string;
}

export interface ResolvedLeadAttribution {
  adPlatform: "GOOGLE_ADS" | "META_ADS" | "ORGANIC_DIRECT";
  crmSource: string;
  adCampaignId: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  gclid: string | null;
  fbclid: string | null;
  landingUrl: string | null;
  campaignCoordinatorId: string | null;
}

/**
 * Classifies Google Ads, Meta Ads, and Organic/Direct landing page leads cleanly
 * so Organic traffic never mixes or collapses with Paid Ad attribution.
 */
export async function resolveLeadAttribution(
  input: LeadAttributionInput
): Promise<ResolvedLeadAttribution> {
  const utmSource = input.utmSource?.trim() || null;
  const utmMedium = input.utmMedium?.trim() || null;
  const utmCampaign = input.utmCampaign?.trim() || null;
  const utmContent = input.utmContent?.trim() || null;
  const gclid = input.gclid?.trim() || null;
  const fbclid = input.fbclid?.trim() || null;
  const rawCampaignId = input.adCampaignId?.trim() || null;
  const landingUrl = input.landingUrl?.trim() || null;

  let matchedCampaign = rawCampaignId
    ? await prisma.adCampaign.findUnique({
        where: { id: rawCampaignId },
        select: { id: true, platform: true, assignedCoordinatorId: true, utmCampaign: true },
      })
    : null;

  if (!matchedCampaign && utmCampaign) {
    matchedCampaign = await prisma.adCampaign.findFirst({
      where: {
        OR: [{ utmCampaign }, { externalCampaignId: utmCampaign }, { campaignCode: utmCampaign }],
      },
      select: { id: true, platform: true, assignedCoordinatorId: true, utmCampaign: true },
    });
  }

  const srcLower = (utmSource || "").toLowerCase();
  let adPlatform: "GOOGLE_ADS" | "META_ADS" | "ORGANIC_DIRECT" = "ORGANIC_DIRECT";

  if (
    matchedCampaign?.platform === "GOOGLE_ADS" ||
    Boolean(gclid) ||
    srcLower.includes("google") ||
    srcLower.includes("adwords") ||
    srcLower.includes("youtube")
  ) {
    adPlatform = "GOOGLE_ADS";
  } else if (
    matchedCampaign?.platform === "META_ADS" ||
    Boolean(fbclid) ||
    srcLower.includes("meta") ||
    srcLower.includes("facebook") ||
    srcLower.includes("instagram") ||
    srcLower === "fb" ||
    srcLower === "ig"
  ) {
    adPlatform = "META_ADS";
  }

  const crmSource =
    adPlatform === "GOOGLE_ADS"
      ? "GOOGLE_ADS"
      : adPlatform === "META_ADS"
        ? "META_ADS"
        : utmSource
          ? "AD_LANDING"
          : input.fallbackSource || "FREE_TRIAL";

  return {
    adPlatform,
    crmSource,
    adCampaignId: matchedCampaign?.id || null,
    utmSource,
    utmMedium,
    utmCampaign: utmCampaign || matchedCampaign?.utmCampaign || null,
    utmContent,
    gclid,
    fbclid,
    landingUrl,
    campaignCoordinatorId: matchedCampaign?.assignedCoordinatorId || null,
  };
}

async function fetchGoogleAdsAccessToken(creds: {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
}): Promise<string> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      refresh_token: creds.refreshToken,
      grant_type: "refresh_token",
    }),
  });
  const json = (await res.json()) as { access_token?: string; error_description?: string };
  if (!res.ok || !json.access_token) {
    throw new Error(json.error_description || "Google OAuth token exchange failed");
  }
  return json.access_token;
}

/**
 * Fetches & syncs campaigns from Google Ads API & Meta Marketing API (or Sandbox Demo campaigns).
 */
export async function syncPlatformAds(params: {
  platform: "ALL" | "GOOGLE_ADS" | "META_ADS";
  adminId: string;
}): Promise<{
  syncedCount: number;
  googleMode: string;
  metaMode: string;
  notes: string[];
}> {
  const cfg = await getEffectiveIntegrationConfigs();
  const routing = await getAdsRoutingConfig();
  let syncedCount = 0;
  const notes: string[] = [];

  // 1. Google Ads Sync
  const gCfg = cfg.google_ads;
  const gMode =
    gCfg.provider === "none"
      ? "NOT_CONFIGURED"
      : gCfg.provider === "google_ads" && gCfg.customerId && gCfg.developerToken && gCfg.refreshToken
        ? "LIVE"
        : "SANDBOX";

  if (params.platform === "ALL" || params.platform === "GOOGLE_ADS") {
    if (gMode === "LIVE") {
      try {
        const cleanCid = gCfg.customerId.replace(/\D/g, "");
        const accessToken = await fetchGoogleAdsAccessToken({
          clientId: gCfg.clientId,
          clientSecret: gCfg.clientSecret,
          refreshToken: gCfg.refreshToken,
        });
        const gaql = `SELECT campaign.id, campaign.name, campaign.status, campaign_budget.amount_micros, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions FROM campaign WHERE campaign.status != 'REMOVED' ORDER BY metrics.impressions DESC LIMIT 50`;
        const apiRes = await fetch(
          `https://googleads.googleapis.com/v18/customers/${cleanCid}/googleAds:searchStream`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "developer-token": gCfg.developerToken,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ query: gaql }),
          }
        );
        if (!apiRes.ok) {
          const errTxt = await apiRes.text();
          notes.push(`Google Ads API HTTP ${apiRes.status}: ${errTxt.slice(0, 140)}`);
        } else {
          const chunks = (await apiRes.json()) as Array<{
            results?: Array<{
              campaign?: { id?: string; name?: string; status?: string };
              campaignBudget?: { amountMicros?: string };
              metrics?: {
                impressions?: string;
                clicks?: string;
                costMicros?: string;
                conversions?: number;
              };
            }>;
          }>;
          const rows = chunks.flatMap((c) => c.results || []);
          for (const row of rows) {
            const extId = row.campaign?.id ? `gads_${row.campaign.id}` : null;
            if (!extId) continue;
            const name = row.campaign?.name || `Google Campaign ${row.campaign?.id}`;
            const status = row.campaign?.status === "ENABLED" ? "ACTIVE" : "PAUSED";
            const dailyBudget = Math.round(Number(row.campaignBudget?.amountMicros || 0) / 1_000_000);
            const spendInr = Math.round(Number(row.metrics?.costMicros || 0) / 1_000_000);
            const impressions = Number(row.metrics?.impressions || 0);
            const clicks = Number(row.metrics?.clicks || 0);
            const conversions = Math.round(Number(row.metrics?.conversions || 0));

            const existing = await prisma.adCampaign.findUnique({
              where: { externalCampaignId: extId },
            });
            if (existing) {
              await prisma.adCampaign.update({
                where: { id: existing.id },
                data: {
                  name,
                  status,
                  dailyBudget: dailyBudget || existing.dailyBudget,
                  spendInr,
                  impressions,
                  clicks,
                  conversions: Math.max(existing.conversions, conversions),
                  lastSyncedAt: new Date(),
                },
              });
            } else {
              const code = await generateAdCampaignCode();
              await prisma.adCampaign.create({
                data: {
                  campaignCode: code,
                  platform: "GOOGLE_ADS",
                  externalAccountId: cleanCid,
                  externalCampaignId: extId,
                  name,
                  status,
                  syncSource: "AUTO_SYNCED_GOOGLE",
                  dailyBudget: dailyBudget || 1500,
                  spendInr,
                  impressions,
                  clicks,
                  conversions,
                  targetSegment: "Nifty Options",
                  landingPath: "/free-trial",
                  utmSource: "google",
                  utmMedium: "cpc",
                  utmCampaign: name.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 40),
                  assignedCoordinatorId: routing.coordinatorAdminId,
                  lastSyncedAt: new Date(),
                },
              });
            }
            syncedCount += 1;
          }
          notes.push(`Synced ${rows.length} campaign(s) from Google Ads Account ${gCfg.customerId}.`);
        }
      } catch (err) {
        notes.push(
          `Google Ads sync error: ${err instanceof Error ? err.message : "unknown"}`
        );
      }
    } else if (gMode === "SANDBOX") {
      const demoGoogle = [
        {
          externalCampaignId: "gads_sbx_nifty_search",
          name: "Search — Nifty 50 Intraday & Weekly Options",
          targetSegment: "Nifty Options",
          dailyBudget: 2500,
          spendInr: 18400,
          impressions: 42600,
          clicks: 1690,
          conversions: 28,
          utmCampaign: "google_nifty_options_search",
        },
        {
          externalCampaignId: "gads_sbx_bnf_pmax",
          name: "Performance Max — BankNifty & SEBI RA Trial",
          targetSegment: "Bank Nifty Options",
          dailyBudget: 2000,
          spendInr: 14200,
          impressions: 58900,
          clicks: 1340,
          conversions: 19,
          utmCampaign: "google_bnf_pmax_trial",
        },
      ];
      for (const item of demoGoogle) {
        const existing = await prisma.adCampaign.findUnique({
          where: { externalCampaignId: item.externalCampaignId },
        });
        if (!existing) {
          const code = await generateAdCampaignCode();
          await prisma.adCampaign.create({
            data: {
              campaignCode: code,
              platform: "GOOGLE_ADS",
              externalAccountId: "SBX-GOOGLE-9901",
              externalCampaignId: item.externalCampaignId,
              name: item.name,
              objective: "LEADS",
              status: "ACTIVE",
              syncSource: "AUTO_SYNCED_GOOGLE",
              dailyBudget: item.dailyBudget,
              spendInr: item.spendInr,
              impressions: item.impressions,
              clicks: item.clicks,
              conversions: item.conversions,
              targetSegment: item.targetSegment,
              landingPath: "/free-trial",
              utmSource: "google",
              utmMedium: "cpc",
              utmCampaign: item.utmCampaign,
              headline: `SEBI Registered Research Analyst · ${item.targetSegment}`,
              adCopy: "Join 7-Day Free Trial with strict Stop-Loss & Target alerts on WhatsApp & Telegram.",
              assignedCoordinatorId: routing.coordinatorAdminId,
              lastSyncedAt: new Date(),
            },
          });
          syncedCount += 1;
        } else {
          await prisma.adCampaign.update({
            where: { id: existing.id },
            data: { lastSyncedAt: new Date() },
          });
        }
      }
      notes.push("Google Ads Sandbox sync ready (add Google Ads API keys for live fetch).");
    }
  }

  // 2. Meta Ads Sync
  const mCfg = cfg.meta_ads;
  const mMode =
    mCfg.provider === "none"
      ? "NOT_CONFIGURED"
      : mCfg.provider === "meta_ads" && mCfg.adAccountId && mCfg.accessToken
        ? "LIVE"
        : "SANDBOX";

  if (params.platform === "ALL" || params.platform === "META_ADS") {
    if (mMode === "LIVE") {
      try {
        const cleanAct = mCfg.adAccountId.replace(/^act_/, "");
        const fields =
          "id,name,status,objective,daily_budget,insights.date_preset(maximum){spend,impressions,clicks,actions}";
        const res = await fetch(
          `https://graph.facebook.com/v21.0/act_${encodeURIComponent(cleanAct)}/campaigns?fields=${encodeURIComponent(fields)}&limit=50`,
          {
            headers: { Authorization: `Bearer ${mCfg.accessToken}` },
          }
        );
        const json = (await res.json()) as {
          data?: Array<{
            id: string;
            name: string;
            status: string;
            objective?: string;
            daily_budget?: string;
            insights?: {
              data?: Array<{
                spend?: string;
                impressions?: string;
                clicks?: string;
                actions?: Array<{ action_type?: string; value?: string }>;
              }>;
            };
          }>;
          error?: { message?: string };
        };
        if (!res.ok || json.error) {
          notes.push(`Meta Ads API error: ${json.error?.message || `HTTP ${res.status}`}`);
        } else {
          const list = json.data || [];
          for (const c of list) {
            const extId = `meta_${c.id}`;
            const ins = c.insights?.data?.[0];
            const leadAction = ins?.actions?.find((a) =>
              (a.action_type || "").toLowerCase().includes("lead")
            );
            const status = c.status === "ACTIVE" ? "ACTIVE" : "PAUSED";
            const dailyBudget = Math.round(Number(c.daily_budget || 0) / 100) || 1200;
            const spendInr = Math.round(Number(ins?.spend || 0));
            const impressions = Number(ins?.impressions || 0);
            const clicks = Number(ins?.clicks || 0);
            const conversions = Number(leadAction?.value || 0);

            const existing = await prisma.adCampaign.findUnique({
              where: { externalCampaignId: extId },
            });
            if (existing) {
              await prisma.adCampaign.update({
                where: { id: existing.id },
                data: {
                  name: c.name,
                  status,
                  dailyBudget,
                  spendInr,
                  impressions,
                  clicks,
                  conversions: Math.max(existing.conversions, conversions),
                  lastSyncedAt: new Date(),
                },
              });
            } else {
              const code = await generateAdCampaignCode();
              await prisma.adCampaign.create({
                data: {
                  campaignCode: code,
                  platform: "META_ADS",
                  externalAccountId: `act_${cleanAct}`,
                  externalCampaignId: extId,
                  name: c.name,
                  objective: c.objective || "LEADS",
                  status,
                  syncSource: "AUTO_SYNCED_META",
                  dailyBudget,
                  spendInr,
                  impressions,
                  clicks,
                  conversions,
                  targetSegment: "Equity Cash",
                  landingPath: "/free-trial",
                  utmSource: "meta",
                  utmMedium: "paid_social",
                  utmCampaign: c.name.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 40),
                  assignedCoordinatorId: routing.coordinatorAdminId,
                  lastSyncedAt: new Date(),
                },
              });
            }
            syncedCount += 1;
          }
          notes.push(`Synced ${list.length} campaign(s) from Meta Ad Account act_${cleanAct}.`);
        }
      } catch (err) {
        notes.push(
          `Meta Ads sync error: ${err instanceof Error ? err.message : "unknown"}`
        );
      }
    } else if (mMode === "SANDBOX") {
      const demoMeta = [
        {
          externalCampaignId: "meta_sbx_ig_reels_trial",
          name: "Instagram Reels — Stock Cash & Positional Alpha",
          targetSegment: "Equity Cash",
          dailyBudget: 1500,
          spendInr: 11200,
          impressions: 67500,
          clicks: 2180,
          conversions: 24,
          utmCampaign: "meta_ig_reels_equity_trial",
        },
        {
          externalCampaignId: "meta_sbx_fb_mcx_leadgen",
          name: "Facebook Instant Form — MCX Gold & Crude Pulse",
          targetSegment: "MCX Commodity",
          dailyBudget: 1800,
          spendInr: 9600,
          impressions: 39200,
          clicks: 1120,
          conversions: 15,
          utmCampaign: "meta_fb_mcx_leadgen",
        },
      ];
      for (const item of demoMeta) {
        const existing = await prisma.adCampaign.findUnique({
          where: { externalCampaignId: item.externalCampaignId },
        });
        if (!existing) {
          const code = await generateAdCampaignCode();
          await prisma.adCampaign.create({
            data: {
              campaignCode: code,
              platform: "META_ADS",
              externalAccountId: "act_SBX_7741",
              externalCampaignId: item.externalCampaignId,
              name: item.name,
              objective: "LEADS",
              status: "ACTIVE",
              syncSource: "AUTO_SYNCED_META",
              dailyBudget: item.dailyBudget,
              spendInr: item.spendInr,
              impressions: item.impressions,
              clicks: item.clicks,
              conversions: item.conversions,
              targetSegment: item.targetSegment,
              landingPath: "/free-trial",
              utmSource: "meta",
              utmMedium: "paid_social",
              utmCampaign: item.utmCampaign,
              headline: `Try ${item.targetSegment} Research Free for 7 Days`,
              adCopy: "Transparent SEBI RA calls with real-time Telegram & WhatsApp execution levels.",
              assignedCoordinatorId: routing.coordinatorAdminId,
              lastSyncedAt: new Date(),
            },
          });
          syncedCount += 1;
        } else {
          await prisma.adCampaign.update({
            where: { id: existing.id },
            data: { lastSyncedAt: new Date() },
          });
        }
      }
      notes.push("Meta Ads Sandbox sync ready (add Meta Ad Account & Access Token for live sync).");
    }
  }

  await recordAuditLog({
    actorType: "ADMIN",
    actorId: params.adminId,
    action: "ADS_PLATFORM_SYNC",
    entityType: "AdCampaign",
    details: { platform: params.platform, syncedCount, googleMode: gMode, metaMode: mMode },
  });

  return { syncedCount, googleMode: gMode, metaMode: mMode, notes };
}
