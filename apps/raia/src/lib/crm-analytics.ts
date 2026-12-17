import { inferLeadSegment } from "./crm-and-compliance";

export interface CrmLeadAnalyticsInput {
  id: string;
  status: string;
  source: string;
  leadTemperature: string;
  leadScore: number;
  segmentInterest: string | null;
  interestedPackageName: string | null;
  assignedLevel: number;
  assignedToAdminId: string | null;
  expectedValue: number;
  expectedCloseDate: Date | null;
  nextFollowUpAt: Date | null;
  convertedAt: Date | null;
  createdAt: Date;
}

export interface CrmStaffLite {
  id: string;
  fullName: string;
  staffLevel: number;
  department: string;
}

export function computeCrmAnalytics(
  allLeads: CrmLeadAnalyticsInput[],
  staffList: CrmStaffLite[],
  now = new Date(),
) {
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  const in3Days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const openLeads = allLeads.filter((l) => !["CONVERTED", "LOST"].includes(l.status));
  const convertedLeads = allLeads.filter((l) => l.status === "CONVERTED");

  const temperature = {
    HOT: { count: 0, value: 0 },
    WARM: { count: 0, value: 0 },
    COLD: { count: 0, value: 0 },
  };

  const closingForecast = {
    todayOrOverdue: { count: 0, value: 0 },
    next3Days: { count: 0, value: 0 },
    thisWeek: { count: 0, value: 0 },
    thisMonth: { count: 0, value: 0 },
    laterOrUnset: { count: 0, value: 0 },
  };

  let weightedExpectedRevenue = 0;
  for (const l of openLeads) {
    const tempKey =
      l.leadTemperature === "HOT" || l.leadTemperature === "COLD" ? l.leadTemperature : "WARM";
    temperature[tempKey].count += 1;
    temperature[tempKey].value += l.expectedValue || 0;
    weightedExpectedRevenue += ((l.expectedValue || 0) * (l.leadScore || 50)) / 100;

    if (!l.expectedCloseDate) {
      closingForecast.laterOrUnset.count += 1;
      closingForecast.laterOrUnset.value += l.expectedValue || 0;
    } else if (l.expectedCloseDate <= endOfToday) {
      closingForecast.todayOrOverdue.count += 1;
      closingForecast.todayOrOverdue.value += l.expectedValue || 0;
      closingForecast.thisWeek.count += 1;
      closingForecast.thisWeek.value += l.expectedValue || 0;
      closingForecast.thisMonth.count += 1;
      closingForecast.thisMonth.value += l.expectedValue || 0;
    } else if (l.expectedCloseDate <= in3Days) {
      closingForecast.next3Days.count += 1;
      closingForecast.next3Days.value += l.expectedValue || 0;
      closingForecast.thisWeek.count += 1;
      closingForecast.thisWeek.value += l.expectedValue || 0;
      closingForecast.thisMonth.count += 1;
      closingForecast.thisMonth.value += l.expectedValue || 0;
    } else if (l.expectedCloseDate <= in7Days) {
      closingForecast.thisWeek.count += 1;
      closingForecast.thisWeek.value += l.expectedValue || 0;
      closingForecast.thisMonth.count += 1;
      closingForecast.thisMonth.value += l.expectedValue || 0;
    } else if (l.expectedCloseDate <= in30Days) {
      closingForecast.thisMonth.count += 1;
      closingForecast.thisMonth.value += l.expectedValue || 0;
    } else {
      closingForecast.laterOrUnset.count += 1;
      closingForecast.laterOrUnset.value += l.expectedValue || 0;
    }
  }

  const closeDurations = convertedLeads
    .filter((l) => l.convertedAt)
    .map((l) =>
      Math.max(0.5, (l.convertedAt!.getTime() - l.createdAt.getTime()) / (1000 * 3600 * 24)),
    );
  const avgDaysToClose =
    closeDurations.length > 0
      ? Number((closeDurations.reduce((a, b) => a + b, 0) / closeDurations.length).toFixed(1))
      : openLeads.filter((l) => l.expectedCloseDate).length > 0
        ? Number(
            (
              openLeads
                .filter((l) => l.expectedCloseDate)
                .reduce(
                  (acc, l) =>
                    acc +
                    Math.max(
                      1,
                      (l.expectedCloseDate!.getTime() - now.getTime()) / (1000 * 3600 * 24),
                    ),
                  0,
                ) / openLeads.filter((l) => l.expectedCloseDate).length
            ).toFixed(1),
          )
        : 0;

  const segMap = new Map<
    string,
    { segment: string; count: number; hotCount: number; convertedCount: number; expectedValue: number }
  >();
  const srcMap = new Map<
    string,
    { source: string; count: number; convertedCount: number; expectedValue: number }
  >();

  for (const l of allLeads) {
    const seg = l.segmentInterest || inferLeadSegment(l.interestedPackageName);
    if (!segMap.has(seg)) {
      segMap.set(seg, {
        segment: seg,
        count: 0,
        hotCount: 0,
        convertedCount: 0,
        expectedValue: 0,
      });
    }
    const sb = segMap.get(seg)!;
    sb.count += 1;
    if (l.leadTemperature === "HOT" && !["CONVERTED", "LOST"].includes(l.status)) sb.hotCount += 1;
    if (l.status === "CONVERTED") sb.convertedCount += 1;
    sb.expectedValue += l.expectedValue || 0;

    const src = l.source || "WEBSITE";
    if (!srcMap.has(src)) {
      srcMap.set(src, { source: src, count: 0, convertedCount: 0, expectedValue: 0 });
    }
    const sr = srcMap.get(src)!;
    sr.count += 1;
    if (l.status === "CONVERTED") sr.convertedCount += 1;
    sr.expectedValue += l.expectedValue || 0;
  }

  const totalAll = Math.max(1, allLeads.length);
  const segmentBreakdown = Array.from(segMap.values())
    .map((s) => ({
      ...s,
      sharePct: Math.round((s.count / totalAll) * 100),
      winRatePct: s.count > 0 ? Math.round((s.convertedCount / s.count) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const sourceBreakdown = Array.from(srcMap.values())
    .map((s) => ({
      ...s,
      conversionRatePct: s.count > 0 ? Math.round((s.convertedCount / s.count) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const funnelStages = [
    {
      stage: "New / Trial",
      count: allLeads.filter((l) => ["NEW", "TRIAL_ACTIVE"].includes(l.status)).length,
    },
    {
      stage: "Contacted / Follow-Up",
      count: allLeads.filter((l) => ["CONTACTED", "FOLLOW_UP"].includes(l.status)).length,
    },
    {
      stage: "Qualified / Checkout",
      count: allLeads.filter((l) => ["QUALIFIED", "PAYMENT_PENDING"].includes(l.status)).length,
    },
    {
      stage: "Converted Paid",
      count: convertedLeads.length,
    },
    {
      stage: "Lost / Dropped",
      count: allLeads.filter((l) => l.status === "LOST").length,
    },
  ];

  // Last 7 days daily inflow & value trend
  const inflowTrend = Array.from({ length: 7 }, (_, idx) => {
    const dayDate = new Date(now.getTime() - (6 - idx) * 24 * 60 * 60 * 1000);
    const dayKey = dayDate.toISOString().slice(0, 10);
    const label = dayDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
    const dayLeads = allLeads.filter((l) => l.createdAt.toISOString().slice(0, 10) === dayKey);
    return {
      date: dayKey,
      label,
      count: dayLeads.length,
      value: dayLeads.reduce((s, l) => s + (l.expectedValue || 0), 0),
    };
  });

  const staffLeaderboard = staffList.map((st) => {
    const assigned = allLeads.filter((l) => l.assignedToAdminId === st.id);
    const stOpen = assigned.filter((l) => !["CONVERTED", "LOST"].includes(l.status));
    const stConv = assigned.filter((l) => l.status === "CONVERTED");
    return {
      id: st.id,
      fullName: st.fullName,
      staffLevel: st.staffLevel,
      department: st.department,
      openCount: stOpen.length,
      hotCount: stOpen.filter((l) => l.leadTemperature === "HOT").length,
      convertedCount: stConv.length,
      openValue: stOpen.reduce((s, l) => s + (l.expectedValue || 0), 0),
      wonValue: stConv.reduce((s, l) => s + (l.expectedValue || 0), 0),
    };
  });

  const summary = {
    total: allLeads.length,
    newOrOpen: openLeads.length,
    converted: convertedLeads.length,
    wonRevenue: convertedLeads.reduce((s, l) => s + (l.expectedValue || 0), 0),
    winRatePct: allLeads.length > 0 ? Math.round((convertedLeads.length / allLeads.length) * 100) : 0,
    unassignedCount: openLeads.filter((l) => !l.assignedToAdminId).length,
    dueFollowUps: openLeads.filter((l) => l.nextFollowUpAt && l.nextFollowUpAt <= now).length,
    pipelineValue: openLeads.reduce((s, l) => s + (l.expectedValue || 0), 0),
    weightedExpectedRevenue: Math.round(weightedExpectedRevenue),
    avgDaysToClose,
    byLevel: [1, 2, 3, 4].map((lvl) => ({
      level: lvl,
      count: openLeads.filter((l) => l.assignedLevel === lvl).length,
    })),
  };

  return {
    summary,
    analytics: {
      temperature,
      closingForecast,
      segmentBreakdown,
      sourceBreakdown,
      funnelStages,
      inflowTrend,
      staffLeaderboard,
    },
  };
}
