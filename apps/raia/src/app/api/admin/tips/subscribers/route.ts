import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { normalizeIndianMobile, INDIAN_MOBILE_REGEX } from "@/lib/validation";

const addSubscriberSchema = z.object({
  clientId: z.string().optional().nullable(),
  packageId: z.string().optional().nullable(),
  fullName: z.string().trim().min(2, "Subscriber name is required").max(120),
  mobile: z
    .string()
    .transform((v) => normalizeIndianMobile(v))
    .refine((v) => v === "" || INDIAN_MOBILE_REGEX.test(v), "Enter a valid 10-digit mobile number")
    .default(""),
  whatsappNumber: z.string().trim().max(25).optional().nullable(),
  telegramChatId: z.string().trim().max(80).optional().nullable(),
  email: z.string().trim().email().optional().or(z.literal("")),
  preferredChannels: z
    .array(z.enum(["TELEGRAM", "WHATSAPP", "SMS"]))
    .min(1)
    .default(["TELEGRAM", "WHATSAPP", "SMS"]),
});

export async function GET() {
  try {
    await requireAdmin("VIEWER");

    const [activeClients, manualSubscribers, packages] = await Promise.all([
      prisma.client.findMany({
        where: { deletedAt: null, status: "ACTIVE" },
        orderBy: { activatedAt: "desc" },
        select: {
          id: true,
          registrationId: true,
          fullName: true,
          mobile: true,
          email: true,
          activatedAt: true,
          subscriptions: {
            where: { isDraft: false, isPaused: false },
            orderBy: { createdAt: "desc" },
            select: {
              packageId: true,
              selectedPackageIdsJson: true,
              packageName: true,
              segment: true,
              deliveryChannel: true,
              deliveryContact: true,
              endDate: true,
            },
          },
        },
      }),
      prisma.planSubscriber.findMany({
        orderBy: { createdAt: "desc" },
      }),
      prisma.package.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { baseFee: "asc" }],
        select: { id: true, name: true, segment: true },
      }),
    ]);

    const linkedSubByClientId = new Map<string, (typeof manualSubscribers)[number]>();
    for (const sub of manualSubscribers) {
      if (sub.clientId) linkedSubByClientId.set(sub.clientId, sub);
    }
    const unpausedActiveClients = activeClients.filter((c) => c.subscriptions.length > 0);
    const activeClientIds = new Set(unpausedActiveClients.map((c) => c.id));

    const enrichedAutoClients = unpausedActiveClients.map((c) => {
      const linked = linkedSubByClientId.get(c.id);
      return {
        ...c,
        telegramChatId: linked?.telegramChatId || null,
        whatsappNumber: linked?.whatsappNumber || c.mobile,
      };
    });

    // Exclude duplicate AUTO_CLIENT rows already represented in enrichedAutoClients
    const standaloneManualSubscribers = manualSubscribers.filter(
      (sub) => !(sub.clientId && activeClientIds.has(sub.clientId))
    );

    return NextResponse.json({
      autoClients: enrichedAutoClients,
      manualSubscribers: standaloneManualSubscribers,
      packages,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/tips/subscribers error:", err);
    return NextResponse.json({ error: "Failed to load subscribers." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const session = await requireAdmin("ADMIN");
    const body = await req.json();
    const parsed = addSubscriberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid subscriber details." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (!d.mobile && !d.whatsappNumber && !d.telegramChatId) {
      return NextResponse.json(
        { error: "Provide at least one contact: Mobile/WhatsApp number or Telegram Chat ID." },
        { status: 400 }
      );
    }

    const created = await prisma.planSubscriber.create({
      data: {
        clientId: d.clientId || null,
        packageId: d.packageId || null,
        fullName: d.fullName,
        mobile: d.mobile || (d.whatsappNumber || "").replace(/\D/g, "").slice(-10),
        whatsappNumber: d.whatsappNumber || d.mobile || null,
        telegramChatId: d.telegramChatId || null,
        email: d.email || null,
        preferredChannelsJson: JSON.stringify(d.preferredChannels),
        source: "ADMIN_ADDED",
        isActive: true,
      },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: session.adminId,
      actorEmail: session.email,
      action: "TIP_SUBSCRIBER_ADDED",
      entityType: "PlanSubscriber",
      entityId: created.id,
      details: { fullName: created.fullName, packageId: created.packageId },
    });

    return NextResponse.json({ subscriber: created }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/tips/subscribers error:", err);
    return NextResponse.json({ error: "Failed to add subscriber." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    await requireAdmin("ADMIN");
    const body = await req.json();
    const id = String(body.id || "");
    if (!id) return NextResponse.json({ error: "Missing subscriber ID" }, { status: 400 });

    const updated = await prisma.planSubscriber.update({
      where: { id },
      data: {
        ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
        ...(typeof body.telegramChatId === "string"
          ? { telegramChatId: body.telegramChatId.trim() || null }
          : {}),
        ...(typeof body.whatsappNumber === "string"
          ? { whatsappNumber: body.whatsappNumber.trim() || null }
          : {}),
      },
    });

    return NextResponse.json({ subscriber: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update subscriber." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    await requireAdmin("ADMIN");
    const id = req.nextUrl.searchParams.get("id") || "";
    if (!id) return NextResponse.json({ error: "Missing id parameter" }, { status: 400 });
    await prisma.planSubscriber.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to remove subscriber." }, { status: 500 });
  }
}
