import { describe, it, expect, afterAll } from "vitest";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const execFileAsync = promisify(execFile);

const tempOutputs: string[] = [];

afterAll(() => {
  for (const p of tempOutputs) {
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
});

function sha256(filePath: string) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

describe("12-Page Original Agreement PDF Engine", () => {
  const masterPdf = path.resolve(process.cwd(), "storage/templates/NEW_AGREMENT_MASTER_v1.pdf");
  const scriptPath = path.resolve(process.cwd(), "scripts/pdf_engine.py");
  const pythonBin = process.env.PDF_PYTHON_BIN || ".venv/bin/python";

  it("generates exact 12-page PDF, removes all BY EXLY/TODAY placeholders, preserves clauses & keeps master unmodified", async () => {
    const outPdf = path.resolve(process.cwd(), "storage/generated/vitest_standard.pdf");
    tempOutputs.push(outPdf);
    const masterHashBefore = sha256(masterPdf);

    const payload = JSON.stringify({
      mode: "generate_agreement",
      master_pdf: masterPdf,
      output_pdf: outPdf,
      ra_signature_authorized: false,
      data: {
        agreement_date: "27 Nov 2026",
        client_full_name: "Priya Deshmukh",
        pan_number: "ABCDE5678G",
        dob: "12 Mar 1990",
        address: "Flat 704, Emerald Towers, Baner Road, Pune, Maharashtra - 411045",
        mobile: "9820012345",
        email: "priya.deshmukh@example.com",
        kyc_reference: "KRA: KYC VALIDATED | KRA-REF-991",
        client_category: "Individual",
        package_name: "Nifty Options Research (Nifty Options)",
        commencement_date: "01 Dec 2026",
        end_date: "31 Jan 2027",
        subscription_period: "2 Months",
        agreed_fee: "INR 10,000.00",
        gst_amount: "INR 1,800.00",
        total_payable: "INR 11,800.00",
        payment_mode_ref: "UPI | Ref: TXN998877 | Status: PAID",
        delivery_channel_contact: "TELEGRAM (9820012345)",
      },
    });

    const { stdout } = await execFileAsync(pythonBin, [scriptPath, payload]);
    const res = JSON.parse(stdout);

    expect(res.acceptance_report.passed).toBe(true);
    expect(res.acceptance_report.page_count).toBe(12);
    expect(res.acceptance_report.checks.exact_12_pages).toBe(true);
    expect(res.acceptance_report.checks.no_exly_or_today_placeholders).toBe(true);
    expect(res.acceptance_report.checks.legal_clauses_and_annexures_intact).toBe(true);
    expect(res.acceptance_report.checks.client_and_package_fields_present).toBe(true);
    expect(res.acceptance_report.checks.master_pdf_unmodified).toBe(true);
    expect(sha256(masterPdf)).toBe(masterHashBefore);

    // Check Agreement Date appears on Pages 1, 8, and 12 AND unauthorized RA sig is withheld
    const { stdout: pageCheckOut } = await execFileAsync(pythonBin, [
      "-c",
      `import fitz, sys, json; d=fitz.open(sys.argv[1]); print(json.dumps({"p1": d[0].get_text(), "p2": d[1].get_text(), "p8": d[7].get_text(), "p12": d[11].get_text()}))`,
      outPdf,
    ]);
    const pages = JSON.parse(pageCheckOut);
    expect(pages.p1).toContain("27 Nov 2026");
    expect(pages.p1).toContain("Priya Deshmukh");
    expect(pages.p2).toContain("ABCDE5678G");
    expect(pages.p2).toContain("INR 10,000.00");
    expect(pages.p2).toContain("INR 1,800.00");
    expect(pages.p2).toContain("INR 11,800.00");
    expect(pages.p2).toContain("TELEGRAM (9820012345)");
    expect(pages.p8).toContain("27 Nov 2026");
    expect(pages.p8).toContain("Pending Authorized Research Analyst Signature");
    expect(pages.p12).toContain("27 Nov 2026");
    expect(pages.p12).toContain("Pending Authorized Research Analyst Signature");
  });

  it("handles long names and long addresses gracefully with wrapping", async () => {
    const outPdf = path.resolve(process.cwd(), "storage/generated/vitest_long_fields.pdf");
    tempOutputs.push(outPdf);

    const payload = JSON.stringify({
      mode: "generate_agreement",
      master_pdf: masterPdf,
      output_pdf: outPdf,
      ra_signature_authorized: true,
      data: {
        agreement_date: "27 Nov 2026",
        client_full_name:
          "Venkatasubramanian Narayanaswamy Balasubramaniam Iyer HUF",
        pan_number: "AABHV9999K",
        dob: "04 Apr 1981",
        address:
          "Penthouse 19B, Tower C, Prestige Lakeside Habitat, Varthur Main Road, Whitefield, Bengaluru, Karnataka - 560066",
        mobile: "9900112233",
        email: "venkat.balasubramaniam.huf@example-enterprise.co.in",
        kyc_reference: "KRA: KYC REGISTERED | KRA-LONG-REF-000123",
        client_category: "HUF",
        package_name: "All-Segment Alpha Annual (Equity + F&O Combo)",
        commencement_date: "01 Dec 2026",
        end_date: "30 Nov 2027",
        subscription_period: "12 Months",
        agreed_fee: "INR 45,000.00",
        gst_amount: "INR 8,100.00",
        total_payable: "INR 53,100.00",
        payment_mode_ref: "NEFT | Ref: HDFC9920192837 | Status: PAID",
        delivery_channel_contact: "TELEGRAM (@venkat_huf_desk)",
      },
    });

    const { stdout } = await execFileAsync(pythonBin, [scriptPath, payload]);
    const res = JSON.parse(stdout);

    expect(res.acceptance_report.passed).toBe(true);
    expect(res.acceptance_report.page_count).toBe(12);
    expect(res.acceptance_report.checks.client_and_package_fields_present).toBe(true);
  });

  it("auto-expands Page 2 package cell for long multi-plan bundles without overflow", async () => {
    const outPdf = path.resolve(process.cwd(), "storage/generated/vitest_multiplan.pdf");
    tempOutputs.push(outPdf);

    const payload = JSON.stringify({
      mode: "generate_agreement",
      master_pdf: masterPdf,
      output_pdf: outPdf,
      ra_signature_authorized: false,
      data: {
        agreement_date: "01 Dec 2026",
        client_full_name: "Sanjeev Kumar",
        pan_number: "AFZPK5973D",
        dob: "05 Oct 1980",
        address: "New Delhi",
        mobile: "9876543210",
        email: "sapcod.com@gmail.com",
        kyc_reference: "KRA: KYC VALIDATED | SBX-KRA-BAD101C921",
        client_category: "Individual",
        package_name:
          "Nifty Options Research (1 Month) + Stock Options Bluechip Pro (1 Month) + Equity Intraday Momentum (1 Month) + BTST & STBT Overnight Pulse (1 Month) + BankNifty Weekly Options (1 Month) (Nifty Options, Stock F&O, Equity Cash, BTST / STBT, Index F&O)",
        commencement_date: "01 Dec 2026",
        end_date: "31 Dec 2026",
        subscription_period: "1 Month",
        agreed_fee: "INR 28,500.00",
        gst_amount: "INR 5,130.00",
        total_payable: "INR 33,630.00",
        payment_mode_ref: "Online Transfer (NEFT / RTGS / IMPS) | Ref: UTR123123 | Status: PARTIAL",
        delivery_channel_contact: "ALL (Telegram, WhatsApp, SMS & Email) (9876543210)",
      },
    });

    const { stdout } = await execFileAsync(pythonBin, [scriptPath, payload]);
    const res = JSON.parse(stdout);

    expect(res.acceptance_report.passed).toBe(true);
    expect(res.acceptance_report.page_count).toBe(12);
    expect(res.acceptance_report.checks.client_and_package_fields_present).toBe(true);
    expect(res.acceptance_report.checks.no_overflow_warnings).toBe(true);
    expect(res.overflow_warnings).toHaveLength(0);
  });
});
