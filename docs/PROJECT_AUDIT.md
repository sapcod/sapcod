# SapCod AI OS - Existing Project Technical Audit (Phase One)

**Company:** SapCod Innovation Lab  
**Website:** https://www.sapcod.com  
**Audit Date:** 2026-10-31  
**Auditor:** SapCod AI OS Chief Technology & Architecture Team  

---

## 1. Frontend Architecture
- **Framework:** Next.js 15.1.7 with React 19.0.0 (App Router architecture).
- **TypeScript:** 5.7.3 strict mode compilation passing with 0 errors.
- **Styling & UI:**
  - Modern Cyberpunk/Enterprise theme with dual Dark and Light mode support (`data-theme="dark"` / `data-theme="light"`).
  - High-conversion responsive design across desktop, tablet, and mobile.
  - Video and interactive telemetry rendering via `@remotion/player` (v4.0.539).
  - FontAwesome 6 icons + Lucide React icon suite.
- **Routing Structure:**
  - `/` - Main landing page with hero, service showcases, testimonials, interactive pricing, appointment booking, contact forms.
  - `/services/[serviceSlug]` - Dynamic service detail pages.
  - `/services/[serviceSlug]/in/[locationSlug]` - Programmatic regional SEO pages (e.g. city-targeted landing pages).
  - `/portal/login` - Unified secure workspace login with 1-click test profile switcher.
  - `/portal/client` - Customer portal (Milestones, Delivery telemetry, NDA signature, Support tickets, Invoices).
  - `/portal/manager` - Operations dashboard (Task management, sprints, booked calls, leads, promo banners).
  - `/portal/super-admin` - Executive command center (System overview, user management, pricing matrix, logs).
  - `/portal/staff` - Engineering & Agile task execution console.

---

## 2. Backend & API Services
- **Runtime:** Node.js 22.x on macOS / Linux.
- **API Endpoints (`src/app/api/`):**
  - `/api/auth/login`, `/api/auth/logout`, `/api/auth/me` - JWT-secured session tokens with bcryptjs password hashing.
  - `/api/contact` - Customer inquiry handling with fallback resilience, AI classification, client confirmation email, and founder notification.
  - `/api/appointment` - 1-on-1 strategy call booking with strict 5-slots/day limit, Google Meet links, IST & client timezone calculations, and dual notifications.
  - `/api/callback` - Immediate phone callback requests.
  - `/api/quote` - Formal quotation generator, auto-assignment to specialist departments, onboarding project provisioning, and 24-hr proposal SLA.
  - `/api/pricing` - Dynamic service package and rate management.
  - `/api/popups` - Adaptive promotional banners and announcement popups with image aspect-ratio scaling.
  - `/api/portal/chat` - Real-time cross-department internal team chat with simulated AI assistant responses.
  - `/api/portal/tasks`, `/api/portal/projects`, `/api/portal/tickets` - Core operational management routes.

---

## 3. Database & Data Models
- **ORM:** Prisma Client v6.4.1.
- **Storage:** SQLite (`prisma/dev.db`) pre-seeded with 10 demo users across 4 RBAC roles (`SUPER_ADMIN`, `MANAGER`, `STAFF`, `CLIENT`).
- **Core Entities:**
  1. `User`, `StaffProfile`, `ClientProfile` - RBAC authentication and role management.
  2. `ContactInquiry`, `CallbackRequest`, `Quotation` - Inbound lead tracking.
  3. `Appointment` - Scheduled strategy consultations.
  4. `Project`, `Milestone`, `Task`, `TaskEscalationLog` - Continuous delivery and agile sprint tracking.
  5. `SupportTicket`, `TicketMessage` - Client SLA support.
  6. `ServicePricing`, `PromoPopup`, `SeoPage`, `NewsletterSubscriber` - Marketing and CMS configuration.
  7. `ChatMessage`, `ActivityLog` - Audit and team communication records.

---

## 4. Email & External Integrations
- **Email Server:** Hostinger SMTP (`smtp.hostinger.com`)
  - **Port:** 465 SSL (verified handshake active)
  - **Account:** `info@sapcod.com`
  - **Nodemailer:** Integrated in `src/lib/email.ts` with branded HTML templates and internal alerts (`sendAdminLeadAlert`).
- **AI Engine (`src/lib/gemini-lead-engine.ts` & `src/lib/ai-engine.ts`):**
  - Google Gemini AI (Flash 2.0) lead qualification and proposal drafting.
  - In-memory intelligent fallbacks when external API keys are pending.
- **Automation:**
  - n8n workflow template available at `n8n/sapcod-lead-automation-workflow.json`.
  - Telegram bot alert integration configured for founder notifications.

