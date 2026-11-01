# SAPCOD INNOVATION LAB
## AI Customer Privacy, Compliance & Security Report

---

### Executive Summary

Data privacy, regulatory compliance (DPDP India & GDPR), and credential security are embedded directly into the SapCod AI Assistant architecture. Contact data is never captured covertly; clear affirmative consent is required before customer profile persistence, and users can decline without losing access to the assistant's capabilities.

---

### 1. Privacy-By-Design Principles

#### 1.1 Dual Consent Isolation
- **Service Communication Consent (`consentGiven`):** Authorizes SapCod engineers and consultants to follow up regarding project discovery, milestone roadmaps, and requested quotations.
- **Marketing Consent (`marketingConsent`):** Maintained as an independent opt-in attribute (`false` by default) ensuring customers are never enrolled into marketing blasts without explicit permission.

#### 1.2 Unconditional Browsing Rights
- If a visitor selects `[✗ No, just browse]` or states *"No, do not save my details"*, the system immediately transitions to `BROWSING` mode.
- The assistant answers all technical questions, pricing queries, and architecture concepts without ever blocking the interface or repeatedly asking for details.

#### 1.3 Right to Erasure (GDPR / DPDP Compliance)
- Full customer deletion is supported via `DELETE /api/admin/customers?id=...`.
- Cascade deletion permanently erases:
  1. The `CustomerLead` profile record.
  2. All associated `CustomerMemory` items.
  3. Disassociates all historical `AiVisitorSession` records (sets `customerLeadId = null`).

---

### 2. Sensitive Data Blacklist Filtering

The system includes a pre-persistence regex sanitizer (`isSensitiveMemory`) in both the AI memory engine and the onboarding engine. Any input matching sensitive patterns is immediately discarded and never persisted to the database:

| Category | Filter Pattern | Action Taken |
| :--- | :--- | :--- |
| **Passwords & Secrets** | `/password/i`, `/secret/i` | Blocked & logged with zero database persistence |
| **API Keys & Tokens** | `/api[_-]?key/i`, `/token/i`, `/bearer/i` | Blocked & discarded |
| **Payment Cards** | `/\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/` | Blocked & discarded |
| **Social Security & IDs**| `/\b\d{3}-\d{2}-\d{4}\b/` | Blocked & discarded |
| **CVV & Auth** | `/cvv/i`, `/auth/i` | Blocked & discarded |

---

### 3. Network Response Sanitization & Secret Isolation

- Automated security checks (`Scenario 24` in `scripts/test-ai-customer-onboarding.ts`) scan all chat and admin API responses for accidental leakage of:
  - `GEMINI_API_KEY` (Google AI key pattern `AIza...`)
  - `JWT_SECRET`
  - `SMTP_PASSWORD` / Hostinger mail credentials
  - `DATABASE_URL`
- Result: **ZERO SECRET LEAKAGE** across all endpoints.

---

### 4. Admin Role-Based Access Control (RBAC)

The `/api/admin/customers` endpoint and `/admin/customers` dashboard enforce administrative authorization:
- **Allowed Roles:** `SUPER_ADMIN`, `MANAGER`
- **Blocked Roles:** `CLIENT`, `STAFF`, unauthenticated `GUEST` (HTTP 401 / HTTP 403)
- Verification supports standard session cookies (`sapcod_auth_token`) and HTTP `Authorization: Bearer <token>` headers.

