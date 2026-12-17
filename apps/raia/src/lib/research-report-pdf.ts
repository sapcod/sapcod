import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { prisma } from "./db";
import { getSebiComplianceProfile, type SebiRaComplianceProfile } from "./crm-and-compliance";
import { recordAuditLog } from "./audit";

export const PUBLISHED_RESEARCH_CODES_KEY = "published_research_report_codes";

function pdfTextSafe(input: unknown): string {
  return String(input ?? "")
    .replace(/₹/g, "Rs. ")
    .replace(/→/g, "->")
    .replace(/[•·]/g, "-")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = pdfTextSafe(text).split(" ").filter(Boolean);
  if (words.length === 0) return ["—"];
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line ? `${line} ${w}` : w).length > maxChars) {
      if (line) lines.push(line);
      line = w;
    } else {
      line = line ? `${line} ${w}` : w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function getPublishedResearchReportCodes(): Promise<string[]> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: PUBLISHED_RESEARCH_CODES_KEY },
    select: { valueJson: true },
  });
  if (!row?.valueJson) return [];
  try {
    const parsed = JSON.parse(row.valueJson);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function setResearchReportWebsitePublished(
  reportCode: string,
  publish: boolean,
  adminActor: { adminId: string; email: string }
): Promise<string[]> {
  const existing = await getPublishedResearchReportCodes();
  const nextSet = new Set(existing);
  if (publish) nextSet.add(reportCode);
  else nextSet.delete(reportCode);
  const next = Array.from(nextSet);

  await prisma.systemSetting.upsert({
    where: { key: PUBLISHED_RESEARCH_CODES_KEY },
    create: {
      key: PUBLISHED_RESEARCH_CODES_KEY,
      valueJson: JSON.stringify(next),
      category: "COMPLIANCE",
      updatedByAdminId: adminActor.adminId,
    },
    update: {
      valueJson: JSON.stringify(next),
      updatedByAdminId: adminActor.adminId,
    },
  });

  await recordAuditLog({
    actorType: "ADMIN",
    actorId: adminActor.adminId,
    actorEmail: adminActor.email,
    action: publish ? "RESEARCH_REPORT_PUBLISHED_WEBSITE" : "RESEARCH_REPORT_UNPUBLISHED_WEBSITE",
    entityType: "ResearchArchiveRecord",
    entityId: reportCode,
  });

  return next;
}

export interface ResearchPdfRecordInput {
  reportCode: string;
  symbol: string;
  segment: string;
  action: string;
  title: string;
  rationaleSummary: string;
  signedByAnalyst: string;
  recommendationDate: Date;
  retentionUntil: Date;
  disclosuresAdded: boolean;
  channelArchiveRef?: string | null;
}

export async function generateResearchReportPdf(
  record: ResearchPdfRecordInput,
  profileOverride?: SebiRaComplianceProfile
): Promise<Buffer> {
  const profile = profileOverride || (await getSebiComplianceProfile());
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]); // A4 portrait
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const emerald = rgb(0.043, 0.478, 0.243);
  const dark = rgb(0.06, 0.09, 0.16);
  const muted = rgb(0.39, 0.45, 0.54);
  const border = rgb(0.84, 0.88, 0.92);
  const softBg = rgb(0.95, 0.98, 0.96);

  // Header Banner
  page.drawRectangle({ x: 0, y: 745, width: 595.28, height: 97, color: emerald });
  page.drawText("YOUR COMPANY", {
    x: 40,
    y: 806,
    size: 16,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText(
    pdfTextSafe(`SEBI Registered Research Analyst (${profile.raRegistrationNo}) - Official Research Report`),
    { x: 40, y: 786, size: 10, font, color: rgb(0.85, 0.97, 0.9) }
  );
  page.drawText(
    pdfTextSafe(`RAASB Enlistment: ${profile.raasbName} ${profile.raasbEnlistmentNo || ""} | Reg 25(3) 5-Year Archive`),
    { x: 40, y: 766, size: 9, font, color: rgb(0.85, 0.97, 0.9) }
  );

  // Metadata Box
  let y = 720;
  page.drawRectangle({
    x: 40,
    y: y - 58,
    width: 515,
    height: 68,
    color: softBg,
    borderColor: border,
    borderWidth: 1,
  });
  page.drawText(pdfTextSafe(`Report Code: ${record.reportCode}`), {
    x: 54,
    y: y - 12,
    size: 11,
    font: fontBold,
    color: emerald,
  });
  page.drawText(
    pdfTextSafe(`Published Date: ${record.recommendationDate.toISOString().slice(0, 10)}`),
    { x: 310, y: y - 12, size: 10, font: fontBold, color: dark }
  );
  page.drawText(
    pdfTextSafe(`Security / Symbol: ${record.symbol} (${record.segment})`),
    { x: 54, y: y - 32, size: 10.5, font: fontBold, color: dark }
  );
  page.drawText(pdfTextSafe(`Recommendation: ${record.action}`), {
    x: 310,
    y: y - 32,
    size: 10.5,
    font: fontBold,
    color: record.action === "SELL" ? rgb(0.75, 0.1, 0.2) : emerald,
  });
  page.drawText(
    pdfTextSafe(`Mandatory 5-Yr Retention Until: ${record.retentionUntil.toISOString().slice(0, 10)}`),
    { x: 54, y: y - 50, size: 9, font, color: muted }
  );
  if (record.channelArchiveRef) {
    page.drawText(pdfTextSafe(`Channel Ref: ${record.channelArchiveRef}`), {
      x: 310,
      y: y - 50,
      size: 9,
      font,
      color: muted,
    });
  }

  // Title
  y -= 86;
  page.drawText("1. Research Setup & Title", { x: 40, y, size: 11, font: fontBold, color: emerald });
  y -= 18;
  for (const ln of wrapLines(record.title, 82)) {
    page.drawText(ln, { x: 40, y, size: 12, font: fontBold, color: dark });
    y -= 16;
  }

  // Rationale & Thesis
  y -= 12;
  page.drawText("2. Investment Rationale, Technical/Fundamental Basis & Risk Factors", {
    x: 40,
    y,
    size: 11,
    font: fontBold,
    color: emerald,
  });
  y -= 18;
  for (const ln of wrapLines(record.rationaleSummary, 90)) {
    if (y < 230) break;
    page.drawText(ln, { x: 40, y, size: 10, font, color: dark });
    y -= 14;
  }

  // SEBI Mandatory Disclosures
  y = Math.min(y - 16, 460);
  page.drawLine({ start: { x: 40, y: y + 8 }, end: { x: 555, y: y + 8 }, thickness: 0.8, color: border });
  page.drawText("3. Mandatory SEBI (Research Analysts) Regulations, 2014 Disclosures", {
    x: 40,
    y: y - 8,
    size: 10.5,
    font: fontBold,
    color: emerald,
  });
  y -= 26;
  const disclosures = [
    `Analyst & Firm Conflict Check: ${record.disclosuresAdded ? "Verified & Attached" : "Pending"}. No financial interest or actual/beneficial ownership >= 1% in subject security unless explicitly noted.`,
    `AI / Automated Screening Disclosure: ${
      profile.aiToolsUsedInResearch ? profile.aiDisclosureSummary : "Research prepared directly by SEBI Registered Research Analyst without autonomous AI execution."
    }`,
    `Research vs Distribution Segregation: ${
      profile.distributionSegregationConfirmed
        ? "Client-level segregation maintained strictly in accordance with SEBI RA Guidelines."
        : "Under Compliance Review."
    }`,
    `Risk Warning: ${profile.researchReportDisclaimer}`,
    "Investor Charter & Grievance Redressal: SEBI SCORES (scores.sebi.gov.in) | SMART ODR (smartodr.in).",
  ];

  for (const block of disclosures) {
    for (const ln of wrapLines(block, 94)) {
      if (y < 115) break;
      page.drawText(ln, { x: 40, y, size: 8.5, font, color: muted });
      y -= 12;
    }
    y -= 4;
  }

  // Digital Signature Footer
  page.drawRectangle({
    x: 40,
    y: 44,
    width: 515,
    height: 52,
    color: softBg,
    borderColor: border,
    borderWidth: 1,
  });
  page.drawText(pdfTextSafe(`Signed by Research Analyst: ${record.signedByAnalyst}`), {
    x: 54,
    y: 78,
    size: 10,
    font: fontBold,
    color: dark,
  });
  page.drawText(
    pdfTextSafe(`Registered Entity: ${profile.raRegisteredName} | SEBI RA: ${profile.raRegistrationNo}`),
    { x: 54, y: 62, size: 8.5, font, color: muted }
  );
  page.drawText(
    pdfTextSafe(`Shareable Report Verification Code: ${record.reportCode} | Generated via Your Company Compliance`),
    { x: 54, y: 50, size: 8, font, color: emerald }
  );

  const bytes = await pdf.save();
  return Buffer.from(bytes);
}
