import { Prisma } from "@prisma/client";
import { AuthError } from "@/lib/auth";
import { buildHierarchyLeadScopeWhere } from "@/lib/crm-operations";
import { normalizeHierarchyRole } from "@/lib/crm-auto-assign";
import { prisma } from "@/lib/db";
import {
  getStaffLevelPermissions,
  normalizeStaffLevel,
  StaffLevelNum,
} from "@/lib/staff-levels";

export async function resolveStaffContext(adminId: string) {
  const staffUser = await prisma.adminUser.findFirst({
    where: { id: adminId, isActive: true, deletedAt: null },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      staffLevel: true,
      hierarchyRole: true,
      teamLeaderId: true,
      department: true,
      nismCertNumber: true,
      nismValidTill: true,
      nismStatus: true,
      employeeCode: true,
      designation: true,
      joiningDate: true,
      monthlySalary: true,
      commissionPercent: true,
      commissionTarget: true,
      commissionConditions: true,
      employmentType: true,
      bankAccountDetails: true,
      profileImageKey: true,
    },
  });
  if (!staffUser) throw new AuthError("Staff account not active.", 403);

  const level = normalizeStaffLevel(staffUser.staffLevel);
  const permsMap = await getStaffLevelPermissions();
  const permissions = permsMap[level];
  if (!permissions.loginEnabled) {
    throw new AuthError(`Level ${level} access is disabled by Admin.`, 403);
  }
  return { staffUser, level, permissions };
}

export function buildStaffLeadScopeWhere(
  adminId: string,
  level: StaffLevelNum,
  canViewLower: boolean,
  canViewUnassigned: boolean,
  hierarchyRole?: string | null
): Prisma.CrmLeadWhereInput {
  const orList: Prisma.CrmLeadWhereInput[] = [{ assignedToAdminId: adminId }];
  const h = normalizeHierarchyRole({ staffLevel: level, hierarchyRole });
  if (h === "TEAM_LEADER") {
    orList.push({ teamLeaderId: adminId });
    orList.push({ assignedToAdmin: { teamLeaderId: adminId } });
  } else if (h === "MANAGER" || h === "RESEARCH_ANALYST") {
    return buildHierarchyLeadScopeWhere({ id: adminId, staffLevel: level, hierarchyRole });
  }
  if (canViewUnassigned) {
    orList.push({ assignedToAdminId: null, assignedLevel: level });
  }
  if (canViewLower && level > 1) {
    orList.push({ assignedLevel: { lt: level } });
  }
  return { OR: orList };
}
