# Changelog & Integration Log

## 2026-12-01 (Update 3) — Live Digio Sandbox Readiness (DigiSign + DigiKYC Postman Alignment)
- Added separate optional DigiKYC Basic Auth credentials (`DIGIO_KYC_CLIENT_ID`, `DIGIO_KYC_CLIENT_SECRET`, falling back to `DIGIO_CLIENT_ID` / `DIGIO_CLIENT_SECRET`) across [`src/lib/integrations/digio-service.ts`](src/lib/integrations/digio-service.ts), [`src/lib/integrations/runtime-config.ts`](src/lib/integrations/runtime-config.ts), `.env.example`, and `/admin/integrations`.
- Aligned `createDocumentSigningRequest` (`POST /v2/client/document/uploadpdf`) with Digio's specification: `sign_type: "aadhaar"`, `include_authentication_url: "true"`, `expire_in_days: 10`, `notify_signers`, `send_sign_link`, and optional `sign_coordinates`.
- Added full DigiSign & DigiKYC lifecycle endpoints on `DigioService`: `getDocumentDetails` (`GET /v2/client/document/{id}`), `cancelDocumentSigning` (`GET /v2/client/document/{id}/cancel`), `getDigiKycDetails` (`POST /client/kyc/v2/{KID}/response`), `downloadDigiKycMedia` (`GET /client/kyc/v2/media/{file_id}`), `manageDigiKycApproval`, `reattemptDigiKyc`, `regenerateDigioToken`, and zero-side-effect `testConnectivity()`.
- Wired webhook post-processing (`POST /api/webhooks/digio`), Admin Agreement **Sync Digio Status** & **Cancel eSign** actions (`/api/admin/agreements/[clientId]/actions` & `/admin/clients/[id]`), and the **Test Digio API Handshake** tester in `/admin/integrations`.

## 2026-12-01 (Update 2) — Google & Meta Pixel + Server-Side Conversions API (CAPI)
- Added `gtagId`, `conversionLabel`, `ga4MeasurementId`, `ga4ApiSecret` (encrypted), and `testEventCode` across `runtime-config.ts`, `/admin/integrations`, `/admin/ads`, and `.env.example`.
- Created [`src/lib/integrations/ad-pixels.ts`](src/lib/integrations/ad-pixels.ts) for SHA-256 PII hashing, Meta CAPI v21.0 + Google GA4 Measurement Protocol dispatch, and sanitized telemetry logging (`pixel_event_logs_v1`).
- Created safe public pixel endpoint [`src/app/api/public/pixel-config/route.ts`](src/app/api/public/pixel-config/route.ts) and global tracker [`src/components/AdPixelManager.tsx`](src/components/AdPixelManager.tsx) (auto-skipping `/admin/*` & `/staff/*`).
- Wired deduplicated `eventId` funnel events (`Lead`, `InitiateCheckout`, `Purchase`) across `/free-trial`, `/register`, Cashfree Checkout PG, and Google/Meta Ads webhooks.
- Added **Pixels & CAPI** configuration + **Send Test Pixel Event** + live **Server CAPI Event Log** tab inside `/admin/ads`.

## 2026-12-01 — Digio (DigiKYC + DigiSign) SEBI RA Onboarding Upgrade & Bug Fixes

### 1. Modular Digio Service (`src/lib/integrations/digio-service.ts`)
- Added multi-client ready `DigioService` (`createDigioService(override)`) loading `DIGIO_CLIENT_ID`, `DIGIO_CLIENT_SECRET`, `DIGIO_BASE_URL`, `DIGIO_ENVIRONMENT` (`sandbox` -> `https://ext.digio.in:444`, `production` -> `https://api.digio.in`), `DIGIO_WEBHOOK_SECRET`, and `DIGIO_KYC_TEMPLATE_NAME`.
- Added Digio endpoints to the full SEBI RA onboarding pipeline while **preserving all existing providers** (`cashfree`, `cvlkra`, `surepass`, `setu`, `karza`, `local` OCR, `sandbox`):
  - **PAN Validation**: `POST /v3/client/kyc/pan/verify` (PAN existence + Name/DOB match).
  - **KRA / DigiLocker KYC**: `POST /v3/client/kyc/kra/status` & `POST /client/kyc/v2/request/with_template`.
  - **Aadhaar eSign (MITC & 12-Page Agreement)**: `POST /v2/client/document/uploadpdf`, signed PDF download (`/v2/client/document/download`), and audit trail URL resolution (`/v2/client/document/audit_trail`).
- Added `"digio"` as a selectable provider in `/admin/integrations` for PAN Verification, KRA Check, New KYC/DigiLocker, and Digio eSign with Sandbox/Production toggle.

### 2. Async Webhooks, PII Masking & 5-Year SEBI Audit Persistence
- Created `src/lib/pii-mask.ts` (`maskSensitivePayload`, `extractClientIp`, `computeFiveYearRetentionDate`, `logDigioAudit`) to mask secrets, auth headers, base64 PDFs, PANs, emails, and mobile numbers in stdout logs and audit metadata.
- Extended `KycRecord` and `AgreementSigningRequest` in `prisma/schema.prisma` with `digioRequestId`, `digioDocumentId`, `clientIp`, `consentTimestamp`, `auditTrailUrl`, and 5-year `retentionUntil`.
- Upgraded `POST /api/webhooks/digio` to process **both** async Digio DigiKYC (`kyc_request_id` / `id`) and Digio DigiSign (`document_id`) HMAC-SHA256 webhooks idempotently, auto-generating the 12-page MITC Agreement upon KYC completion and archiving the signed PDF + audit trail URL on eSign completion.

### 3. Registration & Portal Stability Fixes
- Replaced single-field `prisma.user.upsert({ where: { email } })` with collision-safe `resolveOrCreatePortalUser` across `/api/registrations`, `/api/checkout/cashfree/create-order`, `/api/admin/clients`, and `/api/admin/clients/import` to prevent `P2002` unique constraint errors on `mobile`.
- Updated `generateLeadCode()` in `src/lib/crm-and-compliance.ts` to compute sequential max codes without colliding with imported/seeded leads.
- Standardized executive CRM KPI strips and interactive charts across `/admin/clients`, `/admin/plans`, and `/admin/tips`, plus hardened server-side RBAC/Zod/CSRF guards.
