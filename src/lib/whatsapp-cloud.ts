import crypto from 'crypto';
import { CONVERSION_CONFIG } from '@/config/conversion';

export interface WhatsAppCloudConfig {
  phoneNumberId: string;
  accessToken: string;
  verifyToken: string;
  appSecret: string;
  businessNumber: string;
  adminNumber: string;
  apiVersion: string;
  templateLang: string;
  templates: {
    appointment: string;
    quote: string;
    contact: string;
    adminAlert: string;
  };
}

export interface WhatsAppSendResult {
  sent: boolean;
  simulated?: boolean;
  messageId?: string;
  error?: string;
}

export interface WhatsAppButton {
  id: string;
  title: string;
}

export interface WhatsAppListRow {
  id: string;
  title: string;
  description?: string;
}

export type WhatsAppNotificationEvent =
  | {
      type: 'APPOINTMENT';
      recipientPhone: string;
      name: string;
      ref: string;
      date: string;
      timeSlot: string;
      service: string;
      meetingLink: string;
    }
  | {
      type: 'QUOTE';
      recipientPhone: string;
      name: string;
      ref: string;
      service: string;
      budget: string;
      email: string;
      isNewClient?: boolean;
      tempPassword?: string;
    }
  | {
      type: 'CONTACT';
      recipientPhone?: string;
      name: string;
      subject: string;
      email: string;
      message: string;
    };

export function getWhatsAppCloudConfig(): WhatsAppCloudConfig {
  const businessNumber = normalizeWhatsAppPhone(
    process.env.WHATSAPP_BUSINESS_NUMBER || CONVERSION_CONFIG.whatsappNumber || '917838020709'
  );
  return {
    phoneNumberId: (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim(),
    accessToken: (process.env.WHATSAPP_ACCESS_TOKEN || '').trim(),
    verifyToken: (process.env.WHATSAPP_VERIFY_TOKEN || '').trim(),
    appSecret: (process.env.WHATSAPP_APP_SECRET || '').trim(),
    businessNumber,
    adminNumber: normalizeWhatsAppPhone(process.env.WHATSAPP_ADMIN_NUMBER || businessNumber),
    apiVersion: (process.env.WHATSAPP_API_VERSION || 'v21.0').trim(),
    templateLang: (process.env.WHATSAPP_TEMPLATE_LANG || 'en_US').trim(),
    templates: {
      appointment: (process.env.WHATSAPP_TEMPLATE_APPOINTMENT || '').trim(),
      quote: (process.env.WHATSAPP_TEMPLATE_QUOTE || '').trim(),
      contact: (process.env.WHATSAPP_TEMPLATE_CONTACT || '').trim(),
      adminAlert: (process.env.WHATSAPP_TEMPLATE_ADMIN_ALERT || '').trim(),
    },
  };
}

export function isWhatsAppCloudConfigured(): boolean {
  const cfg = getWhatsAppCloudConfig();
  return Boolean(cfg.phoneNumberId && cfg.accessToken);
}

/**
 * Normalize phone number to international digits-only format expected by Meta Cloud API.
 * Defaults 10-digit Indian mobile numbers (starting with 6-9) to 91 prefix.
 */
export function normalizeWhatsAppPhone(raw: string | null | undefined): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0') && /^[6-9]/.test(digits.slice(1))) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

/**
 * Verify Meta webhook payload signature (X-Hub-Signature-256).
 * Gracefully allows unsigned requests only when WHATSAPP_APP_SECRET is not configured.
 */
export function verifyMetaWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const { appSecret } = getWhatsAppCloudConfig();
  if (!appSecret) {
    return true;
  }
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }
  const provided = signatureHeader.slice('sha256='.length).trim();
  const expected = crypto.createHmac('sha256', appSecret).update(rawBody, 'utf8').digest('hex');

  try {
    const providedBuf = Buffer.from(provided, 'hex');
    const expectedBuf = Buffer.from(expected, 'hex');
    if (providedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(providedBuf, expectedBuf);
  } catch {
    return false;
  }
}

function splitMessageChunks(text: string, maxLen = 3800): string[] {
  const clean = text.trim();
  if (clean.length <= maxLen) return [clean];
  const chunks: string[] = [];
  let remaining = clean;
  while (remaining.length > maxLen) {
    let splitIdx = remaining.lastIndexOf('\n', maxLen);
    if (splitIdx < maxLen * 0.5) splitIdx = remaining.lastIndexOf(' ', maxLen);
    if (splitIdx < maxLen * 0.5) splitIdx = maxLen;
    chunks.push(remaining.slice(0, splitIdx).trim());
    remaining = remaining.slice(splitIdx).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

async function postMetaMessage(payload: Record<string, unknown>): Promise<WhatsAppSendResult> {
  const cfg = getWhatsAppCloudConfig();
  if (!cfg.phoneNumberId || !cfg.accessToken) {
    console.log('[WhatsApp Cloud API Simulated]', JSON.stringify(payload).slice(0, 280));
    return { sent: false, simulated: true, error: 'WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_ACCESS_TOKEN not configured.' };
  }

  const endpoint = `https://graph.facebook.com/${cfg.apiVersion}/${cfg.phoneNumberId}/messages`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        ...payload,
      }),
      signal: AbortSignal.timeout(10000),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = data?.error?.message || `HTTP ${res.status}`;
      console.error('[WhatsApp Cloud API Error]', errMsg, JSON.stringify(data?.error || {}).slice(0, 220));
      return { sent: false, error: errMsg };
    }

    const messageId = data?.messages?.[0]?.id;
    return { sent: true, messageId };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Network error';
    console.error('[WhatsApp Cloud API Dispatch Failed]', msg);
    return { sent: false, error: msg };
  }
}

export async function markWhatsAppMessageRead(messageId: string): Promise<void> {
  const cfg = getWhatsAppCloudConfig();
  if (!cfg.phoneNumberId || !cfg.accessToken || !messageId) return;
  try {
    const endpoint = `https://graph.facebook.com/${cfg.apiVersion}/${cfg.phoneNumberId}/messages`;
    await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        status: 'read',
        message_id: messageId,
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // non-fatal
  }
}

export async function sendWhatsAppText(
  to: string,
  body: string,
  options?: { previewUrl?: boolean }
): Promise<WhatsAppSendResult> {
  const recipient = normalizeWhatsAppPhone(to);
  if (!recipient) return { sent: false, error: 'Invalid recipient phone number.' };

  const chunks = splitMessageChunks(body);
  let lastResult: WhatsAppSendResult = { sent: false };

  for (const chunk of chunks) {
    lastResult = await postMetaMessage({
      recipient_type: 'individual',
      to: recipient,
      type: 'text',
      text: {
        preview_url: Boolean(options?.previewUrl),
        body: chunk,
      },
    });
    if (!lastResult.sent) break;
  }

  return lastResult;
}

export async function sendWhatsAppInteractiveButtons(
  to: string,
  bodyText: string,
  buttons: WhatsAppButton[],
  footerText?: string
): Promise<WhatsAppSendResult> {
  const recipient = normalizeWhatsAppPhone(to);
  if (!recipient) return { sent: false, error: 'Invalid recipient phone number.' };

  const validButtons = buttons
    .filter((b) => b.id && b.title)
    .slice(0, 3)
    .map((b) => ({
      type: 'reply',
      reply: {
        id: b.id.slice(0, 256),
        title: b.title.slice(0, 20),
      },
    }));

  if (validButtons.length === 0) {
    return sendWhatsAppText(recipient, bodyText);
  }

  return postMetaMessage({
    recipient_type: 'individual',
    to: recipient,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: bodyText.slice(0, 1024) },
      ...(footerText ? { footer: { text: footerText.slice(0, 60) } } : {}),
      action: { buttons: validButtons },
    },
  });
}

export async function sendWhatsAppInteractiveList(
  to: string,
  headerText: string,
  bodyText: string,
  buttonLabel: string,
  rows: WhatsAppListRow[],
  sectionTitle = 'Options'
): Promise<WhatsAppSendResult> {
  const recipient = normalizeWhatsAppPhone(to);
  if (!recipient) return { sent: false, error: 'Invalid recipient phone number.' };

  const validRows = rows
    .filter((r) => r.id && r.title)
    .slice(0, 10)
    .map((r) => ({
      id: r.id.slice(0, 200),
      title: r.title.slice(0, 24),
      ...(r.description ? { description: r.description.slice(0, 72) } : {}),
    }));

  if (validRows.length === 0) {
    return sendWhatsAppText(recipient, bodyText);
  }

  return postMetaMessage({
    recipient_type: 'individual',
    to: recipient,
    type: 'interactive',
    interactive: {
      type: 'list',
      header: { type: 'text', text: headerText.slice(0, 60) },
      body: { text: bodyText.slice(0, 1024) },
      action: {
        button: buttonLabel.slice(0, 20),
        sections: [
          {
            title: sectionTitle.slice(0, 24),
            rows: validRows,
          },
        ],
      },
    },
  });
}

export async function sendWhatsAppTemplate(
  to: string,
  templateName: string,
  bodyParameters: string[],
  lang?: string
): Promise<WhatsAppSendResult> {
  const recipient = normalizeWhatsAppPhone(to);
  if (!recipient) return { sent: false, error: 'Invalid recipient phone number.' };

  const cfg = getWhatsAppCloudConfig();
  return postMetaMessage({
    to: recipient,
    type: 'template',
    template: {
      name: templateName,
      language: { code: lang || cfg.templateLang },
      ...(bodyParameters.length > 0
        ? {
            components: [
              {
                type: 'body',
                parameters: bodyParameters.map((val) => ({
                  type: 'text',
                  text: String(val || '-').slice(0, 1000),
                })),
              },
            ],
          }
        : {}),
    },
  });
}

/**
 * Send non-blocking WhatsApp confirmation to user + alert to admin on website form submissions.
 * Uses approved Meta Templates if env vars are configured; otherwise falls back to direct text
 * (which delivers inside an active 24h customer care window or sandbox test recipient).
 */
export async function notifyWhatsAppEvent(event: WhatsAppNotificationEvent): Promise<void> {
  const cfg = getWhatsAppCloudConfig();
  if (!cfg.phoneNumberId || !cfg.accessToken) {
    console.log(`[WhatsApp Notification Simulated: ${event.type}]`, event.name);
    return;
  }

  const userPhone = normalizeWhatsAppPhone(event.recipientPhone);
  const canSendToUser = Boolean(userPhone && userPhone.length >= 10 && userPhone !== cfg.businessNumber);

  try {
    if (event.type === 'APPOINTMENT') {
      if (canSendToUser) {
        const text = [
          `✅ *Consultation Confirmed — SapCod*`,
          ``,
          `Hi ${event.name},`,
          `Your 1-on-1 consultation is booked!`,
          ``,
          `📌 *Ref:* ${event.ref}`,
          `🎯 *Topic:* ${event.service}`,
          `📅 *Date:* ${event.date}`,
          `🕒 *Time:* ${event.timeSlot}`,
          `🔗 *Meet Link:* ${event.meetingLink}`,
          ``,
          `Reply here anytime if you have questions before the call.`,
        ].join('\n');

        if (cfg.templates.appointment) {
          await sendWhatsAppTemplate(userPhone, cfg.templates.appointment, [
            event.name,
            event.ref,
            event.date,
            event.timeSlot,
            event.meetingLink,
          ]);
        } else {
          await sendWhatsAppText(userPhone, text, { previewUrl: true });
        }
      }

      if (cfg.adminNumber && cfg.adminNumber !== cfg.businessNumber) {
        const alertText = `📅 *New Appointment [${event.ref}]*\nName: ${event.name}\nPhone: +${userPhone || 'N/A'}\nDate: ${event.date} (${event.timeSlot})\nTopic: ${event.service}`;
        if (cfg.templates.adminAlert) {
          await sendWhatsAppTemplate(cfg.adminNumber, cfg.templates.adminAlert, ['New Appointment', event.name, `${event.date} | ${event.timeSlot} | ${event.ref}`]);
        } else {
          await sendWhatsAppText(cfg.adminNumber, alertText);
        }
      }
      return;
    }

    if (event.type === 'QUOTE') {
      if (canSendToUser) {
        const lines = [
          `🧾 *Quote Request Received — SapCod*`,
          ``,
          `Hi ${event.name},`,
          `We've registered your quote request.`,
          ``,
          `📌 *Ref:* ${event.ref}`,
          `💼 *Service:* ${event.service}`,
          `💰 *Budget:* ${event.budget || 'Custom'}`,
          `📧 *Email:* ${event.email}`,
          ``,
          event.isNewClient && event.tempPassword
            ? `🔐 *Client Portal Ready:* https://sapcod.com/portal/login\n(Your login password has been emailed to ${event.email}.)`
            : `🔐 Track status anytime at: https://sapcod.com/portal/login`,
          ``,
          `Our solutions architect will share your tailored proposal within 24 hours. Reply here for any quick questions!`,
        ];
        if (cfg.templates.quote) {
          await sendWhatsAppTemplate(userPhone, cfg.templates.quote, [
            event.name,
            event.ref,
            event.service,
            event.budget || 'Custom',
          ]);
        } else {
          await sendWhatsAppText(userPhone, lines.join('\n'), { previewUrl: true });
        }
      }

      if (cfg.adminNumber && cfg.adminNumber !== cfg.businessNumber) {
        const alertText = `🧾 *New Quote [${event.ref}]*\nName: ${event.name}\nPhone: +${userPhone || 'N/A'}\nEmail: ${event.email}\nService: ${event.service}\nBudget: ${event.budget || 'Custom'}`;
        if (cfg.templates.adminAlert) {
          await sendWhatsAppTemplate(cfg.adminNumber, cfg.templates.adminAlert, ['New Quote', event.name, `${event.service} | ${event.budget || 'Custom'} | ${event.ref}`]);
        } else {
          await sendWhatsAppText(cfg.adminNumber, alertText);
        }
      }
      return;
    }

    if (event.type === 'CONTACT') {
      if (canSendToUser) {
        const text = [
          `👋 *Inquiry Received — SapCod*`,
          ``,
          `Hi ${event.name},`,
          `Thank you for contacting SapCod Innovation Lab regarding *${event.subject}*.`,
          `Our team will respond within 24 business hours.`,
          ``,
          `Have a quick question right now? Reply directly here and our AI Assistant will help instantly!`,
        ].join('\n');

        if (cfg.templates.contact) {
          await sendWhatsAppTemplate(userPhone, cfg.templates.contact, [event.name, event.subject]);
        } else {
          await sendWhatsAppText(userPhone, text);
        }
      }

      if (cfg.adminNumber && cfg.adminNumber !== cfg.businessNumber) {
        const alertText = `📬 *New Contact Inquiry*\nName: ${event.name}\nEmail: ${event.email}\nPhone: ${userPhone ? `+${userPhone}` : 'N/A'}\nSubject: ${event.subject}\nMsg: ${event.message.slice(0, 220)}`;
        if (cfg.templates.adminAlert) {
          await sendWhatsAppTemplate(cfg.adminNumber, cfg.templates.adminAlert, ['Contact Inquiry', event.name, `${event.subject}: ${event.message.slice(0, 120)}`]);
        } else {
          await sendWhatsAppText(cfg.adminNumber, alertText);
        }
      }
    }
  } catch (err) {
    console.warn('[WhatsApp Notification Non-Fatal Error]:', err instanceof Error ? err.message : err);
  }
}
