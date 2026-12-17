import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { assertSameOrigin } from "@/lib/auth";
import { signFileToken } from "@/lib/crypto";
import { processDigioWebhookPayload } from "@/lib/integrations/digio-webhook";
import { getEffectiveIntegrationConfigs } from "@/lib/integrations/runtime-config";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ docId: string }> }
) {
  const { docId } = await context.params;
  const signingReq = await prisma.agreementSigningRequest.findUnique({
    where: { digioDocumentId: docId },
    include: {
      agreement: {
        include: {
          client: {
            select: { fullName: true, email: true, registrationId: true },
          },
          versions: { orderBy: { versionNumber: "desc" }, take: 1 },
        },
      },
    },
  });

  if (!signingReq || signingReq.mode !== "SANDBOX") {
    return NextResponse.json(
      { error: "Sandbox signing document not found." },
      { status: 404 }
    );
  }

  const version = signingReq.agreement.versions[0];
  let previewUrl: string | null = null;
  if (version?.unsignedStorageKey) {
    const token = signFileToken({
      storageKey: version.unsignedStorageKey,
      fileName: `${signingReq.agreement.agreementCode}_Preview.pdf`,
      mimeType: "application/pdf",
      ttlSeconds: 600,
    });
    previewUrl = `/api/files/download?token=${encodeURIComponent(token)}&inline=1`;
  }

  return NextResponse.json({
    testMode: true,
    digioDocumentId: docId,
    status: signingReq.status,
    agreementCode: signingReq.agreement.agreementCode,
    signerName: signingReq.signerName,
    signerEmail: signingReq.signerEmail,
    registrationId: signingReq.agreement.client.registrationId,
    previewUrl,
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ docId: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const { docId } = await context.params;
  const cfg = await getEffectiveIntegrationConfigs();
  if (cfg.digio_esign.provider !== "sandbox") {
    return NextResponse.json(
      { error: "Sandbox eSign is disabled when Digio provider is not in sandbox mode." },
      { status: 403 }
    );
  }

  const body = (await req.json()) as {
    outcome?: "SIGNED" | "FAILED";
    failureReason?: string;
    otpCode?: string;
  };
  const outcome = body.outcome === "FAILED" ? "FAILED" : "SIGNED";

  if (outcome === "SIGNED" && body.otpCode !== undefined && !/^\d{6}$/.test(body.otpCode.trim())) {
    return NextResponse.json(
      { error: "Please enter a valid 6-digit simulated Aadhaar OTP (e.g. 123456)." },
      { status: 400 }
    );
  }

  const rawWebhookBody = JSON.stringify({
    event: outcome === "SIGNED" ? "doc.signed" : "doc.failed",
    event_id: `sbx_evt_${docId}_${outcome}_${Date.now()}`,
    document_id: docId,
    status: outcome,
    signature_type: "aadhaar",
    failure_reason: body.failureReason,
    mode: "SANDBOX",
  });

  const secret = cfg.digio_esign.webhookSecret || "sandbox-digio-webhook-secret";
  const sig = crypto.createHmac("sha256", secret).update(rawWebhookBody).digest("hex");

  const result = await processDigioWebhookPayload({
    rawBody: rawWebhookBody,
    signatureHeader: sig,
  });

  return NextResponse.json(result.body, { status: result.status });
}
