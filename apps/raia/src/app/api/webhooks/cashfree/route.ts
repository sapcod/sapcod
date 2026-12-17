import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveIntegrationConfigs } from "@/lib/integrations/runtime-config";
import { verifyCashfreeWebhookSignature } from "@/lib/integrations/cashfree-pg";
import { finalizeCashfreeOrderPayment } from "@/lib/checkout-helpers";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-webhook-signature") || "";
    const timestamp = req.headers.get("x-webhook-timestamp") || "";

    const cfg = await getEffectiveIntegrationConfigs();
    const secret = cfg.cashfree_pg.webhookSecret || cfg.cashfree_pg.secretKey;
    const isLive = cfg.cashfree_pg.provider !== "sandbox" && cfg.cashfree_pg.provider !== "none";

    const signatureValid = isLive
      ? verifyCashfreeWebhookSignature({ rawBody, timestamp, signature, secretKey: secret })
      : true;

    const payload = JSON.parse(rawBody || "{}") as {
      type?: string;
      data?: {
        link_id?: string;
        order?: { order_id?: string };
        payment?: {
          cf_payment_id?: string | number;
          payment_status?: string;
          payment_message?: string;
        };
        error_details?: {
          error_code?: string;
          error_description?: string;
          error_reason?: string;
        };
      };
    };

    const orderId = payload.data?.order?.order_id || payload.data?.link_id || "";
    const eventId = payload.data?.payment?.cf_payment_id
      ? String(payload.data.payment.cf_payment_id)
      : orderId || `cf_evt_${Date.now()}`;
    const idemKey = `cf_${eventId}_${payload.type || "event"}`;

    const existing = await prisma.webhookEvent.findUnique({ where: { idempotencyKey: idemKey } });
    if (existing) {
      return NextResponse.json({ status: "DUPLICATE" });
    }

    const evt = await prisma.webhookEvent.create({
      data: {
        provider: "CASHFREE",
        eventId,
        idempotencyKey: idemKey,
        signatureValid,
        payloadJson: rawBody,
        status: signatureValid ? "RECEIVED" : "REJECTED",
        errorMessage: signatureValid ? null : "Invalid Cashfree HMAC signature",
      },
    });

    if (!signatureValid) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    if (orderId) {
      const appUrl = process.env.APP_URL || req.nextUrl.origin;
      const failureCode = payload.data?.error_details?.error_code || null;
      const failureReason =
        payload.data?.error_details?.error_description ||
        payload.data?.error_details?.error_reason ||
        payload.data?.payment?.payment_message ||
        null;
      await finalizeCashfreeOrderPayment({
        orderId,
        appUrl,
        actorType: "WEBHOOK",
        webhookEventType: payload.type,
        failureCode,
        failureReason,
      });
    }

    await prisma.webhookEvent.update({
      where: { id: evt.id },
      data: { status: "PROCESSED", processedAt: new Date() },
    });

    return NextResponse.json({ status: "PROCESSED" });
  } catch (err) {
    console.error("POST /api/webhooks/cashfree error:", err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
