# SAPCOD INNOVATION LAB
## PHASE 3 SECURITY & THREAT MODEL ANALYSIS
### Document: `SAPCOD_PHASE3_SECURITY_THREAT_MODEL.md`
**Author:** SaaS Security Engineer & Principal Architect  
**Date:** 31 October 2026  
**Scope:** Interactive Demo Sandbox System & Ephemeral Guest Sessions  
**Target:** https://www.sapcod.com/demo/*  

---

## 1. THREAT MODEL OVERVIEW & STRIDE CLASSIFICATION

The introduction of an interactive public demo system expands the application's attack surface. To guarantee that malicious actors cannot leverage the demo features to compromise production clients, steal confidential proposals, disrupt service availability, or abuse backend integrations, a formal **STRIDE threat analysis** was conducted.

```
S — Spoofing Identity
T — Tampering with Data
R — Repudiation
I — Information Disclosure
D — Denial of Service
E — Elevation of Privilege
```

---

## 2. DETAILED THREAT ANALYSIS & DEFENSIVE MITIGATIONS

### 2.1 Threat 1: Elevation of Privilege & Role Hijacking (STRIDE: Elevation of Privilege)
- **Attack Scenario:** An attacker observes that the application uses JWT tokens for auth. They take their guest demo token and attempt to use it as a `sapcod_auth_token` to call `/api/portal/super-admin` or modify project milestones.
- **Severity:** **CRITICAL**
- **Defensive Mitigations:**
  1. **Dual Secret Key Architecture:** Production JWTs use `JWT_SECRET`. Demo tokens are signed with a completely independent `DEMO_JWT_SECRET`. A demo token presented to the portal auth handler will immediately fail cryptographic signature verification.
  2. **Dedicated Cookie Name & Scope:** Demo tokens are issued exclusively under `sapcod_demo_session` with `Path=/`, `HttpOnly`, and `SameSite=Strict`. The portal auth guard in `src/lib/auth.ts` looks strictly for `sapcod_auth_token` and ignores `sapcod_demo_session`.
  3. **Explicit Audience & Issuer Verification:** Demo tokens carry `iss: 'sapcod-demo-authority'` and `aud: 'sapcod-demo-sandbox'`. Any handler outside the demo sandbox rejects them immediately.
  4. **Explicit Role Reject:** In `src/lib/auth.ts`, the `TokenPayload` interface enforces `role: 'CLIENT' | 'STAFF' | 'MANAGER' | 'SUPER_ADMIN'`. Any payload containing `role: 'GUEST_DEMO'` is rejected outright.

### 2.2 Threat 2: Cross-Session Data Leakage & IDOR (STRIDE: Information Disclosure)
- **Attack Scenario:** Visitor A creates an opportunity or enters proprietary business notes inside the CRM demo. Visitor B opens the CRM demo and attempts to view or enumerate Visitor A's entries by predicting sequential record IDs.
- **Severity:** **HIGH**
- **Defensive Mitigations:**
  1. **Tenant-Scoped Memory Partitioning:** All mutated demo state is keyed strictly by `sessionId` (a cryptographic 128-bit UUIDv4).
  2. **Zero Global Queries:** The demo data layer provides no global "fetchAll" endpoint across sessions. Endpoints look only inside `sessionStore.get(currentSessionId)`.
  3. **Zero Persistence to Disk:** When the session expires or the user terminates it, the memory reference is evicted, triggering immediate garbage collection.

### 2.3 Threat 3: Direct Object Reference into Production Database (STRIDE: Information Disclosure / Tampering)
- **Attack Scenario:** An attacker discovers that the real database has a table named `Quotation` and attempts to pass `quoteId: "real-uuid"` to a demo quote action to view client NDA proposals.
- **Severity:** **CRITICAL**
- **Defensive Mitigations:**
  1. **Architectural Air-Gap:** The demo runtime routes under `/api/demo/*` have **zero imports from `@/lib/prisma`**.
  2. **Isolated Synthetic Seeders:** All initial demo records (leads, charts, tickets) are generated on-the-fly from static in-memory fixtures (`src/lib/demo-runtime/fixtures/*`).

### 2.4 Threat 4: Outbound Email / SMS / Webhook Abuse (STRIDE: Tampering / Spam Abuses)
- **Attack Scenario:** An attacker uses the demo CRM or HRMS email notification feature to blast thousands of spam emails using SapCod's Hostinger SMTP server (`info@sapcod.com`).
- **Severity:** **CRITICAL**
- **Defensive Mitigations:**
  1. **Zero Outbound Sockets in Demo Handlers:** In demo mode, functions like `sendEmail()` or `sendWhatsAppNotification()` are completely replaced with in-memory logging mocks.
  2. **Simulated Outbox UI:** The UI intercepts the dispatch and renders the rendered email in a "Simulated Dispatch Preview" modal. No SMTP connection is opened.

### 2.5 Threat 5: Algorithmic Trading Financial Liability (STRIDE: Repudiation / Legal)
- **Attack Scenario:** A user tests the QuantFlow TradingView webhook bridge demo, experiences a simulated loss, and claims SapCod executed real trades with their broker or provided unlicensed financial advice.
- **Severity:** **HIGH**
- **Defensive Mitigations:**
  1. **Zero Broker API Tokens:** Demo configurations have hardcoded stub broker adapters (`PaperBrokerAdapter`). No real broker API keys (Zerodha, Dhan, Fyers) can be passed or stored.
  2. **Statutory Risk Notice:** The header of every FinTech demo displays a prominent, un-dismissible disclaimer:
     > *"SIMULATED ENVIRONMENT: For demonstration and educational testing only. No real capital is deployed. Algorithmic trading involves substantial risk of loss."*

### 2.6 Threat 6: Denial of Service via Session Flooding (STRIDE: Denial of Service)
- **Attack Scenario:** A bot script spams `POST /api/demo/session/create` millions of times to exhaust server RAM with synthetic sessions.
- **Severity:** **HIGH**
- **Defensive Mitigations:**
  1. **Strict Rate Limiting:** Max 5 session creation requests per 10-minute window per IP address using a token-bucket rate limiter.
  2. **Hard Global Concurrency Ceiling:** A strict global limit of **50 concurrent sessions** across the entire platform. If active sessions reach 50, new requests receive HTTP 429 (`Too Many Requests - Demo Capacity Reached. Please try again in a few minutes.`).
  3. **Memory Cap:** In-memory store enforces a hard ceiling of 50MB. If exceeded, oldest inactive sessions are evicted automatically.

### 2.7 Threat 7: Client-Side Timer Manipulation (STRIDE: Tampering)
- **Attack Scenario:** A user pauses or resets their browser JavaScript timer to keep their demo session alive indefinitely.
- **Severity:** **LOW**
- **Defensive Mitigations:**
  1. **Server-Side Expiry Enforcement:** The browser countdown timer is purely visual. Every API call to `/api/demo/*` validates `payload.expiresAt > Date.now()`. Expired sessions return HTTP 401 `SESSION_EXPIRED` regardless of client-side state.

---

## 3. THREAT MITIGATION MATRIX

| Threat Classification | Asset at Risk | Likelihood | Impact | Defensive Architecture Control |
|---|---|---|---|---|
| **Demo to Admin Privilege Escalation** | Admin Portal & DB | Low | Critical | Dual JWT secret keys (`JWT_SECRET` vs `DEMO_JWT_SECRET`) + dedicated cookie paths. |
| **Production Client Data Exposure** | Client NDAs, Quotes | Very Low | Critical | Demo API routes have 0 Prisma DB imports; 100% synthetic in-memory fixtures. |
| **SMTP / WhatsApp Spam Relay** | Hostinger Mail Domain | Medium | Critical | Outbound sockets disabled in demo code; replaced with in-app simulated outbox. |
| **Session Memory DoS Exhaustion** | Server RAM & Uptime | Medium | High | IP rate limiter (5/10m) + hard limit of 50 concurrent sessions + 50MB LRU memory cap. |
| **FinTech Regulatory & Trade Claims** | Brand Legal Standing | Medium | High | PaperBrokerAdapter only; un-dismissible statutory risk disclaimer banner. |
| **Cross-Guest Session Tampering** | Guest Isolation | Medium | Medium | UUIDv4-indexed tenant state partitions; 0 cross-session query capabilities. |
| **Cookie Hijacking over Insecure Wifi**| Guest Session State | Low | Low | `HttpOnly; Secure; SameSite=Strict` cookie headers with IP+UA fingerprint hash. |

---

## 4. SECURITY SIGN-OFF & RECOMMENDATIONS

### Pre-Implementation Security Checklist:
- [x] Dedicated cookie name defined (`sapcod_demo_session`).
- [x] Dedicated secret key defined (`DEMO_JWT_SECRET`).
- [x] Absolute ban on Prisma imports in demo route handlers.
- [x] Absolute ban on real SMTP/SMS/Broker network calls in demo runtime.
- [x] Server-side expiry validation independent of browser clock.
- [x] Rate limiting and 50-session global concurrency ceiling.

**Conclusion:** The proposed Phase 3 sandbox architecture is safe to build upon once authorized. It eliminates the risk of production database corruption or client confidentiality breach.

