function escapeHtmlAttr(raw: string): string {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(raw: string): string {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export interface AffiliateEmbedInput {
  origin: string;
  affiliateCode: string;
  assetId: string;
  title: string;
  assetType?: string;
  imageUrl?: string | null;
  bannerWidth?: number | null;
  bannerHeight?: number | null;
  bannerText?: string | null;
  bannerCtaText?: string | null;
}

export interface AffiliateEmbedOutput {
  trackLink: string;
  impressionPixel: string;
  embedHtml: string;
}

/**
 * Generates clean, copy-paste-ready HTML embed code with a 1x1 impression tracking pixel
 * for Your Company affiliate banners and promotional campaign widgets.
 */
export function buildAffiliateEmbedHtml(input: AffiliateEmbedInput): AffiliateEmbedOutput {
  const baseOrigin = (input.origin || "https://yourcompany.com").replace(/\/+$/, "");
  const code = input.affiliateCode || "YOUR_PARTNER_CODE";
  const assetParam = input.assetId ? `?asset=${encodeURIComponent(input.assetId)}` : "";
  const trackLink = `${baseOrigin}/r/${encodeURIComponent(code)}${assetParam}`;
  const assetTrackQs = input.assetId ? `&asset=${encodeURIComponent(input.assetId)}` : "";
  const impressionPixel = `${baseOrigin}/api/affiliate/track?code=${encodeURIComponent(code)}${assetTrackQs}&type=IMPRESSION`;

  const w = Math.max(20, Number(input.bannerWidth) || 300);
  const h = Math.max(20, Number(input.bannerHeight) || 250);
  const safeTitle = escapeHtmlText(input.title || "Your Company Advisory");
  const safeAlt = escapeHtmlAttr(input.title || "Your Company Advisory");
  const safeCta = escapeHtmlText(input.bannerCtaText || "Join Your Company");
  const safeCopy = escapeHtmlText(input.bannerText || "");

  const resolvedImg = input.imageUrl
    ? input.imageUrl.startsWith("http")
      ? input.imageUrl
      : `${baseOrigin}${input.imageUrl.startsWith("/") ? "" : "/"}${input.imageUrl}`
    : null;

  if (resolvedImg) {
    const safeImgUrl = escapeHtmlAttr(resolvedImg);
    const safeHref = escapeHtmlAttr(trackLink);
    const safeImp = escapeHtmlAttr(impressionPixel);
    const embedHtml = [
      `<!-- Your Company Affiliate Banner: ${safeTitle} (${w}x${h}px) -->`,
      `<div style="display:inline-block;max-width:100%;font-family:system-ui,-apple-system,sans-serif;">`,
      `  <a href="${safeHref}" target="_blank" rel="noopener noreferrer sponsored" style="display:inline-block;text-decoration:none;">`,
      `    <img src="${safeImgUrl}" width="${w}" height="${h}" alt="${safeAlt}" style="display:block;max-width:100%;height:auto;border:0;border-radius:8px;" />`,
      `  </a>`,
      `  <img src="${safeImp}" width="1" height="1" alt="" style="display:none;width:1px;height:1px;border:0;" />`,
      `</div>`,
    ].join("\n");
    return { trackLink, impressionPixel, embedHtml };
  }

  const safeHref = escapeHtmlAttr(trackLink);
  const safeImp = escapeHtmlAttr(impressionPixel);
  const copyBlock = safeCopy
    ? `\n  <div style="margin-top:6px;font-size:12px;line-height:1.45;color:#475569;">${safeCopy}</div>`
    : "";

  const embedHtml = [
    `<!-- Your Company Affiliate Card: ${safeTitle} -->`,
    `<div style="max-width:${w}px;background:#ffffff;border:1px solid #e2ecef;border-top:4px solid #0b5d6b;color:#0f172a;padding:16px 18px;border-radius:12px;font-family:system-ui,-apple-system,sans-serif;box-sizing:border-box;">`,
    `  <div style="font-size:10px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#059669;">Your Company Demo Partner</div>`,
    `  <div style="margin-top:6px;font-size:15px;font-weight:800;line-height:1.3;color:#0f172a;">${safeTitle}</div>${copyBlock}`,
    `  <a href="${safeHref}" target="_blank" rel="noopener noreferrer sponsored" style="display:inline-block;margin-top:12px;background:#0b5d6b;color:#ffffff;padding:8px 14px;border-radius:8px;font-size:12px;font-weight:800;text-decoration:none;">${safeCta} &rarr;</a>`,
    `  <img src="${safeImp}" width="1" height="1" alt="" style="display:none;width:1px;height:1px;border:0;" />`,
    `</div>`,
  ].join("\n");

  return { trackLink, impressionPixel, embedHtml };
}
