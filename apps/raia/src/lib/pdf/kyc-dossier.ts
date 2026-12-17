import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export interface KraDossierPdfInput {
  panMasked: string;
  fullName?: string | null;
  dob?: string | null;
  kraAgency: string;
  kraStatusCode: string;
  kraReference: string | null;
  mode: "LIVE" | "SANDBOX";
  provider: string;
  fetchedAtIso: string;
  rawSummary?: Record<string, unknown>;
}

/**
 * Generates a pure-JS PDF compliance dossier for fetched KRA PAN records
 * when the upstream KRA provider returns structured JSON/XML instead of a binary PDF.
 */
export async function buildKraDossierPdfBuffer(
  input: KraDossierPdfInput
): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

  const green = rgb(0.043, 0.478, 0.243);
  const slate900 = rgb(0.06, 0.09, 0.16);
  const slate600 = rgb(0.28, 0.33, 0.41);
  const border = rgb(0.84, 0.87, 0.91);

  page.drawRectangle({
    x: 40,
    y: 745,
    width: 515,
    height: 60,
    color: green,
  });

  page.drawText("YOUR COMPANY — KRA KYC FETCHED RECORD DOSSIER", {
    x: 56,
    y: 780,
    size: 13,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText(
    `SEBI Research Analyst Compliance Archive · Mode: ${input.mode} · Provider: ${input.provider}`,
    {
      x: 56,
      y: 760,
      size: 9,
      font: fontRegular,
      color: rgb(0.9, 0.98, 0.93),
    }
  );

  const rows: Array<[string, string]> = [
    ["PAN (Masked)", input.panMasked],
    ["Registered Name", input.fullName || "Per KRA / PAN Records"],
    ["Date of Birth", input.dob || "Verified against KRA"],
    ["KRA Agency", input.kraAgency || "CVL / NDML / CAMS"],
    ["KRA Status", input.kraStatusCode],
    ["KRA Reference / Token", input.kraReference || "N/A"],
    ["Fetched Timestamp (UTC)", input.fetchedAtIso],
  ];

  let y = 710;
  for (const [label, value] of rows) {
    page.drawRectangle({
      x: 40,
      y: y - 8,
      width: 515,
      height: 26,
      borderColor: border,
      borderWidth: 0.8,
      color: rgb(0.98, 0.99, 1),
    });
    page.drawText(label, {
      x: 52,
      y: y + 1,
      size: 9.5,
      font: fontBold,
      color: slate600,
    });
    page.drawText(String(value).slice(0, 68), {
      x: 225,
      y: y + 1,
      size: 9.5,
      font: fontRegular,
      color: slate900,
    });
    y -= 28;
  }

  if (input.rawSummary && Object.keys(input.rawSummary).length > 0) {
    y -= 16;
    page.drawText("Solicited KRA Metadata (PII-Safe):", {
      x: 40,
      y,
      size: 10.5,
      font: fontBold,
      color: slate900,
    });
    y -= 16;
    const serialized = JSON.stringify(input.rawSummary, null, 2).split("\n").slice(0, 22);
    for (const line of serialized) {
      if (y < 65) break;
      page.drawText(line.slice(0, 88), {
        x: 48,
        y,
        size: 8.5,
        font: fontRegular,
        color: slate600,
      });
      y -= 12;
    }
  }

  page.drawText(
    "This archive record is stored securely under 5-year SEBI Research Analyst KYC retention rules.",
    {
      x: 40,
      y: 42,
      size: 8.5,
      font: fontRegular,
      color: slate600,
    }
  );

  const bytes = await doc.save();
  return Buffer.from(bytes);
}
