import * as XLSX from "xlsx";
import { prisma } from "./db";
import { getActiveLeaveStaffIds } from "./crm-auto-assign";

export function getCurrentIstMonthKey(): string {
  return new Date()
    .toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
    .slice(0, 7); // YYYY-MM
}

export function getMonthBoundsUtc(monthKey: string): { start: Date; end: Date } {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  const now = new Date();
  const year = match ? Number(match[1]) : now.getUTCFullYear();
  const month = match ? Number(match[2]) - 1 : now.getUTCMonth();
  const start = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0) - 5.5 * 3600 * 1000);
  const nextMonthStart = new Date(
    Date.UTC(year, month + 1, 1, 0, 0, 0, 0) - 5.5 * 3600 * 1000
  );
  const end = new Date(nextMonthStart.getTime() - 1);
  return { start, end };
}

export function calculateCommissionAmount(params: {
  salesAchieved: number;
  commissionPercent: number;
  commissionTarget?: number;
}): number {
  const sales = Math.max(0, Number(params.salesAchieved) || 0);
  const rate = Math.max(0, Number(params.commissionPercent) || 0);
  const target = Math.max(0, Number(params.commissionTarget) || 0);
  if (sales <= 0 || rate <= 0) return 0;
  if (target > 0 && sales < target) return 0;
  return Number(((sales * rate) / 100).toFixed(2));
}

export async function computeStaffSalesForMonth(monthKey: string): Promise<Map<string, number>> {
  const { start, end } = getMonthBoundsUtc(monthKey);
  const leads = await prisma.crmLead.findMany({
    where: {
      assignedToAdminId: { not: null },
      clientId: { not: null },
    },
    select: {
      assignedToAdminId: true,
      clientId: true,
    },
  });

  const clientIds = Array.from(
    new Set(leads.map((l) => l.clientId).filter((id): id is string => Boolean(id)))
  );
  const salesByStaff = new Map<string, number>();
  if (clientIds.length === 0) return salesByStaff;

  const payments = await prisma.payment.findMany({
    where: {
      clientId: { in: clientIds },
      paymentStatus: { in: ["PAID", "PARTIAL"] },
      OR: [
        { paymentDate: { gte: start, lte: end } },
        { paymentDate: null, createdAt: { gte: start, lte: end } },
      ],
    },
    select: {
      clientId: true,
      amountPaid: true,
      refundedAmount: true,
    },
  });

  const paidByClient = new Map<string, number>();
  for (const p of payments) {
    const net = Math.max(0, (p.amountPaid || 0) - (p.refundedAmount || 0));
    paidByClient.set(p.clientId, (paidByClient.get(p.clientId) || 0) + net);
  }

  const seenStaffClient = new Set<string>();
  for (const l of leads) {
    if (!l.assignedToAdminId || !l.clientId) continue;
    const pair = `${l.assignedToAdminId}:${l.clientId}`;
    if (seenStaffClient.has(pair)) continue;
    seenStaffClient.add(pair);
    const clientPaid = paidByClient.get(l.clientId) || 0;
    if (clientPaid > 0) {
      salesByStaff.set(
        l.assignedToAdminId,
        Number(((salesByStaff.get(l.assignedToAdminId) || 0) + clientPaid).toFixed(2))
      );
    }
  }

  return salesByStaff;
}

export async function generateMonthlyPayrollForAllStaff(params: {
  monthKey: string;
  actorAdminId?: string;
}): Promise<{ createdOrUpdated: number; skippedPaid: number; monthKey: string }> {
  const { start, end } = getMonthBoundsUtc(params.monthKey);
  const [staffList, salesMap, approvedLeaves, existingEntries] = await Promise.all([
    prisma.adminUser.findMany({
      where: { deletedAt: null, isActive: true },
      select: {
        id: true,
        monthlySalary: true,
        commissionPercent: true,
        commissionTarget: true,
      },
    }),
    computeStaffSalesForMonth(params.monthKey),
    prisma.staffLeave.findMany({
      where: {
        status: "APPROVED",
        fromDate: { lte: end },
        toDate: { gte: start },
      },
      select: { staffId: true, fromDate: true, toDate: true },
    }),
    prisma.staffPayrollEntry.findMany({
      where: { monthKey: params.monthKey },
    }),
  ]);

  const leaveDaysByStaff = new Map<string, number>();
  for (const lv of approvedLeaves) {
    const s = Math.max(start.getTime(), lv.fromDate.getTime());
    const e = Math.min(end.getTime(), lv.toDate.getTime());
    const days = Math.max(1, Math.round((e - s) / (24 * 60 * 60 * 1000)) + 1);
    leaveDaysByStaff.set(lv.staffId, (leaveDaysByStaff.get(lv.staffId) || 0) + days);
  }

  const existingMap = new Map(existingEntries.map((e) => [e.staffId, e]));
  let createdOrUpdated = 0;
  let skippedPaid = 0;

  for (const s of staffList) {
    const existing = existingMap.get(s.id);
    if (existing && existing.status === "PAID") {
      skippedPaid += 1;
      continue;
    }
    const baseSalary = Number((s.monthlySalary || 0).toFixed(2));
    const commissionRate = Number((s.commissionPercent || 0).toFixed(2));
    const salesAchieved = Number((salesMap.get(s.id) || 0).toFixed(2));
    const commissionAmount = calculateCommissionAmount({
      salesAchieved,
      commissionPercent: commissionRate,
      commissionTarget: s.commissionTarget || 0,
    });
    const bonusAmount = existing?.bonusAmount ?? 0;
    const deductions = existing?.deductions ?? 0;
    const netPayable = Math.max(
      0,
      Number((baseSalary + commissionAmount + bonusAmount - deductions).toFixed(2))
    );
    const leaveDays = leaveDaysByStaff.get(s.id) || 0;

    await prisma.staffPayrollEntry.upsert({
      where: { staffId_monthKey: { staffId: s.id, monthKey: params.monthKey } },
      update: {
        baseSalary,
        commissionRate,
        salesAchieved,
        commissionAmount,
        netPayable,
        approvedLeaves: leaveDays,
      },
      create: {
        staffId: s.id,
        monthKey: params.monthKey,
        baseSalary,
        commissionRate,
        salesAchieved,
        commissionAmount,
        bonusAmount: 0,
        deductions: 0,
        netPayable,
        approvedLeaves: leaveDays,
        status: "PENDING",
        createdByAdminId: params.actorAdminId || null,
      },
    });
    createdOrUpdated += 1;
  }

  return { createdOrUpdated, skippedPaid, monthKey: params.monthKey };
}

export async function getActiveStaffLeaveSet(): Promise<Set<string>> {
  return getActiveLeaveStaffIds();
}

export function buildHrPayrollExcelBuffer(params: {
  monthKey: string;
  staffRows: Array<{
    employeeCode?: string | null;
    fullName: string;
    email: string;
    department: string;
    designation?: string | null;
    hierarchyRole: string;
    joiningDate?: Date | string | null;
    employmentType: string;
    monthlySalary: number;
    commissionPercent: number;
    commissionTarget: number;
    commissionConditions?: string | null;
    bankAccountDetails?: string | null;
  }>;
  payrollRows: Array<{
    staffName: string;
    monthKey: string;
    baseSalary: number;
    salesAchieved: number;
    commissionRate: number;
    commissionAmount: number;
    bonusAmount: number;
    deductions: number;
    netPayable: number;
    approvedLeaves: number;
    status: string;
    paymentMode?: string | null;
    paymentRef?: string | null;
  }>;
}): Buffer {
  const wb = XLSX.utils.book_new();

  const hrSheetData = params.staffRows.map((s) => ({
    Employee_Code: s.employeeCode || "—",
    Full_Name: s.fullName,
    Email: s.email,
    Designation: s.designation || s.hierarchyRole.replace(/_/g, " "),
    Department: s.department,
    Employment_Type: s.employmentType,
    Joining_Date: s.joiningDate
      ? new Date(s.joiningDate).toISOString().slice(0, 10)
      : "—",
    Monthly_Salary_INR: s.monthlySalary,
    Commission_Percent: s.commissionPercent,
    Commission_Target_INR: s.commissionTarget,
    Commission_Conditions: s.commissionConditions || "—",
    Bank_Account_Details: s.bankAccountDetails || "—",
  }));

  const payrollSheetData = params.payrollRows.map((p) => ({
    Month: p.monthKey,
    Staff_Name: p.staffName,
    Base_Salary_INR: p.baseSalary,
    Sales_Achieved_INR: p.salesAchieved,
    Commission_Rate_Pct: p.commissionRate,
    Commission_INR: p.commissionAmount,
    Bonus_INR: p.bonusAmount,
    Deductions_INR: p.deductions,
    Net_Payable_INR: p.netPayable,
    Approved_Leaves: p.approvedLeaves,
    Payout_Status: p.status,
    Payment_Mode: p.paymentMode || "—",
    Payment_Ref: p.paymentRef || "—",
  }));

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      payrollSheetData.length > 0
        ? payrollSheetData
        : [{ Note: `No payroll entries calculated for ${params.monthKey} yet.` }]
    ),
    "Monthly_Payroll"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      hrSheetData.length > 0 ? hrSheetData : [{ Note: "No staff profiles found." }]
    ),
    "Staff_HR_Master"
  );

  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

export interface ChatExportMessageRow {
  createdAt: Date | string;
  senderName: string;
  senderRole: string;
  senderDepartment: string;
  messageType: string;
  body: string;
}

export function buildChatHistoryTxt(
  groupName: string,
  messages: ChatExportMessageRow[]
): string {
  const header = [
    "================================================================",
    `YOUR COMPANY INTERNAL CHAT TRANSCRIPT — ${groupName}`,
    `Generated: ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST`,
    `Total Messages: ${messages.length}`,
    "================================================================",
    "",
  ];
  const lines = messages.map((m) => {
    const dt = new Date(m.createdAt).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    });
    if (m.messageType === "SYSTEM") {
      return `[${dt}] * SYSTEM: ${m.body}`;
    }
    return `[${dt}] ${m.senderName} (${m.senderRole} · ${m.senderDepartment}): ${m.body}`;
  });
  return [...header, ...lines, ""].join("\n");
}

export function buildChatHistoryExcelBuffer(
  groupName: string,
  messages: ChatExportMessageRow[]
): Buffer {
  const wb = XLSX.utils.book_new();
  const rows = messages.map((m, idx) => ({
    S_No: idx + 1,
    Group_Name: groupName,
    Date_Time_IST: new Date(m.createdAt).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    }),
    Sender_Name: m.senderName,
    Role: m.senderRole,
    Department: m.senderDepartment,
    Type: m.messageType,
    Message: m.body,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      rows.length > 0 ? rows : [{ Group_Name: groupName, Message: "No messages in selected filter." }]
    ),
    "Chat_History"
  );
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}
