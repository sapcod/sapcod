import { prisma } from "./db";
import { decryptSensitive } from "./crypto";
import { syncCrmLeadFromTouchpoint } from "./crm-and-compliance";
import { postSapcodBridgeEvent } from "./sapcod-bridge";

async function resolveSapcodSyncTarget(): Promise<{ webhookUrl: string; apiKey: string }> {
  let webhookUrl = process.env.SAPCOD_ADMIN_WEBHOOK_URL?.trim() || "";
  let apiKey = process.env.SAPCOD_ADMIN_API_KEY?.trim() || "";

  try {
    const row = await prisma.systemSetting.findUnique({
      where: { key: "sapcod_demo_sync_v1" },
    });
    if (row?.valueJson) {
      const parsed = JSON.parse(row.valueJson) as {
        webhookUrl?: string;
        apiKeyEncrypted?: string;
      };
      if (parsed.webhookUrl?.trim()) webhookUrl = parsed.webhookUrl.trim();
      if (parsed.apiKeyEncrypted) {
        const dec = decryptSensitive(parsed.apiKeyEncrypted);
        if (dec) apiKey = dec;
      }
    }
  } catch {
    // fallback to env vars
  }
  return { webhookUrl, apiKey };
}

export async function syncDemoLeadToSapcod(payload: {
  event: "DEMO_OTP_REQUESTED" | "DEMO_OTP_VERIFIED" | "DEMO_EXIT_FEEDBACK";
  leadId: string;
  fullName?: string | null;
  mobile: string;
  email: string;
  otpVerified: boolean;
  rating?: number | null;
  tags?: string | null;
  comment?: string | null;
  nextStepChoice?: string | null;
  sourcePage?: string | null;
}): Promise<boolean> {
  const { webhookUrl, apiKey } = await resolveSapcodSyncTarget();
  if (!webhookUrl) {
    const ok = await postSapcodBridgeEvent({
      ...payload,
      sourceApp: "sapcod.com/raia",
      timestamp: new Date().toISOString(),
    });
    if (ok) {
      await prisma.demoVisitorLead
        .update({
          where: { id: payload.leadId },
          data: { sapcodSynced: true },
        })
        .catch(() => {});
    }
    return ok;
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        ...payload,
        sourceApp: "demo.sapcod.com",
        timestamp: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      await prisma.demoVisitorLead.update({
        where: { id: payload.leadId },
        data: { sapcodSynced: true },
      });
      return true;
    }
  } catch {
    // Non-blocking: local DB retains full record even if external webhook is unreachable
  }
  return false;
}

export async function upsertDemoVisitorIntoCrm(input: {
  fullName?: string | null;
  mobile: string;
  email: string;
  sourcePage?: string | null;
  notes?: string;
}) {
  try {
    await syncCrmLeadFromTouchpoint({
      fullName: input.fullName?.trim() || "Demo Visitor",
      mobile: input.mobile,
      email: input.email,
      source: "WEBSITE_REGISTRATION",
      sourcePage: input.sourcePage || "https://demo.sapcod.com",
      utmSource: "demo_gate",
      utmMedium: "otp_modal",
      utmCampaign: "sebi_demo_showcase",
      notes: input.notes || "Captured via Demo Access OTP Gate",
      activitySummary: input.notes || "Demo Access 4-Digit OTP Requested",
    });
  } catch {
    // Non-fatal if CRM lead already exists or deduplicates
  }
}
