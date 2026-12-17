import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  AuthError,
  assertSameOrigin,
  hashPassword,
  requireAdmin,
  requireAdminRoleIn,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  buildHrPayrollExcelBuffer,
  calculateCommissionAmount,
  computeStaffSalesForMonth,
  generateMonthlyPayrollForAllStaff,
  getActiveStaffLeaveSet,
  getCurrentIstMonthKey,
  getMonthBoundsUtc,
} from "@/lib/hr-and-chat";
import { signStaffProfileImageUrl } from "@/lib/client-profile-image";
import { normalizeHierarchyRole } from "@/lib/crm-auto-assign";

const updateHrProfileSchema = z.object({
  action: z.literal("update_hr_profile"),
  staffId: z.string().min(1),
  employeeCode: z.string().trim().max(40).optional().nullable(),
  designation: z.string().trim().max(100).optional().nullable(),
  department: z.enum(["SALES", "ADVISORY", "COMPLIANCE", "MANAGEMENT"]).optional(),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "PROBATION"]).optional(),
  joiningDate: z.string().trim().optional().nullable(),
  monthlySalary: z.coerce.number().min(0).max(5000000).optional(),
  commissionPercent: z.coerce.number().min(0).max(100).optional(),
  commissionTarget: z.coerce.number().min(0).max(100000000).optional(),
  commissionConditions: z.string().trim().max(2000).optional().nullable(),
  bankAccountDetails: z.string().trim().max(400).optional().nullable(),
  emergencyContact: z.string().trim().max(120).optional().nullable(),
  hrNotes: z.string().trim().max(2000).optional().nullable(),
  isActive: z.boolean().optional(),
});

const updatePayrollSchema = z.object({
  action: z.literal("update_payroll"),
  staffId: z.string().min(1),
  monthKey: z.string().regex(/^\d{4}-\d{2}$/),
  baseSalary: z.coerce.number().min(0).optional(),
  salesAchieved: z.coerce.number().min(0).optional(),
  commissionRate: z.coerce.number().min(0).max(100).optional(),
  commissionAmount: z.coerce.number().min(0).optional(),
  bonusAmount: z.coerce.number().min(0).optional(),
  deductions: z.coerce.number().min(0).optional(),
  status: z.enum(["PENDING", "APPROVED", "PAID"]).optional(),
  paymentMode: z.string().trim().max(60).optional().nullable(),
  paymentRef: z.string().trim().max(120).optional().nullable(),
  remarks: z.string().trim().max(500).optional().nullable(),
  logToCompanyExpenses: z.boolean().optional(),
});

const createHrStaffSchema = z.object({
  action: z.literal("create_hr_staff"),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  password: z.string().min(6).max(100),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER", "STAFF", "VIEWER"]).default("STAFF"),
  staffLevel: z.coerce.number().int().min(1).max(4).default(1),
  hierarchyRole: z
    .enum(["RESEARCH_ANALYST", "MANAGER", "TEAM_LEADER", "TEAM_MEMBER"])
    .default("TEAM_MEMBER"),
  department: z.enum(["SALES", "ADVISORY", "COMPLIANCE", "MANAGEMENT"]).default("SALES"),
  employeeCode: z.string().trim().max(40).optional().or(z.literal("")),
  designation: z.string().trim().max(100).optional().or(z.literal("")),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "PROBATION"]).default("FULL_TIME"),
  joiningDate: z.string().trim().optional().or(z.literal("")),
  monthlySalary: z.coerce.number().min(0).default(0),
  commissionPercent: z.coerce.number().min(0).max(100).default(0),
  commissionTarget: z.coerce.number().min(0).default(0),
  commissionConditions: z.string().trim().max(2000).optional().or(z.literal("")),
  bankAccountDetails: z.string().trim().max(400).optional().or(z.literal("")),
  emergencyContact: z.string().trim().max(120).optional().or(z.literal("")),
});

export async function GET(req: NextRequest) {
  try {
    await requireAdminRoleIn(["SUPER_ADMIN", "ADMIN", "COMPLIANCE_OFFICER"]);

    const monthKey = req.nextUrl.searchParams.get("month") || getCurrentIstMonthKey();
    const format = (req.nextUrl.searchParams.get("format") || "json").toLowerCase();
    const { start: monthStart, end: monthEnd } = getMonthBoundsUtc(monthKey);

    const [members, payrollEntries, salesMap, onLeaveIds, leaves] = await Promise.all([
      prisma.adminUser.findMany({
        where: { deletedAt: null },
        orderBy: [{ isActive: "desc" }, { staffLevel: "desc" }, { createdAt: "asc" }],
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          role: true,
          staffLevel: true,
          hierarchyRole: true,
          department: true,
          teamLeader: { select: { id: true, fullName: true } },
          employeeCode: true,
          designation: true,
          joiningDate: true,
          monthlySalary: true,
          commissionPercent: true,
          commissionTarget: true,
          commissionConditions: true,
          employmentType: true,
          bankAccountDetails: true,
          emergencyContact: true,
          hrNotes: true,
          profileImageKey: true,
          isActive: true,
          createdAt: true,
          assignedLeads: {
            select: { id: true, status: true },
          },
        },
      }),
      prisma.staffPayrollEntry.findMany({
        where: { monthKey },
        include: {
          staff: {
            select: {
              id: true,
              fullName: true,
              email: true,
              employeeCode: true,
              designation: true,
              department: true,
              commissionConditions: true,
              commissionTarget: true,
              bankAccountDetails: true,
            },
          },
        },
        orderBy: [{ status: "asc" }, { staff: { fullName: "asc" } }],
      }),
      computeStaffSalesForMonth(monthKey),
      getActiveStaffLeaveSet(),
      prisma.staffLeave.findMany({
        where: {
          OR: [
            { status: "PENDING" },
            { fromDate: { lte: monthEnd }, toDate: { gte: monthStart } },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          staff: { select: { id: true, fullName: true, department: true, designation: true } },
          approvedBy: { select: { id: true, fullName: true } },
        },
      }),
    ]);

    const staff = members.map((m) => {
      const salesThisMonth = Number((salesMap.get(m.id) || 0).toFixed(2));
      const estCommission = calculateCommissionAmount({
        salesAchieved: salesThisMonth,
        commissionPercent: m.commissionPercent || 0,
        commissionTarget: m.commissionTarget || 0,
      });
      return {
        id: m.id,
        email: m.email,
        fullName: m.fullName,
        phone: m.phone,
        role: m.role,
        staffLevel: m.staffLevel,
        hierarchyRole: normalizeHierarchyRole(m),
        department: m.department,
        teamLeaderName: m.teamLeader?.fullName ?? null,
        employeeCode: m.employeeCode,
        designation: m.designation,
        joiningDate: m.joiningDate ? m.joiningDate.toISOString().slice(0, 10) : "",
        monthlySalary: m.monthlySalary || 0,
        commissionPercent: m.commissionPercent || 0,
        commissionTarget: m.commissionTarget || 0,
        commissionConditions: m.commissionConditions || "",
        employmentType: m.employmentType || "FULL_TIME",
        bankAccountDetails: m.bankAccountDetails || "",
        emergencyContact: m.emergencyContact || "",
        hrNotes: m.hrNotes || "",
        profileImageUrl: signStaffProfileImageUrl(m.profileImageKey),
        isActive: m.isActive,
        onLeaveToday: onLeaveIds.has(m.id),
        totalLeads: m.assignedLeads.length,
        convertedLeads: m.assignedLeads.filter((l) => l.status === "CONVERTED").length,
        salesThisMonth,
        estimatedCommission: estCommission,
      };
    });

    if (format === "xlsx") {
      const buf = buildHrPayrollExcelBuffer({
        monthKey,
        staffRows: members.map((m) => ({
          employeeCode: m.employeeCode,
          fullName: m.fullName,
          email: m.email,
          department: m.department,
          designation: m.designation,
          hierarchyRole: normalizeHierarchyRole(m),
          joiningDate: m.joiningDate,
          employmentType: m.employmentType || "FULL_TIME",
          monthlySalary: m.monthlySalary || 0,
          commissionPercent: m.commissionPercent || 0,
          commissionTarget: m.commissionTarget || 0,
          commissionConditions: m.commissionConditions,
          bankAccountDetails: m.bankAccountDetails,
        })),
        payrollRows: payrollEntries.map((p) => ({
          staffName: p.staff.fullName,
          monthKey: p.monthKey,
          baseSalary: p.baseSalary,
          salesAchieved: p.salesAchieved,
          commissionRate: p.commissionRate,
          commissionAmount: p.commissionAmount,
          bonusAmount: p.bonusAmount,
          deductions: p.deductions,
          netPayable: p.netPayable,
          approvedLeaves: p.approvedLeaves,
          status: p.status,
          paymentMode: p.paymentMode,
          paymentRef: p.paymentRef,
        })),
      });
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="YC_HR_Payroll_${monthKey}.xlsx"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const activeStaff = staff.filter((s) => s.isActive);
    const totalBasePayroll = activeStaff.reduce((acc, s) => acc + s.monthlySalary, 0);
    const avgCommission =
      activeStaff.filter((s) => s.commissionPercent > 0).length > 0
        ? Number(
            (
              activeStaff.reduce((acc, s) => acc + s.commissionPercent, 0) /
              activeStaff.filter((s) => s.commissionPercent > 0).length
            ).toFixed(1)
          )
        : 0;
    const summary = {
      activeStaffCount: activeStaff.length,
      totalStaffCount: staff.length,
      totalBasePayroll: Number(totalBasePayroll.toFixed(2)),
      commissionEnabledCount: activeStaff.filter((s) => s.commissionPercent > 0).length,
      avgCommissionPct: avgCommission,
      onLeaveTodayCount: activeStaff.filter((s) => s.onLeaveToday).length,
      pendingLeaveRequests: leaves.filter((l) => l.status === "PENDING").length,
      monthNetPayable: Number(
        payrollEntries.reduce((acc, p) => acc + (p.netPayable || 0), 0).toFixed(2)
      ),
      monthPaidCount: payrollEntries.filter((p) => p.status === "PAID").length,
    };

    return NextResponse.json({
      monthKey,
      summary,
      staff,
      payrollEntries,
      leaves,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/hr error:", err);
    return NextResponse.json({ error: "Failed to load HR workspace" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: errStatus403() });
  }
  try {
    const admin = await requireAdmin("ADMIN");
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    if (body.action === "generate_payroll") {
      const monthKey =
        typeof body.monthKey === "string" && /^\d{4}-\d{2}$/.test(body.monthKey)
          ? body.monthKey
          : getCurrentIstMonthKey();
      const result = await generateMonthlyPayrollForAllStaff({
        monthKey,
        actorAdminId: admin.adminId,
      });
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "HR_MONTHLY_PAYROLL_GENERATED",
        entityType: "StaffPayrollEntry",
        details: result,
      });
      return NextResponse.json({ success: true, ...result });
    }

    const parsed = createHrStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid staff HR details." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const dup = await prisma.adminUser.findUnique({ where: { email: d.email } });
    if (dup) {
      return NextResponse.json({ error: "A staff account with this email already exists." }, { status: 409 });
    }

    const passwordHash = await hashPassword(d.password);
    const created = await prisma.adminUser.create({
      data: {
        fullName: d.fullName,
        email: d.email,
        phone: d.phone || null,
        passwordHash,
        role: d.role,
        staffLevel: d.staffLevel,
        hierarchyRole: d.hierarchyRole,
        department: d.department,
        employeeCode: d.employeeCode || null,
        designation: d.designation || null,
        employmentType: d.employmentType,
        joiningDate: d.joiningDate ? new Date(`${d.joiningDate}T00:00:00.000Z`) : new Date(),
        monthlySalary: d.monthlySalary,
        commissionPercent: d.commissionPercent,
        commissionTarget: d.commissionTarget,
        commissionConditions: d.commissionConditions || null,
        bankAccountDetails: d.bankAccountDetails || null,
        emergencyContact: d.emergencyContact || null,
      },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "HR_STAFF_CREATED",
      entityType: "AdminUser",
      entityId: created.id,
      details: {
        email: created.email,
        employeeCode: created.employeeCode,
        monthlySalary: created.monthlySalary,
        commissionPercent: created.commissionPercent,
      },
    });

    return NextResponse.json({ success: true, staffId: created.id }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/hr error:", err);
    return NextResponse.json({ error: "Failed to process HR action" }, { status: 500 });
  }
}

function errStatus403() {
  return 403;
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    if (body.action === "update_hr_profile") {
      const parsed = updateHrProfileSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid HR profile data." },
          { status: 400 }
        );
      }
      const d = parsed.data;
      const existing = await prisma.adminUser.findUnique({ where: { id: d.staffId } });
      if (!existing) {
        return NextResponse.json({ error: "Staff member not found." }, { status: 404 });
      }

      const updated = await prisma.adminUser.update({
        where: { id: d.staffId },
        data: {
          ...(d.employeeCode !== undefined ? { employeeCode: d.employeeCode || null } : {}),
          ...(d.designation !== undefined ? { designation: d.designation || null } : {}),
          ...(d.department !== undefined ? { department: d.department } : {}),
          ...(d.employmentType !== undefined ? { employmentType: d.employmentType } : {}),
          ...(d.joiningDate !== undefined
            ? {
                joiningDate: d.joiningDate
                  ? new Date(`${d.joiningDate}T00:00:00.000Z`)
                  : null,
              }
            : {}),
          ...(d.monthlySalary !== undefined ? { monthlySalary: d.monthlySalary } : {}),
          ...(d.commissionPercent !== undefined ? { commissionPercent: d.commissionPercent } : {}),
          ...(d.commissionTarget !== undefined ? { commissionTarget: d.commissionTarget } : {}),
          ...(d.commissionConditions !== undefined
            ? { commissionConditions: d.commissionConditions || null }
            : {}),
          ...(d.bankAccountDetails !== undefined
            ? { bankAccountDetails: d.bankAccountDetails || null }
            : {}),
          ...(d.emergencyContact !== undefined
            ? { emergencyContact: d.emergencyContact || null }
            : {}),
          ...(d.hrNotes !== undefined ? { hrNotes: d.hrNotes || null } : {}),
          ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        },
      });

      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "HR_STAFF_PROFILE_UPDATED",
        entityType: "AdminUser",
        entityId: updated.id,
        details: {
          fullName: updated.fullName,
          monthlySalary: updated.monthlySalary,
          commissionPercent: updated.commissionPercent,
          commissionTarget: updated.commissionTarget,
          joiningDate: updated.joiningDate?.toISOString().slice(0, 10) ?? null,
        },
      });

      return NextResponse.json({ success: true });
    }

    if (body.action === "update_payroll") {
      const parsed = updatePayrollSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid payroll update payload." },
          { status: 400 }
        );
      }
      const d = parsed.data;
      const staff = await prisma.adminUser.findUnique({ where: { id: d.staffId } });
      if (!staff) {
        return NextResponse.json({ error: "Staff member not found." }, { status: 404 });
      }

      const existing = await prisma.staffPayrollEntry.findUnique({
        where: { staffId_monthKey: { staffId: d.staffId, monthKey: d.monthKey } },
      });

      const baseSalary = d.baseSalary ?? existing?.baseSalary ?? staff.monthlySalary ?? 0;
      const salesAchieved = d.salesAchieved ?? existing?.salesAchieved ?? 0;
      const commissionRate = d.commissionRate ?? existing?.commissionRate ?? staff.commissionPercent ?? 0;
      const commissionAmount =
        d.commissionAmount !== undefined
          ? d.commissionAmount
          : calculateCommissionAmount({
              salesAchieved,
              commissionPercent: commissionRate,
              commissionTarget: staff.commissionTarget || 0,
            });
      const bonusAmount = d.bonusAmount ?? existing?.bonusAmount ?? 0;
      const deductions = d.deductions ?? existing?.deductions ?? 0;
      const netPayable = Math.max(
        0,
        Number((baseSalary + commissionAmount + bonusAmount - deductions).toFixed(2))
      );
      const nextStatus = d.status ?? existing?.status ?? "PENDING";

      const saved = await prisma.staffPayrollEntry.upsert({
        where: { staffId_monthKey: { staffId: d.staffId, monthKey: d.monthKey } },
        update: {
          baseSalary,
          salesAchieved,
          commissionRate,
          commissionAmount,
          bonusAmount,
          deductions,
          netPayable,
          status: nextStatus,
          ...(nextStatus === "PAID" && !existing?.paidAt ? { paidAt: new Date() } : {}),
          ...(d.paymentMode !== undefined ? { paymentMode: d.paymentMode || null } : {}),
          ...(d.paymentRef !== undefined ? { paymentRef: d.paymentRef || null } : {}),
          ...(d.remarks !== undefined ? { remarks: d.remarks || null } : {}),
        },
        create: {
          staffId: d.staffId,
          monthKey: d.monthKey,
          baseSalary,
          salesAchieved,
          commissionRate,
          commissionAmount,
          bonusAmount,
          deductions,
          netPayable,
          status: nextStatus,
          paidAt: nextStatus === "PAID" ? new Date() : null,
          paymentMode: d.paymentMode || null,
          paymentRef: d.paymentRef || null,
          remarks: d.remarks || null,
          createdByAdminId: admin.adminId,
        },
      });

      if (nextStatus === "PAID" && d.logToCompanyExpenses && netPayable > 0) {
        await prisma.companyExpense.create({
          data: {
            expenseDate: new Date(),
            category: "STAFF_SALARY",
            title: `Salary & Commission — ${staff.fullName} (${d.monthKey})`,
            amount: netPayable,
            gstPaid: 0,
            vendorName: staff.fullName,
            paymentMode: d.paymentMode || "Bank Transfer",
            referenceNo: d.paymentRef || null,
            notes: `Base ₹${baseSalary} + Commission ₹${commissionAmount} + Bonus ₹${bonusAmount} - Deduct ₹${deductions}`,
            recordedByAdminId: admin.adminId,
          },
        });
      }

      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "HR_PAYROLL_ENTRY_UPDATED",
        entityType: "StaffPayrollEntry",
        entityId: saved.id,
        details: {
          staffName: staff.fullName,
          monthKey: d.monthKey,
          netPayable,
          status: nextStatus,
        },
      });

      return NextResponse.json({ success: true, entry: saved });
    }

    return NextResponse.json({ error: "Unsupported HR action" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/admin/hr error:", err);
    return NextResponse.json({ error: "Failed to update HR record" }, { status: 500 });
  }
}
