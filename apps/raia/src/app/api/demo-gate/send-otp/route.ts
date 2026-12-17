import nodemailer from "nodemailer";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { sendNotification } from "@/lib/integrations/notifications";
import { renderPremiumEmail } from "@/lib/email-templates";
import { syncDemoLeadToSapcod, upsertDemoVisitorIntoCrm } from "@/lib/demo-gate";
import { fetchSapcodBridgeConfig } from "@/lib/sapcod-bridge";
import { checkRateLimit } from "@/lib/rate-limit";

const sendOtpSchema = z.object({
  fullName: z.string().trim().max(100).optional(),
  mobile: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, "").slice(-10))
    .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a valid 10-digit Indian mobile number."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  sourcePage: z.string().trim().max(250).optional(),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = checkRateLimit(`demo_gate_otp:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many OTP requests. Please try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const parsed = sendOtpSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Enter valid mobile and email details." },
        { status: 400 }
      );
    }

    const { fullName, mobile, email, sourcePage } = parsed.data;
    const otpCode = String(crypto.randomInt(1000, 10000));
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const existing = await prisma.demoVisitorLead.findFirst({
      where: { email, mobile },
      orderBy: { createdAt: "desc" },
    });

    const lead = existing
      ? await prisma.demoVisitorLead.update({
          where: { id: existing.id },
          data: {
            fullName: fullName || existing.fullName,
            otpCode,
            otpExpiresAt,
            sourcePage: sourcePage || existing.sourcePage,
            ipAddress: ip,
          },
        })
      : await prisma.demoVisitorLead.create({
          data: {
            fullName: fullName || null,
            mobile,
            email,
            otpCode,
            otpExpiresAt,
            sourcePage: sourcePage || "/",
            ipAddress: ip,
          },
        });

    const htmlBody = renderPremiumEmail({
      badge: "4-Digit Demo Verification",
      title: "Your Demo Access OTP Code",
      greetingName: fullName || "Demo Visitor",
      summary: "Use the 4-digit verification code below to unlock the live Advisory & Multi-Portal Demo.",
      highlightValue: otpCode,
      highlightLabel: "4-Digit Email Verification Code (Valid for 10 mins)",
      rows: [
        { label: "Registered Email", value: email },
        { label: "Mobile Number", value: mobile },
      ],
    });

    await upsertDemoVisitorIntoCrm({
      fullName,
      mobile,
      email,
      sourcePage,
      notes: "Requested 4-digit Email OTP for Demo Access",
    });

    void syncDemoLeadToSapcod({
      event: "DEMO_OTP_REQUESTED",
      leadId: lead.id,
      fullName: lead.fullName,
      mobile: lead.mobile,
      email: lead.email,
      otpVerified: lead.otpVerified,
      sourcePage: lead.sourcePage,
    });

    const mailRes = await sendNotification({
      channel: "EMAIL",
      templateKey: "DEMO_ACCESS_OTP",
      recipient: email,
      subject: `${otpCode} is your 4-digit Demo Verification Code`,
      bodyText: `Your 4-digit Demo Access Verification OTP is ${otpCode}. Valid for 10 minutes.`,
      bodyHtml: htmlBody,
    });

    if (mailRes.status === "SENT") {
      return NextResponse.json({
        ok: true,
        leadId: lead.id,
        emailStatus: mailRes.status,
      });
    }

    // Fallback to SapCod Main Admin (/portal/super-admin -> Integrations) Gmail SMTP
    const bridge = await fetchSapcodBridgeConfig();
    if (bridge?.email?.configured && bridge.email.smtpPass) {
      try {
        const port = parseInt(bridge.email.smtpPort || "465", 10);
        const transporter = nodemailer.createTransport({
          host: bridge.email.smtpHost || "smtp.gmail.com",
          port,
          secure: port === 465,
          connectionTimeout: 8000,
          greetingTimeout: 8000,
          socketTimeout: 10000,
          auth: {
            user: bridge.email.smtpUser,
            pass: bridge.email.smtpPass,
          },
          tls: {
            rejectUnauthorized: true,
            minVersion: "TLSv1.2",
          },
        });

        await transporter.sendMail({
          from: `"SapCod SEBI RA/IA Demo" <${bridge.email.smtpUser}>`,
          to: email,
          subject: `${otpCode} is your 4-digit Demo Verification Code`,
          text: `Your 4-digit Demo Access Verification OTP is ${otpCode}. Valid for 10 minutes.`,
          html: htmlBody,
        });

        await prisma.notification
          .update({
            where: { id: mailRes.notificationId },
            data: { status: "SENT" },
          })
          .catch(() => {});

        return NextResponse.json({
          ok: true,
          leadId: lead.id,
          emailStatus: "SENT",
        });
      } catch (smtpErr) {
        const msg = smtpErr instanceof Error ? smtpErr.message : "Gmail SMTP error.";
        return NextResponse.json(
          {
            error: `Email OTP delivery failed via SapCod SMTP: ${msg}`,
          },
          { status: 502 }
        );
      }
    }

    if (mailRes.status === "FAILED") {
      return NextResponse.json(
        {
          error: `Email OTP delivery failed: ${mailRes.failureReason || "Check Gmail SMTP settings in SapCod Admin -> Integrations."}`,
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        error:
          "Email OTP service is not active yet. Please save Gmail App Password in SapCod Admin (/portal/super-admin -> Integrations) or RAIA Admin -> Integrations.",
      },
      { status: 503 }
    );
  } catch (err) {
    console.error("demo-gate send-otp error:", err);
    return NextResponse.json({ error: "Unable to send verification code." }, { status: 500 });
  }
}
