# SAPCOD INNOVATION LAB
## PHASE 3 ARCHITECTURE & SECURITY REFINEMENT REPORT
### Document: `SAPCOD_PHASE3_ARCHITECTURE_REFINEMENT_REPORT.md`
**Author:** Principal SaaS Security Architect & DevOps Engineer  
**Date:** 31 October 2026  
**Status:** ARCHITECTURAL SIGN-OFF READY  
**Subject:** Resolving Critical Security Constraints for Phase 3 Demo Sandbox Implementation  

---

## 1. EXECUTIVE SUMMARY & VERDICT

A rigorous architectural security review of Phase 3 was conducted to address five critical vulnerability vectors:
1. **Cookie Path Resolution:** Eliminating cookie delivery blockage to `/api/demo/*`.
2. **In-Memory Store Reliability & Limits:** Defining boundary conditions, degradation policies, and multi-instance criteria.
3. **Proof of Production Data Isolation:** Establishing an explicit allowlist/denylist of dependencies to prevent accidental production leakage.
4. **Integration Blocking:** Standardizing simulation adapters to intercept SMTP, WhatsApp, payment gateways, and trading brokers.
5. **Deployment Compatibility:** Evaluating single-process Node.js vs multi-instance/serverless execution environments.

### Final Recommendation:
**APPROVE FOR MVP IMPLEMENTATION WITH CONDITIONS (GREEN LIGHT)**  
The architecture is approved for implementation subject to the exact security contracts, dependency isolation boundaries, and cookie configurations detailed below.

---

## 2. CRITICAL ISSUE 1: COOKIE PATH & CSRF RESOLUTION

### 2.1 The Problem
The initial blueprint proposed issuing the guest cookie with `Path=/demo`.
- **Browser Behavior:** RFC 6265 Section 5.1.4 dictates that cookies set with `Path=/demo` are only included in HTTP requests whose path matches or is a sub-directory of `/demo` (e.g., `/demo/saas/crm`).
- **The Defect:** When client-side components execute AJAX or `fetch()` calls to `/api/demo/session/status` or `/api/demo/data/mutate`, the browser **refuses to attach** `sapcod_demo_session` because `/api/demo/*` does not match `Path=/demo`.
- **The Danger of Setting `Path=/`:** Setting `Path=/` sends the demo cookie on every single request across the entire website (`/`, `/services/*`, `/portal/*`), adding header bloat and increasing token exposure.

### 2.2 The Refined Cookie Configuration Decision
We adopt the **Dual-Path / Root-Scoped Strict Isolation Pattern**:

```typescript
// Refined Cookie Definition for Demo Guest Sessions
export const DEMO_COOKIE_OPTIONS = {
  name: 'sapcod_demo_session',
  path: '/',                             // Allows both /demo/* and /api/demo/* to receive it
  httpOnly: true,                        // Blocks all client-side JavaScript access (Anti-XSS)
  secure: process.env.NODE_ENV === 'production', // Enforces HTTPS transmission
  sameSite: 'strict' as const,           // Complete defense against Cross-Site Request Forgery (CSRF)
  maxAge: 3600,                          // 60 minutes TTL
};
```

### 2.3 Additional Transport Security Controls:
1. **Origin & Referer Validation:**
   - Every mutating request (`POST`, `PUT`, `DELETE`) to `/api/demo/*` validates that `req.headers.get('origin')` exactly matches `process.env.NEXT_PUBLIC_APP_URL` or `req.nextUrl.origin`. Direct cross-origin POSTs are rejected with HTTP 403.
2. **Issuer (`iss`) & Audience (`aud`) Claims:**
   - JWT payload enforces:
     - `iss: 'sapcod-demo-authority'`
     - `aud: 'sapcod-demo-sandbox'`
   - Portal auth handlers reject tokens with these claims; demo handlers reject any token missing them.
3. **Session Revocation Mechanism:**
   - Client calling `POST /api/demo/session/terminate` receives a cookie deletion header (`Max-Age=0`) and the in-memory session record is evicted immediately.

---

## 3. CRITICAL ISSUE 2: IN-MEMORY SESSION RELIABILITY & LIMITS

### 3.1 Single-Process MVP vs Multi-Instance Reality
- **Single-Instance Node.js (Current `standalone` / VPS deployment):**
  - The in-memory LRU store (`src/lib/demo-runtime/memory-store.ts`) operates with 100% internal consistency.
- **Serverless / Multi-Instance Deployment (Vercel / AWS Lambda / Clustered PM2):**
  - **In-memory state is NOT shared across instances.** A visitor whose request lands on Instance A might have their next mutation land on Instance B, resulting in `SESSION_NOT_FOUND`.
  - **Cold Starts & Restarts:** Any deployment or container restart clears all active demo sessions.

### 3.2 Formal Capacity Limits & Failure Behavior
To prevent memory exhaustion and DoS, the in-memory engine enforces strict quantitative thresholds:

| Metric | Hard Limit | Enforcement Behavior |
|---|---|---|
| **Max Concurrent Sessions** | **50 sessions** | HTTP 429 (`Demo Capacity Reached. Please wait a few minutes.`) |
| **Max Memory Allocation** | **50 MB** | Strict LRU eviction of oldest idle sessions if memory ceiling is reached. |
| **Session Creation Rate** | **5 req / 10 min / IP** | Rate-limited by IP bucket in memory. |
| **Session Lifetime** | **60 minutes** | Server rejects requests where `Date.now() > expiresAt`. |
| **Max Inactivity Time** | **20 minutes** | Sessions without any mutation for 20 mins are marked dormant. |

### 3.3 Session Loss Recovery Policy (Safe Degradation)
If a server restart or instance jump causes a session lookup failure:
- The API returns:
  ```json
  {
    "error": "SESSION_RECYCLED",
    "message": "Your temporary sandbox was refreshed due to server maintenance.",
    "code": "REINITIALIZE_AVAILABLE"
  }
  ```
- The frontend UI intercepts this gracefully without throwing an uncaught exception, displays an informative prompt: *"Sandbox session refreshed. Click to resume a fresh demo."*, and clears the expired cookie.

---

## 4. CRITICAL ISSUE 3: PROOF OF PRODUCTION DATA ISOLATION

### 4.1 Dependency Audit & Forbidden Imports
We performed an audit of all existing API routes and data utilities. To guarantee zero data cross-contamination, demo code is subject to a compile-time and runtime import ban.

```
+-----------------------------------------------------------------------------------+
|                        STRICT CODE DEPENDENCY BOUNDARY                            |
+-----------------------------------------------------------------------------------+
|   FORBIDDEN FOR DEMO CODE (FAIL CLOSED)     |   ALLOWED FOR DEMO CODE (ALLOWLIST) |
+-----------------------------------------------------------------------------------+
|   ❌ @/lib/prisma (Database Client)          |   ✅ @/lib/portfolio-data           |
|   ❌ @/lib/email (Nodemailer / SMTP)         |   ✅ @/lib/demo-runtime/*           |
|   ❌ @/lib/auth (Production User JWTs)       |   ✅ jsonwebtoken (DEMO_SECRET)     |
|   ❌ @/lib/workflow-engine (Prod Workflows)  |   ✅ crypto (UUID / Hashing)        |
|   ❌ prisma.* (Any direct model queries)     |   ✅ React 19 / Next.js standard    |
|   ❌ Real payment SDKs (Stripe / Razorpay)   |   ✅ Static Fixtures / Mock Seeds   |
+-----------------------------------------------------------------------------------+
```

### 4.2 Proof of Zero Access
- **`prisma.user` & `prisma.clientProfile`:** Demo handlers do not query the `User` model. All mock user profiles (e.g., "Alex Vance - Demo Admin") are pure JavaScript object literals instantiated in memory.
- **`prisma.quotation` & `prisma.contactInquiry`:** The demo CRM and quote features manipulate arrays in the session's RAM partition. They do not write to the SQLite database.
- **Fail-Closed Lint Guard:** A project lint rule (`no-restricted-imports`) will be verified to prevent importing `@/lib/prisma` or `@/lib/email` inside `src/app/api/demo/**` and `src/components/demo/**`.

---

## 5. CRITICAL ISSUE 4: EXTERNAL INTEGRATION BLOCKING

Every external action is intercepted by a dedicated mock adapter:

```mermaid
graph TD
    Trigger[Demo User Action] --> Gateway{Action Target}
    
    Gateway -->|Email Dispatch| M1[MockEmailAdapter]
    Gateway -->|Payment Transaction| M2[MockPaymentAdapter]
    Gateway -->|Trading Order| M3[MockBrokerAdapter]
    Gateway -->|SMS / WhatsApp| M4[MockMessagingAdapter]
    
    M1 --> Log[Append to Session Simulated Outbox]
    M2 --> Log
    M3 --> Log
    M4 --> Log
    
    Log --> Modal[Render Simulation Toast / Modal in Demo UI]
```

### Mock Adapter Specifications:
1. **`MockEmailAdapter`:**
   - Intercepts all email send calls.
   - Saves email payload (`to`, `subject`, `html`, `timestamp`) to `session.simulatedOutbox`.
   - Returns `{ success: true, simulated: true, messageId: 'sim-email-xyz' }`.
   - The user can click an "Outbox" icon in the demo HUD to view the rendered email template.
2. **`MockPaymentAdapter`:**
   - Bypasses real Stripe / Razorpay API keys.
   - Generates simulated client secrets (`pi_demo_mock_12345`).
   - Simulates successful 3D-Secure authorization after a 600ms artificial network delay.
3. **`MockBrokerAdapter` (FinTech):**
   - Intercepts Pine Script alerts and order executions.
   - Calculates simulated fills based on static candle arrays with realistic spread/slippage.
   - Affixes mandatory statutory risk disclaimers across all trade confirmations.

---

## 6. CRITICAL ISSUE 5: DEPLOYMENT COMPATIBILITY & REDIS ROADMAP

### 6.1 Current Hosting Compatibility
- SapCod is currently deployed using Next.js **standalone mode** (`next.config.mjs` has `output: 'standalone'`).
- In a standalone Node.js process (e.g., VPS, Docker container, or persistent droplet), in-memory global state persists as long as the server process is alive.
- **Compatibility for Phase 3 MVP:** **100% Compatible.**

### 6.2 Redis Migration Criteria (Production Scale)
When should SapCod migrate demo sessions to Redis?
Migrate to Redis (`ioredis` or Upstash) **only when one of the following criteria is met**:
1. SapCod moves to horizontally autoscaling multi-instance containers (e.g. Kubernetes, AWS ECS, or Fly.io multiple machines).
2. Public demo traffic exceeds **500 concurrent visitors per hour**.
3. Real multi-user collaborative demos are required (e.g. two guests interacting in the same project workspace).

For Phase 3 MVP, an in-memory store is significantly faster to develop, has zero external infrastructure costs, and carries zero network latency.

---

## 7. REMAINING UNRESOLVED RISKS & ARCHITECTURAL DECISIONS

1. **Memory Ceiling under Traffic Spikes:**
   - *Risk:* A sudden influx of 1,000 visitors could consume server memory if rate limiting fails.
   - *Mitigation:* Hard 50-session cap enforced before any session memory allocation occurs.
2. **Browser Storage Cleared by Visitor:**
   - *Behavior:* If visitor clears their cookies mid-tour, the session token is lost. The API safely treats the next request as unauthenticated and prompts them to start a new tour.

---

## 8. FINAL ARCHITECTURAL RECOMMENDATION

### **STATUS: APPROVED FOR MVP IMPLEMENTATION WITH CONDITIONS**

**Mandatory Implementation Conditions for Phase 3:**
1. Use `Path=/` with `SameSite=Strict` and `HttpOnly` for `sapcod_demo_session`.
2. Enforce strict import air-gap: no `@/lib/prisma` or `@/lib/email` inside `/api/demo/*`.
3. Cap global demo capacity at 50 concurrent active sessions.
4. Affix statutory risk disclosures to all FinTech demo workspaces.
5. Provide graceful session-recycled fallbacks when server instances restart.

*We await your explicit authorization before proceeding with coding Milestone 3.1.*

