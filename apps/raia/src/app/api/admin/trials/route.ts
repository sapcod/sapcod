import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { canActivateClientTrial, normalizeHierarchyRole } from "@/lib/crm-auto-assign";
import {
  activateClientTrial,
  CRM_EMAIL_TEMPLATES_KEY,
  getCrmEmailTemplates,
  processDueTrialDailyReportsAndExpiries,
  sendTrialDayReport,
} from "@/lib/trial-and-lifecycle";

const activateTrialSchema = z.object({
  action: z.enum(["activate", "send_day_report", "run_sweep", "save_templates"]).default("activate"),
  leadId: z.string().optional(),
  segment: z.string().trim().min(1).max(120).optional(),
  capitalAmount: z.string().trim().max(80).optional().nullable(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  confirmDuplicate: z.boolean().optional(),
  trialId: z.string().optional(),
  dayNumber: z.coerce.number().int().min(1).max(5).optional(),
  customSummary: z.string().trim().max(1000).optional(),
  templates: z.record(z.string(), z.string()).optional(),
});

export async function GET() {
  try {
    const session = await requireAdmin("VIEWER");
    const actor = await prisma.adminUser.findUnique({
      where: { id: session.adminId },
      select: { id: true, role: true, staffLevel: true, hierarchyRole: true },
    });
    if (!actor) return NextResponse.json({ error: "User not found" }, { status: 404 });

    await processDueTrialDailyReportsAndExpiries().catch(() => null);

    const hRole = normalizeHierarchyRole(actor);
    const scopeWhere =
      hRole === "RESEARCH_ANALYST" || hRole === "MANAGER"
        ? {}
        : hRole === "TEAM_LEADER"
          ? {
              OR: [
                { activatedById: actor.id },
                { teamLeaderId: actor.id },
                { lead: { assignedToAdminId: actor.id } },
              ],
            }
          : { lead: { assignedToAdminId: actor.id } };

    const [trials, templates] = await Promise.all([
      prisma.clientTrial.findMany({
        where: scopeWhere,
        orderBy: [{ createdAt: "desc" }],
        take: 150,
        include: {
          lead: {
            select: { id: true, leadCode: true, fullName: true, mobile: true, email: true, capitalAmount: true },
          },
          activatedBy: { select: { id: true, fullName: true } },
          dailyReports: { orderBy: { dayNumber: "asc" } },
        },
      }),
      getCrmEmailTemplates(),
    ]);

    return NextResponse.json({ trials, templates });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/trials error:", err);
    return NextResponse.json({ error: "Failed to load trials" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const session = await requireAdmin("VIEWER");
    const actor = await prisma.adminUser.findUnique({
      where: { id: session.adminId },
      select: { id: true, email: true, fullName: true, role: true, staffLevel: true, hierarchyRole: true },
    });
    if (!actor) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const parsed = activateTrialSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid trial request" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.action === "run_sweep") {
      const sweepRes = await processDueTrialDailyReportsAndExpiries();
      return NextResponse.json({ success: true, ...sweepRes });
    }

    if (d.action === "save_templates") {
      const hRole = normalizeHierarchyRole(actor);
      if (hRole !== "RESEARCH_ANALYST" && hRole !== "MANAGER") {
        return NextResponse.json({ error: "Only Manager or Research Analyst can edit templates." }, { status: 403 });
      }
      const cur = await getCrmEmailTemplates();
      const merged = { ...cur, ...(d.templates || {}) };
      await prisma.systemSetting.upsert({
        where: { key: CRM_EMAIL_TEMPLATES_KEY },
        update: { valueJson: JSON.stringify(merged), updatedByAdminId: actor.id },
        create: {
          key: CRM_EMAIL_TEMPLATES_KEY,
          category: "EMAIL",
          description: "Trial activation, daily work report & service lifecycle email copy",
          valueJson: JSON.stringify(merged),
          updatedByAdminId: actor.id,
        },
      });
      return NextResponse.json({ success: true, templates: merged });
    }

    if (d.action === "send_day_report") {
      if (!d.trialId) {
        return NextResponse.json({ error: "trialId is required." }, { status: 400 });
      }
      const res = await sendTrialDayReport({
        trialId: d.trialId,
        dayNumber: d.dayNumber ?? 1,
        customSummary: d.customSummary,
        actorAdminId: actor.id,
      });
      return NextResponse.json({ success: true, ...res });
    }

    // Activate 5-Working-Day Trial
    if (!canActivateClientTrial(actor)) {
      return NextResponse.json(
        { error: "Only Team Leader, Manager, or Research Analyst can activate a Trial." },
        { status: 403 }
      );
    }
    if (!d.leadId || !d.segment) {
      return NextResponse.json(
        { error: "Lead ID and Segment are required to activate Trial." },
        { status: 400 }
      );
    }

    const res = await activateClientTrial({
      leadId: d.leadId,
      actorAdminId: actor.id,
      actorName: actor.fullName,
      actorEmail: actor.email,
      segment: d.segment,
      capitalAmount: d.capitalAmount,
      startDateIso: d.startDate,
      confirmDuplicate: d.confirmDuplicate,
    });

    if (!res.ok && res.requiresDuplicateConfirm) {
      return NextResponse.json(res, { status: 409 });
    }
    return NextResponse.json(res, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/trials error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process trial request" },
      { status: 500 }
    );
  }
}
