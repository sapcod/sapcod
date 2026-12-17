import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { generateClientAgreementPdf } from "@/lib/pdf/agreement-engine";
import { recordAuditLog } from "@/lib/audit";
import { getEffectiveIntegrationConfigs } from "@/lib/integrations/runtime-config";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sig = req.headers.get("x-kyc-signature") || req.headers.get("x-webhook-signature");
  const cfg = await getEffectiveIntegrationConfigs();
  const secret = cfg.new_kyc.webhookSecret || "";

  let sigValid = false;
  if (secret && sig) {
    const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    const a = Buffer.from(sig.trim());
    const b = Buffer.from(expected);
    sigValid = a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  let payload: {
    event_id?: string;
    reference_id?: string;
    status?: string;
    failure_reason?: string;
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const eventId = payload.event_id || `${payload.reference_id}_${payload.status}`;
  const idemKey = `kyc:${eventId}`;

  const dup = await prisma.webhookEvent.findUnique({ where: { idempotencyKey: idemKey } });
  if (dup) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  const webhookRow = await prisma.webhookEvent.create({
    data: {
      provider: "NEW_KYC",
      eventId,
      idempotencyKey: idemKey,
      signatureValid: sigValid,
      payloadJson: rawBody,
      status: sigValid ? "RECEIVED" : "REJECTED",
      errorMessage: sigValid ? null : "Invalid KYC webhook signature",
    },
  });

  if (!sigValid) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  const kycRecord = await prisma.kycRecord.findFirst({
    where: { newKycReference: payload.reference_id },
    orderBy: { createdAt: "desc" },
  });

  if (!kycRecord) {
    return NextResponse.json({ error: "KYC record not found" }, { status: 404 });
  }

  const ok = ["COMPLETED", "APPROVED", "VERIFIED"].includes((payload.status || "").toUpperCase());
  await prisma.kycRecord.update({
    where: { id: kycRecord.id },
    data: {
      newKycStatus: ok ? "COMPLETED" : "FAILED",
      failureReason: ok ? null : payload.failure_reason || "KYC failed",
      completedAt: ok ? new Date() : null,
    },
  });

  if (ok) {
    await prisma.client.update({
      where: { id: kycRecord.clientId },
      data: { kycCompleted: true, kycCompletedAt: new Date(), status: "KYC_COMPLETED", blockedReason: null },
    });
    await generateClientAgreementPdf({ clientId: kycRecord.clientId, actorType: "SYSTEM" });
  } else {
    await prisma.client.update({
      where: { id: kycRecord.clientId },
      data: { status: "FAILED", blockedReason: payload.failure_reason || "KYC webhook failed" },
    });
  }

  await prisma.webhookEvent.update({
    where: { id: webhookRow.id },
    data: { status: "PROCESSED", processedAt: new Date() },
  });

  await recordAuditLog({
    actorType: "WEBHOOK",
    action: "KYC_WEBHOOK_PROCESSED",
    entityType: "KycRecord",
    entityId: kycRecord.id,
    clientId: kycRecord.clientId,
    details: { status: payload.status },
  });

  return NextResponse.json({ ok: true });
}
