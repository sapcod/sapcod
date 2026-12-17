# Deployment, Security & Backup Guide

## 1. Environment & Secrets
1. Copy `.env.example` to `.env` and populate strong 64-character hex secrets for `SESSION_SECRET`, `ENCRYPTION_KEY`, and `FILE_SIGNING_SECRET`.
2. Set `APP_URL` to your HTTPS production domain (e.g. `https://onboarding.snstrades.in`).
3. Configure live credentials for PAN Verification, CVL KRA, New KYC/DigiLocker, Digio eSign, SMTP Email, and optional SMS/WhatsApp.
4. Keep `ALLOW_SANDBOX_MODE="false"` in production.

## 2. Database (SQLite -> PostgreSQL in Production)
- Local development uses SQLite (`prisma/dev.db`).
- For production multi-instance hosting, update `datasource db { provider = "postgresql" }` in `prisma/schema.prisma`, set `DATABASE_URL` to your managed PostgreSQL connection string, and run:
  ```bash
  npx prisma migrate deploy
  npx tsx prisma/seed.ts
  ```

## 3. Python PyMuPDF Dependency
Ensure Python 3.9+ with `PyMuPDF` (`fitz`) is available and `PDF_PYTHON_BIN` points to the interpreter:
```bash
python3 -m venv .venv
.venv/bin/pip install pymupdf pillow
```

## 4. Private Storage & Retention
- `./storage/` (`uploads/`, `generated/`, `signed/`, `templates/`, `signatures/`) MUST remain outside `public/` and never be served directly by Nginx/CDN.
- Files are accessed only via short-lived HMAC-signed URLs (`/api/files/download?token=...`).
- Back up `./storage/` alongside your database snapshots on an encrypted volume with SEBI-compliant retention (minimum 5 years for KYC and client agreements).

## 5. Build & Start
```bash
npm run build
npm run start
```
