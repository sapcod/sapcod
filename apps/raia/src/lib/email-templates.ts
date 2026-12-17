export type EmailBadgeTone = "emerald" | "amber" | "blue" | "slate" | "red";

export interface EmailSummaryRow {
  label: string;
  value: string | null | undefined;
  mono?: boolean;
}

export interface PremiumEmailOptions {
  badge?: string;
  badgeTone?: EmailBadgeTone;
  preheader?: string;
  title: string;
  greetingName?: string;
  summary: string;
  highlightLabel?: string;
  highlightValue?: string;
  rows?: EmailSummaryRow[];
  ctaLabel?: string;
  ctaUrl?: string;
  footnote?: string;
}

const BADGE_STYLES: Record<EmailBadgeTone, { bg: string; fg: string; border: string }> = {
  emerald: { bg: "#ecfdf5", fg: "#059669", border: "#a7f3d0" },
  amber: { bg: "#fff1f2", fg: "#e11d48", border: "#fecdd3" },
  blue: { bg: "#e6f7fa", fg: "#0b5d6b", border: "#45c4d6" },
  slate: { bg: "#f4fafb", fg: "#475569", border: "#e2ecef" },
  red: { bg: "#fff1f2", fg: "#e11d48", border: "#fecdd3" },
};

export function escapeHtml(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHref(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^(https?:|mailto:)/i.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  return null;
}

export function formatInrEmail(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₹${safe.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Renders a clean, executive, table-based HTML email compatible with Gmail, Apple Mail, and Outlook.
 * Uses inline CSS exclusively and escapes all dynamic values.
 */
export function renderPremiumEmail(opts: PremiumEmailOptions): string {
  const tone = BADGE_STYLES[opts.badgeTone ?? "emerald"];
  const visibleRows = (opts.rows ?? []).filter(
    (r) => r.value !== null && r.value !== undefined && String(r.value).trim() !== ""
  );
  const safeCtaUrl = opts.ctaUrl ? sanitizeHref(opts.ctaUrl) : null;
  const preheaderText = escapeHtml(opts.preheader || opts.summary);

  const badgeHtml = opts.badge
    ? `<div style="margin:0 0 12px 0;">
        <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;background:${tone.bg};color:${tone.fg};border:1px solid ${tone.border};">${escapeHtml(opts.badge)}</span>
      </div>`
    : "";

  const greetingHtml = opts.greetingName
    ? `<p style="margin:0 0 10px 0;font-size:14px;line-height:1.55;color:#334155;">Dear <strong style="color:#0f172a;">${escapeHtml(opts.greetingName)}</strong>,</p>`
    : "";

  const highlightHtml =
    opts.highlightValue && opts.highlightValue.trim() !== ""
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0 4px 0;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:8px;">
          <tr>
            <td style="padding:14px 16px;text-align:center;">
              ${opts.highlightLabel ? `<div style="font-size:11px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#64748b;margin-bottom:6px;">${escapeHtml(opts.highlightLabel)}</div>` : ""}
              <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:24px;font-weight:700;letter-spacing:4px;color:#0f172a;">${escapeHtml(opts.highlightValue)}</div>
            </td>
          </tr>
        </table>`
      : "";

  const rowsHtml =
    visibleRows.length > 0
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0 0 0;border:1px solid #e2e8f0;border-radius:8px;border-collapse:separate;overflow:hidden;background:#f8fafc;">
          ${visibleRows
            .map((row, idx) => {
              const borderTop = idx === 0 ? "" : "border-top:1px solid #e2e8f0;";
              const valueFont = row.mono
                ? "font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12.5px;"
                : "font-size:13px;";
              return `<tr>
                <td style="padding:10px 14px;${borderTop}font-size:12px;font-weight:600;color:#64748b;width:40%;vertical-align:top;">${escapeHtml(row.label)}</td>
                <td style="padding:10px 14px;${borderTop}${valueFont}font-weight:600;color:#0f172a;text-align:right;vertical-align:top;">${escapeHtml(row.value)}</td>
              </tr>`;
            })
            .join("")}
        </table>`
      : "";

  const ctaHtml =
    opts.ctaLabel && safeCtaUrl
      ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 4px 0;">
          <tr>
            <td align="center" bgcolor="#0B5D6B" style="border-radius:8px;">
              <a href="${safeCtaUrl}" target="_blank" style="display:inline-block;padding:12px 22px;font-size:13.5px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;letter-spacing:0.2px;">${escapeHtml(opts.ctaLabel)} &rarr;</a>
            </td>
          </tr>
        </table>`
      : "";

  const footnoteHtml = opts.footnote
    ? `<p style="margin:18px 0 0 0;font-size:12px;line-height:1.55;color:#64748b;">${escapeHtml(opts.footnote)}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${escapeHtml(opts.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;color:#0f172a;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheaderText}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4fafb;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background-color:#ffffff;border:1px solid #e2ecef;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:#f4fafb;padding:16px 24px;border-bottom:3px solid #0b5d6b;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-size:15px;font-weight:800;letter-spacing:0.6px;color:#0f172a;"><span style="color:#0f172a;">YOUR</span> <span style="color:#0b5d6b;">COMPANY</span></td>
                  <td align="right" style="font-size:11px;font-weight:700;letter-spacing:0.4px;color:#0b5d6b;">yourcompany.com &middot; DEMO</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 24px 24px 24px;">
              ${badgeHtml}
              <h1 style="margin:0 0 14px 0;font-size:19px;line-height:1.3;font-weight:700;color:#0f172a;">${escapeHtml(opts.title)}</h1>
              ${greetingHtml}
              <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">${escapeHtml(opts.summary)}</p>
              ${highlightHtml}
              ${rowsHtml}
              ${ctaHtml}
              ${footnoteHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#f4fafb;padding:16px 24px;border-top:1px solid #e2ecef;">
              <p style="margin:0 0 4px 0;font-size:11.5px;font-weight:600;color:#475569;">Your Company Research Desk &middot; yourcompany.com</p>
              <p style="margin:0;font-size:11px;line-height:1.5;color:#64748b;">Support: desk@yourcompany.com &middot; +91 9000000000 &middot; Automated demo platform communication.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Automatic branded HTML fallback when a caller dispatches an email with plain text only.
 */
export function buildFallbackEmailHtml(subject: string, bodyText: string): string {
  const lines = bodyText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const summary = lines.slice(0, 4).join(" ") || subject;
  return renderPremiumEmail({
    badge: "Notification",
    badgeTone: "slate",
    title: subject.replace(/\s*[–—-]\s*Your Company\s*$/i, "").trim() || "Account Update",
    summary,
  });
}
