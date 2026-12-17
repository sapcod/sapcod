import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { buildFinancialReport } from "@/lib/finance-utils";
import { recordAuditLog } from "@/lib/audit";
import { notifyPaymentTransaction } from "@/lib/integrations/notifications";

const expenseSchema = z.object({
  expenseDate: z.string().min(8),
  category: z.enum([
    "MARKETING_ADS",
    "STAFF_SALARY",
    "TECH_API",
    "COMPLIANCE_AUDIT",
    "OFFICE_ADMIN",
    "OTHER",
  ]),
  title: z.string().trim().min(2).max(150),
  amount: z.coerce.number().positive(),
  gstPaid: z.coerce.number().min(0).default(0),
  vendorName: z.string().trim().max(120).optional().or(z.literal("")),
  paymentMode: z.string().trim().max(60).optional().or(z.literal("")),
  referenceNo: z.string().trim().max(100).optional().or(z.literal("")),
  notes: z.string().trim().max(400).optional().or(z.literal("")),
});

const refundSchema = z.object({
  paymentId: z.string().min(1),
  refundedAmount: z.coerce.number().positive(),
  refundReason: z.string().trim().min(3).max(300),
});

export async function GET(req: NextRequest) {
  try {
    await requireAdmin("ADMIN");
    const from = req.nextUrl.searchParams.get("from");
    const to = req.nextUrl.searchParams.get("to");
    const report = await buildFinancialReport({ from, to });
    return NextResponse.json(report);
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/finance error:", err);
    return NextResponse.json({ error: "Failed to build financial report" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const admin = await requireAdmin("ADMIN");
    const parsed = expenseSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid expense entry" },
        { status: 400 },
      );
    }
    const d = parsed.data;
    const expense = await prisma.companyExpense.create({
      data: {
        expenseDate: new Date(`${d.expenseDate}T00:00:00.000Z`),
        category: d.category,
        title: d.title,
        amount: d.amount,
        gstPaid: d.gstPaid,
        vendorName: d.vendorName || null,
        paymentMode: d.paymentMode || "Bank Transfer",
        referenceNo: d.referenceNo || null,
        notes: d.notes || null,
        recordedByAdminId: admin.adminId,
      },
    });
    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "COMPANY_EXPENSE_RECORDED",
      entityType: "CompanyExpense",
      entityId: expense.id,
      details: { title: d.title, amount: d.amount, category: d.category },
    });
    return NextResponse.json({ success: true, expense }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/finance error:", err);
    return NextResponse.json({ error: "Failed to record expense" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const admin = await requireAdmin("ADMIN");
    const parsed = refundSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid refund payload" },
        { status: 400 },
      );
    }
    const d = parsed.data;
    const existing = await prisma.payment.findUnique({
      where: { id: d.paymentId },
      include: {
        client: { select: { fullName: true, email: true, registrationId: true } },
        subscription: { select: { packageName: true } },
      },
    });
    if (!existing) {
      return NextResponse.json({ error: "Payment record not found" }, { status: 404 });
    }
    if (d.refundedAmount > existing.amountPaid) {
      return NextResponse.json(
        { error: "Refund amount cannot exceed original amount paid." },
        { status: 400 },
      );
    }
    const updated = await prisma.payment.update({
      where: { id: d.paymentId },
      data: {
        refundedAmount: d.refundedAmount,
        refundReason: d.refundReason,
        refundedAt: new Date(),
        paymentStatus: d.refundedAmount >= existing.amountPaid ? "REFUNDED" : existing.paymentStatus,
      },
    });
    if (existing.client?.email) {
      await notifyPaymentTransaction({
        clientId: existing.clientId,
        registrationId: existing.client.registrationId,
        fullName: existing.client.fullName,
        email: existing.client.email,
        direction: "OUT",
        amount: d.refundedAmount,
        packageName: existing.subscription?.packageName || "Advisory Plan",
        paymentStatus: updated.paymentStatus,
        transactionReference: existing.transactionReference || updated.id,
        reason: d.refundReason,
        transactionDate: updated.refundedAt,
      }).catch(() => null);
    }
    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "PRO_RATA_REFUND_RECORDED",
      entityType: "Payment",
      entityId: updated.id,
      clientId: existing.clientId,
      details: { refundedAmount: d.refundedAmount, reason: d.refundReason },
    });
    return NextResponse.json({ success: true, payment: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/admin/finance error:", err);
    return NextResponse.json({ error: "Failed to record refund" }, { status: 500 });
  }
}
