import { prisma } from "./db";
import { recordAuditLog } from "./audit";

export type StaffLevelNum = 1 | 2 | 3 | 4;

export interface StaffLevelMeta {
  level: StaffLevelNum;
  code: "L1" | "L2" | "L3" | "L4";
  title: string;
  shortTitle: string;
  description: string;
  defaultRole: "STAFF" | "ADMIN" | "SUPER_ADMIN";
  badgeClass: string;
  accentHex: string;
}

export const STAFF_LEVEL_META: Record<StaffLevelNum, StaffLevelMeta> = {
  1: {
    level: 1,
    code: "L1",
    title: "Level 1 · Lead Caller / SDR",
    shortTitle: "Lead Caller",
    description: "First-contact outreach, daily follow-ups, call logging, and escalation to Level 2.",
    defaultRole: "STAFF",
    badgeClass: "bg-[#F4FAFB] text-[#475569] ring-[#E2ECEF]",
    accentHex: "#64748B",
  },
  2: {
    level: 2,
    code: "L2",
    title: "Level 2 · Senior Advisory Desk",
    shortTitle: "Senior Executive",
    description: "Qualify hot prospects, manage onboarding & renewals, and convert paid subscriptions.",
    defaultRole: "STAFF",
    badgeClass: "bg-[#E6F7FA] text-[#0B5D6B] ring-[#45C4D6]/40",
    accentHex: "#0B5D6B",
  },
  3: {
    level: 3,
    code: "L3",
    title: "Level 3 · Team Manager",
    shortTitle: "Team Manager",
    description: "Oversee L1–L3 pipeline, redistribute leads, monitor renewals & team output.",
    defaultRole: "ADMIN",
    badgeClass: "bg-[#ECFDF5] text-[#059669] ring-[#059669]/25",
    accentHex: "#059669",
  },
  4: {
    level: 4,
    code: "L4",
    title: "Level 4 · Principal Desk",
    shortTitle: "Principal Lead",
    description: "Top operational command across all levels, escalations, and client retention.",
    defaultRole: "SUPER_ADMIN",
    badgeClass: "bg-[#0B5D6B] text-white ring-[#0B5D6B]",
    accentHex: "#084853",
  },
};

export interface LevelPermissionSet {
  loginEnabled: boolean;
  canViewUnassignedPool: boolean;
  canViewLowerLevelLeads: boolean;
  canReassignLeads: boolean;
  canViewAssignedClients: boolean;
  canManageRenewals: boolean;
  canExportOwnLeads: boolean;
  canEscalateLevel: boolean;
  canAccessGoogleDrive: boolean;
  canUseGmail: boolean;
  canScheduleGoogleMeet: boolean;
  canUseGoogleNotes: boolean;
}

export type StaffLevelPermissionsMap = Record<StaffLevelNum, LevelPermissionSet>;

export const DEFAULT_STAFF_LEVEL_PERMISSIONS: StaffLevelPermissionsMap = {
  1: {
    loginEnabled: true,
    canViewUnassignedPool: false,
    canViewLowerLevelLeads: false,
    canReassignLeads: false,
    canViewAssignedClients: true,
    canManageRenewals: false,
    canExportOwnLeads: false,
    canEscalateLevel: true,
    canAccessGoogleDrive: false,
    canUseGmail: true,
    canScheduleGoogleMeet: false,
    canUseGoogleNotes: true,
  },
  2: {
    loginEnabled: true,
    canViewUnassignedPool: true,
    canViewLowerLevelLeads: false,
    canReassignLeads: false,
    canViewAssignedClients: true,
    canManageRenewals: true,
    canExportOwnLeads: true,
    canEscalateLevel: true,
    canAccessGoogleDrive: true,
    canUseGmail: true,
    canScheduleGoogleMeet: true,
    canUseGoogleNotes: true,
  },
  3: {
    loginEnabled: true,
    canViewUnassignedPool: true,
    canViewLowerLevelLeads: true,
    canReassignLeads: true,
    canViewAssignedClients: true,
    canManageRenewals: true,
    canExportOwnLeads: true,
    canEscalateLevel: true,
    canAccessGoogleDrive: true,
    canUseGmail: true,
    canScheduleGoogleMeet: true,
    canUseGoogleNotes: true,
  },
  4: {
    loginEnabled: true,
    canViewUnassignedPool: true,
    canViewLowerLevelLeads: true,
    canReassignLeads: true,
    canViewAssignedClients: true,
    canManageRenewals: true,
    canExportOwnLeads: true,
    canEscalateLevel: true,
    canAccessGoogleDrive: true,
    canUseGmail: true,
    canScheduleGoogleMeet: true,
    canUseGoogleNotes: true,
  },
};

export const STAFF_LEVEL_PERMISSION_SETTING_KEY = "staff_level_permissions";

export function normalizeStaffLevel(level: unknown): StaffLevelNum {
  const n = Number(level);
  if (n <= 1) return 1;
  if (n === 2) return 2;
  if (n === 3) return 3;
  return 4;
}

export function getLevelMeta(level: unknown): StaffLevelMeta {
  return STAFF_LEVEL_META[normalizeStaffLevel(level)];
}

export function mergeStaffLevelPermissions(raw: unknown): StaffLevelPermissionsMap {
  const parsed =
    raw && typeof raw === "object" ? (raw as Record<string, Partial<LevelPermissionSet>>) : {};
  const result = {} as StaffLevelPermissionsMap;
  ([1, 2, 3, 4] as StaffLevelNum[]).forEach((lvl) => {
    const def = DEFAULT_STAFF_LEVEL_PERMISSIONS[lvl];
    const override = parsed[String(lvl)] || {};
    result[lvl] = {
      loginEnabled: override.loginEnabled ?? def.loginEnabled,
      canViewUnassignedPool: override.canViewUnassignedPool ?? def.canViewUnassignedPool,
      canViewLowerLevelLeads: override.canViewLowerLevelLeads ?? def.canViewLowerLevelLeads,
      canReassignLeads: override.canReassignLeads ?? def.canReassignLeads,
      canViewAssignedClients: override.canViewAssignedClients ?? def.canViewAssignedClients,
      canManageRenewals: override.canManageRenewals ?? def.canManageRenewals,
      canExportOwnLeads: override.canExportOwnLeads ?? def.canExportOwnLeads,
      canEscalateLevel: override.canEscalateLevel ?? def.canEscalateLevel,
      canAccessGoogleDrive: override.canAccessGoogleDrive ?? def.canAccessGoogleDrive,
      canUseGmail: override.canUseGmail ?? def.canUseGmail,
      canScheduleGoogleMeet: override.canScheduleGoogleMeet ?? def.canScheduleGoogleMeet,
      canUseGoogleNotes: override.canUseGoogleNotes ?? def.canUseGoogleNotes,
    };
  });
  return result;
}

export async function getStaffLevelPermissions(): Promise<StaffLevelPermissionsMap> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: STAFF_LEVEL_PERMISSION_SETTING_KEY },
    select: { valueJson: true },
  });
  if (!row?.valueJson) {
    return mergeStaffLevelPermissions({});
  }
  try {
    return mergeStaffLevelPermissions(JSON.parse(row.valueJson));
  } catch {
    return mergeStaffLevelPermissions({});
  }
}

export async function saveStaffLevelPermissions(
  permissions: StaffLevelPermissionsMap,
  adminActor: { adminId: string; email: string }
): Promise<StaffLevelPermissionsMap> {
  const normalized = mergeStaffLevelPermissions(permissions);
  await prisma.systemSetting.upsert({
    where: { key: STAFF_LEVEL_PERMISSION_SETTING_KEY },
    create: {
      key: STAFF_LEVEL_PERMISSION_SETTING_KEY,
      valueJson: JSON.stringify(normalized),
      category: "STAFF_ACCESS",
      updatedByAdminId: adminActor.adminId,
    },
    update: {
      valueJson: JSON.stringify(normalized),
      updatedByAdminId: adminActor.adminId,
    },
  });

  await recordAuditLog({
    actorType: "ADMIN",
    actorId: adminActor.adminId,
    actorEmail: adminActor.email,
    action: "STAFF_LEVEL_PERMISSIONS_UPDATED",
    entityType: "SystemSetting",
    entityId: STAFF_LEVEL_PERMISSION_SETTING_KEY,
    details: { updatedLevels: [1, 2, 3, 4] },
  });

  return normalized;
}
