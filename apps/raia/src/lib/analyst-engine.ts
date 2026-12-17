export interface AnalystClientInput {
  id: string;
  status: string;
  kycCompleted: boolean;
  agreementSigned: boolean;
  clientCategory: string;
  createdAt: Date;
}

export interface AnalystSubscriptionInput {
  id: string;
  clientId: string;
  packageName: string;
  segment: string;
  amount: number;
  totalPayable: number;
  isDraft: boolean;
  isPaused: boolean;
  pausedCount: number;
  createdAt: Date;
}

export interface AnalystPaymentInput {
  id: string;
  clientId: string;
  amountPaid: number;
  refundedAmount: number;
  paymentStatus: string;
  paymentDate: Date | null;
  createdAt: Date;
  recordedByAdminId: string | null;
}

export interface AnalystLeadInput {
  id: string;
  status: string;
  callStatus: string;
  adPlatform: string | null;
  source: string;
  segmentInterest: string | null;
  assignedToAdminId: string | null;
  clientId: string | null;
  expectedValue: number;
  createdAt: Date;
}

export interface AnalystStaffInput {
  id: string;
  fullName: string;
  email: string;
  role: string;
  staffLevel: number;
  hierarchyRole: string;
  designation: string | null;
  monthlySalary: number;
  commissionPercent: number;
  commissionTarget: number;
  commissionConditions: string | null;
  isActive: boolean;
}

export interface AnalystTipInput {
  id: string;
  marketCategory: string;
  outcomeStatus: string;
  profitLossAmount: number | null;
  dispatchedAt: Date;
}

export interface AnalystAffiliateInput {
  id: string;
  status: string;
}

export interface AnalystBundleInput {
  clients: AnalystClientInput[];
  subscriptions: AnalystSubscriptionInput[];
  payments: AnalystPaymentInput[];
  leads: AnalystLeadInput[];
  staff: AnalystStaffInput[];
  tips: AnalystTipInput[];
  affiliates: AnalystAffiliateInput[];
}

function monthKey(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function monthLabel(key: string): string {
  const [y, m] = key.split("-");
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const idx = Math.max(0, Math.min(11, Number(m) - 1));
  return `${names[idx]} ${y}`;
}

export function buildOrganizationAnalysis(input: AnalystBundleInput) {
  const validSubs = input.subscriptions.filter((s) => !s.isDraft);
  const paidPayments = input.payments.filter((p) =>
    ["PAID", "PARTIAL"].includes(p.paymentStatus)
  );

  const grossRevenueInr = Number(
    paidPayments.reduce((s, p) => s + (p.amountPaid || 0), 0).toFixed(2)
  );
  const totalRefundedInr = Number(
    input.payments.reduce((s, p) => s + (p.refundedAmount || 0), 0).toFixed(2)
  );
  const netRevenueInr = Number(Math.max(0, grossRevenueInr - totalRefundedInr).toFixed(2));
  const avgTicketSizeInr = paidPayments.length
    ? Number((grossRevenueInr / paidPayments.length).toFixed(2))
    : 0;

  // Client behaviour & returning customers
  const subsByClient = new Map<string, number>();
  for (const s of validSubs) {
    subsByClient.set(s.clientId, (subsByClient.get(s.clientId) || 0) + 1);
  }
  const paidCountByClient = new Map<string, number>();
  const revenueByClient = new Map<string, number>();
  for (const p of paidPayments) {
    paidCountByClient.set(p.clientId, (paidCountByClient.get(p.clientId) || 0) + 1);
    revenueByClient.set(
      p.clientId,
      (revenueByClient.get(p.clientId) || 0) + (p.amountPaid || 0)
    );
  }

  let returningCustomers = 0;
  let payingClientsCount = 0;
  for (const cid of new Set([...subsByClient.keys(), ...paidCountByClient.keys()])) {
    const subCnt = subsByClient.get(cid) || 0;
    const payCnt = paidCountByClient.get(cid) || 0;
    if (subCnt > 0 || payCnt > 0) payingClientsCount += 1;
    if (subCnt >= 2 || payCnt >= 2) returningCustomers += 1;
  }
  const returningCustomerRatePct =
    payingClientsCount > 0
      ? Number(((returningCustomers / payingClientsCount) * 100).toFixed(1))
      : 0;

  const totalClients = input.clients.length;
  const kycCompletedCount = input.clients.filter((c) => c.kycCompleted).length;
  const agreementSignedCount = input.clients.filter((c) => c.agreementSigned).length;
  const kycCompletionRatePct =
    totalClients > 0 ? Number(((kycCompletedCount / totalClients) * 100).toFixed(1)) : 0;

  const pausedSubsCount = validSubs.filter((s) => s.isPaused || s.pausedCount > 0).length;
  const pauseRatePct =
    validSubs.length > 0
      ? Number(((pausedSubsCount / validSubs.length) * 100).toFixed(1))
      : 0;

  // Client categories breakdown
  const categoryMap = new Map<string, number>();
  for (const c of input.clients) {
    const k = c.clientCategory || "RETAIL";
    categoryMap.set(k, (categoryMap.get(k) || 0) + 1);
  }

  // Monthly workload & revenue peaks
  const monthStats = new Map<
    string,
    { month: string; label: string; leads: number; subscriptions: number; revenue: number }
  >();
  const ensureMonth = (k: string) => {
    if (!monthStats.has(k)) {
      monthStats.set(k, {
        month: k,
        label: monthLabel(k),
        leads: 0,
        subscriptions: 0,
        revenue: 0,
      });
    }
    return monthStats.get(k)!;
  };
  for (const l of input.leads) {
    ensureMonth(monthKey(l.createdAt)).leads += 1;
  }
  for (const s of validSubs) {
    ensureMonth(monthKey(s.createdAt)).subscriptions += 1;
  }
  for (const p of paidPayments) {
    const dt = p.paymentDate || p.createdAt;
    ensureMonth(monthKey(dt)).revenue += p.amountPaid || 0;
  }
  const monthlyTrends = Array.from(monthStats.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-12)
    .map((m) => ({ ...m, revenue: Number(m.revenue.toFixed(2)) }));

  const peakRevenueMonth =
    [...monthlyTrends].sort((a, b) => b.revenue - a.revenue)[0] || null;
  const peakWorkloadMonth =
    [...monthlyTrends].sort(
      (a, b) => b.leads + b.subscriptions - (a.leads + a.subscriptions)
    )[0] || null;

  // Top Segments & Most Purchased Plans
  const segmentMap = new Map<
    string,
    { segment: string; subscriptions: number; leads: number; revenue: number }
  >();
  for (const s of validSubs) {
    const seg = s.segment || "General";
    const row = segmentMap.get(seg) || { segment: seg, subscriptions: 0, leads: 0, revenue: 0 };
    row.subscriptions += 1;
    row.revenue += s.totalPayable || s.amount || 0;
    segmentMap.set(seg, row);
  }
  for (const l of input.leads) {
    const seg = l.segmentInterest || "General";
    const row = segmentMap.get(seg) || { segment: seg, subscriptions: 0, leads: 0, revenue: 0 };
    row.leads += 1;
    segmentMap.set(seg, row);
  }
  const topSegments = Array.from(segmentMap.values())
    .map((r) => ({ ...r, revenue: Number(r.revenue.toFixed(2)) }))
    .sort((a, b) => b.revenue - a.revenue || b.subscriptions - a.subscriptions);

  const planMap = new Map<
    string,
    { packageName: string; segment: string; count: number; revenue: number; sharePct: number }
  >();
  for (const s of validSubs) {
    const row = planMap.get(s.packageName) || {
      packageName: s.packageName,
      segment: s.segment || "General",
      count: 0,
      revenue: 0,
      sharePct: 0,
    };
    row.count += 1;
    row.revenue += s.totalPayable || s.amount || 0;
    planMap.set(s.packageName, row);
  }
  const topPlans = Array.from(planMap.values())
    .map((p) => ({
      ...p,
      revenue: Number(p.revenue.toFixed(2)),
      sharePct:
        validSubs.length > 0 ? Number(((p.count / validSubs.length) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.count - a.count || b.revenue - a.revenue);

  // Channel / Origin Mix
  const channelMap = new Map<string, { channel: string; leads: number; converted: number }>();
  for (const l of input.leads) {
    const ch = l.adPlatform || "ORGANIC_DIRECT";
    const row = channelMap.get(ch) || { channel: ch, leads: 0, converted: 0 };
    row.leads += 1;
    if (l.status === "CONVERTED") row.converted += 1;
    channelMap.set(ch, row);
  }
  const channelPerformance = Array.from(channelMap.values()).map((c) => ({
    ...c,
    conversionRatePct: c.leads > 0 ? Number(((c.converted / c.leads) * 100).toFixed(1)) : 0,
  }));

  // Staff Performance, Commission & Promotion Readiness
  const staffLeaderboard = input.staff
    .filter((st) => st.isActive)
    .map((st) => {
      const assignedLeads = input.leads.filter((l) => l.assignedToAdminId === st.id);
      const convertedLeads = assignedLeads.filter((l) => l.status === "CONVERTED");
      const recordedPayments = paidPayments.filter((p) => p.recordedByAdminId === st.id);

      // Revenue attributed via recorded payments OR converted client payments
      const clientIdsConverted = new Set(
        convertedLeads.map((l) => l.clientId).filter(Boolean) as string[]
      );
      let revenueGenerated = recordedPayments.reduce((acc, p) => acc + (p.amountPaid || 0), 0);
      if (revenueGenerated === 0 && clientIdsConverted.size > 0) {
        for (const cid of clientIdsConverted) {
          revenueGenerated += revenueByClient.get(cid) || 0;
        }
      }
      if (revenueGenerated === 0 && convertedLeads.length > 0) {
        revenueGenerated = convertedLeads.reduce((acc, l) => acc + (l.expectedValue || 0), 0);
      }
      revenueGenerated = Number(revenueGenerated.toFixed(2));

      const conversionRatePct =
        assignedLeads.length > 0
          ? Number(((convertedLeads.length / assignedLeads.length) * 100).toFixed(1))
          : 0;

      const targetMet =
        st.commissionTarget > 0 ? revenueGenerated >= st.commissionTarget : revenueGenerated > 0;
      const estimatedIncentiveInr = targetMet
        ? Number(((revenueGenerated * (st.commissionPercent || 0)) / 100).toFixed(2))
        : 0;

      const totalCompInr = Number(((st.monthlySalary || 0) + estimatedIncentiveInr).toFixed(2));
      const roiMultiple =
        totalCompInr > 0 ? Number((revenueGenerated / totalCompInr).toFixed(2)) : 0;

      let promotionReadiness: "PROMOTE" | "ON_TRACK" | "NEEDS_COACHING" = "ON_TRACK";
      let promotionNote = "Consistent contributor; continue current KPI cadence.";

      if (
        (conversionRatePct >= 25 && convertedLeads.length >= 2) ||
        (st.commissionTarget > 0 && revenueGenerated >= st.commissionTarget * 1.25) ||
        roiMultiple >= 3
      ) {
        promotionReadiness = "PROMOTE";
        promotionNote = "Top performer: strong conversion/ROI — ready for higher tier or team lead growth.";
      } else if (assignedLeads.length >= 3 && conversionRatePct < 10) {
        promotionReadiness = "NEEDS_COACHING";
        promotionNote = "Low conversion on assigned leads — schedule call quality review & pitch coaching.";
      }

      return {
        id: st.id,
        fullName: st.fullName,
        email: st.email,
        role: st.role,
        staffLevel: st.staffLevel,
        hierarchyRole: st.hierarchyRole,
        designation: st.designation || `Level ${st.staffLevel}`,
        monthlySalary: st.monthlySalary,
        commissionPercent: st.commissionPercent,
        commissionTarget: st.commissionTarget,
        assignedLeadsCount: assignedLeads.length,
        convertedLeadsCount: convertedLeads.length,
        conversionRatePct,
        revenueGeneratedInr: revenueGenerated,
        estimatedIncentiveInr,
        totalCompensationInr: totalCompInr,
        roiMultiple,
        promotionReadiness,
        promotionNote,
      };
    })
    .sort(
      (a, b) =>
        b.revenueGeneratedInr - a.revenueGeneratedInr ||
        b.convertedLeadsCount - a.convertedLeadsCount
    );

  // Market tips accuracy
  const closedTips = input.tips.filter((t) => t.outcomeStatus !== "ACTIVE");
  const wonTips = closedTips.filter((t) =>
    ["TARGET_1_HIT", "TARGET_2_HIT", "PROFIT_BOOKED"].includes(t.outcomeStatus)
  );
  const tipWinRatePct =
    closedTips.length > 0 ? Number(((wonTips.length / closedTips.length) * 100).toFixed(1)) : 0;

  // Dynamic Good vs Bad vs Focus Areas vs Auto-Suggestions
  const goodFindings: string[] = [];
  const badFindings: string[] = [];
  const focusAreas: string[] = [];
  const newGrowthIdeas: string[] = [];

  if (netRevenueInr > 0) {
    goodFindings.push(
      `Healthy Net Realized Revenue of ₹${netRevenueInr.toLocaleString("en-IN")} across ${paidPayments.length} verified transaction(s) (Avg ticket: ₹${avgTicketSizeInr.toLocaleString("en-IN")}).`
    );
  }
  if (topPlans[0]) {
    goodFindings.push(
      `Best-selling plan "${topPlans[0].packageName}" accounts for ${topPlans[0].sharePct}% of subscriptions (${topPlans[0].count} enrollments).`
    );
  }
  if (returningCustomerRatePct >= 20) {
    goodFindings.push(
      `Strong client loyalty with ${returningCustomerRatePct}% returning/repeat subscribers (${returningCustomers} clients).`
    );
  }
  if (kycCompletionRatePct >= 65) {
    goodFindings.push(
      `Onboarding KYC compliance is strong at ${kycCompletionRatePct}% completion across registered clients.`
    );
  }
  if (tipWinRatePct >= 55) {
    goodFindings.push(
      `Research desk accuracy stands at ${tipWinRatePct}% across ${closedTips.length} closed calls.`
    );
  }
  if (goodFindings.length === 0) {
    goodFindings.push(
      `Platform pipeline currently tracks ${input.leads.length} CRM leads and ${totalClients} registered client profiles ready for onboarding conversion.`
    );
  }

  const totalLeads = input.leads.length;
  const convertedTotalLeads = input.leads.filter((l) => l.status === "CONVERTED").length;
  const overallLeadConvPct =
    totalLeads > 0 ? Number(((convertedTotalLeads / totalLeads) * 100).toFixed(1)) : 0;

  if (totalLeads > 0 && overallLeadConvPct < 20) {
    badFindings.push(
      `Overall CRM lead-to-client conversion is ${overallLeadConvPct}% (${convertedTotalLeads}/${totalLeads}) — trial follow-ups need tightening.`
    );
  }
  if (kycCompletionRatePct < 60 && totalClients > 0) {
    badFindings.push(
      `KYC completion bottleneck: ${totalClients - kycCompletedCount} client(s) have not finished KYC/eSign after registration.`
    );
  }
  if (totalRefundedInr > 0) {
    badFindings.push(
      `Refund outflow of ₹${totalRefundedInr.toLocaleString("en-IN")} detected — audit cancellation reasons on affected plans.`
    );
  }
  if (pauseRatePct > 25) {
    badFindings.push(
      `High plan pause rate (${pauseRatePct}%) suggests mid-cycle trader fatigue or expectation mismatch.`
    );
  }
  const staleFreshLeads = input.leads.filter(
    (l) => l.callStatus === "FRESH" && l.status === "NEW"
  ).length;
  if (staleFreshLeads > 0) {
    badFindings.push(
      `${staleFreshLeads} fresh lead(s) are still untouched in the queue without first contact.`
    );
  }
  if (badFindings.length === 0) {
    badFindings.push(
      "No major operational leaks detected right now; monitor daily trial follow-up SLA and renewal dates."
    );
  }

  // Focus Areas
  if (staleFreshLeads > 0) {
    focusAreas.push(
      `Trigger immediate AI Voice Intro Calls or L1 telecaller follow-ups on the ${staleFreshLeads} uncontacted leads within 15 minutes of capture.`
    );
  }
  if (topSegments[0]) {
    focusAreas.push(
      `Double down ad spend and content around your #1 segment "${topSegments[0].segment}" (₹${topSegments[0].revenue.toLocaleString("en-IN")} generated).`
    );
  }
  if (returningCustomerRatePct < 30) {
    focusAreas.push(
      `Launch automated 7-day pre-expiry renewal offers via Email Studio + AI Voice Reminder calls to lift returning customer rate above 30%.`
    );
  }
  if (staffLeaderboard.some((s) => s.promotionReadiness === "NEEDS_COACHING")) {
    focusAreas.push(
      `Pair lower-converting staff with top performers (${staffLeaderboard[0]?.fullName || "Senior Lead"}) for live objection-handling reviews.`
    );
  }

  // Auto-Suggestions ("What new things we can do")
  newGrowthIdeas.push(
    `Bundle top plan "${topPlans[0]?.packageName || "Core Advisory"}" into quarterly/annual discounted tiers to lock longer lifetime value and reduce churn.`
  );
  const approvedAffiliates = input.affiliates.filter((a) => a.status === "APPROVED").length;
  newGrowthIdeas.push(
    approvedAffiliates < 5
      ? `Only ${approvedAffiliates} active affiliate partners right now — email your happiest returning clients from Email Studio inviting them to 1-click join the Affiliate Program inside Client Portal.`
      : `Scale your ${approvedAffiliates} approved affiliates with high-converting promotional banners for ${topSegments[0]?.segment || "Nifty/BankNifty"} campaigns.`
  );
  if (peakWorkloadMonth) {
    newGrowthIdeas.push(
      `Peak demand occurred in ${peakWorkloadMonth.label} (${peakWorkloadMonth.leads} leads / ${peakWorkloadMonth.subscriptions} plans) — pre-schedule campaigns and L1 staffing ahead of seasonal peaks.`
    );
  }
  newGrowthIdeas.push(
    `Publish verified closed-call analytics inside Client Portal Trade Journal challenges to increase daily engagement and plan upgrades.`
  );

  return {
    readOnly: true,
    generatedAt: new Date().toISOString(),
    overview: {
      totalClients,
      kycCompletedCount,
      agreementSignedCount,
      kycCompletionRatePct,
      totalSubscriptions: validSubs.length,
      activeSubscriptions: validSubs.filter((s) => !s.isPaused).length,
      pausedSubscriptions: validSubs.filter((s) => s.isPaused).length,
      pauseRatePct,
      grossRevenueInr,
      totalRefundedInr,
      netRevenueInr,
      avgTicketSizeInr,
      returningCustomers,
      payingClientsCount,
      returningCustomerRatePct,
      totalLeads,
      convertedTotalLeads,
      overallLeadConvPct,
      tipWinRatePct,
    },
    peakRevenueMonth,
    peakWorkloadMonth,
    monthlyTrends,
    topSegments,
    topPlans,
    clientCategories: Array.from(categoryMap.entries()).map(([category, count]) => ({
      category,
      count,
    })),
    channelPerformance,
    staffLeaderboard,
    goodFindings,
    badFindings,
    focusAreas,
    newGrowthIdeas,
  };
}
