# SNS Trades – Client Onboarding, KYC & Digital Agreement Automation

Production-ready Next.js (App Router, TypeScript, Tailwind CSS), Prisma (SQLite/PostgreSQL), and PyMuPDF system for **SNS Trades** (**Sumit Pal Proprietor of SNS FIN Solutions**, SEBI Research Analyst Registration No. `INH300008757`).

## Key Features
- **Public Registration (`/register`)**: Collects Name, Mobile, Email, Package, Duration, and optional Address (never PAN/DOB/Aadhaar), generates dynamic `SNS-YYYY-NNNNNN` IDs, prevents duplicates, and alerts Admin.
- **Role-Based Admin Panel (`/admin`)**: Real-time 11-metric Dashboard, Client Management (search, multi-filter, pagination, Draft save, Package/Payment schedule), Secure Expiring Onboarding Links, Agreement Management, and Integration & Audit Logs.
- **Client Onboarding Portal (`/client-onboarding/[token]`)**: 6-step guided portal (`Verify Contact` → `Confirm Package` (Read-only) → `PAN Upload & OCR` → `CVL KRA / New KYC` → `12-Page Agreement & Consent` → `Completed`).
- **12-Page Master Agreement PDF Engine (`scripts/pdf_engine.py`)**: Preserves all 12 pages and legal clauses of `NEW AGREMENT.pdf`, removes all `BY EXLY` / `EXLY` / `TODAY'S DATE` placeholders and Page 2 duplicate overlays, supports RA signature authorization, and runs 6 automated acceptance checks on every generated PDF.
- **Digio (DigiKYC + DigiSign) & Multi-Provider KYC**: Modular multi-client service ([`digio-service.ts`](src/lib/integrations/digio-service.ts)) supporting PAN Verify -> KRA/DigiLocker KYC -> Aadhaar eSign alongside existing Cashfree PAN & CVL KRA REST v2 providers (configurable in `/admin/integrations` or via `DIGIO_CLIENT_ID`, `DIGIO_CLIENT_SECRET`, `DIGIO_BASE_URL`, `DIGIO_ENVIRONMENT`, `DIGIO_WEBHOOK_SECRET`).
- **Async Webhooks & 5-Year SEBI Compliance Audit**: Unified `POST /api/webhooks/digio` captures both DigiKYC and DigiSign HMAC-SHA256 verified callbacks idempotently, persists `digioRequestId`, `digioDocumentId`, PAN & KRA status, `clientIp`, `consentTimestamp`, signed PDF + SHA-256, `auditTrailUrl`, and 5-year `retentionUntil` while masking sensitive PII/secrets in logs.

## Quick Start
```bash
npm install
npx prisma generate
npx prisma migrate deploy
npx tsx prisma/seed.ts
npm run dev
```

## Documentation
- [Changelog & Integration Log](CHANGELOG.md)
- [Architecture & Database Design](docs/ARCHITECTURE.md)
- [Admin User Setup Guide](docs/ADMIN_SETUP.md)
- [API Integration Setup Guide](docs/API_INTEGRATIONS.md)
- [Deployment & Backup Guide](docs/DEPLOYMENT.md)
