import crypto from "node:crypto";
import { prisma } from "../db";
import { getEffectiveIntegrationConfigs, type EffectiveIntegrationConfigs } from "./runtime-config";
import { getSubscriptionPackageIds } from "../tips-utils";

export type TipChannel = "TELEGRAM" | "WHATSAPP" | "SMS";

export interface ResolvedRecipient {
  subscriberId: string | null;
  clientId: string | null;
  fullName: string;
  channel: TipChannel;
  target: string;
}

interface DispatchOutcome {
  subscriberId: string | null;
  clientId: string | null;
  channel: TipChannel;
  recipientTarget: string;
  status: "SENT" | "TEST_MODE" | "NOT_CONFIGURED" | "FAILED";
  provider: string;
  providerRef: string | null;
  latencyMs: number;
  errorMessage: string | null;
}

/**
 * Resolves all active eligible recipients for a Tip by merging:
 * 1) Automatically enrolled ACTIVE Clients with matching Subscription.packageId (or any active plan)
 * 2) Manually added/customized active PlanSubscriber records
 * Executed in a single parallel DB round-trip and deduplicated per (channel, target).
 */
export async function getEligibleTipRecipients(params: {
  targetPackageIds: string[];
  channels: TipChannel[];
  useExplicitSelection?: boolean;
  selectedClientIds?: string[];
  selectedSubscriberIds?: string[];
}): Promise<{
  recipients: ResolvedRecipient[];
  uniqueSubscribersCount: number;
}> {
  const pkgFilter = params.targetPackageIds.filter(Boolean);
  const broadcastAll = pkgFilter.length === 0;
  const useExplicit = Boolean(params.useExplicitSelection);
  const clientSet = new Set((params.selectedClientIds || []).filter(Boolean));
  const subSet = new Set((params.selectedSubscriberIds || []).filter(Boolean));

  const [allActiveClients, manualSubscribers, cfg] = await Promise.all([
    prisma.client.findMany({
      where: {
        deletedAt: null,
        status: "ACTIVE",
        ...(useExplicit ? { id: { in: Array.from(clientSet) } } : {}),
      },
      select: {
        id: true,
        fullName: true,
        mobile: true,
        subscriptions: {
          where: { isDraft: false, isPaused: false },
          orderBy: { createdAt: "desc" },
          select: {
            packageId: true,
            selectedPackageIdsJson: true,
            deliveryChannel: true,
            deliveryContact: true,
          },
        },
      },
    }),
    prisma.planSubscriber.findMany({
      where: {
        isActive: true,
        ...(useExplicit
          ? { id: { in: Array.from(subSet) } }
          : broadcastAll
            ? {}
            : {
                OR: [{ packageId: { in: pkgFilter } }, { packageId: null }],
              }),
      },
    }),
    getEffectiveIntegrationConfigs(),
  ]);

  // Never dispatch tips to clients whose subscriptions are all currently paused
  const unpausedActiveClients = allActiveClients.filter((c) => c.subscriptions.length > 0);
  const activeClients = useExplicit
    ? unpausedActiveClients
    : broadcastAll
      ? unpausedActiveClients
      : unpausedActiveClients.filter((c) =>
          c.subscriptions.some((sub) =>
            getSubscriptionPackageIds(sub).some((id) => pkgFilter.includes(id))
          )
        );

  // Merge extra channel contacts (e.g. Telegram Chat ID) from linked PlanSubscriber rows without double-counting
  const linkedTelegramByClientId = new Map<string, string>();
  for (const sub of manualSubscribers) {
    if (sub.clientId && sub.telegramChatId) {
      linkedTelegramByClientId.set(sub.clientId, sub.telegramChatId.trim());
    }
  }
  const activeClientIdSet = new Set(activeClients.map((c) => c.id));

  const wantedChannels = new Set<TipChannel>(params.channels);
  const seenKey = new Set<string>();
  const recipients: ResolvedRecipient[] = [];
  const personKeys = new Set<string>();

  const pushTarget = (entry: ResolvedRecipient) => {
    const clean = entry.target.trim();
    if (!clean || !wantedChannels.has(entry.channel)) return;
    const key = `${entry.channel}:${clean.toLowerCase()}`;
    if (seenKey.has(key)) return;
    seenKey.add(key);
    recipients.push({ ...entry, target: clean });
  };

  // Optional Master Telegram Broadcast Channel + Multi-Channel Telegram list
  if (wantedChannels.has("TELEGRAM") && cfg.telegram.defaultChatId) {
    pushTarget({
      subscriberId: null,
      clientId: null,
      fullName: "Telegram Advisory Channel",
      channel: "TELEGRAM",
      target: cfg.telegram.defaultChatId,
    });
  }
  if (wantedChannels.has("TELEGRAM") && cfg.telegram.channelsJson) {
    try {
      const extraChannels = JSON.parse(cfg.telegram.channelsJson) as Array<{
        label?: string;
        chatId?: string;
        active?: boolean;
      }>;
      if (Array.isArray(extraChannels)) {
        for (const ch of extraChannels) {
          if (ch && ch.active !== false && ch.chatId?.trim()) {
            pushTarget({
              subscriberId: null,
              clientId: null,
              fullName: ch.label?.trim() || "Telegram Channel",
              channel: "TELEGRAM",
              target: ch.chatId.trim(),
            });
          }
        }
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  // Auto-enrolled Active Clients
  for (const c of activeClients) {
    personKeys.add(`client:${c.id}`);
    const subWithContact = c.subscriptions.find((s) => s.deliveryContact?.trim());
    const deliveryContact = subWithContact?.deliveryContact?.trim() || "";
    const linkedTg = linkedTelegramByClientId.get(c.id) || "";
    const tgTarget =
      deliveryContact && /^-?\d+$|^@[A-Za-z0-9_]{4,}$/.test(deliveryContact)
        ? deliveryContact
        : linkedTg;

    if (wantedChannels.has("WHATSAPP")) {
      pushTarget({
        subscriberId: null,
        clientId: c.id,
        fullName: c.fullName,
        channel: "WHATSAPP",
        target: c.mobile,
      });
    }
    if (wantedChannels.has("SMS")) {
      pushTarget({
        subscriberId: null,
        clientId: c.id,
        fullName: c.fullName,
        channel: "SMS",
        target: c.mobile,
      });
    }
    if (wantedChannels.has("TELEGRAM") && tgTarget) {
      pushTarget({
        subscriberId: null,
        clientId: c.id,
        fullName: c.fullName,
        channel: "TELEGRAM",
        target: tgTarget,
      });
    }
  }

  // Manually added / standalone Plan Subscribers (skip AUTO_CLIENT duplicates already dispatched above)
  for (const sub of manualSubscribers) {
    if (sub.clientId && activeClientIdSet.has(sub.clientId) && !subSet.has(sub.id)) {
      continue;
    }
    personKeys.add(sub.clientId ? `client:${sub.clientId}` : `sub:${sub.id}`);
    let prefChannels: TipChannel[] = ["TELEGRAM", "WHATSAPP", "SMS"];
    try {
      const parsed = JSON.parse(sub.preferredChannelsJson);
      if (Array.isArray(parsed) && parsed.length > 0) {
        prefChannels = parsed as TipChannel[];
      }
    } catch {
      // use defaults
    }

    if (prefChannels.includes("WHATSAPP") && (sub.whatsappNumber || sub.mobile)) {
      pushTarget({
        subscriberId: sub.id,
        clientId: sub.clientId,
        fullName: sub.fullName,
        channel: "WHATSAPP",
        target: sub.whatsappNumber || sub.mobile,
      });
    }
    if (prefChannels.includes("SMS") && sub.mobile) {
      pushTarget({
        subscriberId: sub.id,
        clientId: sub.clientId,
        fullName: sub.fullName,
        channel: "SMS",
        target: sub.mobile,
      });
    }
    if (prefChannels.includes("TELEGRAM") && sub.telegramChatId) {
      pushTarget({
        subscriberId: sub.id,
        clientId: sub.clientId,
        fullName: sub.fullName,
        channel: "TELEGRAM",
        target: sub.telegramChatId,
      });
    }
  }

  return {
    recipients,
    uniqueSubscribersCount: Math.max(personKeys.size, recipients.length > 0 ? 1 : 0),
  };
}

async function sendSingleChannelMessage(
  cfg: EffectiveIntegrationConfigs,
  recipient: ResolvedRecipient,
  richText: string,
  smsText: string
): Promise<DispatchOutcome> {
  const start = performance.now();
  const elapsed = () => Math.max(1, Math.round(performance.now() - start));

  if (recipient.channel === "TELEGRAM") {
    const prov = cfg.telegram.provider;
    if (prov === "none") {
      return {
        subscriberId: recipient.subscriberId,
        clientId: recipient.clientId,
        channel: "TELEGRAM",
        recipientTarget: recipient.target,
        status: "NOT_CONFIGURED",
        provider: "NONE",
        providerRef: null,
        latencyMs: elapsed(),
        errorMessage: "Telegram provider not configured.",
      };
    }
    if (prov === "sandbox") {
      return {
        subscriberId: recipient.subscriberId,
        clientId: recipient.clientId,
        channel: "TELEGRAM",
        recipientTarget: recipient.target,
        status: "TEST_MODE",
        provider: "SANDBOX_TELEGRAM",
        providerRef: `SBX-TG-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        latencyMs: elapsed(),
        errorMessage: null,
      };
    }
    if (!cfg.telegram.botToken) {
      return {
        subscriberId: recipient.subscriberId,
        clientId: recipient.clientId,
        channel: "TELEGRAM",
        recipientTarget: recipient.target,
        status: "NOT_CONFIGURED",
        provider: "TELEGRAM_BOT",
        providerRef: null,
        latencyMs: elapsed(),
        errorMessage: "Telegram Bot Token missing.",
      };
    }
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${cfg.telegram.botToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            chat_id: recipient.target,
            text: richText,
            disable_web_page_preview: true,
          }),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        description?: string;
        result?: { message_id?: number };
      };
      if (!res.ok || data.ok === false) {
        throw new Error(data.description || `Telegram HTTP ${res.status}`);
      }
      return {
        subscriberId: recipient.subscriberId,
        clientId: recipient.clientId,
        channel: "TELEGRAM",
        recipientTarget: recipient.target,
        status: "SENT",
        provider: "TELEGRAM_BOT",
        providerRef: String(data.result?.message_id || `TG-${Date.now()}`),
        latencyMs: elapsed(),
        errorMessage: null,
      };
    } catch (err) {
      return {
        subscriberId: recipient.subscriberId,
        clientId: recipient.clientId,
        channel: "TELEGRAM",
        recipientTarget: recipient.target,
        status: "FAILED",
        provider: "TELEGRAM_BOT",
        providerRef: null,
        latencyMs: elapsed(),
        errorMessage: err instanceof Error ? err.message : "Telegram dispatch error",
      };
    }
  }

  if (recipient.channel === "WHATSAPP") {
    const prov = cfg.whatsapp.provider;
    if (prov === "none") {
      return {
        subscriberId: recipient.subscriberId,
        clientId: recipient.clientId,
        channel: "WHATSAPP",
        recipientTarget: recipient.target,
        status: "NOT_CONFIGURED",
        provider: "NONE",
        providerRef: null,
        latencyMs: elapsed(),
        errorMessage: "WhatsApp provider not configured.",
      };
    }
    if (prov === "sandbox") {
      return {
        subscriberId: recipient.subscriberId,
        clientId: recipient.clientId,
        channel: "WHATSAPP",
        recipientTarget: recipient.target,
        status: "TEST_MODE",
        provider: "SANDBOX_WHATSAPP",
        providerRef: `SBX-WA-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        latencyMs: elapsed(),
        errorMessage: null,
      };
    }
    if (!cfg.whatsapp.apiUrl || !cfg.whatsapp.apiToken) {
      return {
        subscriberId: recipient.subscriberId,
        clientId: recipient.clientId,
        channel: "WHATSAPP",
        recipientTarget: recipient.target,
        status: "NOT_CONFIGURED",
        provider: prov.toUpperCase(),
        providerRef: null,
        latencyMs: elapsed(),
        errorMessage: "WhatsApp API URL or Token missing.",
      };
    }
    try {
      const res = await fetch(cfg.whatsapp.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${cfg.whatsapp.apiToken}`,
        },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          to: recipient.target,
          phoneNumberId: cfg.whatsapp.phoneNumberId || undefined,
          body: richText,
        }),
      });
      if (!res.ok) throw new Error(`WhatsApp API HTTP ${res.status}`);
      return {
        subscriberId: recipient.subscriberId,
        clientId: recipient.clientId,
        channel: "WHATSAPP",
        recipientTarget: recipient.target,
        status: "SENT",
        provider: prov.toUpperCase(),
        providerRef: `WA-${Date.now()}`,
        latencyMs: elapsed(),
        errorMessage: null,
      };
    } catch (err) {
      return {
        subscriberId: recipient.subscriberId,
        clientId: recipient.clientId,
        channel: "WHATSAPP",
        recipientTarget: recipient.target,
        status: "FAILED",
        provider: prov.toUpperCase(),
        providerRef: null,
        latencyMs: elapsed(),
        errorMessage: err instanceof Error ? err.message : "WhatsApp dispatch error",
      };
    }
  }

  // SMS
  const smsProv = cfg.sms.provider;
  if (smsProv === "none") {
    return {
      subscriberId: recipient.subscriberId,
      clientId: recipient.clientId,
      channel: "SMS",
      recipientTarget: recipient.target,
      status: "NOT_CONFIGURED",
      provider: "NONE",
      providerRef: null,
      latencyMs: elapsed(),
      errorMessage: "SMS provider not configured.",
    };
  }
  if (smsProv === "sandbox") {
    return {
      subscriberId: recipient.subscriberId,
      clientId: recipient.clientId,
      channel: "SMS",
      recipientTarget: recipient.target,
      status: "TEST_MODE",
      provider: "SANDBOX_SMS",
      providerRef: `SBX-SMS-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
      latencyMs: elapsed(),
      errorMessage: null,
    };
  }
  if (!cfg.sms.apiUrl || !cfg.sms.apiKey) {
    return {
      subscriberId: recipient.subscriberId,
      clientId: recipient.clientId,
      channel: "SMS",
      recipientTarget: recipient.target,
      status: "NOT_CONFIGURED",
      provider: smsProv.toUpperCase(),
      providerRef: null,
      latencyMs: elapsed(),
      errorMessage: "SMS API URL or Key missing.",
    };
  }
  try {
    const res = await fetch(cfg.sms.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.sms.apiKey}`,
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        to: recipient.target,
        message: smsText,
        senderId: cfg.sms.senderId || "YOURCO",
      }),
    });
    if (!res.ok) throw new Error(`SMS API HTTP ${res.status}`);
    return {
      subscriberId: recipient.subscriberId,
      clientId: recipient.clientId,
      channel: "SMS",
      recipientTarget: recipient.target,
      status: "SENT",
      provider: smsProv.toUpperCase(),
      providerRef: `SMS-${Date.now()}`,
      latencyMs: elapsed(),
      errorMessage: null,
    };
  } catch (err) {
    return {
      subscriberId: recipient.subscriberId,
      clientId: recipient.clientId,
      channel: "SMS",
      recipientTarget: recipient.target,
      status: "FAILED",
      provider: smsProv.toUpperCase(),
      providerRef: null,
      latencyMs: elapsed(),
      errorMessage: err instanceof Error ? err.message : "SMS dispatch error",
    };
  }
}

/**
 * Zero-delay parallel tip fan-out: fires every channel & subscriber concurrently via Promise.allSettled
 * in a single round-trip and persists bulk delivery logs afterwards so network I/O is never serialized.
 */
export async function dispatchTipRealTimeParallel(params: {
  tipId: string;
  targetPackageIds: string[];
  channels: TipChannel[];
  richText: string;
  smsText: string;
  useExplicitSelection?: boolean;
  selectedClientIds?: string[];
  selectedSubscriberIds?: string[];
}): Promise<{
  totalDispatches: number;
  uniqueSubscribersCount: number;
  deliveredCount: number;
  failedCount: number;
  dispatchDurationMs: number;
  outcomes: DispatchOutcome[];
}> {
  const t0 = performance.now();

  const [{ recipients, uniqueSubscribersCount }, cfg] = await Promise.all([
    getEligibleTipRecipients({
      targetPackageIds: params.targetPackageIds,
      channels: params.channels,
      useExplicitSelection: params.useExplicitSelection,
      selectedClientIds: params.selectedClientIds,
      selectedSubscriberIds: params.selectedSubscriberIds,
    }),
    getEffectiveIntegrationConfigs(),
  ]);

  // If no client/subscriber targets exist yet for selected channels, log channel-level status entries cleanly
  const dispatchTargets: ResolvedRecipient[] = [...recipients];
  if (dispatchTargets.length === 0) {
    for (const ch of params.channels) {
      if (ch === "TELEGRAM" && cfg.telegram.defaultChatId) {
        dispatchTargets.push({
          subscriberId: null,
          clientId: null,
          fullName: "Telegram Channel",
          channel: "TELEGRAM",
          target: cfg.telegram.defaultChatId,
        });
      }
    }
  }

  const settled = await Promise.allSettled(
    dispatchTargets.map((r) => sendSingleChannelMessage(cfg, r, params.richText, params.smsText))
  );

  const outcomes: DispatchOutcome[] = settled.map((res, i) => {
    if (res.status === "fulfilled") return res.value;
    const target = dispatchTargets[i];
    return {
      subscriberId: target.subscriberId,
      clientId: target.clientId,
      channel: target.channel,
      recipientTarget: target.target,
      status: "FAILED",
      provider: "UNKNOWN",
      providerRef: null,
      latencyMs: Math.round(performance.now() - t0),
      errorMessage: res.reason instanceof Error ? res.reason.message : "Parallel dispatch error",
    };
  });

  const dispatchDurationMs = Math.max(1, Math.round(performance.now() - t0));
  const deliveredCount = outcomes.filter(
    (o) => o.status === "SENT" || o.status === "TEST_MODE"
  ).length;
  const failedCount = outcomes.filter((o) => o.status === "FAILED").length;

  if (outcomes.length > 0) {
    await prisma.tipDeliveryLog.createMany({
      data: outcomes.map((o) => ({
        tipId: params.tipId,
        subscriberId: o.subscriberId,
        clientId: o.clientId,
        channel: o.channel,
        recipientTarget: o.recipientTarget,
        status: o.status,
        provider: o.provider,
        providerRef: o.providerRef,
        latencyMs: o.latencyMs,
        errorMessage: o.errorMessage,
      })),
    });
  }

  return {
    totalDispatches: outcomes.length,
    uniqueSubscribersCount,
    deliveredCount,
    failedCount,
    dispatchDurationMs,
    outcomes,
  };
}
