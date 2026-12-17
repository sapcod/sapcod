import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveIntegrationConfigs } from "@/lib/integrations/runtime-config";
import { verifyPineLabsWebhookSignature } from "@/lib/integrations/pinelabs-pg";
import {
  recordPaymentFailureOrReversal,
  settlePaymentAsPaid,
} from "@/lib/payment-links";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature =
      req.headers.get("x-verify") ||
      req.headers.get("x-webhook-signature") ||
      "";

    const cfg = await getEffectiveIntegrationConfigs();
    const secret = cfg.pinelabs_pg.webhookSecret || cfg.pinelabs_pg.secretKey;
    const isLive = cfg.pinelabs_pg.provider === "pinelabs";

    const signatureValid = isLive
      ? verifyPineLabsWebhookSignature({ rawBody, signature, secretKey: secret })
      : true;

    const payload = JSON.parse(rawBody || "{}") as {
      event_type?: string;
      status?: string;
      unique_merchant_txn_id?: string;
      plural_order_id?: string;
      pine_pg_transaction_id?: string | number;
      amount?: number;
      error_code?: string;
      error_message?: string;
    };

    const orderId = payload.unique_merchant_txn_id || payload.plural_order_id || "";
    const statusUpper = String(payload.status || payload.event_type || "").toUpperCase();
    const eventId = payload.pine_pg_transaction_id
      ? String(payload.pine_pg_transaction_id)
      : orderId || `pl_evt_${Date.now()}`;
    const idemKey = `pl_${eventId}_${statusUpper || "EVENT"}`;

    const existing = await prisma.webhookEvent.findUnique({
      where: { idempotencyKey: idemKey },
    });
    if (existing) {
      return NextResponse.json({ status: "DUPLICATE" });
    }

    const evt = await prisma.webhookEvent.create({
      data: {
        provider: "PINELABS",
        eventId,
        idempotencyKey: idemKey,
        signatureValid,
        payloadJson: rawBody,
        status: signatureValid ? "RECEIVED" : "REJECTED",
        errorMessage: signatureValid ? null : "Invalid PineLabs HMAC signature",
      },
    });

    if (!signatureValid) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    if (orderId) {
      const payment = await prisma.payment.findFirst({
        where: {
          OR: [{ gatewayOrderId: orderId }, { paymentLinkId: orderId }],
        },
        include: { subscription: true },
      });

      if (payment) {
        const isPaidEvent =
          statusUpper.includes("CHARGED") ||
          statusUpper.includes("CAPTURED") ||
          statusUpper.includes("SUCCESS") ||
          statusUpper === "PAID";
        const isFailureEvent =
          statusUpper.includes("FAIL") ||
          statusUpper.includes("DECLINE") ||
          statusUpper.includes("REVERS") ||
          statusUpper.includes("DISPUTE") ||
          statusUpper.includes("CHARGEBACK") ||
          statusUpper.includes("CANCEL");

        if (isFailureEvent) {
          await recordPaymentFailureOrReversal({
            paymentId: payment.id,
            gateway: "PINELABS",
            gatewayRef: payload.pine_pg_transaction_id
              ? String(payload.pine_pg_transaction_id)
              : null,
            failureCode: payload.error_code || statusUpper || "PINELABS_FAILED",
            failureReason:
              payload.error_message ||
              `PineLabs reported ${statusUpper || "payment failure"} for order ${orderId}.`,
            actorType: "WEBHOOK",
            actorLabel: "PineLabs Webhook",
            forcePostSuccess: payment.paymentStatus === "PAID",
            meta: { rawStatus: statusUpper },
          });
        } else if (isPaidEvent && payment.paymentStatus !== "PAID") {
          const settledAmt =
            payload.amount && payload.amount > 0
              ? Number((payload.amount > 100000 ? payload.amount / 100 : payload.amount).toFixed(2))
              : payment.remainingAmount || payment.subscription?.totalPayable || 0;
          await settlePaymentAsPaid({
            paymentId: payment.id,
            paidAmount: settledAmt,
            gateway: "PINELABS",
            paymentMode: "PineLabs Plural",
            txRef: payload.pine_pg_transaction_id
              ? String(payload.pine_pg_transaction_id)
              : orderId,
            actorType: "WEBHOOK",
            actorLabel: "PineLabs Webhook",
          });
        }
      }
    }

    await prisma.webhookEvent.update({
      where: { id: evt.id },
      data: { status: "PROCESSED", processedAt: new Date() },
    });

    return NextResponse.json({ status: "PROCESSED" });
  } catch (err) {
    console.error("POST /api/webhooks/pinelabs error:", err);
    return NextResponse.json({ error: "PineLabs webhook processing failed" }, { status: 500 });
  }
}
