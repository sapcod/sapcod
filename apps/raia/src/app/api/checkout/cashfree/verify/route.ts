import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { finalizeCashfreeOrderPayment } from "@/lib/checkout-helpers";

const verifySchema = z.object({
  orderId: z
    .string()
    .trim()
    .min(6, "Valid orderId is required")
    .max(120)
    .regex(/^[A-Za-z0-9_-]+$/, "Invalid Cashfree orderId format"),
});

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = checkRateLimit(`cf_verify:${ip}`, 30, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many verification requests. Retry in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const parsed = verifySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid orderId" },
        { status: 400 }
      );
    }
    const { orderId } = parsed.data;

    const appUrl = process.env.APP_URL || req.nextUrl.origin;
    const result = await finalizeCashfreeOrderPayment({
      orderId,
      appUrl,
      actorType: "CLIENT",
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, orderStatus: result.orderStatus },
        { status: result.status || 400 },
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/checkout/cashfree/verify error:", err);
    return NextResponse.json(
      { error: "Unable to verify Cashfree payment." },
      { status: 500 },
    );
  }
}
