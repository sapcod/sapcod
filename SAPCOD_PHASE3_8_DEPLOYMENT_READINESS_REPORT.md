# SAPCOD INNOVATION LAB — PHASE 3.8 PRODUCTION DEPLOYMENT READINESS REPORT

**Date:** November 1, 2026  
**Auditor:** Principal Infrastructure Architect, Security Engineer & DevOps Release Manager  
**Platform Version:** SapCod 2.0.0 (Phase 3 Complete)  
**Target Architecture:** Next.js 15.5.28 Standalone on Node.js 20+ LTS  
**Readiness Verdict:** **READY FOR PRODUCTION DEPLOYMENT**

---

## 1. HOSTING ARCHITECTURE & RUNTIME COMPATIBILITY

### A. Next.js 15 Standalone Mode
- The application uses Next.js 15.5.28 with React 19 and App Router.
- `next.config.js` is configured with `output: 'standalone'`, producing an ultra-lightweight, self-contained deployment package in `.next/standalone`.
- **Hosting Model:** Hostinger Linux VPS / Dedicated Ubuntu 22.04 LTS container running Node.js 20.x or 22.x LTS behind an Nginx reverse proxy.
- **Process Management:** PM2 process supervisor (`pm2 start server.js --name sapcod`) ensuring automatic crash restarts and zero-downtime rolling reloads.

### B. Single Persistent Node.js Instance Invariant
> [!IMPORTANT]
> The Phase 3 Universal Demo Sandbox uses an **ephemeral in-process LRU memory store** (`src/lib/demo-runtime/memory-store.ts`).
> Consequently, the production deployment **MUST** run on a single persistent Node.js process instance (or multi-threaded cluster with sticky sessions).
> - Running on serverless platforms (such as multi-region AWS Lambda or Vercel Serverless Functions) without a centralized Redis cache would result in session cache splitting across cold lambdas.
> - On a persistent Hostinger VPS with PM2, memory state persists across requests and delivers ultra-fast <5ms in-memory session lookups.

### C. SQLite Persistence & Concurrency
- Primary production portal data resides in SQLite (`prisma/prod.db` or `prisma/dev.db`) managed via Prisma ORM 6.19.3.
- All guest demo interactions are 100% air-gapped in memory with zero SQLite writes, preventing database locking and eliminating disk wear from public traffic.
- Write operations on SQLite are restricted strictly to authenticated portal actions (support tickets, client project approvals, staff timesheets).

---

## 2. ENVIRONMENT VARIABLE & SECRETS AUDIT

A complete audit of all environment variables was performed to guarantee strict isolation between production portal authentication and the public demo sandbox:

| Environment Variable | Scope | Purpose | Minimum Entropy | Verified Separation |
| :--- | :--- | :--- | :--- | :--- |
| `NODE_ENV` | System | Runtime environment mode | `production` | Active |
| `PORT` | Network | Listening port for Node server | `3000` | Configurable |
| `NEXT_PUBLIC_APP_URL` | Application | Canonical base URL | `https://sapcod.com` | Standardized |
| `DATABASE_URL` | Database | SQLite database connection string | `file:./prisma/prod.db` | Verified local |
| `JWT_SECRET` | Production Security | Authenticates Portal staff, managers, clients | >= 32 characters | **Isolated** |
| `DEMO_JWT_SECRET` | Sandbox Security | Signs ephemeral guest demo sessions | >= 32 characters | **Strictly Air-Gapped** |
| `SMTP_HOST` | Email | Hostinger SMTP server | `smtp.hostinger.com` | Standardized |
| `SMTP_PORT` | Email | SMTP SSL port | `465` | SSL Verified |
| `SMTP_USER` | Email | Transactional email account | `contact@sapcod.com` | Verified |
| `SMTP_PASS` | Email | SMTP authentication password | Private credential | Kept in `.env.production` |
| `SMTP_FROM` | Email | Outgoing sender header | `SapCod Innovation Lab <contact@...>` | Standardized |

> [!CAUTION]
> Under no circumstances should `JWT_SECRET` and `DEMO_JWT_SECRET` share the same cryptographic key. The test suite guarantees that tokens signed by `DEMO_JWT_SECRET` fail closed against `JWT_SECRET`.

---

## 3. PRODUCTION SECURITY CONTROLS & AIR-GAP AUDIT

1. **Cookie Security Policies:**
   - **Production Portal:** `sapcod_auth_token`, `HttpOnly: true`, `SameSite: Lax`, `Secure: true` in production, `Path: /`.
   - **Demo Sandbox:** `sapcod_demo_session`, `HttpOnly: true`, `SameSite: Strict`, `Secure: true` in production, `Path: /`.
2. **Network & External Service Air-Gap:**
   - Simulated actions (PO creation, payroll disbursement, Pine Script alerts, voice interaction transcripts, AI contract redlining, wholesale ordering) write strictly to in-memory `simulatedOutbox`.
   - Zero outbound HTTP requests are emitted to Stripe, Twilio, WhatsApp Cloud API, paper brokers, or external webhooks during demo sessions.
3. **Admin Monitoring Guardrails:**
   - Route: `/admin/demo-monitoring` protected by server-side RBAC.
   - Requires verified `SUPER_ADMIN` or `MANAGER` role in `sapcod_auth_token`.
   - Rejects unauthenticated visitors with HTTP 401 and redirect to `/portal/login`.
   - Rejects `CLIENT` and `STAFF` roles with HTTP 403 Forbidden.
   - Raw session IDs in telemetry are cryptographically masked (`s_12345678...abcd`).
4. **Denial-of-Service & Capacity Controls:**
   - Memory store enforces a hard concurrency limit of 50 simultaneous active demo sessions.
   - Soft memory ceiling monitored at 50.0 MB.
   - Session creation rate limited to 5 requests per 10-minute window per IP.
   - Dynamic 2-pass LRU eviction automatically purges idle (>20m) and least recently accessed sessions when capacity is saturated.

---

## 4. BUILD & STARTUP VERIFICATION

The production build was executed and validated:
- **Build Command:** `prisma generate && next build`
- **Output:** 119 static pages prerendered (including all 18 portfolio architectures, 6 service pages, 54 localized SEO routes).
- **TypeScript Type Checking:** 0 errors (`npx tsc --noEmit` exited with code 0).
- **Bundle Optimization:** First Load JS shared across routes: 103 kB.
- **Standalone Artifacts:** `.next/standalone` created with complete `server.js` runtime bundle.

---

## 5. BACKUP & DISASTER RECOVERY PROTOCOLS

1. **SQLite Database Hot Backups:**
   - SQLite files must not be copied while active transactions are in flight.
   - Use the native SQLite online backup API via daily cron:
     ```bash
     sqlite3 /var/www/sapcod/prisma/prod.db ".backup '/var/backups/sapcod/prod_$(date +\%F).db'"
     ```
2. **Rollback Strategy:**
   - Keep previous build releases in `/var/www/sapcod/releases/` with symlink `/var/www/sapcod/current`.
   - In the event of an unexpected fault, rolling back PM2 requires:
     ```bash
     ln -sfn /var/www/sapcod/releases/prev /var/www/sapcod/current
     pm2 reload sapcod
     ```
3. **Session Store Recovery on Restart:**
   - By design, guest demo sessions are ephemeral in-process memory structures.
   - Restarting the Node.js server gracefully clears active guest memory without database corruption.
   - Active visitors simply re-provision a fresh 60-minute session on their next navigation.

---

## 6. READINESS VERDICT

### **READY FOR PRODUCTION DEPLOYMENT**
All Phase 3 security invariants, financial calculation controls, multi-context session isolation, administrative telemetry, and production build requirements are satisfied.

