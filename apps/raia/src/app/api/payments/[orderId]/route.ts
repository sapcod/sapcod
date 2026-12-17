import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertSameOrigin } from "@/lib/auth";
import { getEffectiveIntegrationConfigs } from "@/lib/integrations/runtime-config";
import {
  recordPaymentFailureOrReversal,
  recordPaymentTxLog,
  settlePaymentAsPaid,
  type CompanyBankWireDetails,
} from "@/lib/payment-links";

const orderActionSchema = z.object({
  action: z.enum(["submit_wire_utr", "sandbox_complete", "sandbox_fail"]),
  utrNumber: z.string().trim().min(5).max(80).optional(),
  notes: z.string().trim().max(300).optional(),
  failureCode: z.string().trim().max(80).optional(),
  failureReason: z.string().trim().max(400).optional(),
  forcePostSuccess: z.boolean().optional(),
});

async function loadOrderSnapshot(orderId: string) {
  const payment = await prisma.payment.findFirst({
    where: {
      OR: [{ gatewayOrderId: orderId }, { paymentLinkId: orderId }],
    },
    include: {
      client: {
        select: {
          id: true,
          registrationId: true,
          fullName: true,
          mobile: true,
          email: true,
        },
      },
      subscription: {
        select: {
          id: true,
          packageName: true,
          segment: true,
          durationLabel: true,
          agreedFee: true,
          gstAmount: true,
          totalPayable: true,
        },
      },
      txLogs: {
        orderBy: { createdAt: "desc" },
        take: 15,
      },
    },
  });
  return payment;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await context.params;
    const payment = await loadOrderSnapshot(orderId);
    if (!payment) {
      return NextResponse.json({ error: "Payment link or order not found." }, { status: 404 });
    }

    const cfg = await getEffectiveIntegrationConfigs();
    const isCashfreeSandbox = cfg.cashfree_pg.provider === "sandbox";
    const isPineLabsSandbox = cfg.pinelabs_pg.provider === "sandbox";

    let wireDetails: CompanyBankWireDetails | null = null;
    if (payment.wireDetailsJson) {
      try {
        wireDetails = JSON.parse(payment.wireDetailsJson) as CompanyBankWireDetails;
      } catch {
        wireDetails = null;
      }
    }

    return NextResponse.json({
      orderId: payment.gatewayOrderId || orderId,
      paymentId: payment.id,
      clientName: payment.client.fullName,
      registrationId: payment.client.registrationId,
      packageName: payment.subscription?.packageName || "Your Company Advisory Plan",
      segment: payment.subscription?.segment || "SEBI RA Advisory",
      durationLabel: payment.subscription?.durationLabel || "Custom",
      agreedFee: payment.subscription?.agreedFee || 0,
      gstAmount: payment.subscription?.gstAmount || 0,
      totalPayable: payment.subscription?.totalPayable || payment.remainingAmount,
      amountPaid: payment.amountPaid,
      remainingAmount: payment.remainingAmount,
      paymentStatus: payment.paymentStatus,
      paymentLinkStatus: payment.paymentLinkStatus,
      gatewayProvider: payment.gatewayProvider || "CASHFREE",
      paymentMode: payment.paymentMode,
      paymentSessionId: payment.gatewaySessionId,
      wireDetails,
      wireUtrNumber: payment.wireUtrNumber,
      failureCode: payment.failureCode,
      failureReason: payment.failureReason,
      postSuccessFailed: payment.postSuccessFailed,
      canSimulateSandbox:
        (payment.gatewayProvider === "CASHFREE" && isCashfreeSandbox) ||
        (payment.gatewayProvider === "PINELABS" && isPineLabsSandbox) ||
        !payment.gatewayProvider,
      recentLogs: payment.txLogs,
    });
  } catch (err) {
    console.error("GET /api/payments/[orderId] error:", err);
    return NextResponse.json({ error: "Failed to load payment order." }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const { orderId } = await context.params;
    const parsed = orderActionSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payment action" },
        { status: 400 }
      );
    }

    const payment = await loadOrderSnapshot(orderId);
    if (!payment) {
      return NextResponse.json({ error: "Payment order not found." }, { status: 404 });
    }

    const d = parsed.data;
    const cfg = await getEffectiveIntegrationConfigs();
    const isSandboxGateway =
      (payment.gatewayProvider === "CASHFREE" && cfg.cashfree_pg.provider === "sandbox") ||
      (payment.gatewayProvider === "PINELABS" && cfg.pinelabs_pg.provider === "sandbox") ||
      !payment.gatewayProvider;

    if (d.action === "submit_wire_utr") {
      if (!d.utrNumber) {
        return NextResponse.json({ error: "Valid UTR / Bank Reference is required." }, { status: 400 });
      }
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          wireUtrNumber: d.utrNumber,
          transactionReference: d.utrNumber,
          paymentLinkStatus: "WIRE_SUBMITTED",
          paymentMode: "Bank Wire Transfer (NEFT/RTGS/IMPS)",
          notes: d.notes ? `Wire UTR ${d.utrNumber}: ${d.notes}` : `Wire UTR submitted: ${d.utrNumber}`,
        },
      });
      await recordPaymentTxLog({
        clientId: payment.clientId,
        paymentId: payment.id,
        eventType: "WIRE_UTR_SUBMITTED",
        gateway: "BANK_WIRE",
        status: "WIRE_SUBMITTED",
        amount: payment.remainingAmount || payment.subscription?.totalPayable || 0,
        orderId: payment.gatewayOrderId || orderId,
        gatewayRef: d.utrNumber,
        paymentUrl: payment.paymentLinkUrl,
        actorType: "CLIENT",
        actorLabel: payment.client.email,
        meta: { utrNumber: d.utrNumber, notes: d.notes || null },
      });
      return NextResponse.json({
        success: true,
        message: "Bank Wire UTR submitted! Admin Compliance will verify and issue your GST invoice.",
      });
    }

    if (!isSandboxGateway) {
      return NextResponse.json(
        { error: "Sandbox payment actions are only allowed when the gateway is in SANDBOX mode." },
        { status: 403 }
      );
    }

    if (d.action === "sandbox_complete") {
      const amount =
        payment.remainingAmount || payment.subscription?.totalPayable || payment.amountPaid || 0;
      const res = await settlePaymentAsPaid({
        paymentId: payment.id,
        paidAmount: amount,
        gateway: payment.gatewayProvider || "CASHFREE",
        paymentMode: `${payment.gatewayProvider || "CASHFREE"} (Sandbox Test)`,
        txRef: `SBX_${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        actorType: "CLIENT",
        actorLabel: payment.client.email,
      });
      return NextResponse.json(res);
    }

    const res = await recordPaymentFailureOrReversal({
      paymentId: payment.id,
      gateway: payment.gatewayProvider || "CASHFREE",
      failureCode: d.failureCode || (d.forcePostSuccess ? "POST_SUCCESS_BANK_REVERSAL" : "SANDBOX_PAYMENT_DECLINED"),
      failureReason:
        d.failureReason ||
        (d.forcePostSuccess
          ? "Simulated settlement reversal / chargeback after initial payment success."
          : "Simulated gateway payment decline in Sandbox test mode."),
      actorType: "CLIENT",
      actorLabel: payment.client.email,
      forcePostSuccess: Boolean(d.forcePostSuccess || payment.paymentStatus === "PAID"),
    });
    return NextResponse.json(res);
  } catch (err) {
    console.error("POST /api/payments/[orderId] error:", err);
    return NextResponse.json({ error: "Payment action failed." }, { status: 500 });
  }
}
