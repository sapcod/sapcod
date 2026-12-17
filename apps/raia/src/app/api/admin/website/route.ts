import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import {
  DEFAULT_WEBSITE_CONFIG,
  getWebsiteConfig,
  saveWebsiteConfig,
} from "@/lib/website-config";

const websiteConfigPatchSchema = z
  .object({
    headerCtaText: z.string().trim().min(1).max(80).optional(),
    expertPhone: z.string().trim().min(5).max(30).optional(),
    showPerformanceNav: z.boolean().optional(),
    heroBadge: z.string().trim().max(200).optional(),
    heroTitleStart: z.string().trim().max(150).optional(),
    heroTitleHighlight: z.string().trim().max(150).optional(),
    heroTitleEnd: z.string().trim().max(150).optional(),
    heroSubtitle: z.string().trim().max(800).optional(),
    heroPrimaryCta: z.string().trim().max(100).optional(),
    heroAnalystName: z.string().trim().max(120).optional(),
    heroAnalystTitle: z.string().trim().max(150).optional(),
    heroAnalystReg: z.string().trim().max(100).optional(),
    whatsappWidgetEnabled: z.boolean().optional(),
    whatsappWidgetTitle: z.string().trim().max(120).optional(),
    whatsappWidgetSubtitle: z.string().trim().max(200).optional(),
    whatsappHeaderAvatarUrl: z.string().trim().max(400).optional(),
    whatsappAgents: z
      .array(
        z.object({
          id: z.string().min(1).max(80),
          name: z.string().trim().min(1).max(120),
          role: z.string().trim().max(120),
          phone: z.string().trim().min(8).max(20),
          greetingMessage: z.string().trim().max(400),
          avatarUrl: z.string().trim().max(400).optional(),
          isActive: z.boolean(),
        })
      )
      .max(20)
      .optional(),
    testimonials: z
      .array(
        z.object({
          id: z.string().min(1).max(80),
          initials: z.string().trim().max(6),
          name: z.string().trim().min(1).max(120),
          role: z.string().trim().max(120),
          tag: z.string().trim().max(80),
          avatar: z.string().trim().max(300),
          quote: z.string().trim().min(3).max(800),
        })
      )
      .max(30)
      .optional(),
    faqs: z
      .array(
        z.object({
          id: z.string().min(1).max(80),
          num: z.string().trim().max(10),
          category: z.string().trim().max(80),
          q: z.string().trim().min(3).max(400),
          a: z.string().trim().min(3).max(2000),
        })
      )
      .max(50)
      .optional(),
  })
  .passthrough();

export async function GET() {
  try {
    await requireAdmin("ADMIN");
    const config = await getWebsiteConfig();
    return NextResponse.json({ config });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/website error:", err);
    return NextResponse.json({ error: "Failed to load website settings." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const admin = await requireAdmin("ADMIN");
    const parsed = websiteConfigPatchSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid website configuration." },
        { status: 400 }
      );
    }
    const config = await saveWebsiteConfig(parsed.data, {
      adminId: admin.adminId,
      email: admin.email,
    });
    return NextResponse.json({ success: true, config });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PUT /api/admin/website error:", err);
    return NextResponse.json({ error: "Failed to save website settings." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const admin = await requireAdmin("ADMIN");
    const config = await saveWebsiteConfig(DEFAULT_WEBSITE_CONFIG, {
      adminId: admin.adminId,
      email: admin.email,
    });
    return NextResponse.json({ success: true, config });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("DELETE /api/admin/website error:", err);
    return NextResponse.json({ error: "Failed to reset website settings." }, { status: 500 });
  }
}
