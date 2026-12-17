import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { resolvePublicAppUrl } from "@/lib/app-url";
import { prisma } from "@/lib/db";
import {
  dispatchClientPaymentLink,
  getCompanyPaymentPolicy,
  recordPaymentFailureOrReversal,
  saveCompanyPaymentPolicy,
  settlePaymentAsPaid,
} from "@/lib/payment-links";

const actionSchema = z.object({
  action: z
    .enum(["generate_or_update", "approve_wire", "report_failure"])
    .default("generate_or_update"),
  gateway: z.enum(["CASHFREE", "PINELABS", "BANK_WIRE"]).optional(),
  amount: z.coerce.number().positive().optional(),
  includeKycLink: z.boolean().optional(),
  isUpdate: z.boolean().optional(),
  saveAsDefaultBank: z.boolean().optional(),
  wireDetails: z
    .object({
      accountName: z.string().trim().max(120).optional(),
      bankName: z.string().trim().max(120).optional(),
      accountNumber: z.string().trim().max(60).optional(),
      ifscCode: z.string().trim().max(30).optional(),
      branchName: z.string().trim().max(100).optional(),
      upiId: z.string().trim().max(100).optional(),
      instructions: z.string().trim().max(400).optional(),
    })
    .optional(),
  paymentId: z.string().optional(),
  txRef: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(300).optional(),
  failureCode: z.string().trim().max(80).optional(),
  failureReason: z.string().trim().max(400).optional(),
  forcePostSuccess: z.boolean().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin("ADMIN");
    const { id: clientId } = await context.params;
    const parsed = actionSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payment link payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const appUrl = resolvePublicAppUrl(req);

    if (d.action === "generate_or_update") {
      const policy = await getCompanyPaymentPolicy();
      const gateway = d.gateway || policy.defaultGateway;

      if (d.saveAsDefaultBank && d.wireDetails) {
        await saveCompanyPaymentPolicy({
          policy: {
            bankWire: {
              ...policy.bankWire,
              ...d.wireDetails,
            },
          },
          adminId: admin.adminId,
          adminEmail: admin.email,
        });
      }

      const res = await dispatchClientPaymentLink({
        clientId,
        gateway,
        amount: d.amount,
        wireOverride: d.wireDetails || null,
        includeKycLink: Boolean(d.includeKycLink),
        isUpdate: Boolean(d.isUpdate),
        appUrl,
        actorAdmin: { adminId: admin.adminId, email: admin.email },
      });

      if (!res.ok) {
        return NextResponse.json({ error: res.error }, { status: res.status || 400 });
      }
      return NextResponse.json({ success: true, ...res });
    }

    const targetPayment = d.paymentId
      ? await prisma.payment.findFirst({ where: { id: d.paymentId, clientId }, include: { subscription: true } })
      : await prisma.payment.findFirst({
          where: { clientId },
          orderBy: { createdAt: "desc" },
          include: { subscription: true },
        });

    if (!targetPayment) {
      return NextResponse.json({ error: "Payment record not found for client." }, { status: 404 });
    }

    if (d.action === "approve_wire") {
      const settledAmount =
        d.amount ||
        targetPayment.remainingAmount ||
        targetPayment.subscription?.totalPayable ||
        0;
      const txRef =
        d.txRef ||
        targetPayment.wireUtrNumber ||
        targetPayment.transactionReference ||
        `WIRE_${Date.now().toString().slice(-6)}`;
      const res = await settlePaymentAsPaid({
        paymentId: targetPayment.id,
        paidAmount: settledAmount,
        gateway: targetPayment.gatewayProvider || "BANK_WIRE",
        paymentMode: "Bank Wire Transfer (Verified)",
        txRef,
        actorType: "ADMIN",
        actorLabel: admin.email,
        notes: d.notes || `Bank Wire verified by Admin (UTR: ${txRef})`,
      });
      if (!res.ok) {
        return NextResponse.json({ error: res.error }, { status: 400 });
      }
      return NextResponse.json({ success: true, ...res });
    }

    // report_failure (initial or post-success failure)
    const failureReason =
      d.failureReason?.trim() || "Payment marked failed / reversed by Admin";
    const res = await recordPaymentFailureOrReversal({
      paymentId: targetPayment.id,
      gateway: targetPayment.gatewayProvider || "CASHFREE",
      failureCode:
        d.failureCode?.trim() ||
        (d.forcePostSuccess || targetPayment.paymentStatus === "PAID"
          ? "POST_SUCCESS_SETTLEMENT_FAILED"
          : "ADMIN_REPORTED_FAILURE"),
      failureReason,
      actorType: "ADMIN",
      actorLabel: admin.email,
      forcePostSuccess: Boolean(d.forcePostSuccess),
      meta: { reportedVia: "admin_dossier" },
    });
    return NextResponse.json({ success: true, ...res });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/clients/[id]/payment-link error:", err);
    return NextResponse.json({ error: "Failed to process payment link request" }, { status: 500 });
  }
}
