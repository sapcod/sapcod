# API Integration Setup Guide

All external integrations are abstracted under `src/lib/integrations/` and report live status (`LIVE`, `SANDBOX`, or `NOT_CONFIGURED`) in `/admin/integrations`.

## Current Default Configuration Status
| Integration | Default Dev Mode | Required Environment Variables for Live Mode |
|---|---|---|
| PAN Card OCR | `LIVE` (`local` Tesseract.js + PyMuPDF) | Optional HTTP OCR: `PAN_OCR_PROVIDER=http`, `PAN_OCR_API_URL`, `PAN_OCR_API_KEY` |
| PAN Verification | `SANDBOX` (TEST MODE) | `PAN_VERIFICATION_PROVIDER=digio\|cashfree\|cvl_kra\|surepass\|setu\|karza` (+ `DIGIO_*` when `digio`) |
| KRA KYC Check | `SANDBOX` (TEST MODE) | `CVL_KRA_PROVIDER=cvlkra\|digio` (`CVL_KRA_*` for direct CVL, or `DIGIO_*` for Digio KRA) |
| New KYC / DigiLocker | `SANDBOX` (TEST MODE) | `NEW_KYC_PROVIDER=digio\|setu`, `DIGIO_KYC_TEMPLATE_NAME`, `DIGIO_KYC_CLIENT_ID` (or `DIGIO_CLIENT_ID`), `DIGIO_KYC_CLIENT_SECRET` (or `DIGIO_CLIENT_SECRET`) |
| Digio eSign (DigiSign) | `SANDBOX` (TEST MODE) | `DIGIO_PROVIDER=digio`, `DIGIO_ENVIRONMENT=sandbox\|production`, `DIGIO_BASE_URL`, `DIGIO_CLIENT_ID`, `DIGIO_CLIENT_SECRET`, `DIGIO_WEBHOOK_SECRET` |
| Email (SMTP) | `SANDBOX` (Outbox Logger) | `EMAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` |
| SMS | `NOT_CONFIGURED` | `SMS_PROVIDER=twilio\|msg91`, `SMS_API_URL`, `SMS_API_KEY`, `SMS_SENDER_ID` |
| WhatsApp | `NOT_CONFIGURED` | `WHATSAPP_PROVIDER=meta\|interakt`, `WHATSAPP_API_URL`, `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` |
| Google Ads & Tag / GA4 MP | `SANDBOX` | `GOOGLE_ADS_PROVIDER=google_ads`, `GOOGLE_TAG_ID`, `GOOGLE_ADS_CONVERSION_LABEL`, `GA4_MEASUREMENT_ID`, `GA4_API_SECRET` |
| Meta Ads & Pixel / CAPI v21 | `SANDBOX` | `META_ADS_PROVIDER=meta_ads`, `META_PIXEL_ID`, `META_ADS_ACCESS_TOKEN`, `META_TEST_EVENT_CODE` |

## Digio (DigiKYC + DigiSign) Flow & Endpoints
- **Service Module**: [`src/lib/integrations/digio-service.ts`](../src/lib/integrations/digio-service.ts) (multi-client ready via `createDigioService(override)`).
- **Environment Toggle**:
  - Sandbox: `DIGIO_ENVIRONMENT="sandbox"`, `DIGIO_BASE_URL="https://ext.digio.in:444"`
  - Production: `DIGIO_ENVIRONMENT="production"`, `DIGIO_BASE_URL="https://api.digio.in"`
- **3-Step SEBI RA Onboarding Flow**:
  1. **PAN Validation**: `POST /v3/client/kyc/fetch_id_data/PAN` (`id_no`, `name`, `dob` in `DD/MM/YYYY` — parses `name_as_per_pan_match` & `date_of_birth_match`).
  2. **KRA / DigiLocker KYC (DigiKYC)**:
     - KRA Check: `POST /v3/client/kyc/kra/v2/get_pan_status` (`pan_no`, `dob` in `DD/MM/YYYY`, `fetch_type: "E"`)
     - Initiate Request: `POST /client/kyc/v2/request/with_template` (`generate_access_token: true`, `request_details: {}`, separate optional `DIGIO_KYC_CLIENT_ID` / `DIGIO_KYC_CLIENT_SECRET` Basic Auth)
     - Request Details: `POST /client/kyc/v2/{KID}/response`
     - Download Media: `GET /client/kyc/v2/media/{file_id}?doc_type=AADHAAR&xml=true`
     - Approval / Reattempt / Token: `POST /client/kyc/v2/request/{KID}/manage_approval`, `POST /client/kyc/v2/request/{request_id}/reattempt`, `POST /user/auth/generate_token`
  3. **Aadhaar eSign (DigiSign — MITC & 12-Page Agreement)**:
     - Initiate Signing: `POST /v2/client/document/uploadpdf` (`sign_type: "aadhaar"`, `include_authentication_url: "true"`, `expire_in_days: 10`, `notify_signers`, `send_sign_link`, optional `sign_coordinates`)
     - Document Detail / Signatory Metadata: `GET /v2/client/document/{document_id}` (auto-called after live webhook + manual **Sync Digio Status** button in Admin)
     - Download Signed PDF: `GET /v2/client/document/download?document_id={document_id}`
     - Cancel Signing Request: `POST /v2/client/document/{document_id}/cancel` (triggered by **Cancel eSign** in Admin)
- **Live Connectivity Handshake**: Admin -> Integrations includes a **Test Digio API Handshake** button (`test_digio`) to verify `https://ext.digio.in:444` (Sandbox) or `https://api.digio.in` (Production) Basic Auth for both DigiSign and DigiKYC.
- **Unified Webhook Endpoint**: `POST /api/webhooks/digio` captures both DigiKYC (`kyc_request_id` / `id`) and DigiSign (`document_id`) HMAC-SHA256 verified events idempotently (`WebhookEvent`).
- **SEBI Audit Persistence (5-Year Retention)**: Captures `digioRequestId`, `digioDocumentId`, `panVerificationStatus`, `kraStatus`, `clientIp`, `consentTimestamp`, signed PDF `signedStorageKey` + SHA-256, `auditTrailUrl`, and `retentionUntil` (+5 years) with PII masked in stdout/audit logs via [`src/lib/pii-mask.ts`](../src/lib/pii-mask.ts).

## Sandbox Behavior Rules
- When `PAN_VERIFICATION_PROVIDER=sandbox`: PAN ending in `M` simulates DOB mismatch; ending in `I` simulates invalid PAN; any other valid PAN returns `TEST_VERIFIED`.
- When `CVL_KRA_PROVIDER=sandbox`: PAN ending in `N`, `K`, or `R` triggers the **New KYC Required** branch; ending in `U` simulates KRA API unavailable; others return `KYC VALIDATED`.
- When `DIGIO_PROVIDER=sandbox`: Signing requests open `/esign-sandbox/[docId]` (`TEST MODE`), which dispatches an HMAC-SHA256 signed webhook to `/api/webhooks/digio` and stamps a `[TEST MODE - SANDBOX eSIGN]` audit block.
- **Production Guardrail**: `activation_rules.allowSandboxForActivation` defaults to `false`, preventing any client verified/signed in `SANDBOX` mode from becoming `ACTIVE`.

## Google & Meta Pixel + Conversions API (CAPI) Setup
- **Browser Tracker**: [`src/components/AdPixelManager.tsx`](../src/components/AdPixelManager.tsx) mounted in [`src/app/layout.tsx`](../src/app/layout.tsx), loading `gtag.js` and `fbevents.js` dynamically from [`GET /api/public/pixel-config`](../src/app/api/public/pixel-config/route.ts) (public IDs only, zero secrets exposed) and excluding `/admin/*` & `/staff/*` routes.
- **Server-Side CAPI & GA4 MP**: [`src/lib/integrations/ad-pixels.ts`](../src/lib/integrations/ad-pixels.ts) hashes PII (`SHA-256`) and dispatches deduplicated events via shared `eventId` (`Lead`, `InitiateCheckout`, `Purchase`) across `/api/contact`, `/api/registrations`, `/api/webhooks/ads`, `/api/checkout/cashfree/create-order`, and `finalizeCashfreeOrderPayment`.
- **Admin Command & Test Tab**: Managed in `/admin/ads` -> **Pixels & CAPI** tab and `/admin/integrations`.
