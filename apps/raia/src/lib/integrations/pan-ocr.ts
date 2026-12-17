import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getEffectiveIntegrationConfigs } from "./runtime-config";

const execFileAsync = promisify(execFile);

export interface PanOcrResult {
  status: "SUCCEEDED" | "PARTIAL" | "FAILED";
  provider: string;
  confidence: number;
  extractedPan: string | null;
  extractedName: string | null;
  extractedDob: string | null; // YYYY-MM-DD
  rawTextSnippet: string;
  warnings: string[];
}

const PAN_FIND_REGEX = /\b([A-Z]{5}[0-9]{4}[A-Z])\b/;
const DOB_FIND_REGEX = /\b(\d{2})[\/\-](\d{2})[\/\-](\d{4})\b/;

const IGNORE_HEADER_KEYWORDS = [
  "INCOME TAX",
  "GOVT",
  "GOVERNMENT",
  "INDIA",
  "PERMANENT ACCOUNT",
  "ACCOUNT NUMBER",
  "SIGNATURE",
  "DATE OF BIRTH",
  "FATHER",
  "DEPARTMENT",
];

const IGNORE_SINGLE_TOKENS = new Set([
  "INCOME",
  "TAX",
  "DEPARTMENT",
  "GOVT",
  "GOVERNMENT",
  "OF",
  "INDIA",
  "PERMANENT",
  "ACCOUNT",
  "NUMBER",
  "CARD",
  "SIGNATURE",
  "DATE",
  "BIRTH",
  "FATHER",
  "FATHERS",
  "NAME",
  "PAN",
]);

/**
 * Extracts a clean ALL-CAPS name prefix from a PAN OCR line, stripping trailing QR/Hindi noise.
 * Example: "SOHRAAB DANISH 4 3 Sr a oye" -> "SOHRAAB DANISH"
 */
function extractUpperNameFromLine(rawLine: string): string | null {
  const trimmed = rawLine.replace(/^[^A-Za-z]+/, "").trim();
  if (!trimmed) return null;

  const upperLine = trimmed.toUpperCase();
  if (IGNORE_HEADER_KEYWORDS.some((kw) => upperLine.includes(kw))) return null;
  if (PAN_FIND_REGEX.test(upperLine) || DOB_FIND_REGEX.test(upperLine)) return null;

  const tokens = trimmed.split(/\s+/);
  const kept: string[] = [];

  for (const tok of tokens) {
    const cleanTok = tok.replace(/[.,]+$/, "");
    // Stop as soon as we hit digits, symbols, or mixed/lowercase OCR noise (e.g. QR code artifacts)
    if (!/^[A-Z]+$/.test(cleanTok)) {
      break;
    }
    if (IGNORE_SINGLE_TOKENS.has(cleanTok)) {
      return null;
    }
    kept.push(cleanTok);
  }

  // Filter out tiny gibberish fragments like "ER AA A" (every token <= 2 chars)
  const hasRealWord = kept.some((t) => t.length >= 3);
  const joined = kept.join(" ");
  if (!hasRealWord || joined.replace(/\s+/g, "").length < 4) {
    return null;
  }

  // Reject single short 3-4 letter noise tokens like "SRE" unless multi-word or >= 5 chars
  if (kept.length === 1 && kept[0].length < 5) {
    return null;
  }

  return joined;
}

export function parsePanFieldsFromText(text: string): {
  pan: string | null;
  dob: string | null;
  name: string | null;
} {
  const upper = text.toUpperCase();
  const panMatch = upper.match(PAN_FIND_REGEX);
  const pan = panMatch ? panMatch[1] : null;

  let dob: string | null = null;
  const dobMatch = upper.match(DOB_FIND_REGEX);
  if (dobMatch) {
    const [, dd, mm, yyyy] = dobMatch;
    const year = parseInt(yyyy, 10);
    const month = parseInt(mm, 10);
    const day = parseInt(dd, 10);
    if (year >= 1920 && year <= 2020 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      dob = `${yyyy}-${mm}-${dd}`;
    }
  }

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 3);

  let panLineIdx = -1;
  let fatherLineIdx = -1;
  let dobLineIdx = -1;
  let headerLineIdx = -1;

  lines.forEach((line, idx) => {
    const u = line.toUpperCase();
    if (
      u.includes("INCOME TAX") ||
      u.includes("GOVT") ||
      u.includes("PERMANENT ACCOUNT")
    ) {
      headerLineIdx = idx;
    }
    if (pan && u.includes(pan)) {
      panLineIdx = idx;
    }
    if (u.includes("FATHER")) {
      fatherLineIdx = idx;
    }
    if (DOB_FIND_REGEX.test(u)) {
      dobLineIdx = idx;
    }
  });

  let name: string | null = null;

  // Priority 1: New PAN layout — holder name appears right after PAN line and before Father's Name / DOB
  if (panLineIdx !== -1) {
    const upperBound =
      fatherLineIdx > panLineIdx
        ? fatherLineIdx
        : dobLineIdx > panLineIdx
          ? dobLineIdx
          : lines.length;
    for (let i = panLineIdx + 1; i < upperBound; i++) {
      const candidate = extractUpperNameFromLine(lines[i]);
      if (candidate) {
        name = candidate;
        break;
      }
    }
  }

  // Priority 2: Classic PAN layout — holder name appears after Govt/Income Tax header and before Father's Name / DOB / PAN
  if (!name) {
    const startIdx = headerLineIdx !== -1 ? headerLineIdx + 1 : 0;
    const endCandidates = [fatherLineIdx, dobLineIdx, panLineIdx].filter((i) => i > startIdx);
    const upperBound = endCandidates.length > 0 ? Math.min(...endCandidates) : lines.length;
    for (let i = startIdx; i < upperBound; i++) {
      const candidate = extractUpperNameFromLine(lines[i]);
      if (candidate) {
        name = candidate;
        break;
      }
    }
  }

  // Priority 3: Any clean ALL-CAPS name line anywhere (excluding after Father's Name)
  if (!name) {
    const limit = fatherLineIdx !== -1 ? fatherLineIdx : lines.length;
    for (let i = 0; i < limit; i++) {
      const candidate = extractUpperNameFromLine(lines[i]);
      if (candidate) {
        name = candidate;
        break;
      }
    }
  }

  // Priority 4: Clean Title-Case fallback (e.g., e-PAN PDFs or typed records)
  if (!name) {
    for (const line of lines) {
      const u = line.toUpperCase();
      if (IGNORE_HEADER_KEYWORDS.some((kw) => u.includes(kw))) continue;
      if (PAN_FIND_REGEX.test(u) || DOB_FIND_REGEX.test(u)) continue;
      if (/^[A-Z][a-z]+(?:\s+[A-Z][a-z.]+){1,4}$/.test(line)) {
        name = line.replace(/\s+/g, " ").trim();
        break;
      }
    }
  }

  return { pan, dob, name };
}

async function extractTextFromPdfWithPyMuPdf(buffer: Buffer): Promise<string> {
  const pythonBin = process.env.PDF_PYTHON_BIN || ".venv/bin/python";
  const tmpPdf = path.join(os.tmpdir(), `pan_ocr_${Date.now()}_${Math.random().toString(36).slice(2)}.pdf`);
  fs.writeFileSync(tmpPdf, buffer);
  try {
    const script =
      "import fitz, sys; doc=fitz.open(sys.argv[1]); print('\\n'.join(p.get_text() for p in doc))";
    const { stdout } = await execFileAsync(pythonBin, ["-c", script, tmpPdf], {
      timeout: 15000,
    });
    return stdout || "";
  } finally {
    if (fs.existsSync(tmpPdf)) fs.unlinkSync(tmpPdf);
  }
}

/**
 * Extracts PAN, Name, and DOB from an uploaded PAN image or PDF.
 * Important: OCR is strictly data extraction, NOT official PAN verification.
 */
export async function extractPanDetails(
  buffer: Buffer,
  mimeType: string
): Promise<PanOcrResult> {
  const cfg = await getEffectiveIntegrationConfigs();
  const provider = cfg.pan_ocr.provider;

  if (provider === "none") {
    return {
      status: "FAILED",
      provider: "NONE",
      confidence: 0,
      extractedPan: null,
      extractedName: null,
      extractedDob: null,
      rawTextSnippet: "",
      warnings: ["OCR provider is not configured. Please enter details manually."],
    };
  }

  if (provider === "http" && cfg.pan_ocr.apiUrl) {
    try {
      const formData = new FormData();
      formData.append(
        "file",
        new Blob([new Uint8Array(buffer)], { type: mimeType }),
        "pan-upload"
      );
      const res = await fetch(cfg.pan_ocr.apiUrl, {
        method: "POST",
        headers: cfg.pan_ocr.apiKey
          ? { Authorization: `Bearer ${cfg.pan_ocr.apiKey}` }
          : undefined,
        body: formData,
      });
      if (!res.ok) throw new Error(`HTTP OCR returned ${res.status}`);
      const json = (await res.json()) as {
        pan?: string;
        name?: string;
        dob?: string;
        confidence?: number;
        rawText?: string;
      };
      const foundCount = [json.pan, json.name, json.dob].filter(Boolean).length;
      return {
        status: foundCount === 3 ? "SUCCEEDED" : foundCount > 0 ? "PARTIAL" : "FAILED",
        provider: "HTTP_OCR",
        confidence: json.confidence ?? (foundCount === 3 ? 0.9 : 0.5),
        extractedPan: json.pan?.toUpperCase() ?? null,
        extractedName: json.name ?? null,
        extractedDob: json.dob ?? null,
        rawTextSnippet: (json.rawText ?? "").slice(0, 300),
        warnings:
          foundCount < 3
            ? ["Some PAN fields could not be extracted automatically. Please review and correct."]
            : [],
      };
    } catch (err) {
      return {
        status: "FAILED",
        provider: "HTTP_OCR",
        confidence: 0,
        extractedPan: null,
        extractedName: null,
        extractedDob: null,
        rawTextSnippet: "",
        warnings: [
          `OCR service failed (${err instanceof Error ? err.message : "unknown"}). Please re-upload a clearer image or enter details manually.`,
        ],
      };
    }
  }

  // Local OCR / PDF Text Extraction
  try {
    let rawText = "";
    let confidence = 0;

    if (mimeType === "application/pdf") {
      rawText = await extractTextFromPdfWithPyMuPdf(buffer);
      confidence = rawText.trim().length > 10 ? 0.85 : 0.1;
    } else {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng");
      try {
        const result = await worker.recognize(buffer);
        rawText = result.data.text || "";
        confidence = (result.data.confidence || 0) / 100;
      } finally {
        await worker.terminate();
      }
    }

    const parsed = parsePanFieldsFromText(rawText);
    const foundCount = [parsed.pan, parsed.name, parsed.dob].filter(Boolean).length;
    const warnings: string[] = [];

    if (!parsed.pan) warnings.push("PAN number could not be clearly detected.");
    if (!parsed.name) warnings.push("Name on PAN could not be clearly detected.");
    if (!parsed.dob) warnings.push("Date of Birth could not be clearly detected.");

    return {
      status: foundCount === 3 ? "SUCCEEDED" : foundCount > 0 ? "PARTIAL" : "FAILED",
      provider: mimeType === "application/pdf" ? "LOCAL_PYMUPDF" : "LOCAL_TESSERACT",
      confidence: Number(confidence.toFixed(2)),
      extractedPan: parsed.pan,
      extractedName: parsed.name,
      extractedDob: parsed.dob,
      rawTextSnippet: rawText.replace(/\s+/g, " ").slice(0, 240),
      warnings,
    };
  } catch (err) {
    return {
      status: "FAILED",
      provider: "LOCAL_OCR",
      confidence: 0,
      extractedPan: null,
      extractedName: null,
      extractedDob: null,
      rawTextSnippet: "",
      warnings: [
        `OCR extraction could not read this file (${err instanceof Error ? err.message : "error"}). Please re-upload or enter details manually.`,
      ],
    };
  }
}
