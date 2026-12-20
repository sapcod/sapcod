import { promises as fs } from 'fs';
import path from 'path';
import { IntegrationsConfig, getDefaultIntegrations } from './integrations-data';

const DATA_DIR = path.join(process.cwd(), 'data');
const FILE = path.join(DATA_DIR, 'integrations.json');

export async function readIntegrations(): Promise<IntegrationsConfig> {
  const defaults = getDefaultIntegrations();
  defaults.razorpay.keyId = process.env.RAZORPAY_KEY_ID || defaults.razorpay.keyId;
  defaults.razorpay.keySecret = process.env.RAZORPAY_KEY_SECRET || defaults.razorpay.keySecret;
  defaults.cashfree.appId = process.env.CASHFREE_APP_ID || defaults.cashfree.appId;
  defaults.cashfree.secretKey = process.env.CASHFREE_SECRET_KEY || defaults.cashfree.secretKey;
  defaults.email.smtpHost = process.env.SMTP_HOST || defaults.email.smtpHost;
  defaults.email.smtpPort = process.env.SMTP_PORT || defaults.email.smtpPort;
  defaults.email.smtpUser = process.env.SMTP_USER || defaults.email.smtpUser;
  defaults.email.smtpPass = process.env.SMTP_PASS || defaults.email.smtpPass;
  defaults.googleMeet.calendarLink = process.env.CALENDAR_LINK || defaults.googleMeet.calendarLink;
  defaults.telegram.botToken = process.env.TELEGRAM_BOT_TOKEN || defaults.telegram.botToken;
  defaults.telegram.chatId = process.env.TELEGRAM_CHAT_ID || defaults.telegram.chatId;
  defaults.telegram.enabled = Boolean(defaults.telegram.botToken);

  try {
    const raw = await fs.readFile(FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    const parsedRzp = parsed.razorpay || {};
    const razorpayKeyId = parsedRzp.keyId || defaults.razorpay.keyId;
    const razorpayKeySecret = parsedRzp.keySecret || defaults.razorpay.keySecret;
    const razorpayEnabled =
      Boolean(parsedRzp.enabled) ||
      (!parsedRzp.keyId && !parsedRzp.keySecret && Boolean(razorpayKeyId && razorpayKeySecret));

    return {
      razorpay: {
        ...defaults.razorpay,
        ...parsedRzp,
        enabled: razorpayEnabled,
        keyId: razorpayKeyId,
        keySecret: razorpayKeySecret,
      },
      cashfree: { ...defaults.cashfree, ...(parsed.cashfree || {}) },
      email: { ...defaults.email, ...(parsed.email || {}) },
      googleMeet: { ...defaults.googleMeet, ...(parsed.googleMeet || {}) },
      telegram: { ...defaults.telegram, ...(parsed.telegram || {}) },
    };
  } catch {
    return defaults;
  }
}

export async function writeIntegrations(config: IntegrationsConfig): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(config, null, 2), 'utf-8');
}
