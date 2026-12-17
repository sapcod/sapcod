import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "../src/lib/db";
import { NextRequest } from "next/server";
import { POST as registerPost } from "../src/app/api/registrations/route";
import { processDigioWebhookPayload } from "../src/lib/integrations/digio-webhook";
import { evaluateActivationReadiness, tryActivateClient } from "../src/lib/workflow";
import { generateClientAgreementPdf } from "../src/lib/pdf/agreement-engine";
import { encryptSensitive, hashPan, maskPan, generateSecureToken } from "../src/lib/crypto";
import { generateRegistrationId } from "../src/lib/id-generator";
import crypto from "node:crypto";
import fs from "node:fs";
import { resolveStoragePath } from "../src/lib/storage";

const createdClientIds: string[] = [];
const createdStorageKeys: string[] = [];
let originalActivationRulesJson: string | null = null;

afterAll(async () => {
  if (originalActivationRulesJson !== null) {
    await prisma.systemSetting.updateMany({
      where: { key: "activation_rules" },
      data: { valueJson: originalActivationRulesJson },
    });
  }
  for (const cid of createdClientIds) {
    await prisma.auditLog.deleteMany({ where: { clientId: cid } });
    await prisma.notification.deleteMany({ where: { clientId: cid } });
    await prisma.client.deleteMany({ where: { id: cid } });
  }
  await prisma.webhookEvent.deleteMany({
    where: { eventId: { startsWith: "vitest_evt_" } },
  });
  for (const key of createdStorageKeys) {
    try {
      const p = resolveStoragePath(key);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    } catch {
      // ignore
    }
  }
  await prisma.$disconnect();
});

describe("End-to-End Registration, Duplicate Prevention, Webhooks & Activation Rules", () => {
  it("handles public registration, rejects PAN/DOB injection, and prevents duplicate registrations", async () => {
    const pkg = await prisma.package.findFirst({ where: { isActive: true } });
    expect(pkg).toBeTruthy();

    const uniqueMobile = `98${Math.floor(10000000 + Math.random() * 89999999)}`;
    const uniqueEmail = `vitest.${Date.now()}@example.com`;

    // Reject if PAN/DOB injected in public registration
    const badReq = new NextRequest("http://localhost:3000/api/registrations", {
      method: "POST",
      headers: { "content-type": "application/json", host: "localhost:3000", origin: "http://localhost:3000" },
      body: JSON.stringify({
        fullName: "Blocked User",
        mobile: uniqueMobile,
        email: uniqueEmail,
        packageId: pkg!.id,
        preferredDuration: "2 Months",
        panNumber: "ABCDE1234F",
      }),
    });
    const badRes = await registerPost(badReq);
    expect(badRes.status).toBe(400);

    // Valid public registration
    const goodReq = new NextRequest("http://localhost:3000/api/registrations", {
      method: "POST",
      headers: { "content-type": "application/json", host: "localhost:3000", origin: "http://localhost:3000" },
      body: JSON.stringify({
        fullName: "Amitabh Verma",
        mobile: uniqueMobile,
        email: uniqueEmail,
        packageId: pkg!.id,
        preferredDuration: "2 Months",
        address: "Sector 18, Noida",
      }),
    });
    const goodRes = await registerPost(goodReq);
    expect(goodRes.status).toBe(201);
    const goodJson = await goodRes.json();
    expect(goodJson.registrationId).toMatch(/^YC-\d{4}-\d{6}$/);
    expect(goodJson.status).toBe("NEW_REGISTRATION");

    const client = await prisma.client.findUnique({
      where: { registrationId: goodJson.registrationId },
    });
    expect(client).toBeTruthy();
    createdClientIds.push(client!.id);

    // Registration creates CRM Lead in NEW status, hidden from Clients page until QUALIFIED
    const lead = await prisma.crmLead.findFirst({ where: { clientId: client!.id } });
    expect(lead).toBeTruthy();
    expect(lead!.status).toBe("NEW");

    const clientVisibilityWhere = {
      id: client!.id,
      deletedAt: null,
      AND: [
        {
          OR: [
            { status: { not: "NEW_REGISTRATION" } },
            { registrationSource: "ADMIN_PANEL" },
            { crmLeads: { none: {} } },
            { crmLeads: { some: { status: { in: ["QUALIFIED", "CONVERTED"] } } } },
          ],
        },
      ],
    };
    const visibleBeforeQualify = await prisma.client.count({ where: clientVisibilityWhere });
    expect(visibleBeforeQualify).toBe(0);

    await prisma.crmLead.update({ where: { id: lead!.id }, data: { status: "QUALIFIED" } });
    const visibleAfterQualify = await prisma.client.count({ where: clientVisibilityWhere });
    expect(visibleAfterQualify).toBe(1);

    // Duplicate registration blocked (409)
    const dupReq = new NextRequest("http://localhost:3000/api/registrations", {
      method: "POST",
      headers: { "content-type": "application/json", host: "localhost:3000", origin: "http://localhost:3000" },
      body: JSON.stringify({
        fullName: "Amitabh Verma",
        mobile: uniqueMobile,
        email: uniqueEmail,
        packageId: pkg!.id,
        preferredDuration: "2 Months",
      }),
    });
    const dupRes = await registerPost(dupReq);
    expect(dupRes.status).toBe(409);
  });

  it("enforces activation rules, processes Digio webhooks idempotently, and blocks premature/sandbox activation", async () => {
    const actSetting = await prisma.systemSetting.findUnique({ where: { key: "activation_rules" } });
    if (actSetting) {
      originalActivationRulesJson = actSetting.valueJson;
      const parsed = JSON.parse(actSetting.valueJson);
      await prisma.systemSetting.update({
        where: { key: "activation_rules" },
        data: { valueJson: JSON.stringify({ ...parsed, allowSandboxForActivation: false }) },
      });
    }
    const pkg = await prisma.package.findFirst({ where: { isActive: true } });
    const regId = await generateRegistrationId();
    const uniqueMobile = `97${Math.floor(10000000 + Math.random() * 89999999)}`;
    const uniqueEmail = `e2e.${Date.now()}@example.com`;
    const pan = `ABCDE${Math.floor(1000 + Math.random() * 8999)}F`;

    const client = await prisma.client.create({
      data: {
        registrationId: regId,
        fullName: "Rohan Mehta",
        mobile: uniqueMobile,
        email: uniqueEmail,
        address: "Bandra West, Mumbai",
        clientCategory: "Individual",
        registrationSource: "ADMIN_PANEL",
        status: "APPROVED_BY_ADMIN",
        isDraft: false,
      },
    });
    createdClientIds.push(client.id);

    const sub = await prisma.subscription.create({
      data: {
        clientId: client.id,
        packageId: pkg!.id,
        packageName: pkg!.name,
        segment: pkg!.segment,
        durationLabel: "2 Months",
        commencementDate: new Date("2026-12-01"),
        endDate: new Date("2027-01-31"),
        agreedFee: 10000,
        gstAmount: 1800,
        totalPayable: 11800,
        deliveryChannel: "TELEGRAM",
        isDraft: false,
      },
    });

    await prisma.payment.create({
      data: {
        clientId: client.id,
        subscriptionId: sub.id,
        amountPaid: 11800,
        remainingAmount: 0,
        paymentStatus: "PAID",
        paymentDate: new Date("2026-11-27"),
        paymentMode: "UPI",
        transactionReference: "TXN-VITEST-01",
      },
    });

    // Cannot activate prematurely before PAN/KYC/Agreement
    const premature = await evaluateActivationReadiness(client.id);
    expect(premature.ready).toBe(false);

    // Store encrypted PAN/DOB + Sandbox verification & KRA
    await prisma.client.update({
      where: { id: client.id },
      data: {
        panEncrypted: encryptSensitive(pan),
        panHash: hashPan(pan),
        panMasked: maskPan(pan),
        dobEncrypted: encryptSensitive("1991-05-10"),
        panVerified: true,
        panVerifiedAt: new Date(),
        kycCompleted: true,
        kycCompletedAt: new Date(),
        status: "KYC_COMPLETED",
      },
    });

    await prisma.panVerificationLog.create({
      data: {
        clientId: client.id,
        provider: "SANDBOX_PAN",
        mode: "SANDBOX",
        idempotencyKey: `vitest_pan_${client.id}`,
        status: "TEST_VERIFIED",
        panMatch: true,
        dobMatch: true,
      },
    });

    await prisma.kycRecord.create({
      data: {
        clientId: client.id,
        panVerificationStatus: "TEST_VERIFIED",
        kraProvider: "SANDBOX",
        kraStatus: "KYC VALIDATED",
        kraReference: "SBX-KRA-TEST",
        kraCheckedAt: new Date(),
        isExistingKycAcceptable: true,
        completedAt: new Date(),
      },
    });

    const gen = await generateClientAgreementPdf({
      clientId: client.id,
      actorType: "SYSTEM",
    });
    expect(gen.acceptanceReport.passed).toBe(true);
    createdStorageKeys.push(gen.unsignedStorageKey);

    // Duplicate call without data change does not generate duplicate version
    const genDup = await generateClientAgreementPdf({
      clientId: client.id,
      actorType: "SYSTEM",
    });
    expect(genDup.skippedDuplicate).toBe(true);
    expect(genDup.versionNumber).toBe(gen.versionNumber);

    const docId = `SBX_DIGIO_TEST_${crypto.randomBytes(4).toString("hex")}`;
    await prisma.agreementSigningRequest.create({
      data: {
        agreementId: gen.agreementId,
        versionNumber: gen.versionNumber,
        provider: "DIGIO_SANDBOX",
        mode: "SANDBOX",
        digioDocumentId: docId,
        signerName: client.fullName,
        signerEmail: client.email,
        signerMobile: client.mobile,
        status: "SENT",
        idempotencyKey: `idem_${docId}`,
      },
    });

    // Webhook with invalid signature is rejected (401)
    const webhookBody = JSON.stringify({
      event: "doc.signed",
      event_id: `vitest_evt_${docId}`,
      document_id: docId,
      status: "SIGNED",
    });
    const invalidRes = await processDigioWebhookPayload({
      rawBody: webhookBody,
      signatureHeader: "bad-sig",
    });
    expect(invalidRes.status).toBe(401);

    // Clean up rejected webhook record with same idempotencyKey so valid test can run
    await prisma.webhookEvent.deleteMany({ where: { eventId: `vitest_evt_${docId}` } });

    // Valid webhook succeeds and signs PDF
    const secret = process.env.DIGIO_WEBHOOK_SECRET || "sandbox-digio-webhook-secret";
    const validSig = crypto.createHmac("sha256", secret).update(webhookBody).digest("hex");
    const validRes = await processDigioWebhookPayload({
      rawBody: webhookBody,
      signatureHeader: validSig,
    });
    expect(validRes.status).toBe(200);
    expect((validRes.body as { signed?: boolean }).signed).toBe(true);

    // Default allowSandboxForActivation=false blocks sandbox activation
    expect((validRes.body as { activated?: boolean }).activated).toBe(false);

    // Duplicate webhook is handled idempotently
    const dupRes = await processDigioWebhookPayload({
      rawBody: webhookBody,
      signatureHeader: validSig,
    });
    expect(dupRes.status).toBe(200);
    expect((dupRes.body as { duplicate?: boolean }).duplicate).toBe(true);

    const updatedAg = await prisma.agreement.findUnique({
      where: { id: gen.agreementId },
      include: { versions: true },
    });
    expect(updatedAg?.status).toBe("SIGNED");
    if (updatedAg?.versions[0]?.signedStorageKey) {
      createdStorageKeys.push(updatedAg.versions[0].signedStorageKey);
    }

    // Also test onboarding token expiry and mobile/email verification mismatch + lockout
    const { rawToken, tokenHash } = generateSecureToken();
    const expiredToken = generateSecureToken();
    await prisma.onboardingToken.create({
      data: {
        clientId: client.id,
        tokenHash: expiredToken.tokenHash,
        expiresAt: new Date(Date.now() - 3600 * 1000),
      },
    });
    const { resolveValidOnboardingToken } = await import("../src/lib/portal-auth");
    await expect(resolveValidOnboardingToken(expiredToken.rawToken)).rejects.toThrow(/expired/i);

    await prisma.onboardingToken.create({
      data: {
        clientId: client.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 3600 * 1000),
      },
    });
    // Reset client status from EXPIRED (side effect of expired token check) back to AGREEMENT_SIGNED
    await prisma.client.update({ where: { id: client.id }, data: { status: "AGREEMENT_SIGNED" } });

    const { POST: verifyPost } = await import("../src/app/api/portal/[token]/verify/route");
    const mismatchReq = new NextRequest(`http://localhost:3000/api/portal/${rawToken}/verify`, {
      method: "POST",
      headers: { "content-type": "application/json", host: "localhost:3000", origin: "http://localhost:3000" },
      body: JSON.stringify({ mobile: "9999999999", email: uniqueEmail }),
    });
    const mismatchRes = await verifyPost(mismatchReq, { params: Promise.resolve({ token: rawToken }) });
    expect(mismatchRes.status).toBe(401);
    const mismatchJson = await mismatchRes.json();
    expect(mismatchJson.error).toBe(
      "Your Mobile Number or Email ID does not match our records. Please enter the correct registered details."
    );

    const finalTry = await tryActivateClient(client.id, { actorType: "SYSTEM" });
    expect(finalTry.readiness.checks.sandboxBlocked).toBe(true);
  });
});
