import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { buildMarketTipFilter, computeTipsPerformanceSummary } from "@/lib/tips-performance";
import { getPublishedResearchReportCodes } from "@/lib/research-report-pdf";

export async function GET(req: NextRequest) {
  try {
    const where = buildMarketTipFilter(req.nextUrl.searchParams);
    const publishedCodes = await getPublishedResearchReportCodes();

    const [tips, packages, publishedResearchReports] = await Promise.all([
      prisma.marketTip.findMany({
        where,
        orderBy: { dispatchedAt: "desc" },
        take: 200,
        select: {
          id: true,
          tipCode: true,
          packageName: true,
          marketCategory: true,
          tradeType: true,
          action: true,
          exchange: true,
          symbol: true,
          entryPrice: true,
          entryRangeText: true,
          stopLoss: true,
          target1: true,
          target2: true,
          exitPrice: true,
          quantityOrLot: true,
          rationale: true,
          profitLossAmount: true,
          outcomeStatus: true,
          dispatchedAt: true,
          closedAt: true,
          performanceNotes: true,
        },
      }),
      prisma.package.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { baseFee: "asc" }],
        select: { id: true, name: true, segment: true },
      }),
      publishedCodes.length > 0
        ? prisma.researchArchiveRecord.findMany({
            where: { reportCode: { in: publishedCodes } },
            orderBy: { recommendationDate: "desc" },
            take: 12,
            select: {
              id: true,
              reportCode: true,
              symbol: true,
              segment: true,
              action: true,
              title: true,
              rationaleSummary: true,
              signedByAnalyst: true,
              recommendationDate: true,
            },
          })
        : Promise.resolve([]),
    ]);

    const performance = computeTipsPerformanceSummary(tips);

    return NextResponse.json({
      tips,
      packages,
      performance,
      publishedResearchReports,
    });
  } catch (err) {
    console.error("GET /api/performance error:", err);
    return NextResponse.json(
      { error: "Failed to load public performance ledger." },
      { status: 500 }
    );
  }
}
