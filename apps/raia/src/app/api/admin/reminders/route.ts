import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import {
  getExpiringSubscriptions,
  runAutoFiveDayExpiryReminders,
  sendExpiryReminderForSubscription,
} from "@/lib/reminders";

const reminderPostSchema = z.object({
  subscriptionId: z.string().trim().min(1).max(100).optional(),
});

export async function GET() {
  try {
    await requireAdmin("ADMIN");
    const expiring = await getExpiringSubscriptions(5);
    return NextResponse.json({ expiring });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/admin/reminders error:", err);
    return NextResponse.json({ error: "Failed to load expiring subscriptions." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const admin = await requireAdmin("ADMIN");
    const raw = await req.json().catch(() => ({}));
    const parsed = reminderPostSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reminder request payload" }, { status: 400 });
    }
    const body = parsed.data;

    if (body.subscriptionId) {
      const result = await sendExpiryReminderForSubscription({
        subscriptionId: String(body.subscriptionId),
        isAuto: false,
        adminActor: { adminId: admin.adminId, email: admin.email },
      });
      return NextResponse.json({ success: true, result });
    }

    const batch = await runAutoFiveDayExpiryReminders();
    return NextResponse.json({ success: true, batch });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/reminders error:", err);
    return NextResponse.json({ error: "Failed to dispatch reminder." }, { status: 500 });
  }
}
