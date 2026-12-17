# SNS Trades – System Architecture & Database Design

## 1. Repository Audit Summary (Phase 1)
Prior to implementation, the workspace contained two reference PDFs and a Python 3.9 virtual environment (`.venv` with `PyMuPDF 1.26.5` and `Pillow 11.3.0`), with no existing web application codebase:
- `reference/check flow.pdf`: 10-page product specification defining the Admin Panel → Onboarding Link → Mobile/Email Verification → Package/Payment Confirmation → PAN & DOB Verification → CVL KRA Check → New KYC (if needed) → Auto-filled Agreement PDF → Digio eSign → Email Notifications → Client Activation workflow.
- `reference/NEW AGREMENT.pdf`: 12-page SEBI Research Analyst Terms & Conditions Agreement for **Sumit Pal Proprietor of SNS FIN Solutions** (SEBI Reg. No. `INH300008757`), containing `BY EXLY` / `EXLY` / `TODAY'S DATE` placeholders on Pages 1, 2, 8, and 12, and a duplicated/overlaid subscription table on Page 2.

## 2. Technology Stack
- **Frontend & API**: Next.js 16 (App Router, TypeScript, Tailwind CSS v4)
- **Database & ORM**: Prisma 6 with SQLite (`file:./dev.db`) for zero-dependency local setup, structured with normalized tables ready for PostgreSQL in production.
- **PDF Engine**: Python PyMuPDF (`scripts/pdf_engine.py`) orchestrated by `src/lib/pdf/agreement-engine.ts` to perform true content-stream redaction (removing `BY EXLY`, yellow highlights, and Page 2 duplicate overlays), preserving all 12 original pages, legal clauses, Annexure B, MITC, and Client Consent.
- **OCR**: `tesseract.js` (`PAN_OCR_PROVIDER=local`) with HTTP provider fallback and manual confirmation/correction UI.
- **Security**: `bcryptjs` (cost 12), `jose` HMAC-JWT HTTP-only cookies, AES-256-GCM encryption at rest for PAN & DOB, SHA-256 HMAC blind indexing for PAN duplicate checks, private non-public `./storage/` with short-lived HMAC-signed download URLs, CSRF origin validation, rate limiting, and idempotent webhooks.

## 3. State Machine & Activation Gate
Clients move through explicit states (`NEW_REGISTRATION` → `PENDING_ADMIN_REVIEW` → `APPROVED_BY_ADMIN` → `ONBOARDING_LINK_SENT` → `CUSTOMER_VERIFIED` → `PACKAGE_CONFIRMED` → `PAN_PENDING` → `PAN_VERIFIED` → `KYC_EXISTING_FOUND` / `NEW_KYC_IN_PROGRESS` → `KYC_COMPLETED` → `AGREEMENT_GENERATED` → `AGREEMENT_SENT_FOR_SIGNING` → `AGREEMENT_SIGNED` → `ACTIVE`).
Activation is enforced server-side (`evaluateActivationReadiness`) and refuses `ACTIVE` status unless Admin approval, verified PAN, acceptable KYC, signed Agreement, and required Payment are confirmed (and rejects sandbox/test-mode verifications when `allowSandboxForActivation=false`).

## 4. Database Entities (23 Normalized Tables)
`users`, `admin_users`, `clients`, `client_registrations`, `packages`, `subscriptions`, `payments`, `onboarding_tokens`, `client_verifications`, `pan_documents`, `pan_verification_logs`, `kyc_records`, `kyc_provider_logs`, `agreement_templates`, `agreements`, `agreement_versions`, `agreement_signing_requests`, `agreement_signing_events`, `notifications`, `notification_logs`, `audit_logs`, `system_settings`, `webhook_events`.
