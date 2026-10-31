# SapCod AI OS - Automation & Workflows Audit (Phase One)

**Company:** SapCod Innovation Lab  
**Date:** 2026-10-31  

---

## 1. Existing Automation Workflows Inventory

| ID | Workflow Name | Trigger | Actions | Connected Services | Status | Failure Handling |
|---|---|---|---|---|---|---|
| WF-001 | Website Lead Capture | Contact Form (`/api/contact`) | Create DB record, parse input | SQLite / Prisma | **Working** | Fallback to in-memory log & notification |
| WF-002 | AI Lead Qualification | Contact / RFQ submission | Score lead, generate tags & recommendations | Gemini AI / Fallback rule engine | **Working** | Heuristic keyword evaluation fallback |
| WF-003 | Branded Client Confirmation | Lead submission | Sends HTML acknowledgment email | Hostinger SMTP (`info@sapcod.com`) | **Working** | Log simulation mode if SMTP fails |
| WF-004 | Internal Founder Lead Alert | Inbound form / call / meeting | Sends instant alert with customer details | `info@sapcod.com` / Telegram Bot | **Working** | Try/catch non-blocking delivery |
| WF-005 | Strategy Meeting Booking | Appointment Form (`/api/appointment`) | Validate slot, generate Google Meet, book slot | Prisma, Timezone Converter | **Working** | 5 slots/day cap & slot-taken conflict check |
| WF-006 | RFQ & 24h SLA Task Queue | Quote Form (`/api/quote`) | Provision onboarding project, create urgent SLA task | Prisma, Department router | **Working** | Graceful fallback error response |
| WF-007 | n8n Lead Orchestration | Webhook (`N8N_WEBHOOK_URL`) | Sync with Google Sheets, Telegram, CRM | n8n, Google Workspace | **Configured** | Optional self-hosted n8n connector |

---

## 2. Missing High-Impact Automations (To Be Implemented in SapCod AI OS)

1. **24/7 Public AI Chatbot on Website (Phase Three)**:
   - Need an interactive floating widget across all public pages answering questions in English, Hindi, and Hinglish.
   - Conversational lead capture (Name, Email, Phone, Budget, Service).
   - Knowledge-base grounded responses preventing hallucination of rates or services.

2. **AI Business Agents Matrix (Phase Four)**:
   - Lead Agent, Sales Agent, WhatsApp Agent, Email Agent, Proposal Agent, Payment Agent, Project Agent, Support Agent, Marketing Agent, Finance Agent, Analytics Agent, Executive Assistant.

3. **Master Workflow Dispatcher (Phase Five)**:
   - Centralized automation runner handling all 20 standardized workflows with automatic retry, execution logging, and alert reporting.

