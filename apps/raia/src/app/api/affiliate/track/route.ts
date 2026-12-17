import { NextRequest, NextResponse } from "next/server";
import { recordAffiliateTouch, resolveApprovedAffiliate } from "@/lib/affiliate-service";

// 1x1 transparent GIF for banner impression pixels
const TRANSPARENT_GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
);

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const code = (sp.get("code") || "").trim();
  const assetId = sp.get("asset") || null;
  const eventType =
    (sp.get("type") || "IMPRESSION").toUpperCase() === "CLICK" ? "CLICK" : "IMPRESSION";

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ua = req.headers.get("user-agent") || null;
  const ref = req.headers.get("referer") || null;

  if (code) {
    const partner = await resolveApprovedAffiliate(code);
    if (partner) {
      await recordAffiliateTouch({
        code,
        assetId,
        eventType,
        ipAddress: ip,
        userAgent: ua,
        referrerUrl: ref,
        landingPath: sp.get("path") || null,
      }).catch(() => null);
    }
  }

  return new NextResponse(TRANSPARENT_GIF, {
    status: 200,
    headers: {
      "Content-Type": "image/gif",
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      code?: string;
      assetId?: string;
      eventType?: string;
      landingPath?: string;
    };
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const res = await recordAffiliateTouch({
      code: body.code || "",
      assetId: body.assetId || null,
      eventType: body.eventType === "IMPRESSION" ? "IMPRESSION" : "CLICK",
      ipAddress: ip,
      userAgent: req.headers.get("user-agent"),
      referrerUrl: req.headers.get("referer"),
      landingPath: body.landingPath || null,
    });
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 403 });
    }
    return NextResponse.json({
      success: true,
      clickId: res.clickEvent.id,
      affiliateCode: res.partner.affiliateCode,
    });
  } catch {
    return NextResponse.json({ error: "Failed to track affiliate touchpoint." }, { status: 500 });
  }
}
