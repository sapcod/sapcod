import { prisma } from "./db";

export interface FinancialReportData {
  range: { from: string | null; to: string | null };
  summary: {
    grossCollectedInclGst: number;
    totalRefunds: number;
    netCollectedInclGst: number;
    baseRevenueExclGst: number;
    gstCollected: number;
    gatewayFees: number;
    operatingExpenses: number;
    inputGstOnExpenses: number;
    netCompanyProfit: number;
    profitMarginPct: number;
    paidTransactionsCount: number;
    refundedCount: number;
    pendingAmount: number;
  };
  monthlyBreakdown: Array<{
    month: string;
    grossCollected: number;
    baseRevenue: number;
    gstCollected: number;
    refunds: number;
    expenses: number;
    netProfit: number;
  }>;
  planBreakdown: Array<{
    packageName: string;
    transactions: number;
    grossCollected: number;
    baseRevenue: number;
    gstCollected: number;
  }>;
  transactions: Array<{
    id: string;
    clientId: string;
    registrationId: string;
    clientName: string;
    clientCategory: string;
    panMasked: string;
    packageName: string;
    durationLabel: string;
    paymentStatus: string;
    paymentMode: string;
    gatewayProvider: string;
    gatewayOrderId: string;
    transactionReference: string;
    paymentDate: string;
    amountPaid: number;
    refundedAmount: number;
    netInclGst: number;
    baseRevenue: number;
    gstAmount: number;
    gatewayFee: number;
    netContribution: number;
    mitcConsentedAt: string;
    isCashMode: boolean;
    refundReason: string;
  }>;
  expenses: Array<{
    id: string;
    expenseDate: string;
    category: string;
    title: string;
    amount: number;
    gstPaid: number;
    vendorName: string;
    paymentMode: string;
    referenceNo: string;
    notes: string;
  }>;
}

export async function buildFinancialReport(params?: {
  from?: string | null;
  to?: string | null;
}): Promise<FinancialReportData> {
  const fromDate = params?.from ? new Date(`${params.from}T00:00:00.000Z`) : null;
  const toDate = params?.to ? new Date(`${params.to}T23:59:59.999Z`) : null;

  const paymentWhere: Record<string, unknown> = {};
  if (fromDate || toDate) {
    paymentWhere.createdAt = {
      ...(fromDate ? { gte: fromDate } : {}),
      ...(toDate ? { lte: toDate } : {}),
    };
  }

  const expenseWhere: Record<string, unknown> = {};
  if (fromDate || toDate) {
    expenseWhere.expenseDate = {
      ...(fromDate ? { gte: fromDate } : {}),
      ...(toDate ? { lte: toDate } : {}),
    };
  }

  const [rawPayments, rawExpenses] = await Promise.all([
    prisma.payment.findMany({
      where: paymentWhere,
      orderBy: [{ paymentDate: "desc" }, { createdAt: "desc" }],
      include: {
        client: {
          select: {
            id: true,
            registrationId: true,
            fullName: true,
            clientCategory: true,
            panMasked: true,
          },
        },
        subscription: {
          select: {
            packageName: true,
            durationLabel: true,
            agreedFee: true,
            gstAmount: true,
            totalPayable: true,
          },
        },
      },
    }),
    prisma.companyExpense.findMany({
      where: expenseWhere,
      orderBy: [{ expenseDate: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  let grossCollectedInclGst = 0;
  let totalRefunds = 0;
  let baseRevenueExclGst = 0;
  let gstCollected = 0;
  let gatewayFees = 0;
  let paidTransactionsCount = 0;
  let refundedCount = 0;
  let pendingAmount = 0;

  const monthlyMap = new Map<
    string,
    { grossCollected: number; baseRevenue: number; gstCollected: number; refunds: number; expenses: number }
  >();
  const planMap = new Map<
    string,
    { transactions: number; grossCollected: number; baseRevenue: number; gstCollected: number }
  >();

  const getMonthBucket = (dt: Date) => {
    const key = dt.toISOString().slice(0, 7);
    if (!monthlyMap.has(key)) {
      monthlyMap.set(key, { grossCollected: 0, baseRevenue: 0, gstCollected: 0, refunds: 0, expenses: 0 });
    }
    return { key, bucket: monthlyMap.get(key)! };
  };

  const transactions = rawPayments.map((p) => {
    const paid = Number(p.amountPaid || 0);
    const refunded = Number(p.refundedAmount || 0);
    const netInclGst = Math.max(0, Number((paid - refunded).toFixed(2)));
    const subTotal = Number(p.subscription?.totalPayable || 0);
    const subBase = Number(p.subscription?.agreedFee || 0);
    const baseRatio = subTotal > 0 ? subBase / subTotal : 1 / 1.18;
    const baseRev = Number((netInclGst * baseRatio).toFixed(2));
    const gstAmt = Number((netInclGst - baseRev).toFixed(2));
    const pgFee = Number(p.gatewayFee || 0);
    const netContribution = Number((baseRev - pgFee).toFixed(2));
    const pkgName = p.subscription?.packageName || "Unassigned Plan";

    if (p.paymentStatus === "PENDING" || p.paymentStatus === "PARTIAL") {
      pendingAmount += Number(p.remainingAmount || 0);
    }

    if (paid > 0) {
      paidTransactionsCount += 1;
      grossCollectedInclGst += paid;
      totalRefunds += refunded;
      baseRevenueExclGst += baseRev;
      gstCollected += gstAmt;
      gatewayFees += pgFee;
      if (refunded > 0 || p.paymentStatus === "REFUNDED") {
        refundedCount += 1;
      }

      const txDate = p.paymentDate || p.createdAt;
      const { bucket } = getMonthBucket(txDate);
      bucket.grossCollected += paid;
      bucket.refunds += refunded;
      bucket.baseRevenue += baseRev;
      bucket.gstCollected += gstAmt;

      if (!planMap.has(pkgName)) {
        planMap.set(pkgName, { transactions: 0, grossCollected: 0, baseRevenue: 0, gstCollected: 0 });
      }
      const pb = planMap.get(pkgName)!;
      pb.transactions += 1;
      pb.grossCollected += netInclGst;
      pb.baseRevenue += baseRev;
      pb.gstCollected += gstAmt;
    }

    return {
      id: p.id,
      clientId: p.clientId,
      registrationId: p.client.registrationId,
      clientName: p.client.fullName,
      clientCategory: p.client.clientCategory,
      panMasked: p.client.panMasked || "—",
      packageName: pkgName,
      durationLabel: p.subscription?.durationLabel || "—",
      paymentStatus: p.paymentStatus,
      paymentMode: p.paymentMode || "—",
      gatewayProvider: p.gatewayProvider || "MANUAL",
      gatewayOrderId: p.gatewayOrderId || "—",
      transactionReference: p.transactionReference || "—",
      paymentDate: (p.paymentDate || p.createdAt).toISOString().slice(0, 10),
      amountPaid: paid,
      refundedAmount: refunded,
      netInclGst,
      baseRevenue: baseRev,
      gstAmount: gstAmt,
      gatewayFee: pgFee,
      netContribution,
      mitcConsentedAt: p.mitcConsentedAt ? p.mitcConsentedAt.toISOString() : "",
      isCashMode: p.isCashMode,
      refundReason: p.refundReason || "",
    };
  });

  let operatingExpenses = 0;
  let inputGstOnExpenses = 0;
  const expenses = rawExpenses.map((e) => {
    operatingExpenses += Number(e.amount || 0);
    inputGstOnExpenses += Number(e.gstPaid || 0);
    const { bucket } = getMonthBucket(e.expenseDate);
    bucket.expenses += Number(e.amount || 0);
    return {
      id: e.id,
      expenseDate: e.expenseDate.toISOString().slice(0, 10),
      category: e.category,
      title: e.title,
      amount: Number(e.amount || 0),
      gstPaid: Number(e.gstPaid || 0),
      vendorName: e.vendorName || "—",
      paymentMode: e.paymentMode || "Bank/UPI",
      referenceNo: e.referenceNo || "—",
      notes: e.notes || "",
    };
  });

  const netCollectedInclGst = Number((grossCollectedInclGst - totalRefunds).toFixed(2));
  const netCompanyProfit = Number(
    (baseRevenueExclGst - gatewayFees - operatingExpenses).toFixed(2),
  );
  const profitMarginPct =
    baseRevenueExclGst > 0
      ? Number(((netCompanyProfit / baseRevenueExclGst) * 100).toFixed(1))
      : 0;

  const monthlyBreakdown = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, m]) => ({
      month,
      grossCollected: Number(m.grossCollected.toFixed(2)),
      baseRevenue: Number(m.baseRevenue.toFixed(2)),
      gstCollected: Number(m.gstCollected.toFixed(2)),
      refunds: Number(m.refunds.toFixed(2)),
      expenses: Number(m.expenses.toFixed(2)),
      netProfit: Number((m.baseRevenue - m.expenses).toFixed(2)),
    }));

  const planBreakdown = Array.from(planMap.entries())
    .map(([packageName, pb]) => ({
      packageName,
      transactions: pb.transactions,
      grossCollected: Number(pb.grossCollected.toFixed(2)),
      baseRevenue: Number(pb.baseRevenue.toFixed(2)),
      gstCollected: Number(pb.gstCollected.toFixed(2)),
    }))
    .sort((a, b) => b.baseRevenue - a.baseRevenue);

  return {
    range: { from: params?.from || null, to: params?.to || null },
    summary: {
      grossCollectedInclGst: Number(grossCollectedInclGst.toFixed(2)),
      totalRefunds: Number(totalRefunds.toFixed(2)),
      netCollectedInclGst,
      baseRevenueExclGst: Number(baseRevenueExclGst.toFixed(2)),
      gstCollected: Number(gstCollected.toFixed(2)),
      gatewayFees: Number(gatewayFees.toFixed(2)),
      operatingExpenses: Number(operatingExpenses.toFixed(2)),
      inputGstOnExpenses: Number(inputGstOnExpenses.toFixed(2)),
      netCompanyProfit,
      profitMarginPct,
      paidTransactionsCount,
      refundedCount,
      pendingAmount: Number(pendingAmount.toFixed(2)),
    },
    monthlyBreakdown,
    planBreakdown,
    transactions,
    expenses,
  };
}
