# SapCod AI OS - Current & Target Architecture (Phase One & Two)

**Company:** SapCod Innovation Lab  
**Version:** 3.0.0 (SapCod AI OS)  

---

## 1. High-Level Architecture Diagram

```
+-----------------------------------------------------------------------------------------+
|                                    VISITOR & CLIENT LAYER                               |
|   - Next.js 15 App (Responsive, Dark/Light Mode, Remotion Telemetry)                    |
|   - 24/7 SapCod AI Assistant (Floating, English / Hindi / Hinglish, Conversational Lead) |
|   - Client Workspace Portal (Projects, Milestones, Invoices, NDA, Support Tickets)       |
+--------------------------------------------+--------------------------------------------+
                                             | HTTP / HTTPS / Next.js Server Actions
+--------------------------------------------v--------------------------------------------+
|                                  APPLICATION & API LAYER                                |
|   - Next.js Edge & Node API Routes (`/api/*`)                                           |
|   - JWT & Role-Based Access Control (`SUPER_ADMIN`, `MANAGER`, `STAFF`, `CLIENT`)       |
|   - Rate Limiting, Input Validation & Security Shield                                   |
+--------------------------------------------+--------------------------------------------+
                                             |
        +------------------------------------+------------------------------------+
        |                                                                         |
+-------v----------------------------------+            +-------------------------v-------+
|          AI BUSINESS AGENTS ENGINE       |            |    CENTRAL AUTOMATION WORKFLOWS |
|  - AI Lead & Sales Agent                 |            |  - Lead Pipeline (WF-001..005)  |
|  - AI WhatsApp & Email Agent             |            |  - Proposal & Payment (006..010)|
|  - AI Proposal & Payment Agent           |            |  - Onboarding & Delivery (11..16)|
|  - AI Project & Support Agent            |            |  - Reports & Monitoring (17..20)|
|  - AI Executive Assistant (Founder View) |            |  - Unified Workflow Runner & Log|
+-------------------+----------------------+            +------------+--------------------+
                    |                                                |
                    +------------------------+-----------------------+
                                             |
+--------------------------------------------v--------------------------------------------+
|                                    PERSISTENCE & SERVICES                               |
|   - Prisma ORM + Central SQLite / PostgreSQL Database                                   |
|   - Hostinger SMTP Server (`smtp.hostinger.com:465` SSL via `info@sapcod.com`)          |
|   - Knowledge Base & Real-Time Activity Audit Logs                                      |
|   - Optional External Connectors: n8n, WhatsApp Cloud API, Razorpay Webhooks, Telegram  |
+-----------------------------------------------------------------------------------------+
```

