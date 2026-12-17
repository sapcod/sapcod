import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { encryptSensitive } from "@/lib/crypto";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [leads, syncRow] = await Promise.all([
    prisma.demoVisitorLead.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.systemSetting.findUnique({
      where: { key: "sapcod_demo_sync_v1" },
    }),
  ]);

  let webhookUrl = process.env.SAPCOD_ADMIN_WEBHOOK_URL || "";
  let hasApiKey = Boolean(process.env.SAPCOD_ADMIN_API_KEY);
  if (syncRow?.valueJson) {
    try {
      const parsed = JSON.parse(syncRow.valueJson) as {
        webhookUrl?: string;
        apiKeyEncrypted?: string;
      };
      if (parsed.webhookUrl) webhookUrl = parsed.webhookUrl;
      if (parsed.apiKeyEncrypted) hasApiKey = true;
    } catch {
      // ignore malformed setting
    }
  }

  return NextResponse.json({
    leads,
    syncConfig: { webhookUrl, hasApiKey },
  });
}

const syncSchema = z.object({
  webhookUrl: z.string().trim().max(500),
  apiKey: z.string().trim().max(500).optional(),
});

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = syncSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid sync settings." }, { status: 400 });
  }

  const prev = await prisma.systemSetting.findUnique({
    where: { key: "sapcod_demo_sync_v1" },
  });
  let prevEncrypted = "";
  if (prev?.valueJson) {
    try {
      prevEncrypted = (JSON.parse(prev.valueJson) as { apiKeyEncrypted?: string }).apiKeyEncrypted || "";
    } catch {
      prevEncrypted = "";
    }
  }

  const nextEncrypted = parsed.data.apiKey
    ? encryptSensitive(parsed.data.apiKey)
    : prevEncrypted;

  await prisma.systemSetting.upsert({
    where: { key: "sapcod_demo_sync_v1" },
    update: {
      valueJson: JSON.stringify({
        webhookUrl: parsed.data.webhookUrl,
        apiKeyEncrypted: nextEncrypted,
      }),
      updatedByAdminId: session.adminId,
    },
    create: {
      key: "sapcod_demo_sync_v1",
      category: "INTEGRATIONS",
      description: "SapCod Admin Panel demo visitor & feedback sync webhook",
      valueJson: JSON.stringify({
        webhookUrl: parsed.data.webhookUrl,
        apiKeyEncrypted: nextEncrypted,
      }),
      updatedByAdminId: session.adminId,
    },
  });

  return NextResponse.json({ ok: true });
}
