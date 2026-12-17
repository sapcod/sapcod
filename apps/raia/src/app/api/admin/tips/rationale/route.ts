import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdminRoleIn } from "@/lib/auth";
import { savePrivateFile, readPrivateFile } from "@/lib/storage";
import { signFileToken } from "@/lib/crypto";
import { recordAuditLog } from "@/lib/audit";
import { sendNotification } from "@/lib/integrations/notifications";
import { renderPremiumEmail } from "@/lib/email-templates";
import { resolvePublicAppUrl } from "@/lib/app-url";

const TEMPLATE_SETTING_KEY = "rationale_pdf_template";

const sendRationaleSchema = z.object({
  tipId: z.string().optional().nullable(),
  tipCode: z.string().trim().max(64).optional(),
  title: z.string().trim().max(180).optional(),
  comment: z.string().trim().min(2, "Please add your rationale comment."),
  clientIds: z.array(z.string()).optional(),
});

function sanitizePdfText(val: string): string {
  return String(val || "")
    .replace(/[^\x20-\x7E\n\r\t]/g, " ")
    .replace(/\r\n/g, "\n");
}

function wrapLines(text: string, maxChars = 84): string[] {
  const out: string[] = [];
  for (const para of sanitizePdfText(text).split("\n")) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      out.push("");
      continue;
    }
    let line = "";
    for (const w of words) {
      if ((line + " " + w).trim().length > maxChars) {
        if (line) out.push(line);
        line = w;
      } else {
        line = line ? `${line} ${w}` : w;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

async function getStoredTemplateMeta(): Promise<{
  storageKey: string;
  fileName: string;
  uploadedAt: string;
} | null> {
  const row = await prisma.systemSetting.findUnique({ where: { key: TEMPLATE_SETTING_KEY } });
  if (!row?.valueJson) return null;
  try {
    const parsed = JSON.parse(row.valueJson) as {
      storageKey?: string;
      fileName?: string;
      uploadedAt?: string;
    };
    if (parsed.storageKey) {
      return {
        storageKey: parsed.storageKey,
        fileName: parsed.fileName || "Rationale_Template.pdf",
        uploadedAt: parsed.uploadedAt || new Date().toISOString(),
      };
    }
  } catch {
    return null;
  }
  return null;
}

export async function GET() {
  try {
    await requireAdminRoleIn(["SUPER_ADMIN", "ADMIN", "STAFF"]);
    const [template, attachments] = await Promise.all([
      getStoredTemplateMeta(),
      prisma.tradeRationaleAttachment.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: { createdByAdmin: { select: { fullName: true } } },
      }),
    ]);

    const formatted = attachments.map((a) => ({
      ...a,
      downloadUrl: a.editedStorageKey
        ? `/api/files/download?token=${encodeURIComponent(
            signFileToken({
              storageKey: a.editedStorageKey,
              fileName: `Rationale_${a.tipCode}.pdf`,
              mimeType: "application/pdf",
              ttlSeconds: 1800,
            })
          )}`
        : null,
    }));

    return NextResponse.json({ template, attachments: formatted });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/tips/rationale error:", err);
    return NextResponse.json({ error: "Failed to load rationale archives" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const session = await requireAdminRoleIn(["SUPER_ADMIN", "ADMIN", "STAFF"]);
    const contentType = req.headers.get("content-type") || "";

    // Branch 1: Upload / Replace Master Rationale PDF Template
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "PDF file is required." }, { status: 400 });
      }
      const bytes = Buffer.from(await file.arrayBuffer());
      if (bytes.length === 0 || bytes.length > 10 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Uploaded Rationale PDF must be between 1 byte and 10 MB." },
          { status: 400 }
        );
      }
      if (!bytes.subarray(0, 5).toString("latin1").startsWith("%PDF-")) {
        return NextResponse.json({ error: "Only valid PDF (.pdf) templates are allowed." }, { status: 400 });
      }

      const saved = savePrivateFile("templates", file.name || "Rationale_Template.pdf", bytes);
      const meta = {
        storageKey: saved.storageKey,
        fileName: file.name || "Rationale_Template.pdf",
        uploadedAt: new Date().toISOString(),
        sha256: saved.sha256,
      };
      await prisma.systemSetting.upsert({
        where: { key: TEMPLATE_SETTING_KEY },
        update: { valueJson: JSON.stringify(meta) },
        create: { key: TEMPLATE_SETTING_KEY, valueJson: JSON.stringify(meta) },
      });
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: session.adminId,
        actorEmail: session.email,
        action: "RATIONALE_TEMPLATE_UPLOADED",
        entityType: "SystemSetting",
        entityId: TEMPLATE_SETTING_KEY,
        details: meta,
      });
      return NextResponse.json({ success: true, template: meta });
    }

    // Branch 2: Stamp Comment & Trade Metadata onto Rationale PDF + Dispatch Email
    const parsed = sendRationaleSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid rationale payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const tip = d.tipId
      ? await prisma.marketTip.findUnique({ where: { id: d.tipId } })
      : null;

    const tipCode = tip?.tipCode || d.tipCode || `RAT-${Date.now().toString().slice(-6)}`;
    const symbol = tip?.symbol || "RESEARCH ADVISORY";
    const tradeAction = tip?.action || "BUY";
    const marketCat = tip?.marketCategory || "Equity / Derivatives";
    const title =
      d.title ||
      `Research Rationale Report — ${tradeAction} ${symbol} (${tipCode})`;

    const templateMeta = await getStoredTemplateMeta();
    let pdfDoc: PDFDocument;
    let usingTemplate = false;
    if (templateMeta) {
      try {
        const tplBuf = readPrivateFile(templateMeta.storageKey);
        pdfDoc = await PDFDocument.load(tplBuf);
        usingTemplate = true;
      } catch {
        pdfDoc = await PDFDocument.create();
      }
    } else {
      pdfDoc = await PDFDocument.create();
    }

    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const targetPage =
      usingTemplate && pdfDoc.getPageCount() > 0
        ? pdfDoc.addPage([595.28, 841.89])
        : pdfDoc.getPageCount() > 0
          ? pdfDoc.getPage(0)
          : pdfDoc.addPage([595.28, 841.89]);

    const { height } = targetPage.getSize();
    const margin = 42;
    let y = height - 48;

    targetPage.drawRectangle({
      x: margin,
      y: y - 10,
      width: 511,
      height: 44,
      color: rgb(0.043, 0.478, 0.243),
    });
    targetPage.drawText("YOUR COMPANY - SEBI REGISTERED RESEARCH ANALYST", {
      x: margin + 12,
      y: y + 14,
      size: 11.5,
      font: bold,
      color: rgb(1, 1, 1),
    });
    targetPage.drawText(
      `Reg No: DEMO-RA-2026001 | Official Trade Research Rationale | Code: ${sanitizePdfText(tipCode)}`,
      {
        x: margin + 12,
        y: y - 2,
        size: 8.5,
        font,
        color: rgb(0.86, 0.96, 0.89),
      }
    );

    y -= 34;
    targetPage.drawText(sanitizePdfText(title), {
      x: margin,
      y,
      size: 11,
      font: bold,
      color: rgb(0.07, 0.1, 0.14),
    });
    y -= 16;

    if (tip) {
      targetPage.drawText(
        sanitizePdfText(
          `Script: ${tip.action} ${tip.symbol} (${tip.exchange}) | Segment: ${tip.marketCategory} | Horizon: ${tip.tradeType}`
        ),
        { x: margin, y, size: 9.5, font, color: rgb(0.18, 0.22, 0.28) }
      );
      y -= 14;
      targetPage.drawText(
        sanitizePdfText(
          `Entry: Rs.${tip.entryPrice} | Stop Loss: Rs.${tip.stopLoss} | Target 1: Rs.${tip.target1}${
            tip.target2 ? ` | Target 2: Rs.${tip.target2}` : ""
          } | Qty/Lot: ${tip.quantityOrLot}`
        ),
        { x: margin, y, size: 9.5, font: bold, color: rgb(0.04, 0.45, 0.22) }
      );
      y -= 20;
    }

    targetPage.drawRectangle({
      x: margin,
      y: y - 210,
      width: 511,
      height: 215,
      borderColor: rgb(0.8, 0.86, 0.82),
      borderWidth: 1,
      color: rgb(0.97, 0.99, 0.98),
    });
    targetPage.drawText("RESEARCH ANALYST RATIONALE & COMMENTARY:", {
      x: margin + 12,
      y: y - 16,
      size: 9.5,
      font: bold,
      color: rgb(0.043, 0.478, 0.243),
    });

    const commentLines = wrapLines(d.comment, 82).slice(0, 12);
    let cy = y - 34;
    for (const line of commentLines) {
      targetPage.drawText(line, {
        x: margin + 12,
        y: cy,
        size: 9.5,
        font,
        color: rgb(0.12, 0.16, 0.22),
      });
      cy -= 14;
    }

    y -= 236;
    targetPage.drawText(
      `Published: ${new Date().toISOString().slice(0, 19)}Z | Prepared by: ${sanitizePdfText(session.email)}`,
      { x: margin, y, size: 8.5, font, color: rgb(0.35, 0.4, 0.48) }
    );
    y -= 14;
    targetPage.drawText(
      "SEBI Disclosure: Investment in securities market is subject to market risks. Read all disclosures before investing.",
      { x: margin, y, size: 7.5, font, color: rgb(0.45, 0.48, 0.54) }
    );

    const outBytes = Buffer.from(await pdfDoc.save());
    const savedPdf = savePrivateFile("generated", `Rationale_${tipCode}.pdf`, outBytes);

    // Save 5-Year SEBI Research Archive Record
    const retentionUntil = new Date();
    retentionUntil.setFullYear(retentionUntil.getFullYear() + 5);
    const reportCode = `RAT-${tipCode}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    await prisma.researchArchiveRecord.create({
      data: {
        reportCode,
        tipId: tip?.id || null,
        symbol,
        segment: marketCat,
        action: tradeAction,
        title,
        rationaleSummary: d.comment,
        disclosuresAdded: true,
        signedByAnalyst: session.email,
        recommendationDate: tip?.dispatchedAt || new Date(),
        retentionUntil,
        storageKey: savedPdf.storageKey,
      },
    });

    if (tip) {
      await prisma.marketTip.update({
        where: { id: tip.id },
        data: { rationale: d.comment },
      });
    }

    const attachment = await prisma.tradeRationaleAttachment.create({
      data: {
        tipId: tip?.id || null,
        tipCode,
        title,
        comment: d.comment,
        templateStorageKey: templateMeta?.storageKey || null,
        editedStorageKey: savedPdf.storageKey,
        editedSha256: savedPdf.sha256,
        createdByAdminId: session.adminId,
      },
    });

    const appUrl = resolvePublicAppUrl(req);
    const fileToken = signFileToken({
      storageKey: savedPdf.storageKey,
      fileName: `Rationale_${tipCode}.pdf`,
      mimeType: "application/pdf",
      ttlSeconds: 7 * 24 * 3600,
    });
    const downloadUrl = `${appUrl}/api/files/download?token=${encodeURIComponent(fileToken)}`;

    // Dispatch to targeted or all active clients with valid email
    const recipients = await prisma.client.findMany({
      where: {
        deletedAt: null,
        status: "ACTIVE",
        ...(d.clientIds && d.clientIds.length > 0 ? { id: { in: d.clientIds } } : {}),
      },
      select: { id: true, fullName: true, email: true, mobile: true },
    });

    let sentCount = 0;
    for (const c of recipients) {
      if (!c.email || !c.email.includes("@")) continue;
      const html = renderPremiumEmail({
        badge: tipCode,
        badgeTone: "emerald",
        title: `Trade Research Rationale — ${tradeAction} ${symbol}`,
        greetingName: c.fullName,
        summary: `Please find the official research rationale commentary for ${tradeAction} ${symbol} from Your Company (SEBI RA DEMO-RA-2026001).`,
        rows: [
          { label: "Tip Code", value: tipCode, mono: true },
          { label: "Script / Segment", value: `${symbol} (${marketCat})` },
          ...(tip
            ? [
                {
                  label: "Signal Levels",
                  value: `Entry ₹${tip.entryPrice} | SL ₹${tip.stopLoss} | Target ₹${tip.target1}`,
                },
              ]
            : []),
          { label: "Analyst Rationale", value: d.comment },
        ],
        ctaLabel: "Download Official Rationale PDF",
        ctaUrl: downloadUrl,
        footnote:
          "SEBI RA Research Archive Notice: Retained for 5 years under SEBI RA Regulations, 2014.",
      });
      const res = await sendNotification({
        clientId: c.id,
        channel: "EMAIL",
        templateKey: "TRADE_RATIONALE_REPORT",
        recipient: c.email,
        subject: `Your Company Rationale: ${tradeAction} ${symbol} (${tipCode})`,
        bodyText: `${title}\n\nAnalyst Rationale:\n${d.comment}\n\nDownload Rationale PDF: ${downloadUrl}`,
        bodyHtml: html,
      });
      if (res.status === "SENT" || res.status === "TEST_MODE") {
        sentCount += 1;
      }
    }

    await prisma.tradeRationaleAttachment.update({
      where: { id: attachment.id },
      data: { sentCount, sentAt: new Date() },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: session.adminId,
      actorEmail: session.email,
      action: "TRADE_RATIONALE_DISPATCHED",
      entityType: "TradeRationaleAttachment",
      entityId: attachment.id,
      details: { tipCode, symbol, sentCount, reportCode },
    });

    return NextResponse.json({
      success: true,
      attachment: {
        ...attachment,
        sentCount,
        downloadUrl: `/api/files/download?token=${encodeURIComponent(
          signFileToken({
            storageKey: savedPdf.storageKey,
            fileName: `Rationale_${tipCode}.pdf`,
            mimeType: "application/pdf",
            ttlSeconds: 1800,
          })
        )}`,
      },
      sentCount,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/tips/rationale error:", err);
    return NextResponse.json({ error: "Failed to process trade rationale" }, { status: 500 });
  }
}
