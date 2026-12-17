import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, requireAdmin } from "@/lib/auth";
import { buildOrganizationAnalysis } from "@/lib/analyst-engine";

// STRICTLY READ-ONLY ROUTE: Only GET is exported (no POST / PATCH / PUT / DELETE).
export async function GET() {
  try {
    await requireAdmin();

    const [clients, subscriptions, payments, leads, staff, tips, affiliates] =
      await Promise.all([
        prisma.client.findMany({
          where: { deletedAt: null },
          select: {
            id: true,
            status: true,
            kycCompleted: true,
            agreementSigned: true,
            clientCategory: true,
            createdAt: true,
          },
        }),
        prisma.subscription.findMany({
          select: {
            id: true,
            clientId: true,
            packageName: true,
            segment: true,
            agreedFee: true,
            totalPayable: true,
            isDraft: true,
            isPaused: true,
            pausedCount: true,
            createdAt: true,
          },
        }),
        prisma.payment.findMany({
          select: {
            id: true,
            clientId: true,
            amountPaid: true,
            refundedAmount: true,
            paymentStatus: true,
            paymentDate: true,
            createdAt: true,
            recordedByAdminId: true,
          },
        }),
        prisma.crmLead.findMany({
          select: {
            id: true,
            status: true,
            callStatus: true,
            adPlatform: true,
            source: true,
            segmentInterest: true,
            assignedToAdminId: true,
            clientId: true,
            expectedValue: true,
            createdAt: true,
          },
        }),
        prisma.adminUser.findMany({
          where: { deletedAt: null },
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            staffLevel: true,
            hierarchyRole: true,
            designation: true,
            monthlySalary: true,
            commissionPercent: true,
            commissionTarget: true,
            commissionConditions: true,
            isActive: true,
          },
        }),
        prisma.marketTip.findMany({
          select: {
            id: true,
            marketCategory: true,
            outcomeStatus: true,
            profitLossAmount: true,
            dispatchedAt: true,
          },
        }),
        prisma.affiliatePartner.findMany({
          select: { id: true, status: true },
        }),
      ]);

    const analysis = buildOrganizationAnalysis({
      clients,
      subscriptions: subscriptions.map((s) => ({
        ...s,
        amount: s.agreedFee,
      })),
      payments,
      leads,
      staff,
      tips,
      affiliates,
    });

    return NextResponse.json(analysis);
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/analyst error:", err);
    return NextResponse.json(
      { error: "Failed to run read-only organizational analysis." },
      { status: 500 }
    );
  }
}
