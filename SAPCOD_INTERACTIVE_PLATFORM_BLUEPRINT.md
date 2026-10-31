# SAPCOD INNOVATION LAB
## COMPLETE INTERACTIVE PORTFOLIO & DEMO MARKETPLACE IMPLEMENTATION BLUEPRINT
### Document: `SAPCOD_INTERACTIVE_PLATFORM_BLUEPRINT.md`
**Architectural Stage:** Phase 0–11 Architecture & Blueprint (Strictly Read-Only Planning Stage)  
**Date:** 31 October 2026  
**Platform Vision:** Enterprise Software Showcase, Interactive Live Sandbox, and Direct Digital Commerce Engine  
**Target Domain:** https://www.sapcod.com  

---

## TABLE OF CONTENTS
1. [Existing System Analysis & Verification](#1-existing-system-analysis--verification)
2. [Target System Architecture (High-Level Topology)](#2-target-system-architecture-high-level-topology)
3. [Complete Platform Feature Matrix](#3-complete-platform-feature-matrix)
4. [Portfolio Category Structure & Project Catalog (50–100 Scale)](#4-portfolio-category-structure--project-catalog-50100-scale)
5. [Central Demo Management & Sandbox Architecture](#5-central-demo-management--sandbox-architecture)
6. [Centralized Role-Based Authentication Architecture](#6-centralized-role-based-authentication-architecture)
7. [Database Architecture & Schema Extensions (PostgreSQL Target)](#7-database-architecture--schema-extensions-postgresql-target)
8. [API Architecture & Service Contracts](#8-api-architecture--service-contracts)
9. [UI/UX Architecture & Component Hierarchy](#9-uiux-architecture--component-hierarchy)
10. [Product, Order & Billing Architecture (Stripe/Razorpay Ready)](#10-product-order--billing-architecture-striperazorpay-ready)
11. [FinTech & Algorithmic Trading Priority Engine](#11-fintech--algorithmic-trading-priority-engine)
12. [Cybersecurity, Isolation & Compliance Architecture](#12-cybersecurity-isolation--compliance-architecture)
13. [Phase-by-Phase Development Roadmap (Phases 0–11)](#13-phase-by-phase-development-roadmap-phases-011)
14. [Testing & Quality Assurance Strategy](#14-testing--quality-assurance-strategy)
15. [Deployment & Infrastructure Topology](#15-deployment--infrastructure-topology)
16. [Estimated Development Complexity & Resource Planning](#16-estimated-development-complexity--resource-planning)
17. [Final Architectural Recommendations](#17-final-architectural-recommendations)

---

## 1. EXISTING SYSTEM ANALYSIS & VERIFICATION

Prior to designing the blueprint, a strict verification of the current codebase against `SAPCOD_COMPLETE_AUDIT_REPORT.md` was conducted:

### 1.1 Verified Functional Foundations (To Reuse)
1. **Frontend Architecture:** Next.js 15.1.7 (React 19.0.0, App Router). Zero type errors in `npx tsc --noEmit`. 94 static/dynamic routes currently compiling cleanly in 21.5s.
2. **Session & Security Layer:** `src/lib/auth.ts` provides JWT signing with `bcryptjs` password hashing and secure HTTP-only cookies (`sapcod_token`). RBAC roles (`SUPER_ADMIN`, `MANAGER`, `STAFF`, `CLIENT`) are active and enforced.
3. **Database Foundation:** Prisma ORM v6.19.3 with SQLite (`prisma/dev.db`) encompassing 19 models (`User`, `Project`, `Milestone`, `Task`, `Quotation`, `ServicePricing`, `AiVisitorSession`, `WorkflowExecution`, etc.).
4. **Verified Live Email System:** Hostinger SMTP (`smtp.hostinger.com:465` SSL) verified with direct TLS handshake via `info@sapcod.com`.
5. **24/7 AI Chatbot:** Trilingual (EN, HI, Hinglish) assistant (`src/components/SapCodAiAssistant.tsx`) with zero-hallucination grounding from `src/lib/knowledge-base.ts`.

### 1.2 Gaps & Missing Architecture for Marketplace Transformation
1. **No Portfolio Routing or Models:** Currently, there is no `/portfolio` route, nor are there database entities for `PortfolioItem`, `DemoInstance`, `ProductOrder`, or `Cart`.
2. **Static Service Pages Only:** Services exist under `/services/[serviceSlug]`, but they do not feature interactive live demo frames, guest demo session tokens, or direct "Order Now" checkouts.
3. **No Isolated Demo Sandbox:** Existing demo accounts (`DEMO_ROLES` in login) log into the actual production database portal. There is no isolated, project-specific, auto-resetting sandbox environment for prospective buyers.
4. **Payment Gateways are Simulated:** `/portal/client` displays an escrow invoice modal, but Razorpay and Stripe webhooks are disabled pending real credentials.

---

## 2. TARGET SYSTEM ARCHITECTURE (HIGH-LEVEL TOPOLOGY)

```
+----------------------------------------------------------------------------------------------------+
|                                    CLIENT & PROSPECT LAYER                                         |
|  - Public Marketing Site: https://www.sapcod.com                                                    |
|  - Interactive Portfolio Marketplace: /portfolio & /portfolio/[category]/[projectSlug]             |
|  - Live Sandboxed Demos: /demo/[projectSlug] (Isolated Iframe / Guest Session Vault)               |
|  - Unified Workspace Portals: /portal/client, /portal/manager, /portal/super-admin                 |
+-------------------------------------------------+--------------------------------------------------+
                                                  | HTTPS / Next.js Server Actions / REST APIs
+-------------------------------------------------v--------------------------------------------------+
|                                  APPLICATION GATEWAY & ROUTER LAYER                                |
|  - Middleware: Multi-Tenant RBAC Guard (Guest, Demo User, Client, Staff, Admin)                    |
|  - Edge Rate Limiter & Abuse Shield                                                                |
|  - API Controller Layer (/api/portfolio/*, /api/demo/*, /api/orders/*, /api/auth/*)                |
+-------------------------------------------------+--------------------------------------------------+
                                                  |
         +----------------------------------------+---------------------------------------+
         |                                                                                |
+--------v--------------------------------+                             +-----------------v--------+
|       COMMERCE & ORDER ENGINE           |                             |   CENTRAL DEMO SANDBOX   |
|  - Ready-made Marketplace Catalog       |                             |  - Ephemeral Session Gen |
|  - Customization RFP Builder            |                             |  - Read-Only Demo Guard  |
|  - Dual Currency (INR / USD) Engine     |                             |  - Memory-State Reset    |
|  - Stripe & Razorpay Webhook Verifier   |                             |  - Simulated FinTech Feed|
|  - Automated Invoice & Onboarding Flow  |                             |  - Safe Guest Profiles   |
+--------+--------------------------------+                             +-----------------+--------+
         |                                                                                |
         +----------------------------------------+---------------------------------------+
                                                  |
+-------------------------------------------------v--------------------------------------------------+
|                                    PERSISTENCE & DATA ISOLATION                                    |
|  - Production Database: PostgreSQL (Migrated from SQLite, Schema-isolated per tenant)              |
|  - Demo Sandbox Store: Isolated in-memory schema or Ephemeral SQLite SQLite-in-tmp                 |
|  - Media & Document Storage: Cloudflare R2 / S3-compatible private signed URLs                     |
|  - Transactional Notifications: Hostinger SMTP (Verified) + WhatsApp Business API Ready            |
+----------------------------------------------------------------------------------------------------+
```

---

## 3. COMPLETE PLATFORM FEATURE MATRIX

### 3.1 Public Portfolio & Marketplace
- **Filterable Category Grid:** Fast filtering across SaaS, FinTech, Web, Mobile, and AI & Automation.
- **Project Deep-Dive Pages:** High-converting landing pages for each project with problem-solution breakdowns, interactive feature tours, architecture diagrams, and tech stacks.
- **Tiered Packages & Add-ons:** Transparent pricing tiers ("Turnkey Source Code", "Hosted SaaS Instance", "Custom Enterprise Build").
- **1-Click Live Demos:** Instant guest login with single-click demo credential autofill.

### 3.2 Demo Management System
- **Ephemeral Sandbox Sessions:** 60-minute isolated demo sessions with auto-resetting database state.
- **Simulated Activity Generator:** Realistic, synthetic data pre-populated (e.g., active orders, simulated market candlesticks, customer tickets) so the demo feels alive.
- **Safety Rails:** Disabled external email dispatch, blocked file uploads, blocked production payment rails, and read-only administrative lockouts.

### 3.3 Digital Commerce & Ordering
- **Direct "Order Now" Checkout:** Ability to buy pre-built turnkey licenses or custom milestone packages.
- **Customization Request Builder:** Interactive scope configurator allowing clients to select add-on modules (e.g., "Add Biometric Auth", "Add Zerodha API Bridge").
- **Automated Milestone Invoicing:** Instant pro-forma invoice generation with dual currency (USD/INR) support.

### 3.4 Unified Client Workspace
- Real-time project tracking with Remotion 60 FPS visual telemetry, milestone approval buttons, ticket management, executed NDA downloads, and invoice receipts.

---

## 4. PORTFOLIO CATEGORY STRUCTURE & PROJECT CATALOG (50–100 SCALE)

To establish SapCod as a market leader, the platform is architected to scale from an initial 18 core showcase projects up to 100+ modular solutions across 5 pillars:

### Category 1: SaaS Applications (`/portfolio/saas/`)
1. **`sap-crm-nexus` (Enterprise Multi-Tenant CRM):**
   - *Problem:* Small-to-medium enterprises lose up to 32% of inbound leads due to scattered communication and lack of automated pipeline follow-up.
   - *Solution:* AI-assisted lead scoring, omnichannel timeline tracking (Email, WhatsApp, Call logs), automated deal stages, and Kanban sales pipelines.
   - *Tech Stack:* Next.js 15, Prisma, PostgreSQL, Tailwind, Nodemailer.
   - *Live Demo Feature:* Interactive sales Kanban with drag-and-drop lead qualification and automated email trigger simulation.
2. **`sap-erp-quantum` (Lightweight Cloud ERP):**
   - *Problem:* Traditional ERPs like SAP and Oracle are prohibitively expensive and take 6+ months to deploy.
   - *Solution:* Modular, API-first ERP for manufacturers and distributors covering order processing, warehouse inventory, and double-entry general ledger.
   - *Tech Stack:* React 19, Node.js, PostgreSQL, Docker, Redis.
   - *Live Demo Feature:* Purchase order generation with real-time inventory stock balance deductions.
3. **`sap-hrm-payroll` (Automated HR & Payroll Suite):**
   - *Problem:* Complex compliance with Indian PF, ESI, TDS alongside international contractor payroll calculations.
   - *Solution:* Automated biometric attendance sync, 1-click salary slip generation, tax deductions, and employee self-service leave portal.
   - *Tech Stack:* Next.js App Router, Tailwind CSS, PostgreSQL, PDFKit.
   - *Live Demo Feature:* Employee profile simulator with instant PDF payslip generation and leave approval workflow.
4. **`sap-inv-vault` (Real-Time Multi-Warehouse Inventory):**
   - *Problem:* Stockouts and excess holding costs caused by non-synchronized multi-channel sales (Amazon, Shopify, retail).
   - *Solution:* Low-stock automated threshold alerts, barcode scanning PWA support, and real-time multi-location transfer orders.
   - *Tech Stack:* Flutter PWA, Next.js API Routes, Prisma, SQLite/Postgres.

### Category 2: FinTech & Algorithmic Solutions (`/portfolio/fintech/`)
1. **`sap-algo-matrix` (Institutional Trading Dashboard & Execution Bridge):**
   - *Problem:* Retail and prop traders experience high slippage and emotional errors executing manual breakout trades.
   - *Solution:* Sub-second multi-broker execution bridge (Zerodha Kite, AngelOne, Fyers, Interactive Brokers) with real-time risk controls.
   - *Tech Stack:* Python FastApi, Next.js 15, WebSockets, Lightweight Charts, Tailwind.
   - *Live Demo Feature:* Simulated market tick feed with live strategy entry/exit order execution simulation and trailing stop-loss visualization.
2. **`sap-pinescript-alpha` (Proprietary TradingView Indicator Suite):**
   - *Problem:* Lagging moving averages generate false breakouts during sideways consolidation.
   - *Solution:* Volatility-adjusted multi-timeframe algorithm combining Volume Delta, Order Blocks, and dynamic ATR stop channels.
   - *Tech Stack:* Pine Script v5, TradingView Webhook Engine, Node.js.
   - *Live Demo Feature:* Interactive TradingView charting widget with live toggleable indicator signals and win-rate statistics.
3. **`sap-backtest-pro` (Strategy Backtesting & Monte Carlo Engine):**
   - *Problem:* Algorithmic traders overfit strategies without stress-testing against historical black swan events.
   - *Solution:* 10-year historical backtesting engine with slippage modeling, maximum drawdown (MDD) analysis, Sharpe/Sortino ratios, and Monte Carlo probability curves.
   - *Tech Stack:* Python, Pandas, Next.js, Chart.js.
   - *Live Demo Feature:* Run strategy backtest on 1,000 simulated trades with instant equity curve and metrics report.
4. **`sap-trade-journal` (Automated Quantitative Trading Journal):**
   - *Problem:* Traders fail to track psychological mistakes and risk-reward discipline across multiple brokers.
   - *Solution:* Auto-import trades via broker API keys, tag setups, calculate profit factor, and generate AI insights on trader behavior.
   - *Tech Stack:* Next.js, Prisma, PostgreSQL, Chart.js.

### Category 3: Web Applications (`/portfolio/web/`)
1. **`sap-commerce-ultra` (Headless Next.js E-Commerce Platform):**
   - *Problem:* Monolithic platforms (Shopify/WooCommerce) suffer from slow mobile load speeds and high transaction fee lock-in.
   - *Solution:* 100/100 Core Web Vitals headless e-commerce with edge caching, localized INR/USD currency switcher, and instant checkout.
   - *Tech Stack:* Next.js 15, React 19, Tailwind, Cloudflare Edge, SQLite/PostgreSQL.
2. **`sap-booking-flow` (Enterprise Appointment & Service Booking):**
   - *Problem:* Service firms lose bookings when appointment tools don't sync across employee calendars and international timezones.
   - *Solution:* Multi-staff scheduling engine with automated Google Meet/Zoom link provisioning and localized timezone auto-detection.
3. **`sap-portal-b2b` (Client Operations & Digital NDA Portal):**
   - *Problem:* High-value B2B projects face communication friction across disparate emails, Slack, and cloud storage folders.
   - *Solution:* White-label client portal featuring milestone delivery gauges, digital NDA signing, and escrow-linked invoice management.

### Category 4: Mobile Applications (`/portfolio/mobile/`)
1. **`sap-mob-fleet` (Logistics & Field Delivery App):**
   - *Problem:* Delivery drivers in low-connectivity areas lose tracking and delivery confirmation proofs.
   - *Solution:* Offline-first mobile app with SQLite local caching, GPS breadcrumb tracking, and digital signature capture.
   - *Tech Stack:* Flutter 3, Dart, SQLite, Node.js REST API.
2. **`sap-mob-retail` (Omnichannel Retail & Loyalty App):**
   - *Problem:* Brick-and-mortar retailers struggle to retain customers against online giants.
   - *Solution:* In-app loyalty rewards, barcode scanner, personalized push notifications, and localized payment gateways.
3. **`sap-mob-tasker` (Executive Team Task & Productivity Hub):**
   - *Problem:* Remote teams lack visibility into daily agile sprint priorities without cumbersome enterprise tools.
   - *Solution:* Clean, fluid mobile task manager with real-time push alerts, voice memo attachments, and sprint burndown charts.

### Category 5: AI & Autonomous Automation (`/portfolio/ai/`)
1. **`sap-agent-orchestrator` (Multi-Agent Customer Support & Lead Engine):**
   - *Problem:* Human customer support teams cannot provide instantaneous, accurate 24/7 technical responses.
   - *Solution:* Grounded RAG multi-agent architecture with automated CRM record creation, email escalation, and trilingual support.
   - *Tech Stack:* Next.js, Node.js, Google Gemini Flash 2.0 REST API, Prisma.
2. **`sap-flow-n8n` (Autonomous Business Operations Workflow Hub):**
   - *Problem:* Repetitive administrative tasks consume 40+ hours per week of skilled engineering and management time.
   - *Solution:* Self-hosted workflow pipeline linking web forms, Telegram bot alerts, Google Sheets, invoice generation, and CRM syncing.
3. **`sap-doc-ai` (Intelligent Contract & Invoice Parser):**
   - *Problem:* Manual data entry from PDF invoices and legal agreements is slow and error-prone.
   - *Solution:* Vision-based multimodal document extraction with structured JSON output and verification confidence scoring.

---

## 5. CENTRAL DEMO MANAGEMENT & SANDBOX ARCHITECTURE

Prospective clients must be able to experience live software without threatening production security:

```
+----------------------------------------------------------------------------------------------------+
|                                    DEMO INVOCATION FLOW                                            |
|                                                                                                    |
|  [ Visitor clicks "Try Live Demo" ] ---> [ Selects "1-Click Guest" or "Custom Demo Account" ]      |
|                                                     |                                              |
|                                                     v                                              |
|                               [ Ephemeral Demo Token Generated (JWT) ]                             |
|                               - role: "DEMO_USER"                                                  |
|                               - demoProjectId: "sap-crm-nexus"                                     |
|                               - expiresAt: Date.now() + 3600000 (60 Mins)                          |
|                               - sessionSeed: Math.random()                                         |
|                                                     |                                              |
|                                                     v                                              |
|                           [ Sandbox Router: /demo/[projectSlug] ]                                  |
|                                                     |                                              |
|                 +-----------------------------------+----------------------------------+            |
|                 |                                                                      |            |
|                 v                                                                      v            |
|   { In-Memory / SQLite Scratch DB }                                       { UI Sandbox Frame }     |
|   - Pre-seeded with realistic data                                         - Watermark: "Demo Mode" |
|   - Mutations isolated to session ID                                       - Reset Session Button   |
|   - Periodic cleanup worker (60 min TTL)                                   - "Order This App" CTA   |
+----------------------------------------------------------------------------------------------------+
```

### 5.1 Sandbox Security Rules
1. **Read-Only Infrastructure Guard:** All write operations (`POST`, `PUT`, `DELETE`) in demo mode mutate only session-isolated state or return simulated success without touching production rows.
2. **Network Isolation:** Outgoing SMTP emails, payment charges, and real SMS/WhatsApp messages are intercepted by the demo mock logger.
3. **Session Reset Button:** Visitors can click "Reset Demo State" at any time to restore pristine sample records.
4. **Watermarking & Guidance:** A subtle top banner displays: `Demo Environment: Changes reset automatically after 60 minutes. [Order Custom Installation]`.

---

## 6. CENTRALIZED ROLE-BASED AUTHENTICATION ARCHITECTURE

Extending the existing `src/lib/auth.ts` token infrastructure without duplicate code:

```prisma
enum UserRole {
  GUEST          // Unauthenticated visitor
  DEMO_USER      // Ephemeral sandbox user with isolated session scope
  CLIENT         // Verified paying client with private workspace
  STAFF          // Developer / Engineer executing sprint tasks
  MANAGER        // Operations Manager assigning tasks and qualifying leads
  ADMIN          // Lead system administrator
  SUPER_ADMIN    // Full root access across infrastructure, rates, and logs
}
```

### 6.1 Authentication Hierarchy & Guards
- **Guest Access:** Allowed on `/`, `/services/*`, `/portfolio/*`, `/pricing`.
- **Demo User Access:** Allowed on `/demo/[projectSlug]/*`. Blocked from `/portal/*`, production billing, and production CRM data.
- **Client Access:** Allowed on `/portal/client` with tenant isolation (`where: { clientUserId: user.id }`).
- **Staff Access:** Allowed on `/portal/staff` for assigned tasks and ticket threads.
- **Manager Access:** Allowed on `/portal/manager` for operations, leads, and scheduling.
- **Super Admin Access:** Allowed on `/portal/super-admin` for system telemetry, rates, popups, and audit logs.

---

## 7. DATABASE ARCHITECTURE & SCHEMA EXTENSIONS (POSTGRESQL TARGET)

The existing 19 models in `prisma/schema.prisma` will be preserved and extended with 6 dedicated marketplace and demo models.

### 7.1 Proposed Schema Additions (Read-Only Specification)

```prisma
// ==========================================
// 15. PORTFOLIO & MARKETPLACE ENGINE
// ==========================================

enum PortfolioCategory {
  SAAS
  FINTECH
  WEB
  MOBILE
  AI_AUTOMATION
}

enum ProductPricingType {
  TURNKEY_LICENSE      // Pre-built software codebase
  HOSTED_SUBSCRIPTION  // Fully managed cloud SaaS instance
  CUSTOM_MILESTONE     // Tailored bespoke engineering
}

model PortfolioProject {
  id               String            @id @default(uuid())
  slug             String            @unique // e.g. "sap-crm-nexus", "sap-algo-matrix"
  title            String
  tagline          String
  category         PortfolioCategory
  problemStatement String
  solutionOverview String
  keyFeatures      String            // JSON Array: ["AI Pipeline", "WhatsApp Sync"]
  techStack        String            // JSON Array: ["Next.js 15", "PostgreSQL"]
  screenshots      String            // JSON Array of image paths
  videoWalkthrough String?           // Remotion / MP4 video preview URL
  demoUrl          String            // e.g. "/demo/sap-crm-nexus"
  demoCredentials  String?           // JSON: { email: "demo@sapcod.com", pass: "demo" }
  isFeatured       Boolean           @default(false)
  orderIndex       Int               @default(0)
  
  // Relations
  packages         ProductPackage[]
  orders           ProductOrder[]
  demoLogs         DemoSessionLog[]
  
  createdAt        DateTime          @default(now())
  updatedAt        DateTime          @updatedAt
}

model ProductPackage {
  id                 String             @id @default(uuid())
  projectId          String
  project            PortfolioProject   @relation(fields: [projectId], references: [id], onDelete: Cascade)
  tierName           String             // "Starter License", "Enterprise Hosted", "Bespoke MVP"
  pricingType        ProductPricingType @default(TURNKEY_LICENSE)
  priceUsd           Int
  priceInr           Int
  billingFrequency   String             @default("ONE_TIME") // "ONE_TIME" | "MONTHLY" | "ANNUALLY"
  deliverables       String             // JSON Array of deliverables
  deliveryDays       Int                @default(14)
  isActive           Boolean            @default(true)
  
  orders             ProductOrder[]
  createdAt          DateTime           @default(now())
  updatedAt          DateTime           @updatedAt
}

// ==========================================
// 16. DIGITAL ORDERS & COMMERCE
// ==========================================

enum OrderStatus {
  PENDING_PAYMENT
  PAID_ESCROW
  ONBOARDING
  ACTIVE_DELIVERY
  COMPLETED
  CANCELLED
}

model ProductOrder {
  id                 String           @id @default(uuid())
  orderRef           String           @unique // e.g. "SAP-ORD-2026-001"
  clientUserId       String
  clientUser         User             @relation(fields: [clientUserId], references: [id])
  projectId          String
  project            PortfolioProject @relation(fields: [projectId], references: [id])
  packageId          String?
  package            ProductPackage?  @relation(fields: [packageId], references: [id])
  
  customRequirements String?
  currency           String           @default("USD") // "USD" | "INR"
  totalAmount        Float
  status             OrderStatus      @default(PENDING_PAYMENT)
  
  // Payment tracking
  paymentGateway     String?          // "RAZORPAY" | "STRIPE" | "WIRE_ESCROW"
  gatewayPaymentId   String?
  gatewaySignature   String?
  
  // Associated ongoing project
  assignedProjectCode String?
  
  createdAt          DateTime         @default(now())
  updatedAt          DateTime         @updatedAt
}

model DemoSessionLog {
  id               String           @id @default(uuid())
  projectId        String
  project          PortfolioProject @relation(fields: [projectId], references: [id], onDelete: Cascade)
  visitorIp        String?
  sessionToken     String           @unique
  actionsPerformed Int              @default(0)
  durationSeconds  Int              @default(0)
  convertedToLead  Boolean          @default(false)
  createdAt        DateTime         @default(now())
}
```

---

## 8. API ARCHITECTURE & SERVICE CONTRACTS

New non-breaking API routes following existing Next.js REST conventions:

| Route Path | Method | Access Level | Description |
|---|---|---|---|
| `/api/portfolio` | GET | Public | List portfolio projects with category and tech filters |
| `/api/portfolio/[slug]` | GET | Public | Retrieve full project deep dive, packages, and video specs |
| `/api/demo/session` | POST | Public / Guest | Generate an isolated, time-limited demo token |
| `/api/demo/reset` | POST | Demo User | Re-initialize ephemeral session database state |
| `/api/orders` | POST, GET | Client / Registered | Create custom development order or package purchase |
| `/api/orders/[id]/verify`| POST | Client / Webhook | Verify signed gateway token and provision onboarding |
| `/api/portal/portfolio` | POST, PATCH, DELETE| Super Admin | Manage catalog items, pricing tiers, and screenshots |

---

## 9. UI/UX ARCHITECTURE & COMPONENT HIERARCHY

```
[ Root Navigation Header ]
       |
       +---> [ /portfolio ]
       |        |-- Category Filter Pills (All, SaaS, FinTech, Web, Mobile, AI)
       |        |-- Interactive Project Cards (Live Badge, Tech Stack, "Test Demo", "Details")
       |        +-- Lead Capture Banner & Direct Custom RFP Drawer
       |
       +---> [ /portfolio/[category]/[slug] ]
       |        |-- Hero Header (Title, Tagline, Primary CTA: "Launch Live Demo")
       |        |-- Video / Remotion Telemetry Preview
       |        |-- Problem vs Solution Matrix
       |        |-- Interactive Architecture & Feature Tabs
       |        |-- Tiered Pricing Packages Grid (Turnkey / Hosted / Bespoke)
       |        |-- Custom Scope Builder ("Select Add-ons")
       |        +-- FAQs & Related Projects
       |
       +---> [ /demo/[slug] ]
       |        |-- Demo Shell (Top Bar: "SapCod Sandbox", "Reset Data", "Buy Source Code")
       |        +-- Interactive Application Canvas (Fully functional UI with simulated state)
       |
       +---> [ /portal/client ] (Updated with "My Orders" tab)
```

---

## 10. PRODUCT, ORDER & BILLING ARCHITECTURE (STRIPE/RAZORPAY READY)

### 10.1 Multi-Currency Commerce Logic
- **Domestic (India):** Currency default: `INR` via Razorpay (UPI, Netbanking, Cards).
- **International:** Currency default: `USD` via Stripe (International Cards, Wire Escrow).
- **Zero-Risk Invoicing:** Orders automatically generate pro-forma PDF invoices via `sendBrandedEmail` using verified Hostinger SMTP.

### 10.2 Safe Integration Staging
- All payment buttons default to a structured **"Reserve Order via Escrow / Request Invoice"** flow until live payment keys are explicitly added in `.env.production`.
- Unverified client webhooks will strictly reject status updates without HMAC SHA-256 signature verification.

---

## 11. FINTECH & ALGORITHMIC TRADING PRIORITY ENGINE

Because FinTech is a core competitive advantage for SapCod Innovation Lab, the FinTech marketplace features high-precision visual and execution architecture:

### 11.1 Dedicated FinTech Section (`/portfolio/fintech/`)
1. **Interactive TradingView Chart Canvas:**
   - Pre-loaded with synthetic high-frequency candlestick data (using Lightweight Charts or TradingView Library).
   - Visitors can toggle custom indicators: *SapCod Smart Liquidity Engine*, *Volume Delta Oscillator*, and *Multi-Timeframe Breakout Filter*.
2. **Pine Script v5 to Python/C++ Conversion Service:**
   - Dedicated specification page outlining conversion to Zerodha Kite Connect, AngelOne SmartAPI, Interactive Brokers, and MT5 bridges.
3. **Automated Risk Management & Execution Rules:**
   - Showcase of auto square-off rules, maximum daily drawdown gates, and multi-account trade copy relays.
4. **Mandatory Compliance Disclaimer:**
   - Distinct, unmissable alert box: *"All FinTech software and algorithmic strategies are presented for technical evaluation and institutional software demonstration purposes only. Past simulated performance does not guarantee future financial returns. SapCod does not provide financial advice."*

---

## 12. CYBERSECURITY, ISOLATION & COMPLIANCE ARCHITECTURE

1. **Strict Production Data Isolation:** Demo users never read or write to production tables. Ephemeral tokens use a `scope: "DEMO_SANDBOX"` claim checked by Next.js middleware.
2. **Tamper-Evident Mutual NDA:** Preserved from `/portal/client`, enabling prospective clients to execute a cryptographic legal agreement before accessing proprietary source code.
3. **No Credential Exposure:** Sample demo credentials displayed in public UI (`demo@sapcod.com / demo123`) connect only to sanitized mock sessions.
4. **Rate Limiting & Anti-Scraping:** Public demo endpoints enforce a limit of 60 requests per minute per IP to prevent automated scraping or denial of service.

---

## 13. PHASE-BY-PHASE DEVELOPMENT ROADMAP (PHASES 0–11)

```
Phase 0: Audit Validation (Completed)
   └── Phase 1: Architectural Blueprint (Current)
          └── Phase 2: Portfolio Marketplace Catalog (/portfolio)
                 └── Phase 3: Project Deep-Dive Pages (/portfolio/[slug])
                        └── Phase 4: Central Demo Sandbox Engine (/demo/[slug])
                               └── Phase 5: Demo Auth & Ephemeral Data Store
                                      └── Phase 6: Commerce, Packages & Order Model
                                             └── Phase 7: Client Workspace Expansion
                                                    └── Phase 8: Super Admin Catalog Manager
                                                           └── Phase 9: Gateway Webhooks (Razorpay/Stripe)
                                                                  └── Phase 10: Security & Penetration Testing
                                                                         └── Phase 11: Production Deployment
```

### Detailed Phase Specifications:

#### Phase 0: Audit Validation (Status: COMPLETED)
- Verified existing codebase, dependencies, build integrity, and Hostinger SMTP health.

#### Phase 1: System Architecture (Status: COMPLETED WITH THIS BLUEPRINT)
- Delivery of `SAPCOD_INTERACTIVE_PLATFORM_BLUEPRINT.md`.

#### Phase 2: Portfolio Marketplace Catalog
- **Objectives:** Build responsive `/portfolio` page with filterable category tabs and interactive cards.
- **Components:** `PortfolioHero.tsx`, `ProjectCategoryTabs.tsx`, `PortfolioGrid.tsx`, `ProjectCard.tsx`.
- **Database:** Prisma migration for `PortfolioProject` and `ProductPackage`.
- **Testing:** Verify responsive rendering across mobile (375px), tablet (768px), and 4K desktop.

#### Phase 3: Interactive Project Detail Pages
- **Objectives:** Build dynamic route `/portfolio/[category]/[slug]`.
- **Components:** Problem-solution blocks, feature tabs, tech badges, Remotion video preview, pricing package selector.
- **Testing:** Ensure clean static generation (`generateStaticParams`) with 0 hydration errors.

#### Phase 4: Central Demo Sandbox Engine
- **Objectives:** Create sandboxed `/demo/[slug]` route with live interactive UI frames.
- **Components:** `DemoShell.tsx`, `DemoWatermarkBanner.tsx`, `DemoResetButton.tsx`.
- **Security:** Ensure all external API calls within demo mode are routed to in-memory mocks.

#### Phase 5: Demo Authentication & Ephemeral Session Store
- **Objectives:** Implement 1-click guest login generating short-lived JWT demo tokens.
- **Logic:** `src/lib/demo-session.ts` with 60-minute automated timeout.

#### Phase 6: Product & Order Management
- **Objectives:** Build ordering flow (`/checkout/[packageId]`) with custom RFP scoping.
- **Database:** Migrate `ProductOrder` entity.
- **Output:** Automated branded order confirmation email dispatched via Hostinger SMTP.

#### Phase 7: Client Dashboard Expansion
- **Objectives:** Add "My Orders & Marketplace Licenses" tab to `/portal/client`.
- **Features:** Download invoice receipt, track onboarding status, view license keys.

#### Phase 8: Super Admin Portfolio & Catalog Manager
- **Objectives:** Extend `/portal/super-admin` with a "Portfolio & Marketplace Studio" tab.
- **Features:** Add/edit projects, toggle live demo links, adjust package rates, inspect demo conversion rates.

#### Phase 9: Payment Gateway Webhook Integration
- **Objectives:** Connect live Razorpay and Stripe webhook handlers with HMAC verification.
- **Security:** Require authorized human review before refunds or dispute settlements.

#### Phase 10: Security, Isolation & Performance Testing
- **Objectives:** Execute automated penetration tests, verify demo tenant isolation, and audit Core Web Vitals (target 95+ score).

#### Phase 11: Production Deployment & Verification
- **Objectives:** Deploy to Hostinger VPS / Cloud environment with PostgreSQL database migration.

---

## 14. TESTING & QUALITY ASSURANCE STRATEGY

1. **Unit & Static Testing:** `npx tsc --noEmit` and `next lint` must pass with zero warnings prior to every phase merge.
2. **Sandbox Isolation Test:** Attempting a write mutation inside a demo session must be verified not to create or alter any rows in the primary production tables.
3. **Cross-Browser & Device Matrix:** Verified on Chrome, Safari (macOS & iOS), Firefox, and Android Chrome.
4. **Theme Cohesion Check:** All new marketplace screens must seamlessly transition between Dark Mode (`#040a14`) and Light Mode (`#ffffff`).

---

## 15. DEPLOYMENT & INFRASTRUCTURE TOPOLOGY

- **Web Application Host:** Hostinger Cloud / VPS running Node.js 22 LTS with PM2 daemon clustering.
- **Reverse Proxy:** Nginx with HTTP/2 and automated Let's Encrypt SSL renewal.
- **Database:** PostgreSQL 16 (transitioned from SQLite when order volume scales beyond 500 concurrent sessions).
- **Email Dispatch:** Hostinger SMTP on port 465 (SSL) via `info@sapcod.com`.
- **Static Assets & Media:** Public CDN with aggressive caching for logos, icons, and Remotion video assets.

---

## 16. ESTIMATED DEVELOPMENT COMPLEXITY & RESOURCE PLANNING

| Phase | Description | Complexity | Key Dependencies |
|---|---|---|---|
| **Phase 2–3** | Portfolio Marketplace & Project Detail Pages | **Medium** | Tailwind, Lucide icons, Next.js App Router |
| **Phase 4–5** | Central Demo Sandbox & Ephemeral Auth | **High** | In-memory session mock, JWT middleware |
| **Phase 6–7** | Order Management & Client Portal Extension | **Medium** | Prisma Schema migration, Nodemailer |
| **Phase 8** | Super Admin Catalog & Usage Analytics | **Medium** | Existing Admin UI patterns |
| **Phase 9** | Payment Webhooks (Stripe / Razorpay) | **High** | Live merchant account API credentials |
| **Phase 10–11**| Security Hardening & PostgreSQL Migration | **High** | PostgreSQL DB instance, Docker / VPS |

---

## 17. FINAL ARCHITECTURAL RECOMMENDATIONS

1. **Retain Existing Clean Codebase:** Do not rewrite or restructure existing services or layout files. The portfolio marketplace should cleanly mount as a new top-level route tree (`/portfolio/*` and `/demo/*`).
2. **Preserve Tested Hostinger SMTP:** Keep `src/lib/email.ts` as the sole transactional email dispatcher for order confirmations and demo lead capture.
3. **Phased Implementation:** Begin with **Phase 2 & 3 (Marketplace UI and Initial 18 Project Deep Dives)** to establish immediate visual credibility and search engine indexation before rolling out complex multi-tenant demo sandboxes.
4. **Zero-Simulation Integrity:** Every showcase project page must clearly identify whether its live demo operates in a full interactive sandbox or a video-guided walkthrough until all 50+ sandboxes are progressively deployed.

---

*Blueprint prepared and verified for SapCod Innovation Lab. Ready for phased engineering execution upon approval.*

