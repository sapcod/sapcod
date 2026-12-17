import { NextRequest, NextResponse } from "next/server";
import {
  AFFILIATE_CLICK_COOKIE_NAME,
  AFFILIATE_COOKIE_NAME,
  getAffiliateProgramSettings,
  recordAffiliateTouch,
} from "@/lib/affiliate-service";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const sp = req.nextUrl.searchParams;
  const assetId = sp.get("asset") || null;

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const ua = req.headers.get("user-agent") || null;
  const ref = req.headers.get("referer") || null;

  const res = await recordAffiliateTouch({
    code,
    assetId,
    eventType: "CLICK",
    ipAddress: ip,
    userAgent: ua,
    referrerUrl: ref,
    landingPath: `/r/${code}`,
  });

  if (!res.ok) {
    // Strictly inactive until Admin approves the affiliate partner
    const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>Affiliate Link Inactive — Your Company</title></head>
<body style="font-family:system-ui,sans-serif;background:#f4fafb;color:#0f172a;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:16px;">
  <div style="max-width:460px;background:#fff;border:1px solid #e2ecef;border-top:4px solid #0b5d6b;border-radius:16px;padding:28px;box-shadow:0 10px 30px rgba(15,23,42,0.06);text-align:center;">
    <h1 style="font-size:20px;margin:0 0 10px;color:#0f172a;">Affiliate Link Inactive</h1>
    <p style="font-size:14px;color:#475569;line-height:1.5;margin:0 0 20px;">This referral link is currently pending Admin approval or has been paused. Referral tracking is active only for Admin-approved Your Company partners.</p>
    <a href="/" style="display:inline-block;background:#0b5d6b;color:#fff;text-decoration:none;font-weight:700;font-size:13px;padding:10px 20px;border-radius:10px;">Go to Your Company Home</a>
  </div>
</body>
</html>`;
    return new NextResponse(html, {
      status: 403,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  const settings = await getAffiliateProgramSettings();
  const maxAgeSeconds = settings.attributionWindowDays * 24 * 60 * 60;

  const dest =
    res.targetUrl.startsWith("http://") || res.targetUrl.startsWith("https://")
      ? new URL(res.targetUrl)
      : new URL(res.targetUrl || "/register", req.nextUrl.origin);
  dest.searchParams.set("ref", res.partner.affiliateCode);
  dest.searchParams.set("utm_source", "affiliate");
  dest.searchParams.set("utm_campaign", res.partner.affiliateCode);

  const response = NextResponse.redirect(dest);
  response.cookies.set(AFFILIATE_COOKIE_NAME, res.partner.affiliateCode, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
  });
  response.cookies.set(AFFILIATE_CLICK_COOKIE_NAME, res.clickEvent.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
  });

  return response;
}
