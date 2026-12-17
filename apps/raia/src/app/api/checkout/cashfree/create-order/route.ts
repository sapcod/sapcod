import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertSameOrigin } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/audit";
import { generateRegistrationId } from "@/lib/id-generator";
import { DEFAULT_DELIVERY_CHANNEL } from "@/lib/subscription-utils";
import {
  INDIAN_MOBILE_REGEX,
  normalizeIndianMobile,
  selectedPlanItemSchema,
} from "@/lib/validation";
import { createCashfreePgOrder } from "@/lib/integrations/cashfree-pg";
import { resolvePlanBasket } from "@/lib/checkout-helpers";
import {
  evaluateSebiFeeCap,
  resolveOrCreatePortalUser,
  syncCrmLeadFromTouchpoint,
} from "@/lib/crm-and-compliance";
import { trackServerConversionEvent } from "@/lib/integrations/ad-pixels";

const checkoutOrderSchema = z.object({
  fullName: z.string().trim().min(2, "Full Name is required").max(120),
  mobile: z
    .string()
    .transform((v) => normalizeIndianMobile(v))
    .refine((v) => INDIAN_MOBILE_REGEX.test(v), "Enter a valid 10-digit Indian mobile number"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  address: z.string().trim().max(400).optional().or(z.literal("")),
  clientCategory: z
    .enum(["Individual", "HUF", "Non-individual", "Accredited Investor", "Institutional", "QIB"])
    .default("Individual"),
  selectedPlans: z.array(selectedPlanItemSchema).min(1, "Select at least one plan").max(20),
  mitcAccepted: z.literal(true, {
    error: "SEBI mandates accepting Terms & Conditions and MITC before paying advisory fees.",
  }),
});

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = checkRateLimit(`cf_order:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many checkout attempts. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 },
    );
  }

  try {
    const body = await req.json();
    const parsed = checkoutOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid checkout details" },
        { status: 400 },
      );
    }

    const { fullName, mobile, email, address, clientCategory, selectedPlans } = parsed.data;
    const basket = await resolvePlanBasket(selectedPlans);
    if (!basket) {
      return NextResponse.json({ error: "Selected advisory plan was not found." }, { status: 400 });
    }

    // Check existing client & SEBI annual ₹1,51,000 (+ GST) fee cap for Individual/HUF
    const oneYearAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
    let client = await prisma.client.findFirst({
      where: {
        deletedAt: null,
        status: { notIn: ["REJECTED", "EXPIRED"] },
        OR: [{ mobile }, { email }],
      },
      include: {
        payments: {
          where: { paymentStatus: { in: ["PAID", "PARTIAL"] }, paymentDate: { gte: oneYearAgo } },
          include: { subscription: { select: { agreedFee: true, totalPayable: true } } },
        },
      },
    });

    let existingAnnualBasePaid = 0;
    if (client) {
      existingAnnualBasePaid = client.payments.reduce((sum, p) => {
        const refunded = p.refundedAmount || 0;
        const netInclGst = Math.max(0, p.amountPaid - refunded);
        const estBase = netInclGst > 0 ? netInclGst / 1.18 : 0;
        return sum + estBase;
      }, 0);
    }

    const capCheck = evaluateSebiFeeCap({
      clientCategory,
      existingAnnualBasePaid,
      newBaseFee: basket.agreedFee,
    });

    if (capCheck.exceedsCap) {
      return NextResponse.json(
        {
          error: `SEBI RA Regulation 15A fee cap exceeded: Individual/HUF clients cannot exceed ₹1,51,000 (+ GST) within 12 months. Remaining allowance: ₹${capCheck.remainingAllowance.toLocaleString("en-IN")}.`,
          code: "SEBI_FEE_CAP_EXCEEDED",
        },
        { status: 422 },
      );
    }

    const user = await resolveOrCreatePortalUser({ email, mobile, fullName });

    if (!client) {
      const registrationId = await generateRegistrationId();
      const createdClient = await prisma.client.create({
        data: {
          registrationId,
          userId: user.id,
          fullName,
          mobile,
          email,
          address: address || null,
          clientCategory,
          registrationSource: "SELF_WEBSITE",
          status: "NEW_REGISTRATION",
          isDraft: false,
        },
      });

      await prisma.clientRegistration.create({
        data: {
          clientId: createdClient.id,
          selectedPackageId: basket.primaryItem.pkg.id,
          packageNameInput: basket.combinedPackageNames,
          preferredDuration: basket.combinedDurations.slice(0, 180),
          addressInput: address || null,
          source: "SELF_WEBSITE",
          reviewDecision: "PENDING",
        },
      });

      client = { ...createdClient, payments: [] };
    }

    const subscription = await prisma.subscription.create({
      data: {
        clientId: client.id,
        packageId: basket.primaryItem.pkg.id,
        packageName: basket.combinedPackageNames,
        segment: basket.combinedSegments,
        durationLabel: basket.primaryItem.durationLabel,
        selectedPackageIdsJson: JSON.stringify(basket.resolvedItems.map((r) => r.pkg.id)),
        commencementDate: new Date(`${basket.todayIso}T00:00:00.000Z`),
        endDate: basket.computedEndIso ? new Date(`${basket.computedEndIso}T00:00:00.000Z`) : null,
        agreedFee: basket.agreedFee,
        gstAmount: basket.gstAmount,
        totalPayable: basket.totalPayable,
        deliveryChannel: DEFAULT_DELIVERY_CHANNEL,
        isDraft: true,
      },
    });

    const orderId = `YC_${Date.now()}_${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const mitcConsentedAt = new Date();

    const payment = await prisma.payment.create({
      data: {
        clientId: client.id,
        subscriptionId: subscription.id,
        amountPaid: 0,
        remainingAmount: basket.totalPayable,
        paymentStatus: "PENDING",
        paymentMode: "Cashfree PG",
        gatewayProvider: "CASHFREE",
        gatewayOrderId: orderId,
        mitcConsentedAt,
        isCashMode: false,
        notes: `MITC & T&C consented at ${mitcConsentedAt.toISOString()} from IP ${ip}`,
      },
    });

    const appUrl = process.env.APP_URL || req.nextUrl.origin;
    const cfOrder = await createCashfreePgOrder({
      orderId,
      orderAmount: basket.totalPayable,
      customerId: client.registrationId,
      customerName: fullName,
      customerEmail: email,
      customerPhone: mobile,
      returnUrl: `${appUrl}/register?cf_order_id={order_id}`,
      notifyUrl: `${appUrl}/api/webhooks/cashfree`,
      orderNote: `${basket.combinedPackageNames} (${basket.primaryItem.durationLabel})`,
    });

    if (!cfOrder.ok || !cfOrder.paymentSessionId) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { paymentStatus: "FAILED", notes: cfOrder.error || "Cashfree order creation failed" },
      });
      return NextResponse.json(
        { error: cfOrder.error || "Unable to initialize Cashfree payment." },
        { status: 502 },
      );
    }

    await prisma.payment.update({
      where: { id: payment.id },
      data: { gatewaySessionId: cfOrder.paymentSessionId },
    });

    await syncCrmLeadFromTouchpoint({
      fullName,
      mobile,
      email,
      source: "CHECKOUT",
      status: "PAYMENT_PENDING",
      priority: "HIGH",
      interestedPackageId: basket.primaryItem.pkg.id,
      interestedPackageName: basket.combinedPackageNames,
      preferredDuration: basket.primaryItem.durationLabel,
      expectedValue: basket.totalPayable,
      clientId: client.id,
      activitySummary: `Initiated Cashfree PG checkout (${orderId}) for ₹${basket.totalPayable.toLocaleString("en-IN")}.`,
    });

    await recordAuditLog({
      actorType: "CLIENT",
      actorId: client.id,
      actorEmail: email,
      action: "MITC_TNC_CONSENT_AND_CHECKOUT_INIT",
      entityType: "Payment",
      entityId: payment.id,
      clientId: client.id,
      details: {
        orderId,
        totalPayable: basket.totalPayable,
        agreedFee: basket.agreedFee,
        gstAmount: basket.gstAmount,
        mitcConsentedAt: mitcConsentedAt.toISOString(),
        clientCategory,
        mode: cfOrder.mode,
      },
      ipAddress: ip,
      userAgent: req.headers.get("user-agent"),
    });

    const pixelRes = await trackServerConversionEvent({
      eventName: "InitiateCheckout",
      eventId: `chk_${orderId}`,
      email,
      mobile,
      fullName,
      valueInr: basket.totalPayable,
      contentName: basket.combinedPackageNames,
      sourceUrl: "/register",
      clientIp: ip,
      userAgent: req.headers.get("user-agent"),
    });

    return NextResponse.json({
      success: true,
      orderId: cfOrder.orderId,
      paymentSessionId: cfOrder.paymentSessionId,
      environment: cfOrder.environment,
      mode: cfOrder.mode,
      clientId: client.id,
      registrationId: client.registrationId,
      totalPayable: basket.totalPayable,
      agreedFee: basket.agreedFee,
      gstAmount: basket.gstAmount,
      packageSummary: basket.combinedPackageNames,
      pixelEventId: pixelRes.eventId,
    });
  } catch (err) {
    console.error("POST /api/checkout/cashfree/create-order error:", err);
    return NextResponse.json(
      { error: "Unable to create payment order. Please try again." },
      { status: 500 },
    );
  }
}
