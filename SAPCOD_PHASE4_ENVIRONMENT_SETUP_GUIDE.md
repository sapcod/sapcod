# SAPCOD INNOVATION LAB — PHASE 4
# PRODUCTION ENVIRONMENT SETUP & CONFIGURATION GUIDE

This guide details the complete configuration required to operate SapCod production automations, appointment reminders, AI qualification engines, and external webhooks.

---

## 1. ENVIRONMENT VARIABLES MATRIX

| Variable Name | Required | Default / Example | Purpose |
|---------------|----------|-------------------|---------|
| `DATABASE_URL` | **Yes** | `file:./dev.db` | SQLite database file location |
| `JWT_SECRET` | **Yes** | `[random-64-char-hex]` | Secret key for client/staff authentication |
| `DEMO_JWT_SECRET` | **Yes** | `[random-64-char-hex]` | Secret key for interactive sandbox sessions |
| `SMTP_HOST` | **Yes** | `smtp.hostinger.com` | Hostinger outgoing SMTP server host |
| `SMTP_PORT` | **Yes** | `465` | SMTP port (465 SSL or 587 STARTTLS) |
| `SMTP_USER` | **Yes** | `info@sapcod.com` | Authorized SMTP sender email |
| `SMTP_PASS` | **Yes** | `[configured]` | Authorized SMTP account password |
| `CRON_SECRET` | **Yes** | `[random-64-char-hex]` | Bearer token for triggering `/api/cron/reminders` |
| `REMINDER_POLL_INTERVAL_MS` | No | `600000` (10m) | Daemon polling interval for background scheduler |
| `GEMINI_API_KEY` | Optional | `AIzaSy...` | Google Gemini API key for intelligent lead qualification |
| `GEMINI_MODEL` | Optional | `gemini-1.5-flash` | Gemini model variant (flash, pro) |
| `TELEGRAM_BOT_TOKEN` | Optional | `123456789:ABCdef...` | Telegram Bot API token for mobile founder alerts |
| `TELEGRAM_CHAT_ID` | Optional | `-100123456789` | Telegram chat/channel ID for instant notifications |
| `N8N_WEBHOOK_URL` | Optional | `https://n8n.domain.com/webhook/...` | Endpoint for marketing and CRM webhook sync |
| `N8N_WEBHOOK_SECRET` | Optional | `[random-32-char-hex]` | Shared secret sent in `X-Webhook-Secret` header |

---

## 2. APPOINTMENT REMINDER DEPLOYMENT

The SapCod Appointment Reminder engine checks for upcoming appointments at two critical intervals:
- **24-Hour Reminder:** Sent 22h to 26h before the appointment start time.
- **2-Hour Reminder:** Sent 1h to 3h before the appointment start time.

### Option A: External Cron Service (Recommended for Serverless / Cloud Hosting)
Configure a recurring HTTP ping every 10 minutes from a cron service (e.g. AWS EventBridge, Cloudflare Workers Cron, Vercel Cron, or EasyCron):

```http
GET https://sapcod.com/api/cron/reminders
Authorization: Bearer <CRON_SECRET>
```

Or via curl:
```bash
curl -X GET "https://sapcod.com/api/cron/reminders" \
  -H "Authorization: Bearer YOUR_CRON_SECRET_HERE"
```

### Option B: Linux Crontab (VPS / Dedicated Server)
Add a crontab entry to run the single-pass scheduler script every 10 minutes:

```bash
# Open crontab editor
crontab -e

# Run every 10 minutes
*/10 * * * * cd /var/www/sapcod && /usr/bin/npx tsx scripts/appointment-reminder-scheduler.ts --once >> /var/log/sapcod-reminders.log 2>&1
```

### Option C: PM2 Background Daemon (Node.js Process Manager)
Run the scheduler script as an independent, restart-safe daemon managed by PM2:

```bash
# Start daemon
pm2 start "npx tsx scripts/appointment-reminder-scheduler.ts" --name "sapcod-reminders"

# Save PM2 process list
pm2 save

# View logs
pm2 logs sapcod-reminders
```

---

## 3. INTEGRATION CONFIGURATION STEPS

### 3.1 Google Gemini AI Lead Scoring
When configured, incoming contact inquiries and RFQ quote submissions receive automated scope analysis, priority scoring (HOT / WARM / COLD), and tailored draft proposals.
1. Obtain an API key from [Google AI Studio](https://aistudio.google.com/).
2. Add to `.env`:
   ```bash
   GEMINI_API_KEY=AIzaSy...
   GEMINI_MODEL=gemini-1.5-flash
   ```
3. *Fallback Note:* If `GEMINI_API_KEY` is omitted or invalid, SapCod automatically engages the built-in local heuristic qualification engine (`source: 'LOCAL_HEURISTIC_FALLBACK'`).

### 3.2 Telegram Founder Mobile Alerts
Receive real-time notifications directly on mobile whenever a lead submits an inquiry, RFQ, or callback request.
1. Create a bot with [@BotFather](https://t.me/botfather) and obtain the HTTP API token.
2. Retrieve your personal or group Chat ID (using [@userinfobot](https://t.me/userinfobot) or via `https://api.telegram.org/bot<TOKEN>/getUpdates`).
3. Add to `.env`:
   ```bash
   TELEGRAM_BOT_TOKEN=123456789:ABCdef...
   TELEGRAM_CHAT_ID=-100123456789
   ```
4. *Fallback Note:* If unconfigured, alerts are printed to server console logs in simulated mode.

### 3.3 n8n Workflow Webhook Sync
Sync form submissions with n8n to connect internal CRM, Slack channels, or Google Sheets.
1. In n8n, create a Webhook trigger node set to `POST`.
2. Add header authentication matching your secret.
3. Add to `.env`:
   ```bash
   N8N_WEBHOOK_URL=https://n8n.yourdomain.com/webhook/sapcod-leads
   N8N_WEBHOOK_SECRET=your_secure_shared_secret
   ```
4. *Fault-Tolerance Note:* If the n8n endpoint is offline, SapCod logs the event and continues without degrading visitor form submission response times.

---

## 4. SECURITY BEST PRACTICES

1. **Timing-Safe Cron Secret Validation:** Never hardcode secrets. Always use strong random 64-character hex strings generated via `openssl rand -hex 32`.
2. **Database Backup:** Ensure `prisma/dev.db` is regularly backed up. The database stores all appointment records and reminder delivery logs.
3. **SMTP Sender Alignment:** Keep `SMTP_USER` configured with an authenticated mailbox matching the domain SPF/DKIM records to avoid email spam filtering.

