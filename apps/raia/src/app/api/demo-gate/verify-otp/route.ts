import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { syncDemoLeadToSapcod } from "@/lib/demo-gate";

const verifySchema = z.object({
  leadId: z.string().min(1),
  otp: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Enter the 4-digit verification code."),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = verifySchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Enter a valid 4-digit OTP." },
        { status: 400 }
      );
    }

    const { leadId, otp } = parsed.data;
    const lead = await prisma.demoVisitorLead.findUnique({ where: { id: leadId } });
    if (!lead) {
      return NextResponse.json({ error: "Demo session expired. Please request a new OTP." }, { status: 404 });
    }

    if (!lead.otpCode || !lead.otpExpiresAt || lead.otpExpiresAt.getTime() < Date.now()) {
      return NextResponse.json({ error: "Verification code expired. Please resend OTP." }, { status: 400 });
    }

    if (lead.otpCode !== otp) {
      return NextResponse.json({ error: "Incorrect 4-digit OTP. Please try again." }, { status: 401 });
    }

    const updated = await prisma.demoVisitorLead.update({
      where: { id: lead.id },
      data: {
        otpVerified: true,
        verifiedAt: new Date(),
        otpCode: null,
      },
    });

    void syncDemoLeadToSapcod({
      event: "DEMO_OTP_VERIFIED",
      leadId: updated.id,
      fullName: updated.fullName,
      mobile: updated.mobile,
      email: updated.email,
      otpVerified: true,
      sourcePage: updated.sourcePage,
    });

    const res = NextResponse.json({
      ok: true,
      lead: {
        id: updated.id,
        fullName: updated.fullName,
        email: updated.email,
        mobile: updated.mobile,
      },
    });
    res.cookies.set("yc_demo_verified", updated.id, {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      sameSite: "lax",
    });
    return res;
  } catch (err) {
    console.error("demo-gate verify-otp error:", err);
    return NextResponse.json({ error: "Verification failed. Please retry." }, { status: 500 });
  }
}
