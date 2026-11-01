# SAPCOD INNOVATION LAB
## PHASE 3 ARCHITECTURE BLUEPRINT: CENTRAL DEMO SANDBOX & GUEST SESSION ENGINE
### Document: `SAPCOD_PHASE3_ARCHITECTURE_BLUEPRINT.md`
**Author:** Principal Software Architect, SaaS Security Engineer & Senior Next.js Developer  
**Date:** 31 October 2026  
**Status:** PROPOSED & READY FOR STAKEHOLDER REVIEW (READ-ONLY PLANNING)  
**Target Environment:** Next.js 15.1.7 (React 19) • Prisma 6.19.3 • SapCod AI OS  

---

## 1. EXECUTIVE SUMMARY & OBJECTIVES

Following the successful production release of Phase 2 (Portfolio Marketplace on `main` at `5d4ab22`), Phase 3 introduces the **Central Demo Sandbox System**. 

The strategic business objective of Phase 3 is to allow prospective international and domestic clients to test real, working software solutions directly from `/portfolio` without mandatory account registration, while guaranteeing **100% data isolation** from production clients, real financial systems, and confidential enterprise records.

### Core Architecture Goals:
1. **Zero Registration Friction:** Visitors can immediately launch interactive demonstrations with a single click.
2. **Ephemeral Guest Isolation:** 60-minute scoped guest sessions running in an isolated sandboxed context.
3. **Multi-Tenant Protection:** Zero cross-contamination between guest demo sessions and real production accounts (`SUPER_ADMIN`, `MANAGER`, `STAFF`, `CLIENT`).
4. **Complete Operation Simulation:** Simulated payment charges, stubs for outbound SMTP/WhatsApp, and non-trading FinTech feeds with statutory risk disclaimers.
5. **Architectural Non-Interference:** Existing Next.js 15 App Router architecture, Prisma schema, and SQLite/PostgreSQL roadmaps remain uncompromised.

---

## 2. VISITOR JOURNEY & SESSION LIFECYCLE

The visitor demo experience follows a predictable, non-intrusive 10-step lifecycle:

```mermaid
sequenceDiagram
    autonumber
    actor Visitor
    participant Browser as Client Browser (Next.js 15)
    participant Edge as Demo Session Controller (/api/demo/session)
    participant Store as Ephemeral Session Store
    participant Sandbox as Isolated Demo Runtime (/demo/[projectSlug])

    Visitor->>Browser: 1. Opens /portfolio and selects Project
    Visitor->>Browser: 2. Clicks "Try Live Demo"
    Browser->>Edge: 3. POST /api/demo/session (projectSlug, clientFingerprint)
    Edge->>Store: 4. Allocate Ephemeral Session (UUID, 60m TTL, Tenant Seed)
    Store-->>Edge: 5. Return session token & sandboxed state
    Edge-->>Browser: 6. Set HTTP-Only Cookie (sapcod_demo_session)
    Browser->>Sandbox: 7. Open Demo Workspace (Interactive Frame / Container)
    Note over Browser,Sandbox: 8. Visitor interacts with isolated UI & sees Countdown Timer
    Sandbox->>Store: 9. Ephemeral State Mutates in Sandbox Memory
    Note over Edge,Store: 10. TTL Expires (60 mins) -> Auto-Revocation & Discard
    Browser-->>Visitor: Session Ended -> Prompt "Request Custom Architecture" or "Buy Package"
```

### Detailed Visitor Journey Breakdown:
1. **Discovery:** Visitor explores `/portfolio` or `/portfolio/[category]/[slug]`.
2. **Launch Trigger:** Clicks the high-contrast `[Try Live Demo]` button on the project detail sidebar.
3. **Session Provisioning:** System checks concurrent demo capacity (e.g., max 50 active sessions). If slots are available, an ephemeral session is allocated in under **250ms**.
4. **Transparent Hand-off:** An HTTP-only, secure, SameSite `sapcod_demo_session` cookie is issued containing a cryptographically signed HMAC token.
5. **Interactive Experience:** Visitor is directed to `/demo/[projectSlug]`. The view displays a persistent, non-intrusive HUD bar at the top:
   - Remaining session time (e.g. `Time Remaining: 54:12`).
   - Project mode tag: `SANDBOX SIMULATION — ZERO PRODUCTION IMPACT`.
   - Action triggers: `[Restart Demo]`, `[Request Customization]`, `[Order Turnkey Code]`.
6. **Graceful Termination:** Upon reaching the 60-minute limit, write actions are locked, a modal summarizes what the user explored, and invites them to book a discovery call or place an order.

---

## 3. CENTRAL DEMO MANAGEMENT ARCHITECTURE EVALUATION

We evaluated four candidate deployment architectures for hosting the actual interactive demo software applications:

| Architecture Pattern | Security & Isolation | Hosting Cost | Scalability | Complexity | Recommendation |
|---|---|---|---|---|---|
| **A. In-Process Serverless Sub-Apps (Next.js Dynamic Mock Sub-trees)** | High (when backed by isolated memory state) | **Very Low** (zero extra infra cost) | High (Edge/Vercel standard) | Low | **RECOMMENDED FOR MVP (Phase 3.1)** |
| **B. Isolated Sandboxed iFrames (Cross-Origin Subdomains)** | Very High (origin isolation, CSP sandbox) | Low (static/CDN hosted) | Very High | Low-Medium | **RECOMMENDED FOR HYBRID (Phase 3.2)** |
| **C. Ephemeral Docker Containers (Fly.io / AWS ECS Fargate)** | Absolute (OS-level container isolation) | High ($150 - $400/month idle & run fees) | Moderate (cold-start delay 5-15s) | Very High | Overkill for UI & Workflow Walkthroughs |
| **D. Separate Dedicated Serverless Deployments** | High | Moderate (multiplied Vercel/Cloudflare projects) | High | Medium-High | High maintenance overhead |

### The Recommended Architecture: The "Hybrid Sandboxed Sub-Tree" (Options A + B)
- **Phase 3.1 (Core MVP):** Run demo workspaces under `/demo/[projectSlug]` inside the primary Next.js App Router using isolated, in-memory state controllers (`src/lib/demo-runtime/*`). All data writes mutate an ephemeral in-memory store tied to `sessionId`. Zero queries touch production tables.
- **Phase 3.2 (Heavy Runtimes):** For computationally heavy demos (e.g., Pine Script chart renderers or complex WebSockets), run them inside secure `<iframe>` contexts with `sandbox="allow-scripts allow-forms allow-same-origin"` pointing to sandboxed static subdomains.

---

## 4. GUEST SESSION ARCHITECTURE & LIFECYCLE SPECIFICATION

### 4.1 Session Token Structure & Transport Configuration
Guest sessions will NOT use the production `sapcod_auth_token` cookie. They will use a dedicated, isolated cookie:
- **Cookie Name:** `sapcod_demo_session`
- **Cookie Transport Configuration:**
  - `Path=/`: Set to root so that both frontend routes (`/demo/*`) and AJAX API calls (`/api/demo/*`) receive the cookie seamlessly.
  - `HttpOnly: true`: Completely immune to JavaScript document.cookie access (Anti-XSS).
  - `SameSite=Strict`: Enforces strict first-party context, preventing Cross-Site Request Forgery (CSRF).
  - `Secure`: Enforced in production (`process.env.NODE_ENV === 'production'`).
  - `Max-Age=3600`: 60 minutes TTL.
- **Token Claims & Signatures:**
  - Signed exclusively with `DEMO_JWT_SECRET` (never with production `JWT_SECRET`).
  - Required claims: `iss: 'sapcod-demo-authority'`, `aud: 'sapcod-demo-sandbox'`.
- **Token Payload:**

```typescript
export interface DemoSessionPayload {
  sessionId: string;            // Cryptographic UUIDv4
  projectSlug: string;          // Target portfolio slug
  createdAt: number;            // Timestamp (epoch ms)
  expiresAt: number;            // Exactly createdAt + 3600000 (1 hour)
  fingerprintHash: string;      // SHA-256 of IP + User-Agent (hijacking defense)
  role: 'GUEST_DEMO';           // Explicit unprivileged demo tag
  tenantSeedId: string;         // Unique seed ensuring visitor gets fresh mock dataset
  iss: 'sapcod-demo-authority';
  aud: 'sapcod-demo-sandbox';
}
```

### 4.2 Lifecycle State Transitions

```mermaid
stateDiagram-v2
    [*] --> ALLOCATING : Visitor clicks "Try Live Demo"
    ALLOCATING --> ACTIVE : Capacity check passed, token signed
    ALLOCATING --> REJECTED : Max concurrent limit reached (HTTP 429)
    ACTIVE --> EXTENDED : Visitor clicks "Extend 15 mins" (Max 1 time)
    EXTENDED --> ACTIVE
    ACTIVE --> EXPIRED : 60 minutes elapsed (server validation)
    ACTIVE --> TERMINATED : Visitor clicks "Exit Demo" or Admin Revokes
    EXPIRED --> CLEANUP : In-memory state pruned
    TERMINATED --> CLEANUP : In-memory state pruned
    CLEANUP --> [*]
```

---

## 5. STRICT DATA ISOLATION STRATEGY

### 5.1 The Zero-Leakage Golden Rule
> **Under no circumstances shall any demo route Handler or Server Component execute a Prisma query against `prisma.user`, `prisma.contactInquiry`, `prisma.quotation`, `prisma.project`, or `prisma.supportTicket`.**

### 5.2 Isolation Architecture at 3 Levels

```
+-----------------------------------------------------------------------------------+
|                                 CLIENT BROWSER                                    |
|   Production Portal (/portal/*)       |       Demo Sandbox (/demo/*)              |
|   Cookie: sapcod_auth_token           |       Cookie: sapcod_demo_session         |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                           NEXT.JS 15 APP ROUTER LAYER                             |
|                                                                                   |
|  [Middleware.ts]                                                                  |
|   ├── If path is /portal/*  -> Validates sapcod_auth_token (SUPER_ADMIN, CLIENT)  |
|   └── If path is /demo/*    -> Validates sapcod_demo_session (GUEST_DEMO)         |
|                                                                                   |
|  [API Route Handlers]                                                             |
|   ├── /api/portal/* -> Queries Production SQLite/PostgreSQL (REAL BUSINESS DATA)  |
|   └── /api/demo/*   -> Queries In-Memory Ephemeral Engine (100% SYNTHETIC MOCKS)  |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                                STORAGE BACKEND                                    |
|                                                                                   |
|   [Production Database] (prisma/dev.db)     [Ephemeral Demo Store] (RAM Cache)    |
|   - Real Clients, Invoices, Passwords       - Volatile Guest Mock State           |
|   - Zero access from /api/demo/*            - Auto-pruned every 60 minutes        |
+-----------------------------------------------------------------------------------+
```

### 5.3 Threat Model & Defensive Controls

1. **Insecure Direct Object References (IDOR):**
   - *Risk:* Demo user passes `invoiceId: "real-client-uuid"` to a demo endpoint.
   - *Mitigation:* Demo endpoints do not accept raw database IDs. They interact only with an in-memory session object indexed by `sessionId`. Real database IDs are unknown to the demo engine.
2. **Privilege Escalation:**
   - *Risk:* Demo visitor tampers with demo token to access `/portal/super-admin`.
   - *Mitigation:* `verifyToken()` in `src/lib/auth.ts` only reads `sapcod_auth_token` and checks for enum `SUPER_ADMIN`. Demo tokens use a separate secret key (`DEMO_JWT_SECRET`) and separate cookie (`sapcod_demo_session`), causing immediate cryptographic verification rejection if used on admin routes.
3. **Cross-Session Leakage:**
   - *Risk:* Visitor A creates a deal in CRM demo; Visitor B sees Visitor A's deal.
   - *Mitigation:* Every session is allocated a separate `tenantSeedId`. Mutated items are scoped under `demoStore[sessionId]` and garbage-collected when the session expires.

---

## 6. SIMULATED OPERATION BOUNDARIES (BY CATEGORY)

Every interactive demo operates with simulated boundary stubs:

```mermaid
graph TD
    UserAction[User Triggers Action in Demo] --> ActionCheck{Action Type}
    
    ActionCheck -->|Send Email| EmailStub[Simulated Mail Toast: 'Mock Email sent to demo@example.com']
    ActionCheck -->|Pay Invoice| PaymentStub[Simulated Stripe Gateway: Test Card Prefilled, 0 Charge]
    ActionCheck -->|Place Stock Order| TradingStub[Simulated Broker API: Virtual Fill at Last Traded Price]
    ActionCheck -->|Dispatch AI Call| VoiceStub[Simulated Web Audio: Pre-recorded Agent Voice Samples]
    
    EmailStub --> UIResponse[Update Sandboxed UI & Show Simulation Indicator]
    PaymentStub --> UIResponse
    TradingStub --> UIResponse
    VoiceStub --> UIResponse
```

### Categorical Guardrails:
1. **SaaS Demos (CRM, ERP, HRMS, TaskFlow):**
   - New deals, products, or attendance marks save to the visitor's in-memory session.
   - Hostinger SMTP is stubbed with an in-app "Simulated Outbox" drawer showing the exact email HTML that would be sent in production.
2. **FinTech Demos (QuantFlow, Lumina Pine, TradeCraft):**
   - Broker webhook triggers generate simulated execution fills with realistic synthetic slippage (e.g. 0.05%).
   - Prominent yellow compliance banner permanently affixed:
     > *"SIMULATION MODE: Market data and execution logs are computational simulations. No real financial orders are placed. Past performance does not guarantee future results."*
3. **Web Applications (HyperStore E-Commerce, ScheduleLux):**
   - Stripe/Razorpay checkouts pre-populate test card `4242...` and return instant fake webhooks (`payment_intent.succeeded`).
4. **Mobile Applications (FieldForce, ZenithFit):**
   - Rendered inside an interactive smartphone canvas frame with simulated offline toggle and GPS mock buttons.
5. **Applied AI (DocuLex, Voxen):**
   - Pre-computed vector embeddings for sample PDFs; simulated OCR text extraction to avoid unbudgeted cloud LLM API costs.

---

## 7. AUTHENTICATION COMPATIBILITY & RBAC INTEGRITY

### Evaluation: Dedicated `DEMO_USER` DB Role vs Separate Guest Session Mechanism

We evaluated whether to alter `schema.prisma` to add `DEMO_USER` to the `UserRole` enum:

- **Option 1: Add `DEMO_USER` to Prisma `UserRole` enum:**
  - *Drawbacks:* Requires modifying `prisma/schema.prisma` and running a database migration. Every demo visitor would create a row in `User` table, causing database bloat, index degradation, and concurrency lock contention on SQLite.
- **Option 2: Dedicated Stateless Ephemeral Guest Session (RECOMMENDED):**
  - *Benefits:* **Zero database changes.** Production tables are untouched. Sessions exist entirely in memory or temporary cache. Production roles (`SUPER_ADMIN`, `MANAGER`, `STAFF`, `CLIENT`) remain completely isolated.
  - *Verdict:* **Adopt Option 2.**

---

## 8. DATABASE & EPHEMERAL STORAGE STRATEGY

### SQLite vs PostgreSQL vs Redis for Demo Sessions:

1. **Current Local State (SQLite - `prisma/dev.db`):**
   - Excellent for read-heavy portfolio showcasing and low-volume administrative work.
   - **Critical Bottleneck:** Highly vulnerable to `SQLITE_BUSY` file-locking errors if dozens of concurrent demo visitors write volatile state simultaneously.
2. **Recommended Architecture for Phase 3:**
   - **Ephemeral In-Memory LRU Store (`src/lib/demo-runtime/memory-store.ts`):**
     - Zero external dependencies.
     - Sub-millisecond read/write speeds.
     - Automatic eviction when max memory threshold (e.g., 50MB) or session TTL is reached.
     - Completely decoupled from SQLite.
3. **PostgreSQL Migration Trigger (Future Phase 5):**
   - Migrate production business records to PostgreSQL only when real client registrations and payment checkouts begin. Demo sessions can remain in Redis/memory indefinitely.

---

## 9. API SPECIFICATION (PHASE 3)

### 9.1 Public Visitor Endpoints

#### 1. `POST /api/demo/session/create`
- **Auth:** Public with rate limit (Max 5 requests per 10 mins per IP).
- **Body:** `{ "projectSlug": "apex-revenue-crm" }`
- **Checks:** Verify demo is enabled for slug; verify concurrent active sessions < 50.
- **Response:**
  ```json
  {
    "success": true,
    "sessionId": "demo_f83a1b02-7489",
    "projectSlug": "apex-revenue-crm",
    "expiresAt": 1730419200000,
    "remainingSeconds": 3600
  }
  ```

#### 2. `GET /api/demo/session/status`
- **Auth:** Requires `sapcod_demo_session` cookie.
- **Response:**
  ```json
  {
    "active": true,
    "projectSlug": "apex-revenue-crm",
    "remainingSeconds": 2410,
    "isExtended": false
  }
  ```

#### 3. `POST /api/demo/session/terminate`
- **Auth:** Requires `sapcod_demo_session` cookie.
- **Action:** Clears cookie, evicts in-memory session state, returns HTTP 200.

#### 4. `POST /api/demo/data/mutate`
- **Auth:** Valid `sapcod_demo_session`.
- **Action:** Mutates ephemeral state for the active project. Enforces payload schema validation.

### 9.2 Super Admin Control Endpoints

#### 1. `GET /api/portal/demo-manager/stats`
- **Auth:** Protected (`getCurrentUser()`, requires `role === 'SUPER_ADMIN'`).
- **Response:** Active session count, top explored projects, memory footprint, security rate-limit trigger logs.

#### 2. `POST /api/portal/demo-manager/toggle`
- **Auth:** Protected (`SUPER_ADMIN`).
- **Body:** `{ "projectSlug": "quantflow-algo-bridge", "enabled": false, "maintenanceReason": "Upgrading engine" }`

---

## 10. SUPER ADMIN DEMO CONSOLE DESIGN

A dedicated management sub-tab will be integrated into `/portal/super-admin`:

```
+-----------------------------------------------------------------------------------+
|  SUPER ADMIN > DEMO SANDBOX CONTROLLER                                           |
+-----------------------------------------------------------------------------------+
|  [Active Sessions: 14 / 50]    [Total Tours Today: 182]   [Memory Used: 18.4 MB]   |
|                                                                                   |
|  Active Sandboxes:                                                                |
|  +---------------------------+----------------+---------------+----------------+  |
|  | Project                   | Active Guests  | Status        | Actions        |  |
|  +---------------------------+----------------+---------------+----------------+  |
|  | ApexFlow Revenue CRM      | 6              | [Active]      | [Pause] [Logs] |  |
|  | QuantFlow Algo Bridge     | 4              | [Active]      | [Pause] [Logs] |  |
|  | DocuLex Private RAG       | 3              | [Active]      | [Pause] [Logs] |  |
|  | HyperStore Headless Ecom  | 1              | [Maintenance] | [Enable]       |  |
|  +---------------------------+----------------+---------------+----------------+  |
|                                                                                   |
|  Global Controls:                                                                 |
|  - Session Duration: [ 60 mins ]                                                  |
|  - Max Concurrent Sessions: [ 50 ]                                                |
|  - Force Revoke All Guest Sessions: [ REVOKE ALL ]                                |
+-----------------------------------------------------------------------------------+
```

---

## 11. PHASED IMPLEMENTATION PLAN & ACCEPTANCE CRITERIA

```mermaid
flowchart LR
    M1[Milestone 3.1:<br/>Session Engine & Memory Store] --> M2[Milestone 3.2:<br/>Sandboxed Demo Shell & HUD]
    M2 --> M3[Milestone 3.3:<br/>Domain Mock Data Engines]
    M3 --> M4[Milestone 3.4:<br/>Admin Console & Hardening]
```

### Milestone 3.1: Session Management Engine & Ephemeral Store
- **Objective:** Build stateless session signing, cookie provisioning, and in-memory LRU store.
- **Files Created:** `src/lib/demo-runtime/session-manager.ts`, `src/lib/demo-runtime/memory-store.ts`, `/api/demo/session/*`.
- **Acceptance Criteria:** Session creation generates valid JWT; expiry at 60 mins is verified server-side; 0 database queries executed.

### Milestone 3.2: Universal Sandboxed Demo Shell & HUD Component
- **Objective:** Build the `/demo/[category]/[slug]` wrapper with session countdown, simulation badge, and conversion modals.
- **Files Created:** `src/app/demo/[category]/[slug]/page.tsx`, `src/components/demo/DemoHudBar.tsx`, `src/components/demo/SessionExpireModal.tsx`.
- **Acceptance Criteria:** Seamless responsive viewport, dark/light theme support, clean countdown timer, zero horizontal scroll.

### Milestone 3.3: Interactive Domain Mock Engines (SaaS & FinTech First)
- **Objective:** Implement interactive capabilities for high-interest flagship projects (ApexFlow CRM & QuantFlow Algo Bridge).
- **Files Created:** `src/components/demo/apps/ApexCrmDemo.tsx`, `src/components/demo/apps/QuantFlowDemo.tsx`.
- **Acceptance Criteria:** User can drag Kanban cards, trigger simulated webhook orders, and review simulated outbox emails without touching external APIs.

### Milestone 3.4: Super Admin Monitoring & Security Rate-Limiter
- **Objective:** Give administrators real-time visibility into active demo sessions with single-click kill-switches.
- **Files Created:** `src/app/portal/super-admin/components/DemoConsoleTab.tsx`, `/api/portal/demo-manager/*`.
- **Acceptance Criteria:** Only `SUPER_ADMIN` can access; toggling a demo off immediately disables public access with an informative maintenance banner.

---

## 12. ARCHITECTURAL DECISIONS SUMMARY & NEXT STEPS

1. **Architecture Verdict:** Pure in-process ephemeral memory sandboxes (Option A/B hybrid) are selected. No Docker containers or heavy serverless clusters are needed for Phase 3.
2. **Database Invariance:** Zero alterations to `prisma/schema.prisma` or SQLite database.
3. **Authentication Isolation:** Guest sessions use dedicated `sapcod_demo_session` cookies and cannot escalate to `SUPER_ADMIN` or `CLIENT`.
4. **Approval Required:** Review this blueprint and the accompanying threat model [`SAPCOD_PHASE3_SECURITY_THREAT_MODEL.md`](file:///Users/sanjeev/Documents/Antigravity/sapcod/SAPCOD_PHASE3_SECURITY_THREAT_MODEL.md) to grant authorization for implementation.

