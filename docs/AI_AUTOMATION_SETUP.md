# 🚀 SapCod – 100% Free AI Lead Automation & Proposal Blueprint

**Organization:** SapCod Technologies ([https://sapcod.com](https://sapcod.com))  
**Cost Model:** ₹0 / month (Zero Rupee Setup using Free Tiers)  
**Operating Mode:** Human-in-the-Loop (Gmail Draft Mode + Telegram Alerts)  
**AI Engine:** Google Gemini 2.0 Flash / 1.5 Flash (via Google AI Studio Free Tier)  

---

## 🏗️ Architecture Overview

```
                       [ Incoming Project Inquiry ]
               (Next.js /quote, PHP quote.php, or contact.php)
                                   │
                                   ▼
                 [ SapCod Lead Automation Engine ]
                 (src/lib/gemini-lead-engine.ts)
                                   │
                                   ▼
              [ Google Gemini 2.0 Flash AI Analysis ]
            • Analyzes scope & budget ($5k - $100k / INR)
            • Qualifies Lead (🔥 Hot / ⚡ Warm / ❄️ Cold)
            • Drafts Customized 3-Phase Milestone Proposal
            • Recommends Technical Architecture & Timeline
                                   │
         ┌─────────────────────────┼─────────────────────────┐
         ▼                         ▼                         ▼
[ 📱 Instant Telegram Alert ] [ ✉️ Gmail Draft Mode ]  [ 🔗 Optional n8n Webhook ]
 • Founder phone pinged        • Full HTML proposal      • Self-hosted / local n8n
 • Lead quality & budget       • Ready in Gmail Drafts   • Ready-to-import JSON
 • 1-click review alert        • Review & click Send     • (n8n/sapcod-lead-automation-workflow.json)
```

---

## ⚙️ Step-by-Step Setup Guide (100% Free)

### Step 1: Get Free Google Gemini 2.0 Flash API Key
1. Go to [https://aistudio.google.com/](https://aistudio.google.com/)
2. Sign in with your Google account.
3. Click **"Get API key"** ➜ **"Create API key in new project"**.
4. Copy the API key and paste it in `.env`:
   ```env
   GEMINI_API_KEY="AIzaSy..."
   GEMINI_MODEL="gemini-2.0-flash"
   ```
   *Note: Free tier provides 1,500 requests per day for Gemini 2.0 Flash at ₹0 cost.*

---

### Step 2: Setup Free Telegram Bot for Mobile Alerts
1. Open Telegram on your phone or desktop and search for `@BotFather`.
2. Send `/newbot`, enter a name (e.g., `SapCod Leads Bot`) and username (e.g., `SapCodLeadsBot`).
3. Copy the HTTP API token provided by BotFather.
4. Start a chat with `@userinfobot` to get your numeric Telegram **Id** (Chat ID).
5. Open your newly created bot in Telegram and click **"Start"** so it can message you.
6. Paste both in `.env`:
   ```env
   TELEGRAM_BOT_TOKEN="123456789:ABCDefgh..."
   TELEGRAM_CHAT_ID="987654321"
   ```

---

### Step 3: Human-in-the-Loop Proposal Draft Review

When a client submits a quote request:
1. **Telegram Notification**: You receive an alert within 2 seconds:
   ```
   🔥 HOT LEAD RECEIVED: Michael Roberts
   ━━━━━━━━━━━━━━━━━━━━
   🏢 Company: Apex Quant
   💼 Service: Auto Trading Strategy
   💰 Budget: $15,000 - $30,000
   ⏱ Timeline: Within 1 Month
   📞 Phone: +1 415 890 1234
   ✉️ Email: michael@example.com

   🧠 AI Qualification:
   High-value prospective engagement with allocated budget and defined timeline.

   📝 Status: Tailored proposal drafted! Review & send from Gmail / Portal.
   ```
2. **Review & Send Options**:
   - **Option A (Admin Portal)**: Open `https://sapcod.com/portal/super-admin`, click **"Inspect Scope"** on the lead. You will see the rendered HTML proposal, a **"📋 Copy Proposal HTML"** button, and an **"✉️ Open in Gmail Draft"** button that pre-fills Gmail with one click!
   - **Option B (Gmail Direct / n8n)**: The proposal is automatically saved in your **Gmail Drafts** folder. Open Gmail, review in 5 seconds, and click "Send".

---

### Step 4: (Optional) Self-Hosted n8n Workflow Setup
If you want to run the automation through self-hosted n8n:
1. In your terminal, run:
   ```bash
   npx n8n
   ```
2. Open `http://localhost:5678` in your browser.
3. Click **"Workflows"** ➜ **"Import from File"** and choose:
   `n8n/sapcod-lead-automation-workflow.json`
4. Connect your Gmail OAuth2 and Telegram credentials.
5. Activate the workflow.

---

## 🧪 Testing Your Automation

You can test submitting a lead via:
1. **Next.js Quote Section**: `https://sapcod.com/#quote`
2. **PHP Quote Form**: `submit_quote.php`
3. **Contact Inquiry Form**: `https://sapcod.com/contact.php` or `src/app/api/contact`
4. **Terminal cURL Test**:
   ```bash
   curl -X POST http://localhost:3000/api/quote \
     -H "Content-Type: application/json" \
     -d '{
       "fullName": "Alexander Vance",
       "companyName": "Vance Algorithmic Capital",
       "email": "alex@vancecapital.com",
       "phone": "+1 212 555 0199",
       "serviceCategory": "Auto Trading Strategy & Bots",
       "projectDetails": "We need a high-frequency trading bot integrating Interactive Brokers API and MT5 with custom risk-management safeguards.",
       "budgetRange": "$15,000 - $30,000",
       "timeline": "Within 1 Month"
     }'
   ```
