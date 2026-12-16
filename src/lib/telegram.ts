import { readIntegrations } from '@/lib/integrations-store';

const recentTelegramAlerts = new Map<string, number>();

export function escapeTelegramHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function fetchBotUsername(botToken: string): Promise<string | null> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/getMe`, {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.result?.username || null;
  } catch {
    return null;
  }
}

export async function sendInstantTelegramAlert(
  htmlText: string,
  options?: {
    skipDedupe?: boolean;
    overrideBotToken?: string;
    overrideChatId?: string;
  }
): Promise<{ sent: boolean; reason?: string; botUrl?: string; botUsername?: string }> {
  const cfg = await readIntegrations().catch(() => null);
  const tgCfg = cfg?.telegram;

  const botToken =
    options?.overrideBotToken?.trim() ||
    tgCfg?.botToken?.trim() ||
    process.env.TELEGRAM_BOT_TOKEN?.trim() ||
    '';

  const chatId =
    options?.overrideChatId?.trim() ||
    tgCfg?.chatId?.trim() ||
    process.env.TELEGRAM_CHAT_ID?.trim() ||
    '';

  if (tgCfg && tgCfg.enabled === false && !options?.overrideBotToken) {
    return { sent: false, reason: 'Telegram notifications are disabled in Portal Integrations.' };
  }

  if (!botToken || !chatId) {
    console.log('ℹ️ [Telegram Alert Skipped] Bot Token or Chat ID not configured.');
    return { sent: false, reason: 'Telegram Bot Token or Chat ID is missing.' };
  }

  if (!options?.skipDedupe) {
    const alertHash = `${chatId}_${htmlText.trim().slice(0, 120)}`;
    const now = Date.now();
    const lastSent = recentTelegramAlerts.get(alertHash);
    if (lastSent && now - lastSent < 3 * 60 * 1000) {
      return { sent: true, reason: 'Deduplicated within 3m window.' };
    }
    recentTelegramAlerts.set(alertHash, now);
  }

  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: htmlText,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(6000),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      console.error(`[Telegram API Error ${response.status}]:`, errBody.slice(0, 200));
      if (errBody.includes('chat not found') || errBody.includes('bot was blocked')) {
        const username = await fetchBotUsername(botToken);
        const botUrl = username ? `https://t.me/${username}` : undefined;
        return {
          sent: false,
          botUsername: username || undefined,
          botUrl,
          reason: username
            ? `Aapne abhi tak apne bot @${username} ko Telegram par START nahi kiya hai. Pehle bot open karke "Start" (/start) dabaein, phir dubara Test karein.`
            : 'Chat not found: Please open your bot in Telegram and click Start (/start) first.',
        };
      }
      return { sent: false, reason: `Telegram API HTTP ${response.status}: ${errBody.slice(0, 120)}` };
    }

    console.log('📱 [Telegram Instant Alert Sent] Admin notified.');
    return { sent: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error('[Telegram Dispatch Failed]:', msg);
    return { sent: false, reason: msg };
  }
}
