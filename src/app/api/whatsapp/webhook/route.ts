import { NextRequest, NextResponse } from 'next/server';
import {
  getWhatsAppCloudConfig,
  markWhatsAppMessageRead,
  sendWhatsAppInteractiveButtons,
  sendWhatsAppInteractiveList,
  sendWhatsAppText,
  verifyMetaWebhookSignature,
} from '@/lib/whatsapp-cloud';
import { handleChatbotMessage } from '@/lib/chatbot-engine';

// Deduplicate Meta webhook retries by message ID (10 min TTL)
const processedMessageIds = new Map<string, number>();
// Human takeover pause map when staff replies manually from WhatsApp Business App (Coexistence echo)
const humanTakeoverUntil = new Map<string, number>();
const MESSAGE_DEDUPE_TTL_MS = 10 * 60 * 1000;
const HUMAN_PAUSE_MS = 30 * 60 * 1000;

function markProcessed(messageId: string): boolean {
  const now = Date.now();
  // Opportunistic cleanup
  if (processedMessageIds.size > 500) {
    for (const [id, ts] of processedMessageIds.entries()) {
      if (now - ts > MESSAGE_DEDUPE_TTL_MS) processedMessageIds.delete(id);
    }
  }
  if (processedMessageIds.has(messageId)) return false;
  processedMessageIds.set(messageId, now);
  return true;
}

function isHumanPaused(waId: string): boolean {
  const until = humanTakeoverUntil.get(waId);
  if (!until) return false;
  if (Date.now() > until) {
    humanTakeoverUntil.delete(waId);
    return false;
  }
  return true;
}

interface MetaIncomingMessage {
  id?: string;
  from?: string;
  type?: string;
  text?: { body?: string };
  button?: { payload?: string; text?: string };
  interactive?: {
    type?: string;
    button_reply?: { id?: string; title?: string };
    list_reply?: { id?: string; title?: string; description?: string };
  };
}

function extractIncomingTextAndAction(msg: MetaIncomingMessage): { text: string; actionId?: string } {
  if (msg.type === 'text') {
    return { text: (msg.text?.body || '').trim() };
  }
  if (msg.type === 'button') {
    return {
      text: (msg.button?.text || msg.button?.payload || '').trim(),
      actionId: msg.button?.payload || undefined,
    };
  }
  if (msg.type === 'interactive') {
    const btn = msg.interactive?.button_reply;
    if (btn) {
      return { text: (btn.title || btn.id || '').trim(), actionId: btn.id || undefined };
    }
    const list = msg.interactive?.list_reply;
    if (list) {
      return { text: (list.title || list.id || '').trim(), actionId: list.id || undefined };
    }
  }
  return { text: '' };
}

/**
 * GET: Meta WhatsApp Cloud API Webhook Verification Handshake
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  const cfg = getWhatsAppCloudConfig();

  if (mode === 'subscribe' && challenge) {
    if (!cfg.verifyToken) {
      console.warn('[WhatsApp Webhook] WHATSAPP_VERIFY_TOKEN is not set in environment.');
      return NextResponse.json({ error: 'Verify token not configured.' }, { status: 500 });
    }
    if (token === cfg.verifyToken) {
      return new NextResponse(challenge, {
        status: 200,
        headers: { 'Content-Type': 'text/plain' },
      });
    }
    return NextResponse.json({ error: 'Invalid verify token.' }, { status: 403 });
  }

  return NextResponse.json({
    ok: true,
    webhook: 'SapCod Meta WhatsApp Cloud API Webhook',
    configured: Boolean(cfg.phoneNumberId && cfg.accessToken && cfg.verifyToken),
  });
}

/**
 * POST: Receive inbound WhatsApp messages & Coexistence human-reply echoes from Meta
 */
export async function POST(req: NextRequest) {
  let rawBody = '';
  try {
    rawBody = await req.text();
  } catch {
    return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
  }

  // Verify HMAC-SHA256 signature when WHATSAPP_APP_SECRET is configured
  const sig = req.headers.get('x-hub-signature-256');
  if (!verifyMetaWebhookSignature(rawBody, sig)) {
    console.warn('[WhatsApp Webhook] Signature verification failed.');
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 403 });
  }

  let body: any;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Malformed JSON.' }, { status: 400 });
  }

  if (body?.object !== 'whatsapp_business_account') {
    return NextResponse.json({ status: 'ignored' }, { status: 200 });
  }

  const entries = Array.isArray(body?.entry) ? body.entry : [];

  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      const value = change?.value || {};
      const field = change?.field || '';

      // Coexistence: If founder/team replies directly from phone's WhatsApp Business App,
      // pause bot auto-replies for 30 minutes for that customer so human chat isn't interrupted!
      if (field === 'smb_message_echoes' && Array.isArray(value?.message_echoes)) {
        for (const echo of value.message_echoes) {
          const customerWaId = String(echo?.to || '').trim();
          const echoText = String(echo?.text?.body || '').trim().toLowerCase();
          if (customerWaId) {
            if (echoText === '/bot') {
              humanTakeoverUntil.delete(customerWaId);
            } else {
              humanTakeoverUntil.set(customerWaId, Date.now() + HUMAN_PAUSE_MS);
            }
          }
        }
        continue;
      }

      const contacts = Array.isArray(value?.contacts) ? value.contacts : [];
      const contactNameMap = new Map<string, string>();
      for (const c of contacts) {
        if (c?.wa_id && c?.profile?.name) {
          contactNameMap.set(String(c.wa_id), String(c.profile.name));
        }
      }

      const messages: MetaIncomingMessage[] = Array.isArray(value?.messages) ? value.messages : [];
      for (const msg of messages) {
        const messageId = String(msg?.id || '');
        const fromWaId = String(msg?.from || '').trim();
        if (!fromWaId) continue;
        if (messageId && !markProcessed(messageId)) continue;

        // Send read receipt (blue tick) non-blocking
        if (messageId) {
          markWhatsAppMessageRead(messageId).catch(() => {});
        }

        const { text, actionId } = extractIncomingTextAndAction(msg);

        // If user explicitly sends "/bot", resume AI immediately even during human takeover
        if (text.toLowerCase() === '/bot') {
          humanTakeoverUntil.delete(fromWaId);
        } else if (isHumanPaused(fromWaId)) {
          continue;
        }

        if (!text && !actionId) {
          await sendWhatsAppText(
            fromWaId,
            `Abhi main text messages aur menu selections samajh sakta hoon. Please apna sawaal type karein ya *menu* likhein! 😊`
          );
          continue;
        }

        try {
          const botReply = await handleChatbotMessage({
            channel: 'WHATSAPP',
            sessionId: `wa_${fromWaId}`,
            text,
            actionId,
            senderPhone: fromWaId,
            senderName: contactNameMap.get(fromWaId),
          });

          if (botReply.list && botReply.list.rows.length > 0) {
            await sendWhatsAppInteractiveList(
              fromWaId,
              botReply.list.header,
              botReply.reply,
              botReply.list.buttonLabel,
              botReply.list.rows,
              botReply.list.sectionTitle
            );
          } else if (botReply.buttons && botReply.buttons.length > 0) {
            await sendWhatsAppInteractiveButtons(
              fromWaId,
              botReply.reply,
              botReply.buttons,
              'SapCod AI Assistant'
            );
          } else {
            await sendWhatsAppText(fromWaId, botReply.reply, { previewUrl: true });
          }
        } catch (err) {
          console.error('[WhatsApp Webhook Handler Error]:', err instanceof Error ? err.message : err);
          await sendWhatsAppText(
            fromWaId,
            `Sorry, ek temporary technical issue aa gaya. Please thodi der baad try karein ya seedha *sapcod.com* par visit karein.`
          );
        }
      }
    }
  }

  return NextResponse.json({ status: 'ok' }, { status: 200 });
}
