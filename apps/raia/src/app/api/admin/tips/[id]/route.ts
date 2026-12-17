import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  computeTipPnlAmount,
  formatTipExitAlert,
  formatTipFollowUpAlert,
  getSubscriptionPackageIds,
} from "@/lib/tips-utils";
import { dispatchTipRealTimeParallel, type TipChannel } from "@/lib/integrations/tips-dispatcher";

const updateOutcomeSchema = z.object({
  outcomeStatus: z.enum([
    "ACTIVE_OPEN",
    "PARTIAL_PROFIT",
    "PARTIAL_LOSS",
    "TARGET_1_HIT",
    "TARGET_2_HIT",
    "PROFIT_BOOKED",
    "SL_HIT",
    "COST_TO_COST",
    "EXPIRED",
  ]),
  exitPrice: z.coerce.number().min(0).optional().nullable(),
  quantityOrLot: z.coerce.number().int().min(1).max(100000).optional(),
  profitLossAmount: z.coerce.number().optional(),
  performanceNotes: z.string().trim().max(500).optional().nullable(),
  sendExitAlert: z.boolean().default(false),
});

const followUpSchema = z.object({
  action: z.literal("add_follow_up"),
  eventType: z.enum([
    "FOLLOW_UP",
    "TRAILING_SL",
    "PARTIAL_PROFIT",
    "PARTIAL_LOSS",
    "TARGET_1_HIT",
    "TARGET_2_HIT",
    "PROFIT_BOOKED",
    "SL_HIT",
    "COST_TO_COST",
    "EXPIRED",
  ]),
  headline: z.string().trim().min(2).max(180),
  message: z.string().trim().min(2).max(1000),
  currentPrice: z.coerce.number().min(0).optional().nullable(),
  updatedStopLoss: z.coerce.number().min(0).optional().nullable(),
  partialBookPct: z.coerce.number().min(0).max(100).optional().nullable(),
  bookedQty: z.coerce.number().int().min(0).max(1000000).optional().nullable(),
  stepPnlAmount: z.coerce.number().optional(),
  overrideCumulativePnl: z.coerce.number().optional().nullable(),
  closeCall: z.boolean().default(false),
  broadcastChannels: z.boolean().default(true),
  notifyClientPortal: z.boolean().default(true),
});

async function notifySubscribedClientsOfTipUpdate(params: {
  tipId: string;
  targetPackageIds: string[];
  packageName: string;
  title: string;
  message: string;
  adminId: string;
}) {
  try {
    const clientIds = new Set<string>();

    const deliveryRows = await prisma.tipDeliveryLog.findMany({
      where: { tipId: params.tipId, clientId: { not: null } },
      select: { clientId: true },
    });
    for (const r of deliveryRows) {
      if (r.clientId) clientIds.add(r.clientId);
    }

    const activeSubs = await prisma.subscription.findMany({
      where: { isDraft: false, isPaused: false },
      select: { clientId: true, packageId: true, selectedPackageIdsJson: true },
    });
    for (const sub of activeSubs) {
      if (params.targetPackageIds.length === 0 || params.packageName.toLowerCase().includes("all")) {
        clientIds.add(sub.clientId);
        continue;
      }
      const subPkgIds = getSubscriptionPackageIds(sub);
      if (params.targetPackageIds.some((id) => subPkgIds.includes(id))) {
        clientIds.add(sub.clientId);
      }
    }

    const ids = Array.from(clientIds);
    if (ids.length === 0) return;

    await prisma.pushNotification.create({
      data: {
        title: params.title,
        message: params.message,
        category: "TRADE_ALERT",
        targetAudience: "SPECIFIC_CLIENTS",
        ctaLabel: "Open Live Tips Stream",
        ctaUrl: "/client?tab=tips",
        priority: "HIGH",
        totalRecipients: ids.length,
        sentByAdminId: params.adminId,
        recipients: {
          create: ids.map((clientId) => ({
            recipientType: "CLIENT",
            clientId,
          })),
        },
      },
    });
  } catch (err) {
    console.warn("notifySubscribedClientsOfTipUpdate warning:", err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const session = await requireAdmin("ADMIN");
    const { id } = await context.params;

    const existing = await prisma.marketTip.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Tip record not found." }, { status: 404 });
    }

    const raw = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    let targetPackageIds: string[] = [];
    let channels: TipChannel[] = ["TELEGRAM", "WHATSAPP", "SMS"];
    try {
      if (existing.targetPackageIdsJson) {
        targetPackageIds = JSON.parse(existing.targetPackageIdsJson);
      }
      if (existing.channelsJson) {
        channels = JSON.parse(existing.channelsJson);
      }
    } catch {
      // fallback defaults
    }

    // 1. NEW FULL FOLLOW-UP, TARGET HIT, TRAILING SL, OR PARTIAL PROFIT/LOSS FLOW
    if (raw.action === "add_follow_up") {
      const parsed = followUpSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid follow-up update fields." },
          { status: 400 }
        );
      }
      const d = parsed.data;
      const isClosingEvent =
        d.closeCall ||
        ["TARGET_2_HIT", "PROFIT_BOOKED", "SL_HIT", "COST_TO_COST", "EXPIRED"].includes(
          d.eventType
        );

      // Compute step P&L delta cleanly if not explicitly passed
      let stepPnl = Number(d.stepPnlAmount ?? 0);
      if (
        d.stepPnlAmount === undefined &&
        d.currentPrice &&
        d.currentPrice > 0 &&
        ["PARTIAL_PROFIT", "PARTIAL_LOSS", "TARGET_1_HIT", "TARGET_2_HIT", "PROFIT_BOOKED", "SL_HIT"].includes(
          d.eventType
        )
      ) {
        const pct = d.partialBookPct ?? (isClosingEvent ? 100 : 50);
        const qtySlice =
          d.bookedQty && d.bookedQty > 0
            ? d.bookedQty
            : Math.max(1, Math.round(((existing.quantityOrLot || 1) * pct) / 100));
        stepPnl = computeTipPnlAmount({
          action: existing.action,
          entryPrice: existing.entryPrice,
          exitPrice: d.currentPrice,
          quantityOrLot: qtySlice,
        });
      }
      stepPnl = Math.round(stepPnl * 100) / 100;

      const cumulativePnl =
        typeof d.overrideCumulativePnl === "number" && Number.isFinite(d.overrideCumulativePnl)
          ? Math.round(d.overrideCumulativePnl * 100) / 100
          : Math.round((Number(existing.profitLossAmount || 0) + stepPnl) * 100) / 100;

      let nextOutcomeStatus = existing.outcomeStatus;
      if (d.eventType === "PARTIAL_PROFIT" && !isClosingEvent) {
        nextOutcomeStatus = "PARTIAL_PROFIT";
      } else if (d.eventType === "PARTIAL_LOSS" && !isClosingEvent) {
        nextOutcomeStatus = "PARTIAL_LOSS";
      } else if (
        ["TARGET_1_HIT", "TARGET_2_HIT", "PROFIT_BOOKED", "SL_HIT", "COST_TO_COST", "EXPIRED"].includes(
          d.eventType
        )
      ) {
        nextOutcomeStatus = d.eventType;
      }

      const logChannels = [...(d.broadcastChannels ? channels : []), ...(d.notifyClientPortal ? ["CLIENT_PORTAL"] : [])];

      const followUpLog = await prisma.tipFollowUpLog.create({
        data: {
          tipId: existing.id,
          eventType: d.eventType,
          headline: d.headline,
          message: d.message,
          currentPrice: d.currentPrice ?? null,
          updatedStopLoss: d.updatedStopLoss ?? null,
          partialBookPct: d.partialBookPct ?? null,
          bookedQty: d.bookedQty ?? null,
          bookedPnlAmount: stepPnl,
          cumulativePnl,
          isClosingEvent,
          channelsSentJson: JSON.stringify(logChannels),
          createdByAdminId: session.adminId,
          createdByName: session.fullName || "Research Desk",
        },
      });

      const mergedNote = `${new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      })} [${d.eventType.replace(/_/g, " ")}]: ${d.headline} — ${d.message}`;

      const updated = await prisma.marketTip.update({
        where: { id: existing.id },
        data: {
          outcomeStatus: nextOutcomeStatus,
          stopLoss: d.updatedStopLoss && d.updatedStopLoss > 0 ? d.updatedStopLoss : existing.stopLoss,
          exitPrice: d.currentPrice ?? existing.exitPrice,
          profitLossAmount: cumulativePnl,
          closedAt: isClosingEvent ? existing.closedAt || new Date() : null,
          performanceNotes: existing.performanceNotes
            ? `${mergedNote}\n${existing.performanceNotes}`.slice(0, 1200)
            : mergedNote.slice(0, 1200),
        },
        include: {
          deliveries: { orderBy: { createdAt: "desc" }, take: 15 },
          followUps: { orderBy: { createdAt: "desc" } },
        },
      });

      let dispatchSummary: { durationMs: number; deliveredCount: number } | null = null;
      if (d.broadcastChannels) {
        const { richText, smsText } = formatTipFollowUpAlert({
          tipCode: existing.tipCode,
          action: existing.action,
          symbol: existing.symbol,
          tradeType: existing.tradeType,
          eventType: d.eventType,
          headline: d.headline,
          message: d.message,
          currentPrice: d.currentPrice,
          updatedStopLoss: d.updatedStopLoss,
          partialBookPct: d.partialBookPct,
          stepPnlAmount: stepPnl,
          cumulativePnl,
        });

        const res = await dispatchTipRealTimeParallel({
          tipId: existing.id,
          targetPackageIds,
          channels,
          richText,
          smsText,
        });
        dispatchSummary = {
          durationMs: res.dispatchDurationMs,
          deliveredCount: res.deliveredCount,
        };
      }

      if (d.notifyClientPortal) {
        await notifySubscribedClientsOfTipUpdate({
          tipId: existing.id,
          targetPackageIds,
          packageName: existing.packageName,
          title: `${existing.symbol}: ${d.headline}`,
          message: `${d.message}${d.updatedStopLoss ? ` | Revised SL: ₹${d.updatedStopLoss}` : ""}${
            stepPnl !== 0 ? ` | Booked: ₹${stepPnl.toLocaleString("en-IN")}` : ""
          }`,
          adminId: session.adminId,
        });
      }

      await recordAuditLog({
        actorType: "ADMIN",
        actorId: session.adminId,
        actorEmail: session.email,
        action: "MARKET_TIP_FOLLOW_UP_LOGGED",
        entityType: "MarketTip",
        entityId: existing.id,
        details: {
          tipCode: existing.tipCode,
          eventType: d.eventType,
          headline: d.headline,
          stepPnl,
          cumulativePnl,
          isClosingEvent,
        },
      });

      return NextResponse.json({
        tip: updated,
        followUpLog,
        dispatchSummary,
      });
    }

    // 2. LEGACY DIRECT OUTCOME PATCH (from Tips Performance or quick outcome edit)
    const parsed = updateOutcomeSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update fields." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const qty = d.quantityOrLot ?? existing.quantityOrLot;
    let resolvedPnl = existing.profitLossAmount;

    if (typeof d.profitLossAmount === "number" && Number.isFinite(d.profitLossAmount)) {
      resolvedPnl = Math.round(d.profitLossAmount * 100) / 100;
    } else if (d.exitPrice && d.exitPrice > 0) {
      resolvedPnl = computeTipPnlAmount({
        action: existing.action,
        entryPrice: existing.entryPrice,
        exitPrice: d.exitPrice,
        quantityOrLot: qty,
      });
    } else if (d.outcomeStatus === "ACTIVE_OPEN" || d.outcomeStatus === "COST_TO_COST") {
      resolvedPnl = 0;
    }

    const isStillRunning = ["ACTIVE_OPEN", "PARTIAL_PROFIT", "PARTIAL_LOSS"].includes(
      d.outcomeStatus
    );

    await prisma.tipFollowUpLog.create({
      data: {
        tipId: existing.id,
        eventType: d.outcomeStatus,
        headline: d.outcomeStatus.replace(/_/g, " "),
        message:
          d.performanceNotes ||
          `Updated ${existing.symbol} to ${d.outcomeStatus.replace(/_/g, " ")}${
            d.exitPrice ? ` @ ₹${d.exitPrice}` : ""
          }.`,
        currentPrice: d.exitPrice ?? existing.exitPrice ?? null,
        bookedQty: qty,
        bookedPnlAmount: Math.round((resolvedPnl - (existing.profitLossAmount || 0)) * 100) / 100,
        cumulativePnl: resolvedPnl,
        isClosingEvent: !isStillRunning,
        channelsSentJson: JSON.stringify([...(d.sendExitAlert ? channels : []), "CLIENT_PORTAL"]),
        createdByAdminId: session.adminId,
        createdByName: session.fullName || "Research Desk",
      },
    });

    const updated = await prisma.marketTip.update({
      where: { id },
      data: {
        outcomeStatus: d.outcomeStatus,
        exitPrice: d.exitPrice ?? existing.exitPrice,
        quantityOrLot: qty,
        profitLossAmount: resolvedPnl,
        performanceNotes: d.performanceNotes ?? existing.performanceNotes,
        closedAt: isStillRunning ? null : existing.closedAt || new Date(),
      },
      include: {
        deliveries: { orderBy: { createdAt: "desc" }, take: 15 },
        followUps: { orderBy: { createdAt: "desc" } },
      },
    });

    let exitDispatchSummary: { durationMs: number; deliveredCount: number } | null = null;
    if (d.sendExitAlert && d.outcomeStatus !== "ACTIVE_OPEN") {
      const { richText, smsText } = formatTipExitAlert({
        tipCode: existing.tipCode,
        action: existing.action,
        symbol: existing.symbol,
        tradeType: existing.tradeType,
        outcomeStatus: d.outcomeStatus,
        exitPrice: d.exitPrice ?? existing.exitPrice,
        profitLossAmount: resolvedPnl,
      });

      const res = await dispatchTipRealTimeParallel({
        tipId: existing.id,
        targetPackageIds,
        channels,
        richText,
        smsText,
      });
      exitDispatchSummary = {
        durationMs: res.dispatchDurationMs,
        deliveredCount: res.deliveredCount,
      };
    }

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: session.adminId,
      actorEmail: session.email,
      action: "MARKET_TIP_OUTCOME_UPDATED",
      entityType: "MarketTip",
      entityId: id,
      details: {
        tipCode: existing.tipCode,
        outcomeStatus: d.outcomeStatus,
        profitLossAmount: resolvedPnl,
      },
    });

    return NextResponse.json({ tip: updated, exitDispatchSummary });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/admin/tips/[id] error:", err);
    return NextResponse.json({ error: "Failed to update tip outcome." }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const session = await requireAdmin("ADMIN");
    const { id } = await context.params;
    const deleted = await prisma.marketTip.delete({ where: { id } });
    await recordAuditLog({
      actorType: "ADMIN",
      actorId: session.adminId,
      actorEmail: session.email,
      action: "MARKET_TIP_DELETED",
      entityType: "MarketTip",
      entityId: id,
      details: { tipCode: deleted.tipCode, symbol: deleted.symbol },
    });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("DELETE /api/admin/tips/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete tip." }, { status: 500 });
  }
}
