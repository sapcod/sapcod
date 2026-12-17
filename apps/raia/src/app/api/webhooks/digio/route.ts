import { NextRequest, NextResponse } from "next/server";
import { processDigioWebhookPayload } from "@/lib/integrations/digio-webhook";
import { extractClientIp } from "@/lib/pii-mask";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sig =
    req.headers.get("x-digio-checksum") ||
    req.headers.get("x-digio-signature") ||
    req.headers.get("x-webhook-signature");

  const result = await processDigioWebhookPayload({
    rawBody,
    signatureHeader: sig,
    clientIp: extractClientIp(req),
  });

  return NextResponse.json(result.body, { status: result.status });
}
