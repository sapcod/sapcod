import { NextResponse } from "next/server";
import { getEffectiveIntegrationConfigs } from "@/lib/integrations/runtime-config";

/**
 * GET /api/public/pixel-config
 * Returns ONLY public, non-secret Pixel/Tag identifiers (Google gtag/GA4 & Meta Pixel ID)
 * for client-side browser initialization on public landing pages.
 */
export async function GET() {
  try {
    const cfg = await getEffectiveIntegrationConfigs();
    const g = cfg.google_ads;
    const m = cfg.meta_ads;

    const googleTagId =
      g.provider !== "none" ? (g.gtagId || g.ga4MeasurementId || "").trim() : "";
    const googleConversionLabel =
      g.provider !== "none" ? (g.conversionLabel || "").trim() : "";
    const metaPixelId = m.provider !== "none" ? (m.pixelId || "").trim() : "";

    return NextResponse.json({
      googleTagId: googleTagId || null,
      googleConversionLabel: googleConversionLabel || null,
      metaPixelId: metaPixelId || null,
      hasActivePixels: Boolean(googleTagId || metaPixelId),
    });
  } catch {
    return NextResponse.json({
      googleTagId: null,
      googleConversionLabel: null,
      metaPixelId: null,
      hasActivePixels: false,
    });
  }
}
