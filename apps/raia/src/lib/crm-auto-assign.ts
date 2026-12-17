import { prisma } from "./db";
import { getTodayIsoDate } from "./subscription-utils";

export type HierarchyRoleType =
  | "RESEARCH_ANALYST"
  | "MANAGER"
  | "TEAM_LEADER"
  | "TEAM_MEMBER";

const CURSOR_SETTING_KEY = "crm_round_robin_cursor";

/** Maps AdminUser DB attributes into canonical 4-tier hierarchy role. */
export function normalizeHierarchyRole(user: {
  hierarchyRole?: string | null;
  role?: string | null;
  staffLevel?: number | null;
}): HierarchyRoleType {
  const roleUpper = (user.role || "").toUpperCase();
  const explicit = (user.hierarchyRole || "").toUpperCase().trim();
  if (roleUpper === "SUPER_ADMIN") return "RESEARCH_ANALYST";
  if (roleUpper === "ADMIN" && explicit !== "TEAM_LEADER") return "MANAGER";
  if (explicit === "RESEARCH_ANALYST" || explicit === "MANAGER" || explicit === "TEAM_LEADER") {
    return explicit;
  }
  const lvl = Number(user.staffLevel ?? 1);
  if (lvl >= 4) return "RESEARCH_ANALYST";
  if (lvl === 3) return "MANAGER";
  if (lvl === 2 && explicit !== "TEAM_MEMBER") return "TEAM_LEADER";
  return "TEAM_MEMBER";
}

export function canManageLeaves(user: {
  hierarchyRole?: string | null;
  role?: string | null;
  staffLevel?: number | null;
}): boolean {
  const h = normalizeHierarchyRole(user);
  return h === "RESEARCH_ANALYST" || h === "MANAGER";
}

export function canActivateClientTrial(user: {
  hierarchyRole?: string | null;
  role?: string | null;
  staffLevel?: number | null;
}): boolean {
  const h = normalizeHierarchyRole(user);
  return h === "RESEARCH_ANALYST" || h === "MANAGER" || h === "TEAM_LEADER";
}

export function canMarkLeadAsPaid(user: {
  hierarchyRole?: string | null;
  role?: string | null;
  staffLevel?: number | null;
}): boolean {
  const h = normalizeHierarchyRole(user);
  return h === "RESEARCH_ANALYST" || h === "MANAGER";
}

/** Returns start and end Date objects covering today in Asia/Kolkata calendar date. */
export function getIstDayBounds(referenceDate = new Date()): {
  dayStart: Date;
  dayEnd: Date;
  todayIso: string;
} {
  const todayIso =
    referenceDate.getTime() === new Date().setHours(referenceDate.getHours(), referenceDate.getMinutes(), referenceDate.getSeconds(), referenceDate.getMilliseconds())
      ? referenceDate.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
      : getTodayIsoDate();
  return {
    dayStart: new Date(`${todayIso}T00:00:00.000Z`),
    dayEnd: new Date(`${todayIso}T23:59:59.999Z`),
    todayIso,
  };
}

/** Returns IDs of all staff currently on APPROVED leave overlapping the reference date. */
export async function getActiveLeaveStaffIds(referenceDate = new Date()): Promise<Set<string>> {
  const dateIso = referenceDate.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const dayStart = new Date(`${dateIso}T00:00:00.000Z`);
  const dayEnd = new Date(`${dateIso}T23:59:59.999Z`);

  const activeLeaves = await prisma.staffLeave.findMany({
    where: {
      status: "APPROVED",
      fromDate: { lte: dayEnd },
      toDate: { gte: dayStart },
    },
    select: { staffId: true },
  });

  return new Set(activeLeaves.map((l) => l.staffId));
}

export interface AutoAssignCandidate {
  id: string;
  fullName: string;
  staffLevel: number;
  hierarchyRole: HierarchyRoleType;
  teamLeaderId: string | null;
  resolvedTeamLeaderId: string | null;
}

/**
 * Computes eligible Team Leaders + Team Members for fresh lead auto-assignment:
 * 1. Only active Team Leaders + Team Members (excluding Manager/Research Analyst/Compliance unless fallback).
 * 2. CRITICAL RULE: Only Team Leader leave stops an entire team's fresh leads.
 *    If TL is on leave -> BOTH that TL and all TMs reporting to them are excluded.
 *    If a TM is on leave while their TL is NOT on leave -> that TL (and active teammates) continue receiving leads.
 */
export async function getEligibleAutoAssignPool(referenceDate = new Date()): Promise<{
  pool: AutoAssignCandidate[];
  onLeaveStaffIds: string[];
  blockedTeamLeaderIds: string[];
}> {
  const [onLeaveSet, allActive] = await Promise.all([
    getActiveLeaveStaffIds(referenceDate),
    prisma.adminUser.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        role: { notIn: ["COMPLIANCE_OFFICER"] },
      },
      orderBy: [{ staffLevel: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        fullName: true,
        role: true,
        staffLevel: true,
        hierarchyRole: true,
        teamLeaderId: true,
      },
    }),
  ]);

  const normalized = allActive.map((u) => ({
    ...u,
    resolvedHierarchy: normalizeHierarchyRole(u),
  }));

  // Identify Team Leaders who are on approved leave today
  const blockedTeamLeaderSet = new Set<string>();
  const activeLeaderIds = new Set<string>();
  for (const u of normalized) {
    if (u.resolvedHierarchy === "TEAM_LEADER") {
      if (onLeaveSet.has(u.id)) {
        blockedTeamLeaderSet.add(u.id);
      } else {
        activeLeaderIds.add(u.id);
      }
    }
  }

  // Primary pool: active Team Leaders + Team Members whose Team Leader is NOT on leave
  const primaryPool: AutoAssignCandidate[] = [];
  for (const u of normalized) {
    const h = u.resolvedHierarchy;
    if (h !== "TEAM_LEADER" && h !== "TEAM_MEMBER") continue;

    // Exclude individual staff if they are personally on approved leave today
    if (onLeaveSet.has(u.id)) continue;

    // If Team Member belongs to a Team Leader who is on leave (or inactive), exclude entire team
    if (h === "TEAM_MEMBER" && u.teamLeaderId) {
      if (blockedTeamLeaderSet.has(u.teamLeaderId) || !activeLeaderIds.has(u.teamLeaderId)) {
        continue;
      }
    }

    primaryPool.push({
      id: u.id,
      fullName: u.fullName,
      staffLevel: u.staffLevel,
      hierarchyRole: h,
      teamLeaderId: u.teamLeaderId,
      resolvedTeamLeaderId: h === "TEAM_LEADER" ? u.id : u.teamLeaderId ?? null,
    });
  }

  return {
    pool: primaryPool,
    onLeaveStaffIds: Array.from(onLeaveSet),
    blockedTeamLeaderIds: Array.from(blockedTeamLeaderSet),
  };
}

/**
 * Picks the next staff member in deterministic sequential round-robin order
 * across active eligible Team Leaders & Team Members.
 */
export async function pickNextRoundRobinAssignee(
  referenceDate = new Date()
): Promise<AutoAssignCandidate | null> {
  const { pool } = await getEligibleAutoAssignPool(referenceDate);
  if (pool.length === 0) return null;

  const cursorRow = await prisma.systemSetting.findUnique({
    where: { key: CURSOR_SETTING_KEY },
  });
  let lastAssignedId: string | null = null;
  if (cursorRow?.valueJson) {
    try {
      const parsed = JSON.parse(cursorRow.valueJson) as { lastAssignedAdminId?: string };
      lastAssignedId = parsed.lastAssignedAdminId ?? null;
    } catch {
      lastAssignedId = null;
    }
  }

  const lastIdx = lastAssignedId ? pool.findIndex((c) => c.id === lastAssignedId) : -1;
  const nextIdx = (lastIdx + 1) % pool.length;
  const chosen = pool[nextIdx];

  await prisma.systemSetting.upsert({
    where: { key: CURSOR_SETTING_KEY },
    update: {
      valueJson: JSON.stringify({
        lastAssignedAdminId: chosen.id,
        updatedAt: new Date().toISOString(),
      }),
    },
    create: {
      key: CURSOR_SETTING_KEY,
      category: "CRM",
      description: "Sequential round-robin pointer for fresh lead auto-assignment",
      valueJson: JSON.stringify({
        lastAssignedAdminId: chosen.id,
        updatedAt: new Date().toISOString(),
      }),
    },
  });

  return chosen;
}

export const COMPANY_HOLIDAYS_KEY = "crm_company_holidays";
export const CRM_FRESH_ASSIGN_RULES_KEY = "crm_fresh_assign_rules";

export interface CompanyHolidayEntry {
  date: string; // YYYY-MM-DD
  label: string;
}

export interface CompanyHolidaysConfig {
  skipSundays: boolean;
  holidayDates: CompanyHolidayEntry[];
}

export interface StaffQuotaRuleItem {
  staffId: string;
  quotaCount: number;
  quotaPercent?: number;
  enabled: boolean;
}

export interface FreshLeadQuotaRuleConfig {
  allocationMode?: "COUNT" | "PERCENTAGE";
  overflowMode: "CYCLE_BY_WEIGHT" | "STOP_AT_CAP";
  respectHolidaysAndLeaves: boolean;
  quotas: StaffQuotaRuleItem[];
  updatedAt?: string;
}

export async function getCompanyHolidaysConfig(): Promise<CompanyHolidaysConfig> {
  const row = await prisma.systemSetting.findUnique({ where: { key: COMPANY_HOLIDAYS_KEY } });
  if (!row?.valueJson) {
    return { skipSundays: false, holidayDates: [] };
  }
  try {
    const parsed = JSON.parse(row.valueJson) as Partial<CompanyHolidaysConfig>;
    return {
      skipSundays: Boolean(parsed.skipSundays),
      holidayDates: Array.isArray(parsed.holidayDates)
        ? parsed.holidayDates.filter((x) => Boolean(x?.date))
        : [],
    };
  } catch {
    return { skipSundays: false, holidayDates: [] };
  }
}

export async function saveCompanyHolidaysConfig(config: CompanyHolidaysConfig) {
  await prisma.systemSetting.upsert({
    where: { key: COMPANY_HOLIDAYS_KEY },
    update: { valueJson: JSON.stringify(config) },
    create: {
      key: COMPANY_HOLIDAYS_KEY,
      category: "CRM",
      description: "Company holidays and Sunday pause settings for CRM lead auto-assignment",
      valueJson: JSON.stringify(config),
    },
  });
}

export async function isCompanyHoliday(referenceDate = new Date()): Promise<{
  isHoliday: boolean;
  reason: string | null;
  todayIso: string;
}> {
  const cfg = await getCompanyHolidaysConfig();
  const todayIso = referenceDate.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const found = cfg.holidayDates.find((h) => h.date === todayIso);
  if (found) {
    return { isHoliday: true, reason: `Company Holiday: ${found.label || found.date}`, todayIso };
  }
  if (cfg.skipSundays) {
    const dt = new Date(`${todayIso}T00:00:00.000Z`);
    if (dt.getUTCDay() === 0) {
      return { isHoliday: true, reason: "Sunday Holiday Rule Active", todayIso };
    }
  }
  return { isHoliday: false, reason: null, todayIso };
}

export async function getFreshLeadQuotaRule(): Promise<FreshLeadQuotaRuleConfig> {
  const row = await prisma.systemSetting.findUnique({ where: { key: CRM_FRESH_ASSIGN_RULES_KEY } });
  if (!row?.valueJson) {
    return {
      allocationMode: "COUNT",
      overflowMode: "CYCLE_BY_WEIGHT",
      respectHolidaysAndLeaves: true,
      quotas: [],
    };
  }
  try {
    const parsed = JSON.parse(row.valueJson) as Partial<FreshLeadQuotaRuleConfig>;
    return {
      allocationMode: parsed.allocationMode === "PERCENTAGE" ? "PERCENTAGE" : "COUNT",
      overflowMode: parsed.overflowMode === "STOP_AT_CAP" ? "STOP_AT_CAP" : "CYCLE_BY_WEIGHT",
      respectHolidaysAndLeaves: parsed.respectHolidaysAndLeaves !== false,
      quotas: Array.isArray(parsed.quotas)
        ? parsed.quotas.map((q) => ({
            staffId: String(q.staffId || ""),
            quotaCount: Math.max(0, Math.min(500, Number(q.quotaCount || 0))),
            quotaPercent: Math.max(0, Math.min(100, Number(q.quotaPercent || 0))),
            enabled: Boolean(q.enabled),
          }))
        : [],
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return {
      allocationMode: "COUNT",
      overflowMode: "CYCLE_BY_WEIGHT",
      respectHolidaysAndLeaves: true,
      quotas: [],
    };
  }
}

export async function saveFreshLeadQuotaRule(rule: FreshLeadQuotaRuleConfig) {
  const clean: FreshLeadQuotaRuleConfig = {
    allocationMode: rule.allocationMode === "PERCENTAGE" ? "PERCENTAGE" : "COUNT",
    overflowMode: rule.overflowMode === "STOP_AT_CAP" ? "STOP_AT_CAP" : "CYCLE_BY_WEIGHT",
    respectHolidaysAndLeaves: rule.respectHolidaysAndLeaves !== false,
    quotas: rule.quotas
      .filter((q) => Boolean(q.staffId))
      .map((q) => ({
        staffId: q.staffId,
        quotaCount: Math.max(0, Math.min(500, Math.round(Number(q.quotaCount) || 0))),
        quotaPercent: Math.max(0, Math.min(100, Number((Number(q.quotaPercent) || 0).toFixed(2)))),
        enabled: Boolean(q.enabled),
      })),
    updatedAt: new Date().toISOString(),
  };
  await prisma.systemSetting.upsert({
    where: { key: CRM_FRESH_ASSIGN_RULES_KEY },
    update: { valueJson: JSON.stringify(clean) },
    create: {
      key: CRM_FRESH_ASSIGN_RULES_KEY,
      category: "CRM",
      description: "Admin-configured per-staff fresh lead distribution quota counts & percentages",
      valueJson: JSON.stringify(clean),
    },
  });
  return clean;
}

/**
 * Hamilton (largest-remainder) apportionment converts staff percentages into integer lead quotas
 * against a concrete fresh-lead pool size N without losing fractional leads.
 */
export function computePercentageQuotasForPool(params: {
  totalLeads: number;
  overflowMode: "CYCLE_BY_WEIGHT" | "STOP_AT_CAP";
  items: Array<{ staffId: string; percent: number }>;
}): Map<string, number> {
  const result = new Map<string, number>();
  const active = params.items.filter((i) => i.percent > 0);
  if (params.totalLeads <= 0 || active.length === 0) return result;

  const totalPct = active.reduce((acc, i) => acc + i.percent, 0);
  if (totalPct <= 0) return result;

  const targetPool =
    params.overflowMode === "STOP_AT_CAP" && totalPct < 100
      ? Math.max(0, Math.min(params.totalLeads, Math.round((params.totalLeads * totalPct) / 100)))
      : params.totalLeads;

  const rawRows = active.map((item) => {
    const exact = (targetPool * item.percent) / totalPct;
    const base = Math.floor(exact);
    return {
      staffId: item.staffId,
      base,
      remainder: exact - base,
      percent: item.percent,
    };
  });

  let remaining = targetPool - rawRows.reduce((acc, r) => acc + r.base, 0);
  rawRows.sort((a, b) => b.remainder - a.remainder || b.percent - a.percent);
  for (let i = 0; i < rawRows.length && remaining > 0; i++) {
    rawRows[i].base += 1;
    remaining -= 1;
  }

  for (const r of rawRows) {
    result.set(r.staffId, r.base);
  }
  return result;
}

/**
 * Distributes unassigned Fresh leads across active Staff / Team Leaders / Managers
 * using Admin-configured exact numeric OR percentage quotas while automatically respecting
 * approved Staff Leaves (Team Leader leave pauses TL + Team Members; TM leave skips TM)
 * and Company Holidays.
 */
export async function autoAssignFreshLeadsByAdminRule(params: {
  actorAdminId: string;
  leadIds?: string[];
  bypassHolidayCheck?: boolean;
  referenceDate?: Date;
}): Promise<{
  routed: number;
  totalFreshAvailable: number;
  allocationMode: "COUNT" | "PERCENTAGE";
  skippedOnLeave: string[];
  holidayBlocked: boolean;
  holidayReason: string | null;
  breakdown: Array<{
    staffId: string;
    fullName: string;
    hierarchyRole: string;
    count: number;
    sharePct: number;
    configuredCount: number;
    configuredPercent: number;
  }>;
}> {
  const refDate = params.referenceDate || new Date();
  const [ruleCfg, holidayCheck, onLeaveSet, allUsers, freshLeads] = await Promise.all([
    getFreshLeadQuotaRule(),
    isCompanyHoliday(refDate),
    getActiveLeaveStaffIds(refDate),
    prisma.adminUser.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        role: { notIn: ["COMPLIANCE_OFFICER"] },
      },
      orderBy: [{ staffLevel: "asc" }, { fullName: "asc" }],
      select: {
        id: true,
        fullName: true,
        role: true,
        staffLevel: true,
        hierarchyRole: true,
        teamLeaderId: true,
      },
    }),
    prisma.crmLead.findMany({
      where: {
        ...(params.leadIds && params.leadIds.length > 0
          ? { id: { in: params.leadIds } }
          : {
              assignedToAdminId: null,
              status: { notIn: ["CONVERTED", "LOST"] },
            }),
      },
      orderBy: [{ createdAt: "asc" }],
      select: {
        id: true,
        assignedToAdminId: true,
        assignedToAdmin: { select: { fullName: true } },
      },
    }),
  ]);

  const allocMode = ruleCfg.allocationMode === "PERCENTAGE" ? "PERCENTAGE" : "COUNT";

  if (
    ruleCfg.respectHolidaysAndLeaves &&
    holidayCheck.isHoliday &&
    !params.bypassHolidayCheck
  ) {
    return {
      routed: 0,
      totalFreshAvailable: freshLeads.length,
      allocationMode: allocMode,
      skippedOnLeave: [],
      holidayBlocked: true,
      holidayReason: holidayCheck.reason,
      breakdown: [],
    };
  }

  const normalized = allUsers.map((u) => ({
    ...u,
    resolvedHierarchy: normalizeHierarchyRole(u),
  }));

  const blockedTeamLeaderSet = new Set<string>();
  const activeLeaderIds = new Set<string>();
  for (const u of normalized) {
    if (u.resolvedHierarchy === "TEAM_LEADER") {
      if (onLeaveSet.has(u.id)) blockedTeamLeaderSet.add(u.id);
      else activeLeaderIds.add(u.id);
    }
  }

  const quotaMap = new Map(ruleCfg.quotas.map((q) => [q.staffId, q]));
  const skippedOnLeave: string[] = [];

  const preEligible: Array<{
    id: string;
    fullName: string;
    staffLevel: number;
    hierarchyRole: string;
    teamLeaderId: string | null;
    configuredCount: number;
    configuredPercent: number;
  }> = [];

  for (const u of normalized) {
    const q = quotaMap.get(u.id);
    const enabled = q ? q.enabled : false;
    const configuredCount = q && enabled ? q.quotaCount : 0;
    const configuredPercent = q && enabled ? Number(q.quotaPercent || 0) : 0;

    if (allocMode === "PERCENTAGE" ? configuredPercent <= 0 : configuredCount <= 0) {
      continue;
    }

    if (ruleCfg.respectHolidaysAndLeaves) {
      if (onLeaveSet.has(u.id)) {
        skippedOnLeave.push(u.fullName);
        continue;
      }
      if (
        u.resolvedHierarchy === "TEAM_MEMBER" &&
        u.teamLeaderId &&
        (blockedTeamLeaderSet.has(u.teamLeaderId) || !activeLeaderIds.has(u.teamLeaderId))
      ) {
        skippedOnLeave.push(`${u.fullName} (TL on Leave)`);
        continue;
      }
    }

    preEligible.push({
      id: u.id,
      fullName: u.fullName,
      staffLevel: u.staffLevel,
      hierarchyRole: u.resolvedHierarchy,
      teamLeaderId:
        u.resolvedHierarchy === "TEAM_LEADER" ? u.id : u.teamLeaderId ?? null,
      configuredCount,
      configuredPercent,
    });
  }

  if (preEligible.length === 0 || freshLeads.length === 0) {
    return {
      routed: 0,
      totalFreshAvailable: freshLeads.length,
      allocationMode: allocMode,
      skippedOnLeave,
      holidayBlocked: false,
      holidayReason: null,
      breakdown: [],
    };
  }

  const pctQuotaTargets =
    allocMode === "PERCENTAGE"
      ? computePercentageQuotasForPool({
          totalLeads: freshLeads.length,
          overflowMode: ruleCfg.overflowMode,
          items: preEligible.map((e) => ({ staffId: e.id, percent: e.configuredPercent })),
        })
      : new Map<string, number>();

  const totalWeightCount = preEligible.reduce((acc, e) => acc + e.configuredCount, 0);
  const totalWeightPct = preEligible.reduce((acc, e) => acc + e.configuredPercent, 0);

  const eligible = preEligible
    .map((e) => {
      const targetQuota =
        allocMode === "PERCENTAGE" ? pctQuotaTargets.get(e.id) || 0 : e.configuredCount;
      const effectiveSharePct =
        allocMode === "PERCENTAGE"
          ? totalWeightPct > 0
            ? Number(((e.configuredPercent / totalWeightPct) * 100).toFixed(1))
            : 0
          : totalWeightCount > 0
            ? Number(((e.configuredCount / totalWeightCount) * 100).toFixed(1))
            : 0;
      return {
        ...e,
        quota: targetQuota,
        remainingQuota: targetQuota,
        effectiveSharePct,
        assignedThisRun: 0,
      };
    })
    .filter((e) => e.quota > 0);

  if (eligible.length === 0) {
    return {
      routed: 0,
      totalFreshAvailable: freshLeads.length,
      allocationMode: allocMode,
      skippedOnLeave,
      holidayBlocked: false,
      holidayReason: null,
      breakdown: [],
    };
  }

  let routed = 0;
  let pointer = 0;

  for (const lead of freshLeads) {
    if (eligible.every((s) => s.remainingQuota <= 0)) {
      if (allocMode === "PERCENTAGE" || ruleCfg.overflowMode === "STOP_AT_CAP") {
        break;
      }
      for (const s of eligible) {
        s.remainingQuota = s.quota;
      }
    }

    let picked: (typeof eligible)[number] | null = null;
    for (let step = 0; step < eligible.length; step++) {
      const idx = (pointer + step) % eligible.length;
      if (eligible[idx].remainingQuota > 0) {
        picked = eligible[idx];
        pointer = (idx + 1) % eligible.length;
        break;
      }
    }

    if (!picked) break;
    picked.remainingQuota -= 1;
    picked.assignedThisRun += 1;

    await prisma.crmLead.update({
      where: { id: lead.id },
      data: {
        assignedToAdminId: picked.id,
        assignedLevel: picked.staffLevel,
        teamLeaderId: picked.teamLeaderId,
        assignedAt: new Date(),
      },
    });

    const ruleTag =
      allocMode === "PERCENTAGE"
        ? `${picked.configuredPercent}% -> ${picked.quota} leads`
        : `${picked.configuredCount} leads (${picked.effectiveSharePct}%)`;

    await prisma.crmLeadActivity.create({
      data: {
        leadId: lead.id,
        actorAdminId: params.actorAdminId,
        activityType: "ASSIGNMENT",
        summary: `Admin Quota Rule auto-assigned to ${picked.fullName} (${picked.hierarchyRole}, ${ruleTag})`,
        details: JSON.stringify({
          method: "ADMIN_QUOTA_RULE",
          allocationMode: allocMode,
          assigneeId: picked.id,
          assigneeName: picked.fullName,
          assigneeRole: picked.hierarchyRole,
          previousAssigneeName: lead.assignedToAdmin?.fullName || "Unassigned",
          quotaCount: picked.quota,
          quotaPercent: picked.configuredPercent,
          sharePct: picked.effectiveSharePct,
        }),
      },
    });

    routed += 1;
  }

  return {
    routed,
    totalFreshAvailable: freshLeads.length,
    allocationMode: allocMode,
    skippedOnLeave,
    holidayBlocked: false,
    holidayReason: null,
    breakdown: eligible
      .filter((s) => s.assignedThisRun > 0)
      .map((s) => ({
        staffId: s.id,
        fullName: s.fullName,
        hierarchyRole: s.hierarchyRole,
        count: s.assignedThisRun,
        sharePct: routed > 0 ? Number(((s.assignedThisRun / routed) * 100).toFixed(1)) : 0,
        configuredCount: s.configuredCount,
        configuredPercent: s.configuredPercent,
      })),
  };
}

export interface AssignmentHistoryRow {
  id: string;
  leadId: string;
  leadCode: string;
  leadName: string;
  leadMobile: string;
  leadStatus: string;
  createdAt: string;
  actorName: string;
  method: string;
  assigneeId: string | null;
  assigneeName: string;
  assigneeRole: string;
  previousAssigneeName: string;
  ruleDetail: string;
  summary: string;
}

export interface DateWiseFreshSummaryRow {
  date: string;
  arrivedCount: number;
  unassignedCount: number;
  assignedCount: number;
  byStaff: Array<{
    staffId: string;
    fullName: string;
    hierarchyRole: string;
    assignedCount: number;
    sharePct: number;
  }>;
}

function toIstDateIso(dt: Date): string {
  return dt.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

export async function getFreshLeadTrackerAndHistory(params: {
  fromDateIso?: string | null;
  toDateIso?: string | null;
  staffFilterId?: string | null;
  methodFilter?: string | null;
  isManager: boolean;
  scopeWhere: Record<string, unknown>;
  ruleConfig?: FreshLeadQuotaRuleConfig;
}) {
  const todayIso = toIstDateIso(new Date());
  const defaultFrom = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });
  const fromIso =
    params.fromDateIso && /^\d{4}-\d{2}-\d{2}$/.test(params.fromDateIso)
      ? params.fromDateIso
      : defaultFrom;
  const toIso =
    params.toDateIso && /^\d{4}-\d{2}-\d{2}$/.test(params.toDateIso)
      ? params.toDateIso
      : todayIso;

  const rangeStart = new Date(`${fromIso <= toIso ? fromIso : toIso}T00:00:00.000+05:30`);
  const rangeEnd = new Date(`${fromIso <= toIso ? toIso : fromIso}T23:59:59.999+05:30`);
  const todayStart = new Date(`${todayIso}T00:00:00.000+05:30`);
  const todayEnd = new Date(`${todayIso}T23:59:59.999+05:30`);

  const scopeFilter = Object.keys(params.scopeWhere).length > 0 ? params.scopeWhere : {};

  const [
    totalUnassignedFreshNow,
    todayArrivedLeads,
    rangeLeads,
    rawActivities,
    ruleConfig,
    staffDirectory,
  ] = await Promise.all([
    prisma.crmLead.count({
      where: {
        ...scopeFilter,
        assignedToAdminId: null,
        status: { notIn: ["CONVERTED", "LOST"] },
      },
    }),
    prisma.crmLead.findMany({
      where: {
        ...scopeFilter,
        OR: [
          { createdAt: { gte: todayStart, lte: todayEnd } },
          { assignedAt: { gte: todayStart, lte: todayEnd } },
        ],
      },
      select: {
        id: true,
        createdAt: true,
        assignedAt: true,
        assignedToAdminId: true,
        status: true,
        callStatus: true,
      },
    }),
    prisma.crmLead.findMany({
      where: {
        ...scopeFilter,
        OR: [
          { createdAt: { gte: rangeStart, lte: rangeEnd } },
          { assignedAt: { gte: rangeStart, lte: rangeEnd } },
        ],
      },
      select: {
        id: true,
        createdAt: true,
        assignedAt: true,
        assignedToAdminId: true,
        assignedToAdmin: { select: { id: true, fullName: true, hierarchyRole: true, role: true, staffLevel: true } },
      },
    }),
    prisma.crmLeadActivity.findMany({
      where: {
        activityType: "ASSIGNMENT",
        createdAt: { gte: rangeStart, lte: rangeEnd },
        ...(Object.keys(scopeFilter).length > 0 ? { lead: scopeFilter } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 400,
      include: {
        lead: {
          select: {
            id: true,
            leadCode: true,
            fullName: true,
            mobile: true,
            status: true,
            assignedToAdminId: true,
            assignedToAdmin: { select: { id: true, fullName: true, hierarchyRole: true, role: true, staffLevel: true } },
          },
        },
        actorAdmin: { select: { id: true, fullName: true } },
      },
    }),
    params.ruleConfig ? Promise.resolve(params.ruleConfig) : getFreshLeadQuotaRule(),
    prisma.adminUser.findMany({
      where: { isActive: true, deletedAt: null },
      select: { id: true, fullName: true, hierarchyRole: true, role: true, staffLevel: true },
    }),
  ]);

  const staffMap = new Map(
    staffDirectory.map((s) => [s.id, { fullName: s.fullName, hierarchyRole: normalizeHierarchyRole(s) }])
  );

  const todayArrivedCount = todayArrivedLeads.filter(
    (l) => l.createdAt >= todayStart && l.createdAt <= todayEnd
  ).length;
  const todayAssignedCount = todayArrivedLeads.filter(
    (l) => l.assignedAt && l.assignedAt >= todayStart && l.assignedAt <= todayEnd && l.assignedToAdminId
  ).length;
  const todayUnassignedArrivedCount = todayArrivedLeads.filter(
    (l) => l.createdAt >= todayStart && l.createdAt <= todayEnd && !l.assignedToAdminId
  ).length;

  const dateBuckets = new Map<
    string,
    {
      arrivedCount: number;
      unassignedCount: number;
      assignedCount: number;
      staffCounts: Map<string, { fullName: string; hierarchyRole: string; count: number }>;
    }
  >();

  const ensureDateBucket = (dateIso: string) => {
    let b = dateBuckets.get(dateIso);
    if (!b) {
      b = {
        arrivedCount: 0,
        unassignedCount: 0,
        assignedCount: 0,
        staffCounts: new Map(),
      };
      dateBuckets.set(dateIso, b);
    }
    return b;
  };

  let rangeArrivedCount = 0;
  let rangeUnassignedCount = 0;
  let rangeAssignedCount = 0;

  const staffRangeTotals = new Map<
    string,
    { staffId: string; fullName: string; hierarchyRole: string; assignedCount: number }
  >();

  for (const lead of rangeLeads) {
    if (lead.createdAt >= rangeStart && lead.createdAt <= rangeEnd) {
      const cIso = toIstDateIso(lead.createdAt);
      const b = ensureDateBucket(cIso);
      b.arrivedCount += 1;
      rangeArrivedCount += 1;
      if (!lead.assignedToAdminId) {
        b.unassignedCount += 1;
        rangeUnassignedCount += 1;
      }
    }
    if (lead.assignedAt && lead.assignedAt >= rangeStart && lead.assignedAt <= rangeEnd && lead.assignedToAdminId) {
      const aIso = toIstDateIso(lead.assignedAt);
      const b = ensureDateBucket(aIso);
      b.assignedCount += 1;
      rangeAssignedCount += 1;
      const stInfo = lead.assignedToAdmin
        ? {
            fullName: lead.assignedToAdmin.fullName,
            hierarchyRole: normalizeHierarchyRole(lead.assignedToAdmin),
          }
        : staffMap.get(lead.assignedToAdminId) || { fullName: "Staff", hierarchyRole: "TEAM_MEMBER" };
      const existing = b.staffCounts.get(lead.assignedToAdminId) || {
        ...stInfo,
        count: 0,
      };
      existing.count += 1;
      b.staffCounts.set(lead.assignedToAdminId, existing);

      const tot = staffRangeTotals.get(lead.assignedToAdminId) || {
        staffId: lead.assignedToAdminId,
        fullName: stInfo.fullName,
        hierarchyRole: stInfo.hierarchyRole,
        assignedCount: 0,
      };
      tot.assignedCount += 1;
      staffRangeTotals.set(lead.assignedToAdminId, tot);
    }
  }

  const dateWiseSummary: DateWiseFreshSummaryRow[] = Array.from(dateBuckets.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, bucket]) => ({
      date,
      arrivedCount: bucket.arrivedCount,
      unassignedCount: bucket.unassignedCount,
      assignedCount: bucket.assignedCount,
      byStaff: Array.from(bucket.staffCounts.entries())
        .map(([staffId, sc]) => ({
          staffId,
          fullName: sc.fullName,
          hierarchyRole: sc.hierarchyRole,
          assignedCount: sc.count,
          sharePct:
            bucket.assignedCount > 0
              ? Number(((sc.count / bucket.assignedCount) * 100).toFixed(1))
              : 0,
        }))
        .sort((a, b) => b.assignedCount - a.assignedCount),
    }));

  const parsedHistoryAll: AssignmentHistoryRow[] = rawActivities.map((act) => {
    let meta: Record<string, unknown> = {};
    if (act.details && act.details.trim().startsWith("{")) {
      try {
        meta = JSON.parse(act.details) as Record<string, unknown>;
      } catch {
        meta = {};
      }
    }
    const inferredMethod =
      typeof meta.method === "string"
        ? meta.method
        : act.summary.includes("Admin Quota Rule")
          ? "ADMIN_QUOTA_RULE"
          : act.summary.includes("Escalated HOT")
            ? "ESCALATION"
            : act.summary.includes("Rule [")
              ? "SMART_RULE"
              : act.summary.includes("Bulk auto-assigned")
                ? "BULK_AUTO"
                : act.summary.includes("Round-Robin") || act.summary.includes("round-robin")
                  ? "ROUND_ROBIN"
                  : "MANUAL";

    const assigneeId =
      typeof meta.assigneeId === "string" ? meta.assigneeId : act.lead.assignedToAdminId || null;
    const assigneeName =
      typeof meta.assigneeName === "string"
        ? meta.assigneeName
        : act.lead.assignedToAdmin?.fullName || "Unassigned";
    const assigneeRole =
      typeof meta.assigneeRole === "string"
        ? meta.assigneeRole
        : act.lead.assignedToAdmin
          ? normalizeHierarchyRole(act.lead.assignedToAdmin)
          : "STAFF";
    const previousAssigneeName =
      typeof meta.previousAssigneeName === "string" ? meta.previousAssigneeName : "—";

    const ruleDetail =
      typeof meta.quotaCount === "number" || typeof meta.quotaPercent === "number"
        ? meta.allocationMode === "PERCENTAGE"
          ? `${meta.quotaPercent || 0}% (${meta.quotaCount || 0} leads)`
          : `${meta.quotaCount || 0} leads (${meta.sharePct || 0}%)`
        : inferredMethod;

    return {
      id: act.id,
      leadId: act.lead.id,
      leadCode: act.lead.leadCode,
      leadName: act.lead.fullName,
      leadMobile: act.lead.mobile,
      leadStatus: act.lead.status,
      createdAt: act.createdAt.toISOString(),
      actorName: act.actorAdmin?.fullName || "SYSTEM",
      method: inferredMethod,
      assigneeId,
      assigneeName,
      assigneeRole,
      previousAssigneeName,
      ruleDetail,
      summary: act.summary,
    };
  });

  const assignmentHistory = parsedHistoryAll.filter((h) => {
    if (params.staffFilterId && params.staffFilterId !== "ALL" && h.assigneeId !== params.staffFilterId) {
      return false;
    }
    if (params.methodFilter && params.methodFilter !== "ALL" && h.method !== params.methodFilter) {
      return false;
    }
    return true;
  });

  const ruleTotalCount = ruleConfig.quotas.filter((q) => q.enabled).reduce((a, q) => a + q.quotaCount, 0);
  const ruleTotalPct = ruleConfig.quotas
    .filter((q) => q.enabled)
    .reduce((a, q) => a + (q.quotaPercent || 0), 0);

  const staffVerificationSummary = Array.from(staffRangeTotals.values())
    .map((sr) => {
      const q = ruleConfig.quotas.find((item) => item.staffId === sr.staffId);
      const targetSharePct =
        q && q.enabled
          ? ruleConfig.allocationMode === "PERCENTAGE"
            ? ruleTotalPct > 0
              ? Number((((q.quotaPercent || 0) / ruleTotalPct) * 100).toFixed(1))
              : 0
            : ruleTotalCount > 0
              ? Number(((q.quotaCount / ruleTotalCount) * 100).toFixed(1))
              : 0
          : 0;
      const actualSharePct =
        rangeAssignedCount > 0
          ? Number(((sr.assignedCount / rangeAssignedCount) * 100).toFixed(1))
          : 0;
      return {
        staffId: sr.staffId,
        fullName: sr.fullName,
        hierarchyRole: sr.hierarchyRole,
        assignedCount: sr.assignedCount,
        actualSharePct,
        configuredCount: q?.enabled ? q.quotaCount : 0,
        configuredPercent: q?.enabled ? Number(q.quotaPercent || 0) : 0,
        targetSharePct,
      };
    })
    .sort((a, b) => b.assignedCount - a.assignedCount);

  return {
    todayIso,
    fromDate: fromIso <= toIso ? fromIso : toIso,
    toDate: fromIso <= toIso ? toIso : fromIso,
    totalUnassignedFreshNow,
    todayArrivedCount,
    todayAssignedCount,
    todayUnassignedArrivedCount,
    rangeArrivedCount,
    rangeUnassignedCount,
    rangeAssignedCount,
    dateWiseSummary,
    staffVerificationSummary,
    assignmentHistory,
  };
}

export interface DuplicateHistoryMatch {
  hasHistory: boolean;
  isOwnedByOther: boolean;
  warningMessage: string | null;
  existingLeads: Array<{
    id: string;
    leadCode: string;
    fullName: string;
    callStatus: string;
    status: string;
    assignedToAdminId: string | null;
    assignedToName: string | null;
    teamLeaderId: string | null;
    trialCount: number;
    latestTrialEnd: string | null;
  }>;
  existingClients: Array<{
    id: string;
    registrationId: string;
    fullName: string;
    status: string;
  }>;
  previousOwnerIds: string[];
}

/**
 * Checks whether a normalized 10-digit mobile number already belongs to another staff/lead
 * or has prior trials/client history so duplicate warnings & owner alerts trigger cleanly.
 */
export async function detectDuplicateNumberHistory(params: {
  mobile: string;
  actorAdminId?: string | null;
  excludeLeadId?: string | null;
}): Promise<DuplicateHistoryMatch> {
  const [leads, clients] = await Promise.all([
    prisma.crmLead.findMany({
      where: {
        mobile: params.mobile,
        ...(params.excludeLeadId ? { id: { not: params.excludeLeadId } } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        assignedToAdmin: {
          select: { id: true, fullName: true, teamLeaderId: true },
        },
        trials: {
          orderBy: { createdAt: "desc" },
          take: 3,
          select: { id: true, endDate: true, status: true },
        },
      },
    }),
    prisma.client.findMany({
      where: { mobile: params.mobile, deletedAt: null },
      orderBy: { createdAt: "desc" },
      select: { id: true, registrationId: true, fullName: true, status: true },
    }),
  ]);

  const ownerSet = new Set<string>();
  let isOwnedByOther = false;
  const formattedLeads = leads.map((l) => {
    const ownerId = l.assignedToAdminId;
    if (ownerId) {
      ownerSet.add(ownerId);
      if (params.actorAdminId && ownerId !== params.actorAdminId) {
        isOwnedByOther = true;
      }
    }
    if (l.teamLeaderId) {
      ownerSet.add(l.teamLeaderId);
    } else if (l.assignedToAdmin?.teamLeaderId) {
      ownerSet.add(l.assignedToAdmin.teamLeaderId);
    }
    return {
      id: l.id,
      leadCode: l.leadCode,
      fullName: l.fullName,
      callStatus: l.callStatus,
      status: l.status,
      assignedToAdminId: l.assignedToAdminId,
      assignedToName: l.assignedToAdmin?.fullName ?? null,
      teamLeaderId: l.teamLeaderId ?? l.assignedToAdmin?.teamLeaderId ?? null,
      trialCount: l.trials.length,
      latestTrialEnd: l.trials[0]?.endDate ? l.trials[0].endDate.toISOString() : null,
    };
  });

  const hasAnyTrials = formattedLeads.some((l) => l.trialCount > 0);
  const hasHistory =
    formattedLeads.length > 0 && (isOwnedByOther || hasAnyTrials || clients.length > 0);

  return {
    hasHistory,
    isOwnedByOther,
    warningMessage: hasHistory
      ? "History of this client – Do you really want to add him again? or Leave it"
      : null,
    existingLeads: formattedLeads,
    existingClients: clients,
    previousOwnerIds: Array.from(ownerSet),
  };
}

/**
 * Sends internal StaffNotification + logs lead history when a duplicate trial is
 * confirmed by another Team Leader / staff member (`TL2`).
 */
export async function notifyDuplicateTrialOwners(params: {
  leadId: string;
  mobile: string;
  clientName: string;
  actorAdminId: string;
  actorName: string;
  recipientOwnerIds: string[];
}) {
  const uniqueTargets = Array.from(
    new Set(params.recipientOwnerIds.filter((id) => Boolean(id) && id !== params.actorAdminId))
  );

  if (uniqueTargets.length > 0) {
    await prisma.staffNotification.createMany({
      data: uniqueTargets.map((recipientAdminId) => ({
        recipientAdminId,
        senderAdminId: params.actorAdminId,
        leadId: params.leadId,
        title: `Duplicate Trial Alert (${params.mobile})`,
        message: `This number is being given trial by ${params.actorName}`,
      })),
    });
  }

  await prisma.crmLead.update({
    where: { id: params.leadId },
    data: { duplicateWarnedAt: new Date() },
  });

  await prisma.crmLeadActivity.create({
    data: {
      leadId: params.leadId,
      actorAdminId: params.actorAdminId,
      activityType: "NOTE",
      summary: `Duplicate number history acknowledged: This number is being given trial by ${params.actorName}.`,
      details: `Notified previous owner/TL IDs (${uniqueTargets.length}). Client: ${params.clientName} (${params.mobile}).`,
    },
  });
}
