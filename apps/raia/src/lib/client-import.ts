import * as XLSX from "xlsx";
import { INDIAN_MOBILE_REGEX, normalizeIndianMobile, PAN_REGEX } from "./validation";

export interface ImportedClientRow {
  rowNumber: number;
  fullName: string;
  mobile: string;
  email: string;
  pan: string | null;
  dob: string | null;
  address: string | null;
  clientCategory: string;
  packageName: string;
  segment: string;
  totalPayable: number | null;
  amountPaid: number | null;
  paymentStatus: "PAID" | "PARTIAL" | "PENDING";
}

export interface ParsedSheetResult {
  validRows: ImportedClientRow[];
  rowErrors: Array<{ rowNumber: number; reason: string }>;
  totalRawRows: number;
}

/**
 * Converts a Google Sheets share/view URL to its CSV export endpoint safely (SSRF-safe).
 */
export function buildGoogleSheetCsvExportUrl(rawUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error("Enter a valid Google Sheets URL.");
  }

  if (parsed.protocol !== "https:" || parsed.hostname.toLowerCase() !== "docs.google.com") {
    throw new Error("Only https://docs.google.com/spreadsheets/... links are supported.");
  }

  const match = parsed.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (!match?.[1]) {
    throw new Error("Could not find Spreadsheet ID in the Google Sheets link.");
  }

  const sheetId = match[1];
  const gidFromQuery = parsed.searchParams.get("gid");
  const gidFromHash = parsed.hash.match(/gid=(\d+)/)?.[1];
  const gid = gidFromQuery || gidFromHash;

  return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${
    gid ? `&gid=${gid}` : ""
  }`;
}

function pickField(normMap: Record<string, string>, candidates: string[]): string {
  for (const key of candidates) {
    if (normMap[key] !== undefined && normMap[key] !== "") {
      return normMap[key];
    }
  }
  return "";
}

function normalizeHeaderKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function parseClientSheetBuffer(buffer: Buffer): ParsedSheetResult {
  const wb = XLSX.read(buffer, { type: "buffer" });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) {
    return { validRows: [], rowErrors: [{ rowNumber: 1, reason: "Empty workbook" }], totalRawRows: 0 };
  }

  const sheet = wb.Sheets[firstSheetName];
  const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  const validRows: ImportedClientRow[] = [];
  const rowErrors: Array<{ rowNumber: number; reason: string }> = [];

  rawObjects.forEach((raw, idx) => {
    const rowNumber = idx + 2; // 1-indexed + header row
    const normMap: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) {
      normMap[normalizeHeaderKey(k)] = String(v ?? "").trim();
    }

    const fullName = pickField(normMap, ["fullname", "name", "clientname", "customername"]);
    const rawMobile = pickField(normMap, ["mobile", "phone", "phonenumber", "contact", "whatsapp"]);
    const email = pickField(normMap, ["email", "emailaddress", "mail"]).toLowerCase();
    const rawPan = pickField(normMap, ["pan", "pannumber", "pancard"]).toUpperCase();
    const dob = pickField(normMap, ["dob", "dateofbirth", "birthdate"]) || null;
    const address = pickField(normMap, ["address", "city", "location"]) || null;
    const clientCategory = pickField(normMap, ["category", "clientcategory"]) || "Individual";
    const packageName =
      pickField(normMap, ["packagename", "plan", "planname", "service", "subscription"]) || "";
    const segment = pickField(normMap, ["segment", "marketsegment"]) || "";
    const rawTotal = pickField(normMap, ["totalpayable", "fee", "totalfee", "amount"]);
    const rawPaid = pickField(normMap, ["amountpaid", "paid", "paidamount"]);
    const rawPayStatus = pickField(normMap, ["paymentstatus", "status"]).toUpperCase();

    if (!fullName && !rawMobile && !email) {
      return; // Skip blank trailing lines
    }

    if (fullName.length < 2) {
      rowErrors.push({ rowNumber, reason: "Full Name is missing or too short." });
      return;
    }

    const mobile = normalizeIndianMobile(rawMobile);
    if (!INDIAN_MOBILE_REGEX.test(mobile)) {
      rowErrors.push({ rowNumber, reason: `Invalid 10-digit Indian mobile (${rawMobile || "blank"}).` });
      return;
    }

    const effectiveEmail = email || `client.${mobile}@imported.yourcompany.com`;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(effectiveEmail)) {
      rowErrors.push({ rowNumber, reason: `Invalid email address (${email}).` });
      return;
    }

    const pan = rawPan && PAN_REGEX.test(rawPan) ? rawPan : null;
    const totalPayable = rawTotal ? Number(rawTotal.replace(/[^0-9.]/g, "")) : null;
    const amountPaid = rawPaid ? Number(rawPaid.replace(/[^0-9.]/g, "")) : null;
    const paymentStatus: "PAID" | "PARTIAL" | "PENDING" =
      rawPayStatus === "PAID" || rawPayStatus === "PARTIAL" || rawPayStatus === "PENDING"
        ? rawPayStatus
        : amountPaid && totalPayable && amountPaid >= totalPayable
        ? "PAID"
        : amountPaid && amountPaid > 0
        ? "PARTIAL"
        : "PENDING";

    validRows.push({
      rowNumber,
      fullName,
      mobile,
      email: effectiveEmail,
      pan,
      dob,
      address,
      clientCategory,
      packageName,
      segment,
      totalPayable: totalPayable && !Number.isNaN(totalPayable) ? totalPayable : null,
      amountPaid: amountPaid && !Number.isNaN(amountPaid) ? amountPaid : null,
      paymentStatus,
    });
  });

  return { validRows, rowErrors, totalRawRows: rawObjects.length };
}

export function buildSampleClientImportTemplate(): Buffer {
  const sampleRows = [
    {
      "Full Name": "Suresh Nair",
      Mobile: "9811223344",
      Email: "suresh.nair@example.com",
      PAN: "ABCDE1234F",
      DOB: "1990-05-14",
      Address: "Mumbai, Maharashtra",
      Category: "Individual",
      "Package Name": "Nifty Options Research",
      Segment: "Nifty Options",
      "Total Payable": 11800,
      "Amount Paid": 11800,
      "Payment Status": "PAID",
    },
    {
      "Full Name": "Pooja Mehta",
      Mobile: "9822334455",
      Email: "pooja.m@example.com",
      PAN: "",
      DOB: "",
      Address: "Ahmedabad, Gujarat",
      Category: "Individual",
      "Package Name": "Equity Cash Swing",
      Segment: "Equity Cash",
      "Total Payable": 21240,
      "Amount Paid": 0,
      "Payment Status": "PENDING",
    },
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  XLSX.utils.book_append_sheet(wb, ws, "ClientsImport");
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}
