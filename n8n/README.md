# 🚀 SapCod – 100% Free AI Lead Automation Workflow (n8n Setup)

This folder contains the complete, pre-configured **n8n Workflow** for SapCod inbound quotation & lead automation.

---

## ⚡ Architecture Flow

```
[ Quote / Contact Form Submit (sapcod.com) ]
                 │
                 ▼
     [ Webhook Node: /webhook/new-quote ]
                 │
                 ▼
[ Google Gemini 2.0 Flash API (Free Tier - 1,500 req/day) ]
                 │
         ┌───────┴───────┐
         ▼               ▼
[ Gmail: Create Draft ] [ Telegram: Mobile Alert ]
```

---

## 🛠️ How to Import & Run in 3 Minutes

### 1. Start n8n Locally (₹0 Cost)
Open your terminal and run:
```bash
npx n8n
```
Visit `http://localhost:5678` in your browser.

### 2. Import the Workflow
1. In n8n dashboard, click **"Workflows"** ➜ **"Import from File"**.
2. Select `sapcod-lead-automation-workflow.json` from this folder.
3. The workflow diagram will instantly appear on your canvas.

### 3. Add Free Credentials

#### A. Google Gemini API Key (₹0)
- Get your free key at: [https://aistudio.google.com/](https://aistudio.google.com/)
- Set in your `.env` or in n8n Environment Variables:
  ```env
  GEMINI_API_KEY=your_gemini_api_key_here
  CALENDAR_LINK=https://calendly.com/sapcod
  ```

#### B. Telegram Bot (Instant Phone Alerts) (₹0)
- In Telegram, open `@BotFather` and run `/newbot`.
- Copy your Bot Token.
- Message `@userinfobot` to get your Telegram `chat_id`.
- Add credentials in n8n Telegram node (or `.env`).

#### C. Gmail Account (Human-in-the-Loop Draft Mode) (₹0)
- In n8n, click on the **Gmail Node** ➜ **Create New Credential** (OAuth2).
- Authenticate with your `info@sapcod.com` or `sapcod.com@gmail.com` account.
- When a lead comes in, proposals will automatically appear in your **Gmail Drafts** folder!

### 4. Activate Workflow
Toggle the **Active** switch at the top right of n8n.
Your webhook is now live at: `http://localhost:5678/webhook/new-quote` (or your domain/tunnel).
