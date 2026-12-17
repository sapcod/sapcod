import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { sendNotification } from "@/lib/integrations/notifications";
import { renderPremiumEmail } from "@/lib/email-templates";
import { recordAuditLog } from "@/lib/audit";

const EMAIL_PRESET_TEMPLATES = [
  {
    key: "EXECUTIVE_UPDATE",
    name: "Executive Research Bulletin",
    description: "Clean Coastal Oceanic Teal & Light Mint advisory update card with CTA button.",
    defaultSubject: "Weekly Market Desk & Research Insights — Your Company",
    html: `<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px;background:#f4fafb;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2ecef;">
    <tr>
      <td style="background:#f4fafb;padding:26px 28px;color:#0f172a;border-bottom:3px solid #0b5d6b;">
        <p style="margin:0;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#059669;font-weight:700;">YOUR COMPANY · RESEARCH ADVISORY DEMO</p>
        <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3;color:#0f172a;">Market Desk Research Bulletin</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:26px 28px;font-size:14px;line-height:1.6;color:#475569;">
        <p style="margin:0 0 12px;">Dear <strong>{{name}}</strong>,</p>
        <p style="margin:0 0 16px;">Our research desk has published updated support/resistance levels and disciplined risk guidelines for the upcoming trading sessions.</p>
        <div style="background:#e6f7fa;border:1px solid #45c4d6;border-radius:12px;padding:14px 16px;margin:16px 0;">
          <p style="margin:0;font-weight:700;color:#0b5d6b;">Key Highlights</p>
          <ul style="margin:8px 0 0;padding-left:18px;color:#084853;">
            <li>Strict stop-loss & position sizing framework active on every call</li>
            <li>Live entry, target, and rationale tracked inside your Client Portal</li>
          </ul>
        </div>
        <p style="margin:18px 0 0;">
          <a href="https://yourcompany.com/client" style="display:inline-block;background:#0b5d6b;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px;">Open Client Portal</a>
        </p>
      </td>
    </tr>
    <tr>
      <td style="background:#f4fafb;padding:16px 28px;font-size:11px;color:#64748b;border-top:1px solid #e2ecef;">
        Your Company · Research Desk (yourcompany.com) · Interactive Demo Notice.
      </td>
    </tr>
  </table>
</body>
</html>`,
  },
  {
    key: "PLAN_RENEWAL_OFFER",
    name: "Plan Renewal & Upgrade Invitation",
    description: "Structured pricing comparison card for active and expiring clients.",
    defaultSubject: "Priority Plan Renewal & Portfolio Desk Invitation",
    html: `<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px;background:#f4fafb;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2ecef;">
    <tr>
      <td style="background:#f4fafb;padding:24px 28px;color:#0f172a;border-bottom:4px solid #45c4d6;">
        <h1 style="margin:0;font-size:21px;color:#0f172a;">Keep Your Market Alerts Uninterrupted</h1>
        <p style="margin:6px 0 0;font-size:13px;color:#0b5d6b;font-weight:700;">Exclusive Renewal Notice for {{name}}</p>
      </td>
    </tr>
    <tr>
      <td style="padding:26px 28px;font-size:14px;line-height:1.6;color:#475569;">
        <p>Hello <strong>{{name}}</strong>,</p>
        <p>Renew or upgrade your advisory desk plan directly from your Client Portal to retain uninterrupted access to live market alerts, GST tax invoices, and direct support.</p>
        <table width="100%" cellpadding="8" style="border-collapse:collapse;margin:14px 0;font-size:13px;border:1px solid #e2ecef;">
          <tr style="background:#f4fafb;font-weight:700;"><td style="border-bottom:1px solid #e2ecef;">Feature</td><td style="border-bottom:1px solid #e2ecef;">Included Access</td></tr>
          <tr><td style="border-bottom:1px solid #e2ecef;">Live Research Desk</td><td style="border-bottom:1px solid #e2ecef;">Instant Portal + WhatsApp + Telegram</td></tr>
          <tr><td>Self-Service Controls</td><td>Client Pause Controls & Trade Journal</td></tr>
        </table>
        <a href="https://yourcompany.com/client" style="display:inline-block;background:#0b5d6b;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px;">Manage Subscription</a>
      </td>
    </tr>
  </table>
</body>
</html>`,
  },
  {
    key: "COMPLIANCE_NOTICE",
    name: "Official Compliance & KYC Notice",
    description: "Clean formal layout for KYC reminders and policy updates.",
    defaultSubject: "Important KYC & Advisory Account Notice — Your Company",
    html: renderPremiumEmail({
      badge: "OFFICIAL NOTICE",
      badgeTone: "amber",
      title: "Action Required: Review Your Advisory Profile",
      summary:
        "Hello {{name}}, kindly log in to your verified Client Portal to verify your PAN/KYC documentation and review your executed advisory agreement.",
      rows: [
        { label: "Recipient", value: "{{name}}" },
        { label: "Email", value: "{{email}}" },
        { label: "Portal Link", value: "https://yourcompany.com/client" },
      ],
      ctaLabel: "Open Client Portal",
      ctaUrl: "https://yourcompany.com/client",
    }),
  },
];

function sanitizeEmailHtml(html: string): string {
  // Accept rich HTML newsletters/templates safely while stripping active script payloads
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(['"])[\s\S]*?\1/gi, "")
    .replace(/javascript:/gi, "");
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const sendEmailSchema = z.object({
  targetType: z.enum([
    "SINGLE_CLIENT",
    "CLIENT_FILTER",
    "PLAN_SUBSCRIBERS",
    "STAFF",
    "CUSTOM_EMAILS",
  ]),
  targetFilter: z.string().optional(),
  packageId: z.string().optional(),
  clientIds: z.array(z.string()).optional(),
  staffIds: z.array(z.string()).optional(),
  customEmailsText: z.string().optional(),
  subject: z.string().trim().min(2, "Subject line is required").max(220),
  contentMode: z.enum(["HTML_TEMPLATE", "CUSTOM_HTML", "PLAIN_TEXT"]),
  templateKey: z.string().optional(),
  htmlContent: z.string().optional(),
  textContent: z.string().optional(),
});

export async function GET() {
  try {
    await requireAdmin();
    const [logs, clients, packages, staff] = await Promise.all([
      prisma.adminCustomEmailLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 60,
      }),
      prisma.client.findMany({
        where: { deletedAt: null },
        select: { id: true, registrationId: true, fullName: true, email: true, status: true, kycCompleted: true },
        orderBy: { createdAt: "desc" },
        take: 300,
      }),
      prisma.package.findMany({
        where: { isActive: true },
        select: { id: true, name: true, segment: true },
        orderBy: { name: "asc" },
      }),
      prisma.adminUser.findMany({
        where: { deletedAt: null, isActive: true },
        select: { id: true, fullName: true, email: true, role: true },
        orderBy: { fullName: "asc" },
      }),
    ]);

    return NextResponse.json({
      templates: EMAIL_PRESET_TEMPLATES,
      logs,
      clients,
      packages,
      staff,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load Email Studio." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin();
    const raw = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const parsed = sendEmailSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email payload." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const recipients: Array<{ clientId?: string | null; email: string; name: string }> = [];
    const seenEmails = new Set<string>();

    const addRecipient = (email: string | null | undefined, name: string, clientId?: string | null) => {
      const clean = (email || "").trim().toLowerCase();
      if (!clean || !clean.includes("@") || seenEmails.has(clean)) return;
      seenEmails.add(clean);
      recipients.push({ email: clean, name: name || "Valued Client", clientId: clientId ?? null });
    };

    if (d.targetType === "SINGLE_CLIENT" && d.clientIds?.length) {
      const rows = await prisma.client.findMany({
        where: { id: { in: d.clientIds }, deletedAt: null },
        select: { id: true, email: true, fullName: true },
      });
      for (const r of rows) addRecipient(r.email, r.fullName, r.id);
    } else if (d.targetType === "CLIENT_FILTER") {
      const filter = d.targetFilter || "ALL";
      const rows = await prisma.client.findMany({
        where: {
          deletedAt: null,
          ...(filter === "ACTIVE_ONLY" ? { status: "ACTIVE" } : {}),
          ...(filter === "KYC_COMPLETED" ? { kycCompleted: true } : {}),
          ...(filter === "ONBOARDING_PENDING" ? { kycCompleted: false } : {}),
        },
        select: { id: true, email: true, fullName: true },
        take: 400,
      });
      for (const r of rows) addRecipient(r.email, r.fullName, r.id);
    } else if (d.targetType === "PLAN_SUBSCRIBERS" && d.packageId) {
      const subs = await prisma.subscription.findMany({
        where: {
          isDraft: false,
          OR: [{ packageId: d.packageId }, { selectedPackageIdsJson: { contains: d.packageId } }],
          client: { deletedAt: null },
        },
        include: { client: { select: { id: true, email: true, fullName: true } } },
      });
      for (const s of subs) addRecipient(s.client.email, s.client.fullName, s.client.id);
    } else if (d.targetType === "STAFF") {
      const staff = await prisma.adminUser.findMany({
        where: {
          deletedAt: null,
          isActive: true,
          ...(d.staffIds?.length ? { id: { in: d.staffIds } } : {}),
        },
        select: { email: true, fullName: true },
      });
      for (const s of staff) addRecipient(s.email, s.fullName, null);
    } else if (d.targetType === "CUSTOM_EMAILS") {
      const parts = (d.customEmailsText || "")
        .split(/[\s,;]+/)
        .map((x) => x.trim())
        .filter(Boolean);
      for (const p of parts) addRecipient(p, "Recipient", null);
    }

    if (recipients.length === 0) {
      return NextResponse.json({ error: "No valid email recipients selected." }, { status: 400 });
    }

    const baseHtml =
      d.contentMode === "PLAIN_TEXT"
        ? undefined
        : sanitizeEmailHtml(d.htmlContent || "");
    const baseText =
      d.contentMode === "PLAIN_TEXT"
        ? (d.textContent || "").trim()
        : (d.textContent || "").trim() || htmlToPlainText(baseHtml || "");

    if (d.contentMode !== "PLAIN_TEXT" && (!baseHtml || baseHtml.length < 10)) {
      return NextResponse.json({ error: "HTML email content cannot be empty." }, { status: 400 });
    }
    if (d.contentMode === "PLAIN_TEXT" && baseText.length < 5) {
      return NextResponse.json({ error: "Plain text email body is too short." }, { status: 400 });
    }

    let sentCount = 0;
    let failedCount = 0;

    for (const rec of recipients) {
      const personalizedSubject = d.subject
        .replaceAll("{{name}}", rec.name)
        .replaceAll("{{email}}", rec.email);
      const personalizedHtml = baseHtml
        ? baseHtml.replaceAll("{{name}}", rec.name).replaceAll("{{email}}", rec.email)
        : undefined;
      const personalizedText = baseText
        .replaceAll("{{name}}", rec.name)
        .replaceAll("{{email}}", rec.email);

      const res = await sendNotification({
        clientId: rec.clientId,
        channel: "EMAIL",
        templateKey: d.templateKey || d.contentMode,
        recipient: rec.email,
        subject: personalizedSubject,
        bodyText: personalizedText,
        bodyHtml: personalizedHtml,
      });

      if (res.status === "FAILED") failedCount += 1;
      else sentCount += 1;
    }

    const log = await prisma.adminCustomEmailLog.create({
      data: {
        subject: d.subject,
        formatMode: d.contentMode,
        templateKey: d.templateKey || null,
        targetType: d.targetType,
        targetFilter:
          recipients.length === 1
            ? recipients[0].email
            : `${d.targetType} (${recipients.length} recipients)`,
        recipientCount: recipients.length,
        sentCount,
        failedCount,
        bodyPreview: baseText.slice(0, 500),
        sentByAdminId: admin.adminId,
      },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "ADMIN_CUSTOM_EMAIL_CAMPAIGN_SENT",
      entityType: "AdminCustomEmailLog",
      entityId: log.id,
      details: { subject: d.subject, contentMode: d.contentMode, recipientCount: recipients.length },
    });

    return NextResponse.json({
      success: true,
      log,
      recipientCount: recipients.length,
      sentCount,
      failedCount,
      message: `Dispatched to ${recipients.length} recipient(s) (${sentCount} queued/sent, ${failedCount} failed).`,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/email-studio error:", err);
    return NextResponse.json({ error: "Failed to dispatch custom emails." }, { status: 500 });
  }
}
