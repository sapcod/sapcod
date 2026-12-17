import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { formatMarketTipAlert } from "@/lib/tips-utils";
import {
  dispatchTipRealTimeParallel,
  getEligibleTipRecipients,
  type TipChannel,
} from "@/lib/integrations/tips-dispatcher";
import { buildMarketTipFilter, computeTipsPerformanceSummary } from "@/lib/tips-performance";

const createTipSchema = z.object({
  marketCategory: z.enum(["STOCK", "STOCK_FO", "INDEX_FO", "COMMODITY"]),
  tradeType: z.enum(["INTRADAY", "DELIVERY", "BTST", "STBT"]),
  action: z.enum(["BUY", "SELL"]).default("BUY"),
  exchange: z.string().trim().min(2).max(12).default("NSE"),
  symbol: z.string().trim().min(2, "Symbol / Instrument is required").max(80),
  entryPrice: z.coerce.number().positive("Entry price must be > 0"),
  entryRangeText: z.string().trim().max(40).optional().nullable(),
  stopLoss: z.coerce.number().positive("Stop Loss must be > 0"),
  target1: z.coerce.number().positive("Target 1 must be > 0"),
  target2: z.coerce.number().positive().optional().nullable(),
  quantityOrLot: z.coerce.number().int().min(1).max(1000000).default(1),
  lotsCount: z.coerce.number().int().min(1).max(1000).optional().nullable(),
  lotSize: z.coerce.number().int().min(1).max(100000).optional().nullable(),
  rationale: z.string().trim().max(500).optional().nullable(),
  chartImageUrl: z.string().trim().max(500).optional().nullable(),
  targetPackageIds: z.array(z.string()).default([]),
  useExplicitSelection: z.boolean().optional(),
  selectedClientIds: z.array(z.string()).optional(),
  selectedSubscriberIds: z.array(z.string()).optional(),
  channels: z
    .array(z.enum(["TELEGRAM", "WHATSAPP", "SMS"]))
    .min(1, "Select at least one delivery channel (Telegram, WhatsApp, or SMS)"),
});

async function generateTipCode(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `TIP-${year}-`;
  const last = await prisma.marketTip.findFirst({
    where: { tipCode: { startsWith: prefix } },
    orderBy: { createdAt: "desc" },
    select: { tipCode: true },
  });
  let seq = 1;
  if (last?.tipCode) {
    const tail = Number(last.tipCode.slice(prefix.length));
    if (Number.isFinite(tail) && tail >= 1) seq = tail + 1;
  }
  return `${prefix}${String(seq).padStart(4, "0")}`;
}

export async function GET(req: NextRequest) {
  try {
    await requireAdmin("VIEWER");

    const where = buildMarketTipFilter(req.nextUrl.searchParams);

    const [tips, packages, activeClientCounts, subscriberPreview] = await Promise.all([
      prisma.marketTip.findMany({
        where,
        orderBy: { dispatchedAt: "desc" },
        take: 150,
        include: {
          deliveries: {
            orderBy: { createdAt: "desc" },
            take: 15,
          },
          followUps: {
            orderBy: { createdAt: "desc" },
          },
        },
      }),
      prisma.package.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { baseFee: "asc" }],
        select: { id: true, name: true, segment: true },
      }),
      prisma.client.count({ where: { deletedAt: null, status: "ACTIVE" } }),
      getEligibleTipRecipients({
        targetPackageIds: [],
        channels: ["TELEGRAM", "WHATSAPP", "SMS"],
      }),
    ]);

    const performance = computeTipsPerformanceSummary(tips);

    return NextResponse.json({
      tips,
      packages,
      activeClientsCount: activeClientCounts,
      totalReachableTargets: subscriberPreview.recipients.length,
      performance,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/tips error:", err);
    return NextResponse.json({ error: "Failed to load market tips." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const session = await requireAdmin("ADMIN");
    const body = await req.json();
    const parsed = createTipSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid tip details." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const tipCode = await generateTipCode();

    let packageName = "All Active Plans";
    if (d.targetPackageIds.length > 0) {
      const selectedPkgs = await prisma.package.findMany({
        where: { id: { in: d.targetPackageIds } },
        select: { name: true },
      });
      if (selectedPkgs.length > 0) {
        packageName = selectedPkgs.map((p) => p.name).join(", ");
      }
    }

    const resolvedTotalQty =
      d.marketCategory !== "STOCK" && d.lotsCount && d.lotSize
        ? d.lotsCount * d.lotSize
        : d.quantityOrLot;

    const tip = await prisma.marketTip.create({
      data: {
        tipCode,
        packageId: d.targetPackageIds.length === 1 ? d.targetPackageIds[0] : null,
        packageName,
        targetPackageIdsJson: JSON.stringify(d.targetPackageIds),
        marketCategory: d.marketCategory,
        tradeType: d.tradeType,
        action: d.action,
        exchange: d.exchange.toUpperCase(),
        symbol: d.symbol.toUpperCase(),
        entryPrice: d.entryPrice,
        entryRangeText: d.entryRangeText || null,
        stopLoss: d.stopLoss,
        target1: d.target1,
        target2: d.target2 || null,
        quantityOrLot: resolvedTotalQty,
        rationale: d.rationale || null,
        chartImageUrl: d.chartImageUrl || null,
        channelsJson: JSON.stringify(d.channels),
        createdByAdminId: session.adminId,
      },
    });

    const { richText, smsText } = formatMarketTipAlert({
      tipCode,
      action: tip.action,
      symbol: tip.symbol,
      exchange: tip.exchange,
      marketCategory: tip.marketCategory,
      tradeType: tip.tradeType,
      entryPrice: tip.entryPrice,
      entryRangeText: tip.entryRangeText,
      stopLoss: tip.stopLoss,
      target1: tip.target1,
      target2: tip.target2,
      quantityOrLot: tip.quantityOrLot,
      lotsCount: d.lotsCount ?? null,
      lotSize: d.lotSize ?? null,
      packageName: tip.packageName,
      rationale: tip.rationale,
    });

    const dispatch = await dispatchTipRealTimeParallel({
      tipId: tip.id,
      targetPackageIds: d.targetPackageIds,
      channels: d.channels as TipChannel[],
      richText,
      smsText,
      useExplicitSelection: d.useExplicitSelection,
      selectedClientIds: d.selectedClientIds,
      selectedSubscriberIds: d.selectedSubscriberIds,
    });

    await prisma.tipFollowUpLog.create({
      data: {
        tipId: tip.id,
        eventType: "DISPATCHED",
        headline: `Initial ${tip.action} Call Published`,
        message:
          d.rationale ||
          `Published ${tip.action} ${tip.symbol} @ ₹${tip.entryPrice} | SL ₹${tip.stopLoss} | Target 1 ₹${tip.target1}${
            tip.target2 ? ` | Target 2 ₹${tip.target2}` : ""
          }`,
        currentPrice: tip.entryPrice,
        updatedStopLoss: tip.stopLoss,
        bookedPnlAmount: 0,
        cumulativePnl: 0,
        isClosingEvent: false,
        channelsSentJson: JSON.stringify([...d.channels, "CLIENT_PORTAL"]),
        createdByAdminId: session.adminId,
        createdByName: session.fullName || "Research Desk",
      },
    });

    const updatedTip = await prisma.marketTip.update({
      where: { id: tip.id },
      data: {
        totalRecipients: dispatch.totalDispatches,
        deliveredCount: dispatch.deliveredCount,
        failedCount: dispatch.failedCount,
        dispatchDurationMs: dispatch.dispatchDurationMs,
      },
      include: {
        deliveries: true,
        followUps: { orderBy: { createdAt: "desc" } },
      },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: session.adminId,
      actorEmail: session.email,
      action: "MARKET_TIP_DISPATCHED",
      entityType: "MarketTip",
      entityId: tip.id,
      details: {
        tipCode,
        symbol: tip.symbol,
        category: tip.marketCategory,
        tradeType: tip.tradeType,
        channels: d.channels,
        dispatchDurationMs: dispatch.dispatchDurationMs,
        totalDispatches: dispatch.totalDispatches,
        deliveredCount: dispatch.deliveredCount,
      },
    });

    return NextResponse.json(
      {
        tip: updatedTip,
        dispatchSummary: {
          durationMs: dispatch.dispatchDurationMs,
          totalDispatches: dispatch.totalDispatches,
          uniqueSubscribersCount: dispatch.uniqueSubscribersCount,
          deliveredCount: dispatch.deliveredCount,
          failedCount: dispatch.failedCount,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/tips error:", err);
    return NextResponse.json({ error: "Failed to dispatch tip." }, { status: 500 });
  }
}
