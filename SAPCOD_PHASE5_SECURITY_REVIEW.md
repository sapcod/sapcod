# SAPCOD INNOVATION LAB — PHASE 5
# COMPREHENSIVE INDEPENDENT SECURITY REVIEW

**Review Date:** November 1, 2026  
**Auditor:** Senior Application Security Engineer & Systems Auditor  
**Scope:** Authentication, Secret Management, Input Sanitization, Cryptographic Separation, SSRF, DoS, and External Integrations

---

## 1. EXECUTIVE SECURITY RATING

| Security Domain | Risk Level | Compliance Status | Key Finding |
|---|---|---|---|
| **Secret Management** | **HIGH** | **NON-COMPLIANT** | `.env.production` tracked in Git with real Hostinger credentials |
| **Cron Endpoint Auth** | **LOW** | **COMPLIANT** | Timing-safe check implemented; minor length-leak recommendation |
| **Input Sanitization & XSS** | **MEDIUM** | **COMPLIANT** | Regex HTML sanitization effective; Recommend AST parser for defense-in-depth |
| **SSRF Risk (Webhooks)** | **LOW** | **COMPLIANT** | Webhook URL sourced strictly from server env, not user input |
| **Sensitive Data Leakage** | **LOW** | **COMPLIANT** | Outbound n8n payloads stripped of password/tokens |
| **Network Security (TLS)** | **MEDIUM** | **NEEDS HARDENING** | `rejectUnauthorized: false` set on Hostinger SMTP transport |
| **Interactive Demo Isolation** | **VERY LOW** | **COMPLIANT** | Full cryptographic air-gap and zero database interaction verified |

---

## 2. DETAILED SECURITY FINDINGS

### 2.1 [SEC-01] Tracking of `.env.production` with Cleartext SMTP Credentials
- **Severity:** **HIGH**
- **File:** `.env.production` (Committed in `3b886e2`)
- **Vulnerability:** Git history tracks `.env.production` containing real `SMTP_USER` and cleartext `SMTP_PASS` values for Hostinger mail server.
- **Impact:** Any collaborator or automated tool with read access to the git repository can read the SMTP password and send unauthorized emails from the official `@sapcod.com` domain.
- **Remediation:**
  1. Immediately rotate the password for `info@sapcod.com` in Hostinger control panel.
  2. Remove `.env.production` from Git tracking:
     ```bash
     git rm --cached .env.production
     ```
  3. Add `.env.production` and `.env*.production` to `.gitignore`.
  4. Ensure server secrets are provisioned directly on the production host or via secure deployment secret managers.

---

### 2.2 [SEC-02] TLS Certificate Verification Disabled on SMTP Transport
- **Severity:** **MEDIUM**
- **File:** `src/lib/email.ts` (lines 41–43)
- **Vulnerability:**
  ```typescript
  tls: {
    rejectUnauthorized: false,
  }
  ```
- **Impact:** Setting `rejectUnauthorized: false` disables TLS certificate verification on the SMTP connection. On VPS or public cloud networks, an attacker positioning themselves between the VPS and Hostinger SMTP could intercept or tamper with outgoing transactional emails.
- **Remediation:**
  Hostinger (`smtp.hostinger.com:465`) uses a publicly trusted certificate signed by a recognized Certificate Authority. Remove `tls: { rejectUnauthorized: false }` or set `rejectUnauthorized: true`.

---

### 2.3 [SEC-03] Timing-Safe Comparison Leaks String Length
- **Severity:** **LOW**
- **File:** `src/app/api/cron/reminders/route.ts` (lines 22–26)
- **Code:**
  ```typescript
  const a = Buffer.from(provided);
  const b = Buffer.from(configuredSecret);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
  ```
- **Vulnerability:** While `crypto.timingSafeEqual` prevents character-by-character timing attacks, checking `if (a.length !== b.length)` returns early when lengths differ. This allows an attacker to deduce the exact character length of `CRON_SECRET` through high-precision timing measurements.
- **Remediation:** Hash both values with SHA-256 before comparing, ensuring constant 32-byte buffers:
  ```typescript
  const hashA = crypto.createHash('sha256').update(provided).digest();
  const hashB = crypto.createHash('sha256').update(configuredSecret).digest();
  return crypto.timingSafeEqual(hashA, hashB);
  ```

---

### 2.4 [SEC-04] Regex-Based HTML Sanitizer in Proposal Engine
- **Severity:** **MEDIUM**
- **File:** `src/lib/gemini-lead-engine.ts` (lines 213–222)
- **Code:**
  ```typescript
  function sanitizeHtmlProposal(html: string): string {
    if (!html) return '';
    return html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
      .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
      .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '')
      .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
      .replace(/javascript:/gi, '');
  }
  ```
- **Assessment:** Strips standard script, iframe, and event handler tags. Since this content is formatted as an email draft sent to administrative review or dispatched via email, risks are mitigated by email client sandboxes. However, if rendered inside a portal React component using `dangerouslySetInnerHTML`, complex nested tags (e.g. `<svg><animate>`, `data:` URIs) could bypass regex filtering.
- **Remediation:** For production portal displays, install and invoke a dedicated AST sanitizer such as `sanitize-html` or `dompurify`.

---

### 2.5 [SEC-05] SSRF Evaluation on Webhook & AI Integrations
- **Severity:** **INFORMATIONAL (PASSED)**
- **Audit:**
  - `N8N_WEBHOOK_URL` is parsed via `new URL(webhookUrl)`. The URL is loaded exclusively from server environment variables and cannot be supplied or manipulated by web visitors.
  - Gemini API endpoints are strictly targeted to `https://generativelanguage.googleapis.com`.
  - Telegram alert endpoint is strictly targeted to `https://api.telegram.org`.
- **Verdict:** Zero visitor-controlled SSRF vulnerability exists.

---

### 2.6 [SEC-06] Sensitive Data Filtering in External Webhooks
- **Severity:** **INFORMATIONAL (PASSED)**
- **File:** `src/lib/gemini-lead-engine.ts` (lines 335–342)
- **Audit:**
  ```typescript
  const sanitizedPayload = { ...payload };
  const sensitiveKeys = ['password', 'passwordHash', 'tempPassword', 'token', 'secret', 'jwt'];
  for (const key of Object.keys(sanitizedPayload)) {
    if (sensitiveKeys.some((s) => key.toLowerCase().includes(s))) {
      delete sanitizedPayload[key];
    }
  }
  ```
- **Verdict:** Form submissions forwarded to n8n are sanitized, preventing internal hashes or credentials from leaking into external webhook destinations.

---

### 2.7 [SEC-07] Demo Sandbox Cryptographic Isolation
- **Severity:** **INFORMATIONAL (PASSED)**
- **Audit:**
  - All 18 demo applications operate entirely in memory (`src/lib/demo-runtime/memory-store.ts`).
  - Production `JWT_SECRET` and `DEMO_JWT_SECRET` are strictly segregated. Cross-token authentication fails closed with HTTP 401.
  - Zero database queries are executed by demo routes.
- **Verdict:** Institutional data leakage between production portal and guest demo sessions is physically impossible.

