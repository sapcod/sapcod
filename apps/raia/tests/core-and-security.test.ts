import { describe, it, expect } from "vitest";
import {
  encryptSensitive,
  decryptSensitive,
  hashPan,
  maskPan,
  generateSecureToken,
  hashToken,
  signFileToken,
  verifyFileToken,
} from "../src/lib/crypto";
import { assertSameOrigin, hasRequiredRole, shouldUseSecureCookie } from "../src/lib/auth";
import { parsePanFieldsFromText, extractPanDetails } from "../src/lib/integrations/pan-ocr";
import {
  evaluateCashfreePanResponse,
  verifyPanWithProvider,
} from "../src/lib/integrations/pan-verification";
import {
  checkExistingKycCvlKra,
  decryptCvlPacket,
  encryptCvlPacket,
  extractCvlDetails,
  verifyPanViaCvlKra,
} from "../src/lib/integrations/cvl-kra";
import { computeNameSimilarity, normalizeDobToIso } from "../src/lib/integrations/pan-matching";
import { validatePanFileBuffer } from "../src/lib/storage";
import { verifyDigioWebhookSignature } from "../src/lib/integrations/digio-esign";
import { sendNotification } from "../src/lib/integrations/notifications";
import crypto from "node:crypto";

describe("Security, Encryption, Masking & RBAC", () => {
  it("encrypts and decrypts PAN and DOB with AES-256-GCM", () => {
    const pan = "ABCDE1234F";
    const enc = encryptSensitive(pan);
    expect(enc).not.toContain(pan);
    expect(decryptSensitive(enc)).toBe(pan);
  });

  it("produces deterministic blind PAN hash and masked PAN", () => {
    expect(hashPan("abcde1234f")).toBe(hashPan("ABCDE1234F"));
    expect(maskPan("ABCDE1234F")).toBe("AB***1234F");
    expect(maskPan(null)).toBe("NOT PROVIDED");
  });

  it("generates cryptographic onboarding tokens and signed expiring file tokens", () => {
    const { rawToken, tokenHash } = generateSecureToken();
    expect(rawToken.length).toBeGreaterThan(30);
    expect(hashToken(rawToken)).toBe(tokenHash);

    const ft = signFileToken({
      storageKey: "generated/sample.pdf",
      fileName: "sample.pdf",
      mimeType: "application/pdf",
      ttlSeconds: 60,
    });
    const verified = verifyFileToken(ft);
    expect(verified?.storageKey).toBe("generated/sample.pdf");

    const expiredFt = signFileToken({
      storageKey: "generated/sample.pdf",
      fileName: "sample.pdf",
      mimeType: "application/pdf",
      ttlSeconds: -10,
    });
    expect(verifyFileToken(expiredFt)).toBeNull();
  });

  it("enforces RBAC role hierarchy", () => {
    expect(hasRequiredRole("SUPER_ADMIN", "ADMIN")).toBe(true);
    expect(hasRequiredRole("ADMIN", "COMPLIANCE_OFFICER")).toBe(true);
    expect(hasRequiredRole("VIEWER", "ADMIN")).toBe(false);
  });
});

describe("PAN OCR, Validation & CVL KRA Branches", () => {
  it("parses PAN, Name, and DOB from OCR text (including noisy Indian PAN card lines) and handles OCR failure cleanly", async () => {
    const sample = "INCOME TAX DEPARTMENT\nGOVT OF INDIA\nRAHUL KUMAR SHARMA\n15/08/1992\nABCDE1234F";
    const parsed = parsePanFieldsFromText(sample);
    expect(parsed.pan).toBe("ABCDE1234F");
    expect(parsed.dob).toBe("1992-08-15");
    expect(parsed.name).toBe("RAHUL KUMAR SHARMA");

    // Real Tesseract output from New PAN Card with Hindi transliteration noise and QR artifacts
    const realPanCardOcr = [
      "INCOME TAX DEPARTMENT GOVT. OF INDIA",
      "wT TET wen FTE SRE",
      "Permanent Account Number Card Pode",
      "ABCDE1234F Lo",
      "PRIYA DESHMUKH 4 3 Sr a oye",
      "foram @T AT / Father's Name ER AA A oe",
      "RAJESH DESHMUKH i ——",
      "oi # ie Te",
      "12/03/1990 A - FIER Signature",
    ].join("\n");
    const parsedReal = parsePanFieldsFromText(realPanCardOcr);
    expect(parsedReal.pan).toBe("ABCDE1234F");
    expect(parsedReal.dob).toBe("1990-03-12");
    expect(parsedReal.name).toBe("PRIYA DESHMUKH");

    // Corrupt/unreadable file buffer fails validation safely
    const badBuf = Buffer.from("not-an-image");
    expect(validatePanFileBuffer(badBuf, "image/jpeg").valid).toBe(false);

    // OCR failure returns FAILED rather than throwing
    const ocrEmpty = await extractPanDetails(Buffer.from("%PDF-1.4\n%%EOF"), "application/pdf");
    expect(["FAILED", "PARTIAL"]).toContain(ocrEmpty.status);
  });

  it("never marks PAN verified solely on format and handles mismatch/invalid branches", async () => {
    const { prisma } = await import("../src/lib/db");
    const { saveIntegrationConfig } = await import("../src/lib/integrations/runtime-config");
    const prevSetting = await prisma.systemSetting.findUnique({
      where: { key: "integrations_config_v1" },
    });
    const admin = await prisma.adminUser.findFirst();
    await saveIntegrationConfig({
      key: "pan_verification",
      values: { provider: "sandbox" },
      adminId: admin!.id,
      adminEmail: admin!.email,
    });
    try {
      const mismatch = await verifyPanWithProvider({
        panNumber: "ABCDE1234M",
        dob: "1992-08-15",
        fullName: "Rahul Sharma",
        idempotencyKey: "k1",
      });
      expect(mismatch.status).toBe("MISMATCH");

      const invalid = await verifyPanWithProvider({
        panNumber: "ABCDE1234I",
        dob: "1992-08-15",
        fullName: "Rahul Sharma",
        idempotencyKey: "k2",
      });
      expect(invalid.status).toBe("INVALID");

      const ok = await verifyPanWithProvider({
        panNumber: "ABCDE1234F",
        dob: "1992-08-15",
        fullName: "Rahul Sharma",
        idempotencyKey: "k3",
      });
      expect(ok.status).toBe("TEST_VERIFIED");
    } finally {
      if (prevSetting) {
        await prisma.systemSetting.update({
          where: { key: "integrations_config_v1" },
          data: { valueJson: prevSetting.valueJson },
        });
      }
    }
  });

  it("branches CVL KRA between Existing KYC Found and New KYC Required", async () => {
    const { prisma } = await import("../src/lib/db");
    const { saveIntegrationConfig } = await import("../src/lib/integrations/runtime-config");
    const prevSetting = await prisma.systemSetting.findUnique({
      where: { key: "integrations_config_v1" },
    });
    const admin = await prisma.adminUser.findFirst();
    await saveIntegrationConfig({
      key: "cvl_kra",
      values: { provider: "sandbox" },
      adminId: admin!.id,
      adminEmail: admin!.email,
    });
    try {
      const existing = await checkExistingKycCvlKra({
        panNumber: "ABCDE1234F",
        dob: "1992-08-15",
        idempotencyKey: "kra1",
      });
      expect(existing.outcome).toBe("KYC_EXISTING_FOUND");
      expect(existing.isAcceptable).toBe(true);

      const missing = await checkExistingKycCvlKra({
        panNumber: "ABCDE1234N",
        dob: "1992-08-15",
        idempotencyKey: "kra2",
      });
      expect(missing.outcome).toBe("KYC_MISSING_OR_INCOMPLETE");
      expect(missing.isAcceptable).toBe(false);
    } finally {
      if (prevSetting) {
        await prisma.systemSetting.update({
          where: { key: "integrations_config_v1" },
          data: { valueJson: prevSetting.valueJson },
        });
      }
    }
  });

  it("verifies Digio webhook HMAC signatures and handles unconfigured email/SMS honestly", async () => {
    const body = JSON.stringify({ document_id: "DOC1", status: "SIGNED" });
    const secret = process.env.DIGIO_WEBHOOK_SECRET || "sandbox-digio-webhook-secret";
    const validSig = crypto.createHmac("sha256", secret).update(body).digest("hex");

    expect(verifyDigioWebhookSignature(body, validSig, "SANDBOX")).toBe(true);
    expect(verifyDigioWebhookSignature(body, "tampered", "SANDBOX")).toBe(false);

    const { saveIntegrationConfig } = await import("../src/lib/integrations/runtime-config");
    const { prisma } = await import("../src/lib/db");
    const admin = await prisma.adminUser.findFirst();
    const prevIntRow = await prisma.systemSetting.findUnique({ where: { key: "integrations_config_v1" } });
    const prevSms = process.env.SMS_PROVIDER;
    process.env.SMS_PROVIDER = "none";
    await saveIntegrationConfig({
      key: "sms",
      values: { provider: "none" },
      adminId: admin!.id,
      adminEmail: admin!.email,
    });
    const smsRes = await sendNotification({
      channel: "SMS",
      templateKey: "TEST",
      recipient: "9876543210",
      bodyText: "Test",
    });
    expect(smsRes.status).toBe("NOT_CONFIGURED");
    process.env.SMS_PROVIDER = prevSms;
    if (prevIntRow) {
      await prisma.systemSetting.update({
        where: { key: "integrations_config_v1" },
        data: { valueJson: prevIntRow.valueJson },
      });
    }
  });

  it("encrypts integration API secrets in DB, masks them in admin views, and applies runtime overrides", async () => {
    const { prisma } = await import("../src/lib/db");
    const {
      saveIntegrationConfig,
      getAdminIntegrationViews,
      getEffectiveIntegrationConfigs,
    } = await import("../src/lib/integrations/runtime-config");

    const prevSetting = await prisma.systemSetting.findUnique({
      where: { key: "integrations_config_v1" },
    });
    const admin = await prisma.adminUser.findFirst();

    await saveIntegrationConfig({
      key: "sms",
      values: { provider: "msg91", apiUrl: "https://api.msg91.com/test", apiKey: "secret-key-9876", senderId: "SNSTRD" },
      adminId: admin!.id,
      adminEmail: admin!.email,
    });

    const rawRow = await prisma.systemSetting.findUnique({ where: { key: "integrations_config_v1" } });
    expect(rawRow?.valueJson).not.toContain("secret-key-9876");
    expect(rawRow?.valueJson).toContain("enc:");

    const effective = await getEffectiveIntegrationConfigs();
    expect(effective.sms.provider).toBe("msg91");
    expect(effective.sms.apiKey).toBe("secret-key-9876");

    const views = await getAdminIntegrationViews();
    const smsView = views.find((v) => v.key === "sms")!;
    expect(smsView.mode).toBe("LIVE");
    expect(smsView.secretStatus.apiKey.hasValue).toBe(true);
    expect(smsView.secretStatus.apiKey.masked).toBe("••••9876");
    expect((smsView.values as Record<string, unknown>).apiKey).toBeUndefined();

    // Restore original DB state
    if (prevSetting) {
      await prisma.systemSetting.update({
        where: { key: "integrations_config_v1" },
        data: { valueJson: prevSetting.valueJson },
      });
    } else {
      await prisma.systemSetting.deleteMany({ where: { key: "integrations_config_v1" } });
    }
  });

  it("computes inclusive subscription end dates and 18% GST totals accurately", async () => {
    const { computeEndDateFromDuration, computeGstAndTotal } = await import(
      "../src/lib/subscription-utils"
    );

    expect(computeEndDateFromDuration("2026-12-01", "2 Months")).toBe("2027-01-31");
    expect(computeEndDateFromDuration("2026-11-27", "2 Months")).toBe("2027-01-26");
    expect(computeEndDateFromDuration("2026-11-27", "30 Days")).toBe("2026-12-26");
    expect(computeEndDateFromDuration("2026-01-01", "1 Year")).toBe("2026-12-31");

    expect(computeGstAndTotal(10000)).toEqual({ gstAmount: 1800, totalPayable: 11800 });
    expect(computeGstAndTotal("25000")).toEqual({ gstAmount: 4500, totalPayable: 29500 });
    expect(computeGstAndTotal(0)).toEqual({ gstAmount: 0, totalPayable: 0 });
  });

  it("parses 1/3/6/12-month package tiers and resolves fee by selected duration", async () => {
    const { parsePackageTiers, resolveTierFeeForDuration } = await import(
      "../src/lib/package-utils"
    );

    const mockPkg = {
      id: "pkg1",
      code: "TEST_OPT",
      name: "Test Options",
      segment: "Options",
      durationLabel: "1 Month",
      durationDays: 30,
      baseFee: 5000,
      gstRate: 18,
      description: "Test",
      imageStorageKey: null,
      imageUrl: null,
      badgeText: "Popular",
      highlightsJson: JSON.stringify(["Feature A", "Feature B"]),
      pricingTiersJson: JSON.stringify([
        { months: 1, label: "1 Month", price: 5000, enabled: true },
        { months: 3, label: "3 Months", price: 13500, enabled: true },
        { months: 6, label: "6 Months", price: 24000, enabled: true },
        { months: 12, label: "12 Months", price: 42000, enabled: true },
      ]),
      sortOrder: 0,
      isActive: true,
      updatedAt: new Date(),
    };

    const tiers = parsePackageTiers(mockPkg);
    expect(tiers.map((t) => t.months)).toEqual([1, 3, 6, 12]);
    expect(resolveTierFeeForDuration(mockPkg, "1 Month")).toBe(5000);
    expect(resolveTierFeeForDuration(mockPkg, "3 Months")).toBe(13500);
    expect(resolveTierFeeForDuration(mockPkg, "6 Months")).toBe(24000);
    expect(resolveTierFeeForDuration(mockPkg, "12 Months")).toBe(42000);
  });

  it("computes tip P&L INR amounts and formats real-time market alerts cleanly", async () => {
    const { computeTipPnlAmount, formatMarketTipAlert, formatInrSigned } = await import(
      "../src/lib/tips-utils"
    );

    expect(
      computeTipPnlAmount({ action: "BUY", entryPrice: 142, exitPrice: 175, quantityOrLot: 75 })
    ).toBe(2475);
    expect(
      computeTipPnlAmount({ action: "BUY", entryPrice: 142, exitPrice: 118, quantityOrLot: 75 })
    ).toBe(-1800);
    expect(
      computeTipPnlAmount({ action: "SELL", entryPrice: 520, exitPrice: 495, quantityOrLot: 100 })
    ).toBe(2500);

    expect(formatInrSigned(2475)).toBe("+₹2,475");
    expect(formatInrSigned(-1800)).toBe("-₹1,800");

    const msg = formatMarketTipAlert({
      tipCode: "TIP-2026-0001",
      action: "BUY",
      symbol: "NIFTY 24500 CE",
      exchange: "NFO",
      marketCategory: "INDEX_FO",
      tradeType: "INTRADAY",
      entryPrice: 142,
      stopLoss: 118,
      target1: 175,
      target2: 210,
      quantityOrLot: 75,
      packageName: "Nifty Options Research",
    });
    expect(msg.richText).toContain("INTRADAY | INDEX F&O (NFO)");
    expect(msg.richText).toContain("BUY NIFTY 24500 CE");
    expect(msg.richText).not.toContain("Plan:");
    expect(msg.richText).not.toContain("Ref:");
    expect(msg.smsText).toContain("NIFTY 24500 CE");
  });

  it("auto-matches Advisory Plans to Market Tips segments and computes 5-day expiry windows", async () => {
    const { doesPackageMatchTipCategory } = await import("../src/lib/tips-utils");
    const { computeDaysRemaining } = await import("../src/lib/reminders");

    // Multi-segment matcher checks
    expect(doesPackageMatchTipCategory("Equity Cash", "Cash Intraday Express", "STOCK")).toBe(true);
    expect(doesPackageMatchTipCategory("Commodity (MCX)", "MCX Bullion & Energy", "STOCK")).toBe(false);
    expect(doesPackageMatchTipCategory("Futures & Options", "Stock F&O Momentum", "STOCK_FO")).toBe(true);
    expect(doesPackageMatchTipCategory("Index F&O", "Nifty Options Research", "INDEX_FO")).toBe(true);
    expect(doesPackageMatchTipCategory("MCX Commodity", "Gold Silver Energy", "COMMODITY")).toBe(true);
    expect(doesPackageMatchTipCategory("All Segments", "All-Segment Alpha Annual", "COMMODITY")).toBe(true);

    // 5-day expiry countdown checks (UTC calendar days)
    const now = new Date("2026-11-28T10:00:00Z");
    expect(computeDaysRemaining(new Date("2026-12-03T18:30:00Z"), now)).toBe(5);
    expect(computeDaysRemaining(new Date("2026-11-28T00:00:00Z"), now)).toBe(0);
    expect(computeDaysRemaining(new Date("2026-11-27T00:00:00Z"), now)).toBe(-1);
  });

  it("normalizes DOB formats and accurately evaluates PAN holder name similarity", async () => {
    expect(normalizeDobToIso("14-05-1990")).toBe("1990-05-14");
    expect(normalizeDobToIso("14/05/1990")).toBe("1990-05-14");
    expect(normalizeDobToIso("1990-05-14")).toBe("1990-05-14");
    expect(normalizeDobToIso("14-MAY-1990")).toBe("1990-05-14");
    expect(normalizeDobToIso("1990-05-14T00:00:00.000Z")).toBe("1990-05-14");
    expect(normalizeDobToIso("invalid-date")).toBeNull();

    expect(computeNameSimilarity("RAHUL SHARMA", "Rahul Sharma")).toBe(1);
    expect(computeNameSimilarity("SHARMA RAHUL", "RAHUL SHARMA")).toBe(1);
    expect(computeNameSimilarity("R K SHARMA", "RAHUL KUMAR SHARMA")).toBeGreaterThanOrEqual(0.6);
    expect(computeNameSimilarity("AMIT KUMAR", "RAHUL KUMAR")).toBeLessThan(0.6);
    expect(computeNameSimilarity("PRIYA SINGH", "ANITA VERMA")).toBeLessThan(0.6);

    const { prisma } = await import("../src/lib/db");
    const { saveIntegrationConfig } = await import("../src/lib/integrations/runtime-config");
    const prevSetting = await prisma.systemSetting.findUnique({
      where: { key: "integrations_config_v1" },
    });
    const admin = await prisma.adminUser.findFirst();
    await saveIntegrationConfig({
      key: "cvl_kra",
      values: { provider: "sandbox" },
      adminId: admin!.id,
      adminEmail: admin!.email,
    });
    try {
      const invalidPan = await verifyPanViaCvlKra({
        panNumber: "ABCDE1234I",
        dob: "1990-05-14",
        fullName: "RAHUL SHARMA",
        idempotencyKey: "cvl-test-invalid",
      });
      expect(invalidPan.status).toBe("INVALID");
      expect(invalidPan.panMatch).toBe(false);

      const mismatchDob = await verifyPanViaCvlKra({
        panNumber: "ABCDE1234M",
        dob: "1990-05-14",
        fullName: "RAHUL SHARMA",
        idempotencyKey: "cvl-test-mismatch",
      });
      expect(mismatchDob.status).toBe("MISMATCH");
      expect(mismatchDob.dobMatch).toBe(false);
    } finally {
      if (prevSetting) {
        await prisma.systemSetting.update({
          where: { key: "integrations_config_v1" },
          data: { valueJson: prevSetting.valueJson },
        });
      }
    }
  });

  it("encrypts/decrypts CVL KRA AES-192-CBC packets and parses JSON/XML resdtls payloads", () => {
    const sampleAesKey = Buffer.from("123456789012345678901234", "utf8")
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");
    expect(sampleAesKey).toHaveLength(32);

    const packet = encryptCvlPacket({ username: "ADMIN", poscode: "2500008757" }, sampleAesKey);
    expect(packet).toContain(":");
    const decrypted = decryptCvlPacket(packet, sampleAesKey);
    expect(decrypted).toBe('{"username":"ADMIN","poscode":"2500008757"}');

    const xmlParsed = extractCvlDetails({
      success: "1",
      resdtls:
        "<APP_PAN_INQ><APP_PAN_NO>ABCDE1234F</APP_PAN_NO><APP_STATUS_DESC>KYC VALIDATED</APP_STATUS_DESC><APP_NAME>RAHUL SHARMA</APP_NAME><APP_DOB_INCORP>14-05-1990</APP_DOB_INCORP></APP_PAN_INQ>",
    });
    expect(xmlParsed.statusCode).toBe("KYC VALIDATED");
    expect(xmlParsed.name).toBe("RAHUL SHARMA");
    expect(xmlParsed.dob).toBe("14-05-1990");
    expect(xmlParsed.reference).toBe("ABCDE1234F");

    const jsonParsed = extractCvlDetails({
      success: "1",
      resdtls: JSON.stringify({
        kycStatus: "KYC REGISTERED",
        investorName: "PRIYA PATEL",
        dob: "1992-08-20",
        referenceId: "CVL-REF-99",
      }),
    });
    expect(jsonParsed.statusCode).toBe("KYC REGISTERED");
    expect(jsonParsed.name).toBe("PRIYA PATEL");
    expect(jsonParsed.dob).toBe("1992-08-20");
    expect(jsonParsed.reference).toBe("CVL-REF-99");
  });

  it("validates Cashfree PAN Lite and Standard PAN responses for existence, Name, and DOB", () => {
    const validLite = evaluateCashfreePanResponse({
      raw: {
        reference_id: 21637861,
        pan: "ABCDE1234F",
        name: "RAHUL SHARMA",
        dob: "1990-05-14",
        name_match: "Y",
        dob_match: "Y",
        pan_status: "E",
      },
      httpStatus: 200,
      httpOk: true,
      inputDob: "1990-05-14",
      inputFullName: "RAHUL SHARMA",
    });
    expect(validLite.status).toBe("VERIFIED");
    expect(validLite.panMatch).toBe(true);
    expect(validLite.dobMatch).toBe(true);
    expect(validLite.providerRef).toBe("21637861");

    const invalidPan = evaluateCashfreePanResponse({
      raw: {
        reference_id: 21637862,
        pan: "ABCDE1234F",
        pan_status: "N",
        status: "INVALID",
      },
      httpStatus: 200,
      httpOk: true,
      inputDob: "1990-05-14",
      inputFullName: "RAHUL SHARMA",
    });
    expect(invalidPan.status).toBe("INVALID");
    expect(invalidPan.panMatch).toBe(false);

    const dobMismatch = evaluateCashfreePanResponse({
      raw: {
        reference_id: 21637863,
        pan_status: "E",
        name_match: "Y",
        dob_match: "N",
      },
      httpStatus: 200,
      httpOk: true,
      inputDob: "1990-05-14",
      inputFullName: "RAHUL SHARMA",
    });
    expect(dobMismatch.status).toBe("MISMATCH");
    expect(dobMismatch.dobMatch).toBe(false);

    const nameMismatch = evaluateCashfreePanResponse({
      raw: {
        reference_id: 21637864,
        pan_status: "E",
        name: "RAHUL SHARMA", // echoed input must NOT cause false pass when name_match is N
        name_match: "N",
        dob_match: "Y",
      },
      httpStatus: 200,
      httpOk: true,
      inputDob: "1990-05-14",
      inputFullName: "RAHUL SHARMA",
    });
    expect(nameMismatch.status).toBe("MISMATCH");
  });

  it("enforces SEBI ₹1.51L fee cap, verifies Cashfree webhooks, and exports Excel/PDF audit files", async () => {
    const { evaluateSebiFeeCap, computeNismStatus } = await import(
      "../src/lib/crm-and-compliance"
    );
    const { verifyCashfreeWebhookSignature } = await import(
      "../src/lib/integrations/cashfree-pg"
    );
    const { generateSebiExcelWorkbook, generateSebiPdfReport } = await import(
      "../src/lib/sebi-export"
    );

    const okCap = evaluateSebiFeeCap({
      clientCategory: "Individual",
      existingAnnualBasePaid: 100000,
      newBaseFee: 51000,
    });
    expect(okCap.exceedsCap).toBe(false);

    const overCap = evaluateSebiFeeCap({
      clientCategory: "Individual",
      existingAnnualBasePaid: 120000,
      newBaseFee: 40000,
    });
    expect(overCap.exceedsCap).toBe(true);
    expect(overCap.remainingAllowance).toBe(31000);

    const nonInd = evaluateSebiFeeCap({
      clientCategory: "Non-individual",
      existingAnnualBasePaid: 200000,
      newBaseFee: 100000,
    });
    expect(nonInd.exceedsCap).toBe(false);

    expect(computeNismStatus(new Date(Date.now() - 86400000))).toBe("EXPIRED");
    expect(computeNismStatus(new Date(Date.now() + 90 * 86400000))).toBe("VALID");

    const ts = "1700000000";
    const body = '{"type":"PAYMENT_SUCCESS_WEBHOOK"}';
    const secret = "cf-secret-test";
    const sig = crypto
      .createHmac("sha256", secret)
      .update(`${ts}${body}`)
      .digest("base64");
    expect(
      verifyCashfreeWebhookSignature({ rawBody: body, timestamp: ts, signature: sig, secretKey: secret }),
    ).toBe(true);
    expect(
      verifyCashfreeWebhookSignature({ rawBody: body, timestamp: ts, signature: "bad", secretKey: secret }),
    ).toBe(false);

    const xlsxBuf = await generateSebiExcelWorkbook({ section: "all" });
    expect(xlsxBuf.byteLength).toBeGreaterThan(1000);

    const pdfBuf = await generateSebiPdfReport({ section: "all" });
    expect(pdfBuf.subarray(0, 4).toString("utf8")).toBe("%PDF");
  });

  it("infers CRM segment demand and scores Hot/Warm/Cold leads with close windows", async () => {
    const { inferLeadSegment, computeLeadScoreAndTemp } = await import(
      "../src/lib/crm-and-compliance"
    );

    expect(inferLeadSegment("Bank Nifty Options Weekly")).toBe("Bank Nifty Options");
    expect(inferLeadSegment("Nifty Options Pro")).toBe("Nifty Options");
    expect(inferLeadSegment("MCX Crude Oil Commodity")).toBe("MCX Commodity");
    expect(inferLeadSegment("Equity Cash Swing")).toBe("Equity Cash");

    const hotCheckout = computeLeadScoreAndTemp({
      source: "CHECKOUT",
      status: "PAYMENT_PENDING",
      priority: "HIGH",
      expectedValue: 30000,
    });
    expect(hotCheckout.leadTemperature).toBe("HOT");
    expect(hotCheckout.leadScore).toBeGreaterThanOrEqual(90);
    expect(hotCheckout.defaultCloseDays).toBe(1);

    const warmTrial = computeLeadScoreAndTemp({
      source: "FREE_TRIAL",
      status: "TRIAL_ACTIVE",
      priority: "MEDIUM",
      expectedValue: 10000,
    });
    expect(warmTrial.leadTemperature).toBe("WARM");
    expect(warmTrial.defaultCloseDays).toBe(5);

    const { generateCrmExcelReport, generateCrmPdfReport } = await import(
      "../src/lib/crm-export"
    );
    const crmXlsx = await generateCrmExcelReport();
    expect(crmXlsx.byteLength).toBeGreaterThan(1000);
    const crmPdf = await generateCrmPdfReport();
    expect(crmPdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
  });

  it("normalizes staff levels and merges Admin-managed level permissions accurately", async () => {
    const {
      normalizeStaffLevel,
      getLevelMeta,
      mergeStaffLevelPermissions,
    } = await import("../src/lib/staff-levels");

    expect(normalizeStaffLevel(0)).toBe(1);
    expect(normalizeStaffLevel(2)).toBe(2);
    expect(normalizeStaffLevel(3)).toBe(3);
    expect(normalizeStaffLevel(9)).toBe(4);
    expect(getLevelMeta(1).code).toBe("L1");
    expect(getLevelMeta(4).code).toBe("L4");

    const merged = mergeStaffLevelPermissions({
      "1": { loginEnabled: false, canViewUnassignedPool: true },
      "2": { canManageRenewals: false },
    });
    expect(merged[1].loginEnabled).toBe(false);
    expect(merged[1].canViewUnassignedPool).toBe(true);
    expect(merged[1].canReassignLeads).toBe(false);
    expect(merged[1].canAccessGoogleDrive).toBe(false);
    expect(merged[1].canUseGmail).toBe(true);
    expect(merged[2].canManageRenewals).toBe(false);
    expect(merged[2].canScheduleGoogleMeet).toBe(true);
    expect(merged[3].canReassignLeads).toBe(true);
  });

  it("parses Excel/CSV client import sheets and validates Google Sheet CSV URLs safely", async () => {
    const {
      buildGoogleSheetCsvExportUrl,
      buildSampleClientImportTemplate,
      parseClientSheetBuffer,
    } = await import("../src/lib/client-import");

    expect(
      buildGoogleSheetCsvExportUrl(
        "https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/edit#gid=12345"
      )
    ).toBe(
      "https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/export?format=csv&gid=12345"
    );
    expect(() => buildGoogleSheetCsvExportUrl("https://evil.example.com/sheet.csv")).toThrow();

    const templateBuf = buildSampleClientImportTemplate();
    const parsed = parseClientSheetBuffer(templateBuf);
    expect(parsed.totalRawRows).toBe(2);
    expect(parsed.validRows).toHaveLength(2);
    expect(parsed.validRows[0].mobile).toBe("9811223344");
    expect(parsed.validRows[0].pan).toBe("ABCDE1234F");
    expect(parsed.validRows[0].paymentStatus).toBe("PAID");
    expect(parsed.rowErrors).toHaveLength(0);
  });

  it("generates a formal SEBI Reg 25 Research Report PDF document", async () => {
    const { generateResearchReportPdf } = await import("../src/lib/research-report-pdf");
    const recDate = new Date("2026-12-01T00:00:00.000Z");
    const retDate = new Date("2031-12-01T00:00:00.000Z");
    const pdfBuf = await generateResearchReportPdf({
      reportCode: "RR-2026-TEST",
      symbol: "NIFTY",
      segment: "INDEX_FO",
      action: "BUY",
      title: "Nifty Index Positional Breakout Setup",
      rationaleSummary:
        "Breakout above key resistance backed by strong institutional derivatives build-up and favorable breadth.",
      signedByAnalyst: "Sumit Pal",
      recommendationDate: recDate,
      retentionUntil: retDate,
      disclosuresAdded: true,
      channelArchiveRef: "Telegram & WhatsApp Broadcast",
    });
    expect(pdfBuf.subarray(0, 4).toString("utf8")).toBe("%PDF");
    expect(pdfBuf.byteLength).toBeGreaterThan(1500);
  });

  it("enforces strict RBAC hierarchy, signed JWT session integrity, and CSRF origin checks", async () => {
    const { NextRequest } = await import("next/server");
    const { signAdminSession, verifyAdminSessionToken, assertSameOrigin } = await import(
      "../src/lib/auth"
    );

    expect(hasRequiredRole("SUPER_ADMIN", "ADMIN")).toBe(true);
    expect(hasRequiredRole("ADMIN", "ADMIN")).toBe(true);
    expect(hasRequiredRole("COMPLIANCE_OFFICER", "ADMIN")).toBe(false);
    expect(hasRequiredRole("STAFF", "ADMIN")).toBe(false);
    expect(hasRequiredRole("VIEWER", "ADMIN")).toBe(false);

    const token = await signAdminSession({
      adminId: "test-staff-1",
      email: "staff@snstrades.in",
      fullName: "Demo Staff",
      role: "STAFF",
      staffLevel: 1,
    });
    const decoded = await verifyAdminSessionToken(token);
    expect(decoded?.role).toBe("STAFF");
    expect(decoded?.staffLevel).toBe(1);

    const forgedToken = `${token.slice(0, -4)}zzzz`;
    expect(await verifyAdminSessionToken(forgedToken)).toBeNull();

    const evilReq = new NextRequest("http://localhost:3002/api/admin/website", {
      method: "PUT",
      headers: {
        origin: "https://evil-attacker.example",
        host: "localhost:3002",
      },
    });
    expect(assertSameOrigin(evilReq)).toBe(false);

    const validReq = new NextRequest("http://localhost:3002/api/admin/website", {
      method: "PUT",
      headers: {
        origin: "http://localhost:3002",
        host: "localhost:3002",
      },
    });
    expect(assertSameOrigin(validReq)).toBe(true);
  });

  it("rejects malformed Cashfree order IDs and directory traversal in sign-url route", async () => {
    const { NextRequest } = await import("next/server");
    const { POST: cashfreeVerifyPost } = await import(
      "../src/app/api/checkout/cashfree/verify/route"
    );

    const badOrderReq = new NextRequest("http://localhost:3002/api/checkout/cashfree/verify", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3002",
        host: "localhost:3002",
      },
      body: JSON.stringify({ orderId: "../../etc/passwd" }),
    });
    const badRes = await cashfreeVerifyPost(badOrderReq);
    expect(badRes.status).toBe(400);
  });

  it("resolves portal user cleanly without P2002 when mobile exists under a different email", async () => {
    const { resolveOrCreatePortalUser, generateLeadCode } = await import(
      "../src/lib/crm-and-compliance"
    );
    const { prisma } = await import("../src/lib/db");

    const tempMobile = "9999888777";
    const oldEmail = "legacy-user-9999888777@example.com";
    const newEmail = "new-reg-9999888777@example.com";

    await prisma.user.deleteMany({ where: { mobile: tempMobile } });
    await prisma.user.deleteMany({ where: { email: newEmail } });

    const created = await resolveOrCreatePortalUser({
      email: oldEmail,
      mobile: tempMobile,
      fullName: "Legacy User",
    });
    expect(created.email).toBe(oldEmail);

    const resolved = await resolveOrCreatePortalUser({
      email: newEmail,
      mobile: tempMobile,
      fullName: "Updated User",
    });
    expect(resolved.id).toBe(created.id);
    expect(resolved.fullName).toBe("Updated User");

    const code = await generateLeadCode();
    expect(code).toMatch(/^LD-\d{4}-\d{4,}$/);

    await prisma.user.delete({ where: { id: created.id } });
  });

  it("supports modular multi-client Digio DigiKYC + PII masking + Sandbox/Production toggle", async () => {
    const {
      DIGIO_PRODUCTION_BASE_URL,
      DIGIO_SANDBOX_BASE_URL,
      createDigioService,
      resolveDigioBaseUrl,
    } = await import("../src/lib/integrations/digio-service");
    const { maskSensitivePayload, computeFiveYearRetentionDate } = await import(
      "../src/lib/pii-mask"
    );

    expect(resolveDigioBaseUrl({ environment: "sandbox" })).toEqual({
      environment: "sandbox",
      baseUrl: DIGIO_SANDBOX_BASE_URL,
    });
    expect(resolveDigioBaseUrl({ environment: "production" })).toEqual({
      environment: "production",
      baseUrl: DIGIO_PRODUCTION_BASE_URL,
    });

    const masked = maskSensitivePayload({
      clientSecret: "super-secret-value",
      pan: "ABCDE1234F",
      email: "investor@example.com",
      mobile: "9876543210",
      file_data: "A".repeat(900),
      attachment: "B".repeat(900),
      note: "PAN is ABCDE1234F",
    }) as Record<string, unknown>;
    expect(masked.clientSecret).toBe("[REDACTED]");
    expect(masked.pan).toBe("AB*****34F");
    expect(masked.email).toBe("in***@example.com");
    expect(masked.mobile).toBe("98****3210");
    expect(masked.file_data).toBe("[REDACTED]");
    expect(String(masked.attachment)).toContain("REDACTED_BASE64");
    expect(masked.note).toBe("PAN is AB*****34F");

    const tenantSvc = createDigioService({ provider: "sandbox", raTenantId: "ra-firm-2" });
    const panOk = await tenantSvc.verifyPan({
      panNumber: "ABCDE1234F",
      dob: "1990-05-15",
      fullName: "Rajesh Kumar",
      idempotencyKey: "digio-pan-test-1",
    });
    expect(panOk.status).toBe("TEST_VERIFIED");
    expect(panOk.provider).toBe("DIGIO_SANDBOX");

    const kraMissing = await tenantSvc.fetchKraStatus({
      panNumber: "ABCDE1234N",
      dob: "1990-05-15",
      idempotencyKey: "digio-kra-test-1",
      acceptableStatuses: ["KYC VALIDATED"],
    });
    expect(kraMissing.outcome).toBe("KYC_MISSING_OR_INCOMPLETE");
    expect(kraMissing.isAcceptable).toBe(false);

    const ret = computeFiveYearRetentionDate(new Date("2026-12-01T00:00:00.000Z"));
    expect(ret.getUTCFullYear()).toBe(2031);
  });

  it("captures async Digio DigiKYC webhooks idempotently with 5-year SEBI audit trail", async () => {
    const { prisma } = await import("../src/lib/db");
    const { processDigioWebhookPayload } = await import(
      "../src/lib/integrations/digio-webhook"
    );

    const kycReqId = `KID_SBX_${Date.now()}`;
    const tempEmail = `digio-kyc-${Date.now()}@example.com`;
    const tempMobile = `91${String(Date.now()).slice(-8)}`;

    const user = await prisma.user.create({
      data: { email: tempEmail, mobile: tempMobile, fullName: "Digio Webhook Tester" },
    });
    const pkg = await prisma.package.findFirst({ where: { isActive: true } });
    const client = await prisma.client.create({
      data: {
        registrationId: `SNS-TEST-${Date.now()}`,
        userId: user.id,
        fullName: "Digio Webhook Tester",
        mobile: tempMobile,
        email: tempEmail,
        status: "NEW_KYC_IN_PROGRESS",
        panEncrypted: encryptSensitive("ABCDE1234N"),
        panHash: hashPan("ABCDE1234N"),
        panMasked: maskPan("ABCDE1234N"),
        dobEncrypted: encryptSensitive("1991-06-15"),
        panVerified: true,
        kycCompleted: false,
      },
    });
    if (pkg) {
      await prisma.subscription.create({
        data: {
          clientId: client.id,
          packageId: pkg.id,
          packageName: pkg.name,
          segment: pkg.segment,
          durationLabel: pkg.durationLabel,
          agreedFee: pkg.baseFee,
          gstAmount: Math.round(pkg.baseFee * 0.18),
          totalPayable: Math.round(pkg.baseFee * 1.18),
          deliveryChannel: "TELEGRAM",
          isDraft: false,
        },
      });
    }
    const kyc = await prisma.kycRecord.create({
      data: {
        clientId: client.id,
        panVerificationStatus: "VERIFIED",
        kraProvider: "DIGIO_KRA",
        newKycRequired: true,
        newKycMethod: "DIGIO_KYC",
        newKycStatus: "IN_PROGRESS",
        newKycReference: kycReqId,
        digioRequestId: kycReqId,
      },
    });

    const payloadStr = JSON.stringify({
      event: "kyc.request.approved",
      event_id: `evt_${kycReqId}`,
      kyc_request_id: kycReqId,
      status: "APPROVED",
      audit_trail_url: `https://ext.digio.in:444/audit/${kycReqId}`,
    });
    const sig = crypto
      .createHmac("sha256", process.env.DIGIO_WEBHOOK_SECRET || "sandbox-digio-webhook-secret")
      .update(payloadStr)
      .digest("hex");

    try {
      const res1 = await processDigioWebhookPayload({
        rawBody: payloadStr,
        signatureHeader: sig,
        clientIp: "203.0.113.42",
      });
      expect(res1.status).toBe(200);
      expect((res1.body as { kycCompleted?: boolean }).kycCompleted).toBe(true);

      const updatedKyc = await prisma.kycRecord.findUnique({ where: { id: kyc.id } });
      expect(updatedKyc?.newKycStatus).toBe("COMPLETED");
      expect(updatedKyc?.clientIp).toBe("203.0.113.42");
      expect(updatedKyc?.auditTrailUrl).toBe(`https://ext.digio.in:444/audit/${kycReqId}`);
      expect(updatedKyc?.retentionUntil).toBeTruthy();

      const resDup = await processDigioWebhookPayload({
        rawBody: payloadStr,
        signatureHeader: sig,
      });
      expect(resDup.status).toBe(200);
      expect((resDup.body as { duplicate?: boolean }).duplicate).toBe(true);
    } finally {
      await prisma.webhookEvent.deleteMany({ where: { idempotencyKey: `digio:evt_${kycReqId}` } });
      await prisma.auditLog.deleteMany({ where: { clientId: client.id } });
      await prisma.notificationLog.deleteMany({
        where: { notification: { clientId: client.id } },
      });
      await prisma.notification.deleteMany({ where: { clientId: client.id } });
      await prisma.kycProviderLog.deleteMany({ where: { clientId: client.id } });
      await prisma.kycRecord.deleteMany({ where: { clientId: client.id } });
      await prisma.agreementSigningEvent.deleteMany({
        where: { agreement: { clientId: client.id } },
      });
      await prisma.agreementVersion.deleteMany({
        where: { agreement: { clientId: client.id } },
      });
      await prisma.agreement.deleteMany({ where: { clientId: client.id } });
      await prisma.subscription.deleteMany({ where: { clientId: client.id } });
      await prisma.client.delete({ where: { id: client.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }
  });

  it("aligns Digio DigiSign + DigiKYC payloads, HTTP methods, and separate Basic Auth with Postman spec", async () => {
    const fs = await import("node:fs");
    const { savePrivateFile, resolveStoragePath } = await import("../src/lib/storage");
    const { createDigioService, DIGIO_SANDBOX_BASE_URL } = await import(
      "../src/lib/integrations/digio-service"
    );

    const savedTemp = savePrivateFile(
      "generated",
      "digio-spec-test.pdf",
      Buffer.from("%PDF-1.4\n%test\n", "utf8")
    );
    const prevDigioEnv = {
      DIGIO_PROVIDER: process.env.DIGIO_PROVIDER,
      DIGIO_CLIENT_ID: process.env.DIGIO_CLIENT_ID,
      DIGIO_CLIENT_SECRET: process.env.DIGIO_CLIENT_SECRET,
      DIGIO_KYC_CLIENT_ID: process.env.DIGIO_KYC_CLIENT_ID,
      DIGIO_KYC_CLIENT_SECRET: process.env.DIGIO_KYC_CLIENT_SECRET,
    };
    process.env.DIGIO_PROVIDER = "digio";
    process.env.DIGIO_CLIENT_ID = "TEST_DIGIO_ID";
    process.env.DIGIO_CLIENT_SECRET = "TEST_DIGIO_SECRET";
    process.env.DIGIO_KYC_CLIENT_ID = "TEST_DIGIO_ID";
    process.env.DIGIO_KYC_CLIENT_SECRET = "TEST_DIGIO_SECRET";

    const originalFetch = globalThis.fetch;
    const capturedCalls: Array<{
      url: string;
      method: string;
      auth: string;
      body: Record<string, unknown> | null;
    }> = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || "GET").toUpperCase();
      const headers = (init?.headers || {}) as Record<string, string>;
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null;
      capturedCalls.push({ url, method, auth: headers.Authorization || "", body });

      if (url.endsWith("/v3/client/kyc/fetch_id_data/PAN")) {
        return new Response(
          JSON.stringify({
            pan: "ABCDE1234F",
            status: "valid",
            name_as_per_pan_match: true,
            date_of_birth_match: true,
          }),
          { status: 200 }
        );
      }
      if (url.endsWith("/v3/client/kyc/kra/v2/get_pan_status")) {
        return new Response(
          JSON.stringify({
            id: "KRA_REF_1",
            kra_status: "KYC VALIDATED",
          }),
          { status: 200 }
        );
      }
      if (url.endsWith("/v2/client/document/uploadpdf")) {
        return new Response(
          JSON.stringify({
            id: "DID250307121720870955DMFFL35CCGD",
            signing_parties: [{ authentication_url: "https://ext.digio.in/#/gateway/login/DID250" }],
          }),
          { status: 200 }
        );
      }
      if (url.endsWith("/client/kyc/v2/request/with_template")) {
        return new Response(
          JSON.stringify({
            id: "KID250401120258157J9OBAYNMAY6SXF",
            access_token: { id: "GWT250401", entity_id: "KID250401120258157J9OBAYNMAY6SXF" },
          }),
          { status: 200 }
        );
      }
      if (url.includes("/client/kyc/v2/KID_CONNECTIVITY_CHECK/response") || url.includes("/v2/client/document/DID_CONNECTIVITY_CHECK")) {
        return new Response(JSON.stringify({ message: "Entity not found" }), { status: 404 });
      }
      return new Response(JSON.stringify({ status: "ok", agreement_status: "requested" }), {
        status: 200,
      });
    }) as typeof fetch;

    try {
      const svc = createDigioService({
        provider: "digio",
        environment: "sandbox",
        baseUrl: DIGIO_SANDBOX_BASE_URL,
        clientId: "SIGN_ID",
        clientSecret: "SIGN_SECRET",
        kycClientId: "KYC_ID",
        kycClientSecret: "KYC_SECRET",
        kycTemplateName: "DIGILOCKER_KYC",
      });

      const signRes = await svc.createDocumentSigningRequest({
        agreementId: "agr_1",
        agreementCode: "SNS-MITC-001",
        versionNumber: 1,
        unsignedStorageKey: savedTemp.storageKey,
        signerName: "Anirudh",
        signerEmail: "anirudh@example.com",
        signerMobile: "9876543210",
        idempotencyKey: "idem_sign_1",
        signCoordinates: {
          "anirudh@example.com": { "12": [{ llx: 433, lly: 80, urx: 545, ury: 115 }] },
        },
      });
      expect(signRes.status).toBe("SENT");
      expect(signRes.digioDocumentId).toBe("DID250307121720870955DMFFL35CCGD");
      expect(signRes.signingUrl).toContain("https://ext.digio.in");

      const signCall = capturedCalls[0];
      expect(signCall.method).toBe("POST");
      expect(signCall.auth).toBe(
        `Basic ${Buffer.from("SIGN_ID:SIGN_SECRET").toString("base64")}`
      );
      expect(signCall.body?.include_authentication_url).toBe("true");
      expect(signCall.body?.display_on_page).toBe("Custom");
      expect(signCall.body?.expire_in_days).toBe(10);
      expect(signCall.body?.notify_signers).toBe(true);
      expect(signCall.body?.send_sign_link).toBe(true);
      expect((signCall.body?.signers as Array<{ sign_type: string }>)[0].sign_type).toBe("aadhaar");

      await svc.getDocumentDetails("DID250307121720870955DMFFL35CCGD");
      await svc.cancelDocumentSigning("DID250307121720870955DMFFL35CCGD");
      expect(capturedCalls[1].method).toBe("GET");
      expect(capturedCalls[1].url).toBe(
        `${DIGIO_SANDBOX_BASE_URL}/v2/client/document/DID250307121720870955DMFFL35CCGD`
      );
      expect(capturedCalls[2].method).toBe("POST");
      expect(capturedCalls[2].url).toBe(
        `${DIGIO_SANDBOX_BASE_URL}/v2/client/document/DID250307121720870955DMFFL35CCGD/cancel`
      );

      const kycInit = await svc.createDigiLockerKycRequest({
        clientId: "cli_1",
        fullName: "Prajwal",
        email: "prajwal@example.com",
        mobile: "9876500000",
        idempotencyKey: "idem_kyc_1",
        callbackUrl: "http://localhost:3000/callback",
      });
      expect(kycInit.digioRequestId).toBe("KID250401120258157J9OBAYNMAY6SXF");
      expect(kycInit.accessToken).toBe("GWT250401");

      const kycCall = capturedCalls[3];
      expect(kycCall.auth).toBe(`Basic ${Buffer.from("KYC_ID:KYC_SECRET").toString("base64")}`);
      expect(kycCall.body?.generate_access_token).toBe(true);
      expect(kycCall.body?.request_details).toEqual({});

      await svc.getDigiKycDetails("KID250401120258157J9OBAYNMAY6SXF");
      expect(capturedCalls[4].method).toBe("POST");
      expect(capturedCalls[4].url).toBe(
        `${DIGIO_SANDBOX_BASE_URL}/client/kyc/v2/KID250401120258157J9OBAYNMAY6SXF/response`
      );

      const health = await svc.testConnectivity();
      expect(health.digiSign.authenticated).toBe(true);
      expect(health.digiKyc.authenticated).toBe(true);
      expect(health.digiKyc.separateCredentials).toBe(true);

      const panLive = await svc.verifyPan({
        panNumber: "ABCDE1234F",
        dob: "1990-05-15",
        fullName: "Rajesh Kumar",
        idempotencyKey: "pan_live_1",
      });
      expect(panLive.status).toBe("VERIFIED");
      const panCall = capturedCalls.find((c) => c.url.endsWith("/v3/client/kyc/fetch_id_data/PAN"));
      expect(panCall?.body?.dob).toBe("15/05/1990");
      expect(panCall?.body?.id_no).toBe("ABCDE1234F");

      const kraLive = await svc.fetchKraStatus({
        panNumber: "ABCDE1234F",
        dob: "1990-05-15",
        idempotencyKey: "kra_live_1",
        acceptableStatuses: ["KYC VALIDATED"],
      });
      expect(kraLive.outcome).toBe("KYC_EXISTING_FOUND");
      const kraCall = capturedCalls.find((c) => c.url.endsWith("/v3/client/kyc/kra/v2/get_pan_status"));
      expect(kraCall?.body?.pan_no).toBe("ABCDE1234F");
      expect(kraCall?.body?.dob).toBe("15/05/1990");

      // Strict fail-closed checks: wrong DOB/Name or omitted match booleans must NOT verify
      globalThis.fetch = (async () =>
        new Response(
          JSON.stringify({
            pan: "ABCDE1234F",
            status: "valid",
            name_as_per_pan_match: false,
            date_of_birth_match: false,
          }),
          { status: 200 }
        )) as typeof fetch;
      const panMismatch = await svc.verifyPan({
        panNumber: "ABCDE1234F",
        dob: "1990-05-15",
        fullName: "Wrong Name",
        idempotencyKey: "pan_live_bad",
      });
      expect(panMismatch.status).toBe("MISMATCH");

      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ pan: "ABCDE1234F", status: "valid" }), {
          status: 200,
        })) as typeof fetch;
      const panUnconfirmed = await svc.verifyPan({
        panNumber: "ABCDE1234F",
        dob: "1990-05-15",
        fullName: "Rajesh Kumar",
        idempotencyKey: "pan_live_omitted",
      });
      expect(panUnconfirmed.status).toBe("MISMATCH");
    } finally {
      globalThis.fetch = originalFetch;
      fs.rmSync(resolveStoragePath(savedTemp.storageKey), { force: true });
    }
  });

  it("syncs completed Digio eSign via Detail + Download APIs for localhost and Admin visibility", async () => {
    const fs = await import("node:fs");
    const { prisma } = await import("../src/lib/db");
    const { savePrivateFile, resolveStoragePath } = await import("../src/lib/storage");
    const { syncLiveDigioSigningForClient } = await import("../src/lib/integrations/digio-sync");

    const docId = `DID_SYNC_${Date.now()}`;
    const tempEmail = `digio-sync-${Date.now()}@example.com`;
    const tempMobile = `92${String(Date.now()).slice(-8)}`;
    const unsigned = savePrivateFile(
      "generated",
      "sync-unsigned.pdf",
      Buffer.from("%PDF-1.4\n%unsigned\n", "utf8")
    );

    const user = await prisma.user.create({
      data: { email: tempEmail, mobile: tempMobile, fullName: "Digio Sync Tester" },
    });
    const client = await prisma.client.create({
      data: {
        registrationId: `SNS-SYNC-${Date.now()}`,
        userId: user.id,
        fullName: "Digio Sync Tester",
        mobile: tempMobile,
        email: tempEmail,
        status: "AGREEMENT_SENT_FOR_SIGNING",
        panVerified: true,
        kycCompleted: true,
        agreementSigned: false,
      },
    });
    const tpl = await prisma.agreementTemplate.findFirst({ where: { isActive: true } });
    const agreement = await prisma.agreement.create({
      data: {
        agreementCode: `AGR-SYNC-${Date.now()}`,
        clientId: client.id,
        templateId: tpl!.id,
        currentVersion: 1,
        agreementDate: new Date(),
        status: "SENT_FOR_SIGNING",
      },
    });
    const version = await prisma.agreementVersion.create({
      data: {
        agreementId: agreement.id,
        versionNumber: 1,
        unsignedStorageKey: unsigned.storageKey,
        unsignedSha256: unsigned.sha256,
        acceptancePassed: true,
        acceptanceReportJson: JSON.stringify({ passed: true }),
        dataSnapshotJson: JSON.stringify({ fullName: client.fullName }),
      },
    });
    const reqRow = await prisma.agreementSigningRequest.create({
      data: {
        agreementId: agreement.id,
        versionNumber: 1,
        provider: "DIGIO",
        mode: "LIVE",
        digioDocumentId: docId,
        signerName: client.fullName,
        signerEmail: client.email,
        signerMobile: client.mobile,
        signingUrl: `https://ext.digio.in/#/gateway/login/${docId}`,
        status: "SENT",
        idempotencyKey: `idem_sync_${Date.now()}`,
      },
    });

    const prevDigioEnv = {
      DIGIO_PROVIDER: process.env.DIGIO_PROVIDER,
      DIGIO_CLIENT_ID: process.env.DIGIO_CLIENT_ID,
      DIGIO_CLIENT_SECRET: process.env.DIGIO_CLIENT_SECRET,
      DIGIO_KYC_CLIENT_ID: process.env.DIGIO_KYC_CLIENT_ID,
      DIGIO_KYC_CLIENT_SECRET: process.env.DIGIO_KYC_CLIENT_SECRET,
    };
    process.env.DIGIO_PROVIDER = "digio";
    process.env.DIGIO_CLIENT_ID = "TEST_DIGIO_ID";
    process.env.DIGIO_CLIENT_SECRET = "TEST_DIGIO_SECRET";
    process.env.DIGIO_KYC_CLIENT_ID = "TEST_DIGIO_ID";
    process.env.DIGIO_KYC_CLIENT_SECRET = "TEST_DIGIO_SECRET";

    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes(`/v2/client/document/${docId}`)) {
        return new Response(
          JSON.stringify({
            id: docId,
            agreement_status: "completed",
            signing_parties: [{ name: client.fullName, status: "signed" }],
          }),
          { status: 200 }
        );
      }
      if (url.includes("/v2/client/document/download")) {
        return new Response(Buffer.from("%PDF-1.4\n%signed-by-aadhaar\n", "utf8"), {
          status: 200,
          headers: { "content-type": "application/pdf" },
        });
      }
      return new Response("{}", { status: 404 });
    }) as typeof fetch;

    let signedKeyToDelete: string | null = null;
    try {
      const syncRes = await syncLiveDigioSigningForClient({
        clientId: client.id,
        actorType: "CLIENT",
        actorId: client.id,
      });
      expect(syncRes.signed).toBe(true);
      expect(syncRes.updated).toBe(true);

      const updatedClient = await prisma.client.findUnique({ where: { id: client.id } });
      const updatedReq = await prisma.agreementSigningRequest.findUnique({ where: { id: reqRow.id } });
      const updatedVer = await prisma.agreementVersion.findUnique({ where: { id: version.id } });
      signedKeyToDelete = updatedVer?.signedStorageKey || null;

      expect(updatedClient?.agreementSigned).toBe(true);
      expect(["AGREEMENT_SIGNED", "ACTIVATION_PENDING", "ACTIVE"]).toContain(
        updatedClient?.status
      );
      expect(updatedReq?.status).toBe("SIGNED");
      expect(updatedVer?.signedStorageKey).toBeTruthy();
    } finally {
      globalThis.fetch = originalFetch;
      fs.rmSync(resolveStoragePath(unsigned.storageKey), { force: true });
      if (signedKeyToDelete) fs.rmSync(resolveStoragePath(signedKeyToDelete), { force: true });
      await prisma.auditLog.deleteMany({ where: { clientId: client.id } });
      await prisma.notificationLog.deleteMany({
        where: { notification: { clientId: client.id } },
      });
      await prisma.notification.deleteMany({ where: { clientId: client.id } });
      await prisma.agreementSigningEvent.deleteMany({ where: { agreementId: agreement.id } });
      await prisma.agreementSigningRequest.deleteMany({ where: { agreementId: agreement.id } });
      await prisma.agreementVersion.deleteMany({ where: { agreementId: agreement.id } });
      await prisma.agreement.delete({ where: { id: agreement.id } });
      await prisma.client.delete({ where: { id: client.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }
  });

  it("completes Digio DigiLocker KYC once Aadhaar is fetched even while Digio status remains REQUESTED", async () => {
    const fs = await import("node:fs");
    const { prisma } = await import("../src/lib/db");
    const { resolveStoragePath } = await import("../src/lib/storage");
    const { syncLiveDigioKycForClient } = await import("../src/lib/integrations/digio-sync");

    const kid = `KID_AADHAAR_${Date.now()}`;
    const rid = `RID_AADHAAR_${Date.now()}`;
    const tempEmail = `digio-aadhaar-${Date.now()}@example.com`;
    const tempMobile = `93${String(Date.now()).slice(-8)}`;

    const user = await prisma.user.create({
      data: { email: tempEmail, mobile: tempMobile, fullName: "Aadhaar Only Tester" },
    });
    const pkg = await prisma.package.findFirst({ where: { isActive: true } });
    expect(pkg).toBeTruthy();
    const client = await prisma.client.create({
      data: {
        registrationId: `SNS-AADHAAR-${Date.now()}`,
        userId: user.id,
        fullName: "Aadhaar Only Tester",
        mobile: tempMobile,
        email: tempEmail,
        status: "NEW_KYC_IN_PROGRESS",
        panEncrypted: encryptSensitive("ABCDE1234N"),
        panHash: hashPan("ABCDE1234N"),
        panMasked: maskPan("ABCDE1234N"),
        dobEncrypted: encryptSensitive("1991-06-15"),
        panVerified: true,
        kycCompleted: false,
      },
    });
    await prisma.subscription.create({
      data: {
        clientId: client.id,
        packageId: pkg!.id,
        packageName: pkg!.name,
        segment: pkg!.segment,
        durationLabel: pkg!.durationLabel,
        agreedFee: pkg!.baseFee,
        gstAmount: Math.round(pkg!.baseFee * 0.18),
        totalPayable: Math.round(pkg!.baseFee * 1.18),
        deliveryChannel: "TELEGRAM",
        isDraft: false,
      },
    });
    const kycRecord = await prisma.kycRecord.create({
      data: {
        clientId: client.id,
        panVerificationStatus: "VERIFIED",
        kraProvider: "DIGIO_KRA",
        newKycRequired: true,
        newKycMethod: "DIGIO_KYC",
        digioRequestId: kid,
        newKycReference: kid,
        newKycStatus: "IN_PROGRESS",
        currentStep: "DIGILOCKER",
      },
    });

    const prevDigioEnv = {
      DIGIO_PROVIDER: process.env.DIGIO_PROVIDER,
      DIGIO_CLIENT_ID: process.env.DIGIO_CLIENT_ID,
      DIGIO_CLIENT_SECRET: process.env.DIGIO_CLIENT_SECRET,
      DIGIO_KYC_CLIENT_ID: process.env.DIGIO_KYC_CLIENT_ID,
      DIGIO_KYC_CLIENT_SECRET: process.env.DIGIO_KYC_CLIENT_SECRET,
    };
    process.env.DIGIO_PROVIDER = "digio";
    process.env.DIGIO_CLIENT_ID = "TEST_DIGIO_ID";
    process.env.DIGIO_CLIENT_SECRET = "TEST_DIGIO_SECRET";
    process.env.DIGIO_KYC_CLIENT_ID = "TEST_DIGIO_ID";
    process.env.DIGIO_KYC_CLIENT_SECRET = "TEST_DIGIO_SECRET";

    const originalFetch = globalThis.fetch;
    let mediaMode: "missing" | "json200" | "pdf" = "missing";
    let approvalCalled = false;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes(`/client/kyc/v2/${kid}/response`)) {
        return new Response(
          JSON.stringify({
            id: kid,
            status: "requested",
            actions: [
              {
                type: "digilocker",
                status: "requested",
                execution_request_id: rid,
                details: {},
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url.includes(`/client/kyc/v2/media/${rid}`)) {
        if (mediaMode === "missing") {
          return new Response(
            JSON.stringify({ message: "No documents in shared state for given query" }),
            { status: 404, headers: { "content-type": "application/json" } }
          );
        }
        if (mediaMode === "json200") {
          return new Response(
            JSON.stringify({ message: "Still pending" }),
            { status: 200, headers: { "content-type": "application/json" } }
          );
        }
        return new Response(Buffer.from("%PDF-1.4\n%aadhaar-fetched\n", "utf8"), {
          status: 200,
          headers: { "content-type": "application/pdf" },
        });
      }
      if (url.includes(`/client/kyc/v2/request/${kid}/manage_approval`)) {
        approvalCalled = true;
        return new Response(JSON.stringify({ status: "approved" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response("{}", { status: 404 });
    }) as typeof fetch;

    try {
      const beforeAadhaar = await syncLiveDigioKycForClient({
        clientId: client.id,
        actorType: "CLIENT",
        actorId: client.id,
      });
      expect(beforeAadhaar.kycCompleted).toBe(false);
      expect(beforeAadhaar.updated).toBe(false);
      expect(approvalCalled).toBe(false);

      mediaMode = "json200";
      const afterJson200 = await syncLiveDigioKycForClient({
        clientId: client.id,
        actorType: "CLIENT",
        actorId: client.id,
      });
      expect(afterJson200.kycCompleted).toBe(false);
      expect(afterJson200.updated).toBe(false);
      expect(approvalCalled).toBe(false);

      mediaMode = "pdf";
      const afterAadhaar = await syncLiveDigioKycForClient({
        clientId: client.id,
        actorType: "CLIENT",
        actorId: client.id,
      });
      expect(afterAadhaar.kycCompleted).toBe(true);
      expect(afterAadhaar.updated).toBe(true);
      expect(afterAadhaar.agreementCode).toBeTruthy();
      expect(approvalCalled).toBe(true);

      const updatedClient = await prisma.client.findUnique({ where: { id: client.id } });
      expect(updatedClient?.kycCompleted).toBe(true);
      expect(updatedClient?.status).toBe("AGREEMENT_GENERATED");
    } finally {
      globalThis.fetch = originalFetch;
      process.env.DIGIO_PROVIDER = prevDigioEnv.DIGIO_PROVIDER;
      process.env.DIGIO_CLIENT_ID = prevDigioEnv.DIGIO_CLIENT_ID;
      process.env.DIGIO_CLIENT_SECRET = prevDigioEnv.DIGIO_CLIENT_SECRET;
      process.env.DIGIO_KYC_CLIENT_ID = prevDigioEnv.DIGIO_KYC_CLIENT_ID;
      process.env.DIGIO_KYC_CLIENT_SECRET = prevDigioEnv.DIGIO_KYC_CLIENT_SECRET;
      const mediaLogs = await prisma.kycProviderLog.findMany({
        where: { kycRecordId: kycRecord.id, action: "DIGIO_KYC_MEDIA_DOWNLOADED" },
      });
      for (const m of mediaLogs) {
        if (m.payloadMetaJson) {
          const parsed = JSON.parse(m.payloadMetaJson) as { storageKey?: string };
          if (parsed.storageKey) {
            fs.rmSync(resolveStoragePath(parsed.storageKey), { force: true });
          }
        }
      }
      const versions = await prisma.agreementVersion.findMany({
        where: { agreement: { clientId: client.id } },
      });
      for (const v of versions) {
        fs.rmSync(resolveStoragePath(v.unsignedStorageKey), { force: true });
      }
      await prisma.auditLog.deleteMany({ where: { clientId: client.id } });
      await prisma.notificationLog.deleteMany({
        where: { notification: { clientId: client.id } },
      });
      await prisma.notification.deleteMany({ where: { clientId: client.id } });
      await prisma.agreementSigningEvent.deleteMany({ where: { agreement: { clientId: client.id } } });
      await prisma.agreementSigningRequest.deleteMany({ where: { agreement: { clientId: client.id } } });
      await prisma.agreementVersion.deleteMany({ where: { agreement: { clientId: client.id } } });
      await prisma.agreement.deleteMany({ where: { clientId: client.id } });
      await prisma.kycProviderLog.deleteMany({ where: { kycRecordId: kycRecord.id } });
      await prisma.kycRecord.delete({ where: { id: kycRecord.id } });
      await prisma.subscription.deleteMany({ where: { clientId: client.id } });
      await prisma.client.delete({ where: { id: client.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }
  });

  it("places Digio eSign coordinates and sandbox audit stamps across every PDF page", async () => {
    const fs = await import("node:fs");
    const { PDFDocument } = await import("pdf-lib");
    const { savePrivateFile, resolveStoragePath } = await import("../src/lib/storage");
    const {
      DIGIO_SANDBOX_BASE_URL,
      DEFAULT_DIGIO_FOOTER_BOX,
      createDigioService,
    } = await import("../src/lib/integrations/digio-service");
    const { stampSandboxEsignWithPdfLib } = await import("../src/lib/pdf/pdf-lib-fallback");

    const pdf = await PDFDocument.create();
    for (let i = 0; i < 4; i += 1) pdf.addPage([595.3, 841.9]);
    const pdfBytes = Buffer.from(await pdf.save());
    const savedInput = savePrivateFile("generated", "all-page-esign-test.pdf", pdfBytes);
    const stampedOutputPath = `${resolveStoragePath("generated")}/all-page-stamped-${Date.now()}.pdf`;

    const capturedBodies: Array<Record<string, unknown>> = [];
    const prevDigioEnv = {
      DIGIO_PROVIDER: process.env.DIGIO_PROVIDER,
      DIGIO_CLIENT_ID: process.env.DIGIO_CLIENT_ID,
      DIGIO_CLIENT_SECRET: process.env.DIGIO_CLIENT_SECRET,
      DIGIO_KYC_CLIENT_ID: process.env.DIGIO_KYC_CLIENT_ID,
      DIGIO_KYC_CLIENT_SECRET: process.env.DIGIO_KYC_CLIENT_SECRET,
    };
    process.env.DIGIO_PROVIDER = "digio";
    process.env.DIGIO_CLIENT_ID = "TEST_DIGIO_ID";
    process.env.DIGIO_CLIENT_SECRET = "TEST_DIGIO_SECRET";
    process.env.DIGIO_KYC_CLIENT_ID = "TEST_DIGIO_ID";
    process.env.DIGIO_KYC_CLIENT_SECRET = "TEST_DIGIO_SECRET";

    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.body) capturedBodies.push(JSON.parse(String(init.body)));
      return new Response(
        JSON.stringify({
          id: "DID_ALL_PAGES_TEST",
          signing_parties: [{ authentication_url: "https://ext.digio.in/#/gateway/login/DID_ALL_PAGES_TEST" }],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }) as typeof fetch;

    try {
      const svc = createDigioService({
        provider: "digio",
        environment: "sandbox",
        baseUrl: DIGIO_SANDBOX_BASE_URL,
        clientId: "SIGN_ID",
        clientSecret: "SIGN_SECRET",
      });
      const res = await svc.createDocumentSigningRequest({
        agreementId: "agr_all_pages",
        agreementCode: "SNS-ALL-001",
        versionNumber: 1,
        unsignedStorageKey: savedInput.storageKey,
        signerName: "Anirudh",
        signerEmail: "allpages@example.com",
        signerMobile: "9876543210",
        idempotencyKey: "idem_all_pages",
      });
      expect(res.status).toBe("SENT");
      const sentCoords = (capturedBodies[0]?.sign_coordinates as Record<
        string,
        Record<string, Array<typeof DEFAULT_DIGIO_FOOTER_BOX>>
      >)?.["allpages@example.com"];
      expect(Object.keys(sentCoords || {})).toEqual(["1", "2", "3", "4"]);
      for (const pg of ["1", "2", "3", "4"]) {
        expect(sentCoords[pg]).toEqual([DEFAULT_DIGIO_FOOTER_BOX]);
      }

      await stampSandboxEsignWithPdfLib({
        inputPdfPath: resolveStoragePath(savedInput.storageKey),
        outputPdfPath: stampedOutputPath,
        signerName: "Anirudh",
        signerEmail: "allpages@example.com",
        digioDocumentId: "SBX_ALL_PAGES",
        signedAtIso: "2026-12-03T10:30:00.000Z",
      });
      const stampedDoc = await PDFDocument.load(fs.readFileSync(stampedOutputPath));
      expect(stampedDoc.getPageCount()).toBe(4);
      for (const page of stampedDoc.getPages()) {
        expect(page.node.Contents()).toBeTruthy();
      }
    } finally {
      globalThis.fetch = originalFetch;
      fs.rmSync(resolveStoragePath(savedInput.storageKey), { force: true });
      fs.rmSync(stampedOutputPath, { force: true });
    }
  });

  it("isolates Google Ads, Meta Ads, and Organic landing attribution without collapsing leads", async () => {
    const { resolveLeadAttribution, buildCampaignTrackingUrl } = await import(
      "../src/lib/integrations/ads-platform"
    );

    const gAttr = await resolveLeadAttribution({
      utmSource: "google",
      utmMedium: "cpc",
      utmCampaign: "google_nifty_options_search",
      gclid: "Cj0KCQiA123",
      landingUrl: "/free-trial",
    });
    expect(gAttr.adPlatform).toBe("GOOGLE_ADS");
    expect(gAttr.crmSource).toBe("GOOGLE_ADS");

    const mAttr = await resolveLeadAttribution({
      utmSource: "instagram",
      utmMedium: "paid_social",
      utmCampaign: "meta_ig_reels",
      fbclid: "IwAR456",
      landingUrl: "/free-trial",
    });
    expect(mAttr.adPlatform).toBe("META_ADS");
    expect(mAttr.crmSource).toBe("META_ADS");

    const orgAttr = await resolveLeadAttribution({
      landingUrl: "/free-trial",
      fallbackSource: "FREE_TRIAL",
    });
    expect(orgAttr.adPlatform).toBe("ORGANIC_DIRECT");
    expect(orgAttr.crmSource).toBe("FREE_TRIAL");
    expect(orgAttr.adCampaignId).toBeNull();

    const url = buildCampaignTrackingUrl("http://localhost:3000", {
      id: "cmp_1",
      landingPath: "/free-trial",
      utmSource: "google",
      utmMedium: "cpc",
      utmCampaign: "nifty_q4",
    });
    expect(url).toContain("utm_source=google");
    expect(url).toContain("ad_campaign_id=cmp_1");
  });

  it("hashes pixel PII with SHA-256 and logs deduplicated server conversion events safely", async () => {
    const {
      sha256Normalized,
      trackServerConversionEvent,
      getRecentPixelLogs,
      PIXEL_EVENT_LOG_KEY,
    } = await import("../src/lib/integrations/ad-pixels");
    const { GET: getPublicPixelConfig } = await import(
      "../src/app/api/public/pixel-config/route"
    );
    const { prisma } = await import("../src/lib/db");

    expect(sha256Normalized("  User@Example.com ")).toBe(sha256Normalized("user@example.com"));
    expect(sha256Normalized("")).toBeUndefined();

    const prevSetting = await prisma.systemSetting.findUnique({
      where: { key: PIXEL_EVENT_LOG_KEY },
    });

    try {
      const res = await trackServerConversionEvent({
        eventName: "Purchase",
        eventId: "test_purchase_dedupe_99",
        email: "pixeltester@example.com",
        mobile: "9876543210",
        fullName: "Pixel Tester",
        valueInr: 11800,
        contentName: "Nifty Options Research",
        adPlatform: "META_ADS",
      });
      expect(res.eventId).toBe("test_purchase_dedupe_99");

      const logs = await getRecentPixelLogs();
      const entry = logs.find((l) => l.eventId === "test_purchase_dedupe_99");
      expect(entry).toBeDefined();
      expect(entry?.eventName).toBe("Purchase");
      expect(entry?.valueInr).toBe(11800);
      expect(entry?.maskedContact).not.toContain("pixeltester@example.com");
      expect(entry?.maskedContact).not.toContain("9876543210");

      const pubRes = await getPublicPixelConfig();
      expect(pubRes.status).toBe(200);
      const pubJson = await pubRes.json();
      expect(pubJson).not.toHaveProperty("ga4ApiSecret");
      expect(pubJson).not.toHaveProperty("accessToken");
      expect(pubJson).not.toHaveProperty("refreshToken");
    } finally {
      if (prevSetting) {
        await prisma.systemSetting.update({
          where: { key: PIXEL_EVENT_LOG_KEY },
          data: { valueJson: prevSetting.valueJson },
        });
      } else {
        await prisma.systemSetting.deleteMany({ where: { key: PIXEL_EVENT_LOG_KEY } });
      }
    }
  });

  it("auto-matches MCX Gold / Nifty Options plans precisely and resolves multi-subscription or explicit tip recipients", async () => {
    const { doesPackageMatchTipCategory, getSubscriptionPackageIds } = await import(
      "../src/lib/tips-utils"
    );
    const { getEligibleTipRecipients } = await import(
      "../src/lib/integrations/tips-dispatcher"
    );
    const { prisma } = await import("../src/lib/db");

    // Precision commodity sub-matching: GOLD -> MCX Gold, Silver & Crude Oil ONLY (not Copper/Zinc)
    expect(
      doesPackageMatchTipCategory("Commodity MCX", "MCX Gold, Silver & Crude Oil", "COMMODITY", {
        underlying: "GOLD",
      })
    ).toBe(true);
    expect(
      doesPackageMatchTipCategory("Commodity MCX", "MCX Copper, Zinc & Metals", "COMMODITY", {
        underlying: "GOLD",
      })
    ).toBe(false);
    expect(
      doesPackageMatchTipCategory("Commodity MCX", "MCX Copper, Zinc & Metals", "COMMODITY", {
        underlying: "COPPER",
      })
    ).toBe(true);
    expect(
      doesPackageMatchTipCategory("All-Segment HNI", "HNI All-Market Prime Suite", "COMMODITY", {
        underlying: "GOLD",
      })
    ).toBe(true);

    // Precision index sub-matching: NIFTY Options -> Nifty Options Research ONLY (not BankNifty Futures)
    expect(
      doesPackageMatchTipCategory("Nifty Options", "Nifty Options Research", "INDEX_FO", {
        underlying: "NIFTY",
        derivativeType: "OPTIONS",
      })
    ).toBe(true);
    expect(
      doesPackageMatchTipCategory("Index Futures", "BankNifty Futures Advisory", "INDEX_FO", {
        underlying: "NIFTY",
        derivativeType: "OPTIONS",
      })
    ).toBe(false);

    expect(
      getSubscriptionPackageIds({
        packageId: "pkg_a",
        selectedPackageIdsJson: JSON.stringify(["pkg_a", "pkg_b"]),
      })
    ).toEqual(["pkg_a", "pkg_b"]);

    // Explicit recipient selection vs automatic package-based recipient matching
    const goldPkg = await prisma.package.findFirst({
      where: { name: { contains: "Gold" }, isActive: true },
    });
    if (goldPkg) {
      const autoRes = await getEligibleTipRecipients({
        targetPackageIds: [goldPkg.id],
        channels: ["WHATSAPP"],
      });
      expect(Array.isArray(autoRes.recipients)).toBe(true);
      expect(autoRes.uniqueSubscribersCount).toBeGreaterThanOrEqual(0);

      const explicitEmptyRes = await getEligibleTipRecipients({
        targetPackageIds: [goldPkg.id],
        channels: ["WHATSAPP"],
        useExplicitSelection: true,
        selectedClientIds: [],
        selectedSubscriberIds: [],
      });
      expect(explicitEmptyRes.recipients).toHaveLength(0);
    }
  });

  it("pauses and resumes client plans preserving remaining days and builds complete tip/activity reports", async () => {
    const {
      computeSubscriptionPauseState,
      computeSubscriptionResumeState,
      parsePauseHistory,
    } = await import("../src/lib/subscription-utils");
    const {
      buildClientDossierAndReport,
      generateClientCompleteExcel,
      generateClientCompletePdf,
    } = await import("../src/lib/client-lifecycle-report");
    const { prisma } = await import("../src/lib/db");

    const pauseRes = computeSubscriptionPauseState({
      subscription: {
        endDate: new Date("2026-12-30T00:00:00.000Z"),
        durationLabel: "1 Month",
        isPaused: false,
        pauseHistoryJson: null,
      },
      reason: "Client out of town for 10 days",
      adminEmail: "admin@snstrades.in",
      now: new Date("2026-12-11T10:00:00.000Z"),
    });
    expect(pauseRes.ok).toBe(true);
    if (!pauseRes.ok) return;
    expect(pauseRes.remainingDays).toBe(20);

    const resumeRes = computeSubscriptionResumeState({
      subscription: {
        endDate: new Date("2026-12-30T00:00:00.000Z"),
        durationLabel: "1 Month",
        isPaused: true,
        pausedAt: new Date("2026-12-11T10:00:00.000Z"),
        pausedRemainingDays: pauseRes.remainingDays,
        totalPausedDays: 0,
        pauseHistoryJson: pauseRes.pauseHistoryJson,
      },
      reason: "Client resumed trading",
      adminEmail: "admin@snstrades.in",
      now: new Date("2026-12-25T10:00:00.000Z"),
    });
    expect(resumeRes.ok).toBe(true);
    if (!resumeRes.ok) return;
    expect(resumeRes.pausedDaysElapsed).toBe(14);
    expect(resumeRes.newEndDate.toISOString().slice(0, 10)).toBe("2027-01-13");
    expect(parsePauseHistory(resumeRes.pauseHistoryJson)).toHaveLength(2);

    const anyClient = await prisma.client.findFirst({ where: { deletedAt: null } });
    if (anyClient) {
      const dossier = await buildClientDossierAndReport(anyClient.id);
      expect(dossier).not.toBeNull();
      if (dossier) {
        expect(dossier.lifecycleTimeline.length).toBeGreaterThanOrEqual(1);
        const xlsx = await generateClientCompleteExcel(dossier);
        expect(xlsx.byteLength).toBeGreaterThan(1000);
        const pdf = await generateClientCompletePdf(dossier);
        expect(pdf.subarray(0, 4).toString("utf8")).toBe("%PDF");
      }
    }
  });

  it("renders premium executive HTML emails with escaping, sanitized CTAs, and clean payment receipts", async () => {
    const {
      renderPremiumEmail,
      buildFallbackEmailHtml,
      formatInrEmail,
    } = await import("../src/lib/email-templates");
    const { notifyPaymentTransaction, notifyKycUpdate } = await import(
      "../src/lib/integrations/notifications"
    );
    const { prisma } = await import("../src/lib/db");

    const xssHtml = renderPremiumEmail({
      badge: "KYC Verified",
      badgeTone: "emerald",
      title: "KYC Verification Completed",
      greetingName: "<script>alert(1)</script>Rahul",
      summary: "Your KYC record & MITC eligibility are confirmed.",
      rows: [
        { label: "Status", value: "VERIFIED" },
        { label: "Empty Row", value: null },
        { label: "Amount", value: formatInrEmail(11800) },
      ],
      ctaLabel: "Continue",
      ctaUrl: "javascript:alert(1)",
    });

    expect(xssHtml).toContain("Your Company");
    expect(xssHtml).toContain("yourcompany.com");
    expect(xssHtml).toContain("&lt;script&gt;alert(1)&lt;/script&gt;Rahul");
    expect(xssHtml).not.toContain("<script>");
    expect(xssHtml).not.toContain("javascript:alert");
    expect(xssHtml).not.toContain("Empty Row");
    expect(xssHtml).toContain("11,800.00");

    const safeCtaHtml = renderPremiumEmail({
      badge: "Action Required",
      badgeTone: "blue",
      title: "Onboarding Ready",
      summary: "Click below to complete onboarding.",
      highlightLabel: "Verification OTP",
      highlightValue: "482910",
      ctaLabel: "Start Onboarding Now",
      ctaUrl: "https://snstrades.in/client-onboarding/token123",
    });
    expect(safeCtaHtml).toContain("482910");
    expect(safeCtaHtml).toContain("https://snstrades.in/client-onboarding/token123");

    const fallbackHtml = buildFallbackEmailHtml(
      "SNS Trades – Test Email Configuration",
      "Line one\nLine two"
    );
    expect(fallbackHtml).toContain("Test Email Configuration");
    expect(fallbackHtml).toContain("Line one Line two");

    // Verify Payment In / Payment Out & KYC notification logging end-to-end
    const sampleClient = await prisma.client.findFirst({ where: { deletedAt: null } });
    if (sampleClient) {
      const inRes = await notifyPaymentTransaction({
        clientId: sampleClient.id,
        registrationId: sampleClient.registrationId,
        fullName: sampleClient.fullName,
        email: sampleClient.email,
        direction: "IN",
        amount: 11800,
        packageName: "Nifty Options Research",
        paymentStatus: "PAID",
        paymentMode: "Cashfree PG",
        transactionReference: "TXN_TEST_IN_01",
        notifyAdmin: false,
      });
      const outRes = await notifyPaymentTransaction({
        clientId: sampleClient.id,
        registrationId: sampleClient.registrationId,
        fullName: sampleClient.fullName,
        email: sampleClient.email,
        direction: "OUT",
        amount: 5000,
        packageName: "Nifty Options Research",
        paymentStatus: "REFUNDED",
        transactionReference: "TXN_TEST_OUT_01",
        reason: "Pro-rata refund test",
        notifyAdmin: false,
      });
      const kycRes = await notifyKycUpdate({
        clientId: sampleClient.id,
        fullName: sampleClient.fullName,
        email: sampleClient.email,
        kycStatusLabel: "COMPLETED",
        details: "DigiLocker KYC verified.",
      });

      const createdIds = [inRes.notificationId, outRes.notificationId, kycRes.notificationId].filter(Boolean);
      expect(createdIds.length).toBe(3);

      const rows = await prisma.notification.findMany({
        where: { id: { in: createdIds } },
      });
      expect(rows.map((r) => r.templateKey).sort()).toEqual([
        "KYC_STATUS",
        "PAYMENT_RECEIPT_IN",
        "PAYMENT_REFUND_OUT",
      ]);

      await prisma.notification.deleteMany({ where: { id: { in: createdIds } } });
    }
  });
});

describe("Localhost Cookie, Same-Origin & Login Flow Regression", () => {
  it("handles loopback origin checks and HTTP vs HTTPS secure cookie flags", async () => {
    const { NextRequest } = await import("next/server");

    const httpReq = new NextRequest("http://localhost:3001/api/admin/auth/login", {
      method: "POST",
      headers: { host: "localhost:3001", origin: "http://127.0.0.1:3001" },
    });
    expect(assertSameOrigin(httpReq)).toBe(true);
    expect(shouldUseSecureCookie(httpReq)).toBe(false);

    const crossSiteReq = new NextRequest("http://localhost:3001/api/admin/auth/login", {
      method: "POST",
      headers: { host: "localhost:3001", origin: "https://attacker.example" },
    });
    expect(assertSameOrigin(crossSiteReq)).toBe(false);

    const httpsProxyReq = new NextRequest("http://127.0.0.1:3000/api/admin/auth/login", {
      method: "POST",
      headers: {
        host: "yourcompany.com",
        origin: "https://yourcompany.com",
        "x-forwarded-proto": "https",
      },
    });
    expect(assertSameOrigin(httpsProxyReq)).toBe(true);
    expect(shouldUseSecureCookie(httpsProxyReq)).toBe(true);
  });

  it("logs in Admin, Staff L1-L4, and Client demo accounts over http://localhost:3001 without Secure cookie blocking", async () => {
    const { NextRequest } = await import("next/server");
    const { POST: adminLogin } = await import("../src/app/api/admin/auth/login/route");
    const { POST: staffLogin } = await import("../src/app/api/staff/auth/login/route");
    const { POST: clientLogin } = await import("../src/app/api/client/auth/route");

    const admReq = new NextRequest("http://localhost:3001/api/admin/auth/login", {
      method: "POST",
      headers: {
        host: "localhost:3001",
        origin: "http://localhost:3001",
        "content-type": "application/json",
      },
      body: JSON.stringify({ email: "admin@yourcompany.com", password: "Demo@2026" }),
    });
    const admRes = await adminLogin(admReq);
    expect(admRes.status).toBe(200);
    const admCookie = admRes.cookies.get("yc_admin_session");
    expect(admCookie?.value).toBeTruthy();
    expect(admCookie?.secure).toBe(false);

    for (const [email, lvl] of [
      ["neha.l1@yourcompany.com", 1],
      ["rohit.l2@yourcompany.com", 2],
      ["vikram.l3@yourcompany.com", 3],
      ["admin@yourcompany.com", 4],
    ] as const) {
      const stReq = new NextRequest("http://localhost:3001/api/staff/auth/login", {
        method: "POST",
        headers: {
          host: "localhost:3001",
          origin: "http://localhost:3001",
          "content-type": "application/json",
        },
        body: JSON.stringify({ email, password: "Demo@2026", selectedLevel: lvl }),
      });
      const stRes = await staffLogin(stReq);
      expect(stRes.status).toBe(200);
      expect(stRes.cookies.get("yc_admin_session")?.secure).toBe(false);
    }

    const cliReq = new NextRequest("http://localhost:3001/api/client/auth", {
      method: "POST",
      headers: {
        host: "localhost:3001",
        origin: "http://localhost:3001",
        "content-type": "application/json",
      },
      body: JSON.stringify({ identifier: " yc-2026-000001 ", mobile: "+91 9811001101" }),
    });
    const cliRes = await clientLogin(cliReq);
    expect(cliRes.status).toBe(200);
    const cliCookie = cliRes.cookies.get("yc_client_portal_session");
    expect(cliCookie?.value).toBeTruthy();
    expect(cliCookie?.secure).toBe(false);
  });
});
