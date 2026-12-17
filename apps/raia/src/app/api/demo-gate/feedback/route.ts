import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { syncDemoLeadToSapcod } from "@/lib/demo-gate";

const feedbackSchema = z.object({
  leadId: z.string().optional().nullable(),
  email: z.string().trim().toLowerCase().optional(),
  mobile: z.string().trim().optional(),
  rating: z.number().int().min(1).max(5),
  tags: z.array(z.string().trim()).max(8).optional(),
  comment: z.string().trim().max(1000).optional(),
  nextStepChoice: z.string().trim().min(2).max(120),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = feedbackSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Select rating and next step." },
        { status: 400 }
      );
    }

    const { leadId, email, mobile, rating, tags, comment, nextStepChoice } = parsed.data;
    const tagStr = tags && tags.length > 0 ? tags.join(", ") : null;

    let lead = leadId
      ? await prisma.demoVisitorLead.findUnique({ where: { id: leadId } })
      : null;

    if (!lead && email) {
      lead = await prisma.demoVisitorLead.findFirst({
        where: { email },
        orderBy: { createdAt: "desc" },
      });
    }

    if (lead) {
      lead = await prisma.demoVisitorLead.update({
        where: { id: lead.id },
        data: {
          feedbackRating: rating,
          feedbackTags: tagStr,
          feedbackComment: comment || null,
          nextStepChoice,
          feedbackSubmittedAt: new Date(),
        },
      });
    } else {
      lead = await prisma.demoVisitorLead.create({
        data: {
          email: email || "visitor@demo.sapcod.com",
          mobile: mobile || "0000000000",
          feedbackRating: rating,
          feedbackTags: tagStr,
          feedbackComment: comment || null,
          nextStepChoice,
          feedbackSubmittedAt: new Date(),
        },
      });
    }

    void syncDemoLeadToSapcod({
      event: "DEMO_EXIT_FEEDBACK",
      leadId: lead.id,
      fullName: lead.fullName,
      mobile: lead.mobile,
      email: lead.email,
      otpVerified: lead.otpVerified,
      rating: lead.feedbackRating,
      tags: lead.feedbackTags,
      comment: lead.feedbackComment,
      nextStepChoice: lead.nextStepChoice,
      sourcePage: lead.sourcePage,
    });

    return NextResponse.json({ ok: true, leadId: lead.id });
  } catch (err) {
    console.error("demo-gate feedback error:", err);
    return NextResponse.json({ error: "Unable to save feedback." }, { status: 500 });
  }
}
