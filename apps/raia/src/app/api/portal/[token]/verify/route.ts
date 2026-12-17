import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { assertSameOrigin, PORTAL_COOKIE_NAME, signPortalSession } from "@/lib/auth";
import { onboardingVerifyContactSchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { generateNumericOtp, hashToken } from "@/lib/crypto";
import { sendNotification } from "@/lib/integrations/notifications";
import { renderPremiumEmail } from "@/lib/email-templates";
import { recordAuditLog } from "@/lib/audit";
import { PortalError, resolveValidOnboardingToken } from "@/lib/portal-auth";

const MISMATCH_ERROR =
  "Your Mobile Number or Email ID does not match our records. Please enter the correct registered details.";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = checkRateLimit(`portal_verify:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many verification attempts. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const { token } = await context.params;
    const tokenRecord = await resolveValidOnboardingToken(token);
    const client = tokenRecord.client;

    let verification = await prisma.clientVerification.findFirst({
      where: { clientId: client.id, tokenId: tokenRecord.id },
      orderBy: { createdAt: "desc" },
    });

    if (verification?.lockedUntil && verification.lockedUntil.getTime() > Date.now()) {
      const minsLeft = Math.ceil((verification.lockedUntil.getTime() - Date.now()) / 60000);
      return NextResponse.json(
        {
          error: `Verification temporarily locked due to repeated failed attempts. Please retry in ${minsLeft} minute(s).`,
        },
        { status: 423 }
      );
    }

    const body = await req.json();
    const parsed = onboardingVerifyContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || MISMATCH_ERROR },
        { status: 400 }
      );
    }

    const { mobile, email, mobileOtp, emailOtp } = parsed.data;

    if (!verification) {
      verification = await prisma.clientVerification.create({
        data: {
          clientId: client.id,
          tokenId: tokenRecord.id,
        },
      });
    }

    const mobileMatch = mobile === client.mobile;
    const emailMatch = email === client.email.toLowerCase();

    if (!mobileMatch || !emailMatch) {
      const nextAttempts = verification.failedAttempts + 1;
      const shouldLock = nextAttempts >= 5;
      const lockedUntil = shouldLock ? new Date(Date.now() + 15 * 60 * 1000) : null;

      await prisma.clientVerification.update({
        where: { id: verification.id },
        data: {
          failedAttempts: nextAttempts,
          lockedUntil,
          mobileMatched: mobileMatch,
          emailMatched: emailMatch,
        },
      });

      await recordAuditLog({
        actorType: "CLIENT",
        actorId: client.id,
        action: "PORTAL_CONTACT_VERIFICATION_FAILED",
        entityType: "ClientVerification",
        entityId: verification.id,
        clientId: client.id,
        details: { failedAttempts: nextAttempts, locked: shouldLock },
        ipAddress: ip,
      });

      return NextResponse.json(
        {
          error: shouldLock
            ? "Too many failed verification attempts. Your session is locked for 15 minutes."
            : MISMATCH_ERROR,
        },
        { status: shouldLock ? 423 : 401 }
      );
    }

    // Check if OTP verification is enabled in policy
    const policySetting = await prisma.systemSetting.findUnique({
      where: { key: "onboarding_link_policy" },
    });
    let requireOtp = false;
    if (policySetting) {
      try {
        requireOtp = Boolean(JSON.parse(policySetting.valueJson).requireOtpOnVerification);
      } catch {
        requireOtp = false;
      }
    }

    if (requireOtp) {
      // If OTP not yet issued or client requests new OTP
      if (!mobileOtp && !emailOtp) {
        const mOtp = generateNumericOtp(6);
        const eOtp = generateNumericOtp(6);
        const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

        await prisma.clientVerification.update({
          where: { id: verification.id },
          data: {
            mobileMatched: true,
            emailMatched: true,
            otpRequired: true,
            mobileOtpHash: mOtp.otpHash,
            emailOtpHash: eOtp.otpHash,
            otpExpiresAt,
          },
        });

        await Promise.all([
          sendNotification({
            clientId: client.id,
            channel: "EMAIL",
            templateKey: "PORTAL_EMAIL_OTP",
            recipient: client.email,
            subject: "Your Company Onboarding Verification OTP",
            bodyText: `Your Your Company verification OTP is ${eOtp.otp}. Valid for 10 minutes.`,
            bodyHtml: renderPremiumEmail({
              badge: "Security Verification",
              badgeTone: "slate",
              title: "Your Onboarding Verification Code",
              greetingName: client.fullName,
              summary: "Enter this one-time verification code on the onboarding portal to continue.",
              highlightLabel: "Verification OTP",
              highlightValue: eOtp.otp,
              rows: [{ label: "Valid For", value: "10 Minutes" }],
              footnote: "Never share this OTP with anyone. Our team will never ask for it.",
            }),
          }),
          sendNotification({
            clientId: client.id,
            channel: "SMS",
            templateKey: "PORTAL_MOBILE_OTP",
            recipient: client.mobile,
            bodyText: `Your Company verification OTP: ${mOtp.otp}. Valid for 10 minutes.`,
          }),
        ]);

        return NextResponse.json({
          otpRequired: true,
          message: "Verification OTPs dispatched to your configured channels.",
        });
      }

      if (
        !verification.otpExpiresAt ||
        verification.otpExpiresAt.getTime() < Date.now() ||
        !emailOtp ||
        hashToken(emailOtp) !== verification.emailOtpHash
      ) {
        return NextResponse.json(
          { error: "Invalid or expired OTP. Please check your OTP and try again." },
          { status: 401 }
        );
      }
    }

    const portalSessionJwt = await signPortalSession({
      clientId: client.id,
      tokenId: tokenRecord.id,
      verificationId: verification.id,
    });

    await prisma.clientVerification.update({
      where: { id: verification.id },
      data: {
        mobileMatched: true,
        emailMatched: true,
        mobileOtpVerified: requireOtp,
        emailOtpVerified: requireOtp,
        failedAttempts: 0,
        lockedUntil: null,
        sessionTokenHash: hashToken(portalSessionJwt),
        verifiedAt: new Date(),
      },
    });

    await prisma.onboardingToken.update({
      where: { id: tokenRecord.id },
      data: {
        usedCount: { increment: 1 },
        lastUsedAt: new Date(),
      },
    });

    if (
      ["ONBOARDING_LINK_SENT", "APPROVED_BY_ADMIN", "NEW_REGISTRATION", "PENDING_ADMIN_REVIEW"].includes(
        client.status
      )
    ) {
      await prisma.client.update({
        where: { id: client.id },
        data: {
          status: "CUSTOMER_VERIFIED",
          contactVerifiedAt: new Date(),
          blockedReason: null,
        },
      });
    }

    await recordAuditLog({
      actorType: "CLIENT",
      actorId: client.id,
      actorEmail: client.email,
      action: "PORTAL_CONTACT_VERIFIED",
      entityType: "ClientVerification",
      entityId: verification.id,
      clientId: client.id,
      ipAddress: ip,
    });

    const res = NextResponse.json({ success: true, verified: true });
    res.cookies.set(PORTAL_COOKIE_NAME, portalSessionJwt, {
      httpOnly: true,
      sameSite: "lax",
      secure:
        req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase() === "https" ||
        req.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 4,
    });
    return res;
  } catch (err) {
    if (err instanceof PortalError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    console.error("POST /api/portal/[token]/verify error:", err);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
