# SAPCOD INNOVATION LAB — PHASE 5
# PRODUCTION RELEASE READINESS CHECKLIST

**Document Version:** 1.0.0  
**Audit Date:** November 1, 2026  
**Auditor:** DevOps Lead & Release Manager  
**Branch:** `feature/phase4-automation-remediation`  
**Deployment Verdict:** **READY AFTER ADMIN CONFIGURATION**

---

## 1. PRE-MERGE MANDATORY REMEDIATION (ENGINEERING TEAM)

Before executing `git merge` into `main`, the engineering team must execute the following four steps:

- [ ] **Step 1: Commit Working Tree Changes**
  ```bash
  git add .env.example src/ prisma/schema.prisma scripts/ SAPCOD_*.md
  git commit -m "feat(automation): complete Phase 4 remediation, appointment reminders and integration hardening"
  ```

- [ ] **Step 2: Apply Upsert Remediation in Appointment Reminders (LOGIC-01)**
  Update `prisma.appointmentReminderLog.create` to `prisma.appointmentReminderLog.upsert` in `src/lib/appointment-reminders.ts` so failed retries update existing records without throwing `P2002`.

- [ ] **Step 3: Untrack `.env.production` and Add to `.gitignore` (SEC-01)**
  ```bash
  git rm --cached .env.production
  echo ".env.production" >> .gitignore
  git commit -m "security: untrack .env.production and ignore production secrets"
  ```

- [ ] **Step 4: Generate Baseline Prisma Migration (DB-01)**
  ```bash
  npx prisma migrate dev --name add_appointment_reminder_logs
  git add prisma/migrations/
  git commit -m "db: generate formal migration for appointment reminder logs"
  ```

---

## 2. PRODUCTION ENVIRONMENT CONFIGURATION (ADMINISTRATOR)

Before launching the application on the production VPS:

- [ ] **1. Rotate Hostinger Mailbox Password:**
  Update the password for `info@sapcod.com` in Hostinger control panel.

- [ ] **2. Provision Production `.env.production`:**
  Create `/var/www/sapcod/.env.production` with strict permissions (`chmod 600`):
  ```ini
  PORT=3000
  NODE_ENV=production
  NEXT_PUBLIC_APP_URL=https://sapcod.com
  NEXT_PUBLIC_SITE_URL=https://sapcod.com
  NEXT_PUBLIC_COMPANY_NAME=SapCod
  NEXT_PUBLIC_OFFICIAL_EMAIL=info@sapcod.com
  DATABASE_URL="file:./prisma/prod.db"

  # Generate 64-char hex strings via: openssl rand -hex 32
  JWT_SECRET="<generate-64-character-hex-secret>"
  DEMO_JWT_SECRET="<generate-separate-64-character-hex-secret>"
  CRON_SECRET="<generate-minimum-32-character-cron-secret>"

  # Hostinger SMTP
  SMTP_HOST="smtp.hostinger.com"
  SMTP_PORT=465
  SMTP_SECURE=true
  SMTP_USER="info@sapcod.com"
  SMTP_PASS="<your-new-hostinger-password>"
  SMTP_FROM="SapCod Innovation Lab <info@sapcod.com>"
  ADMIN_ALERT_EMAIL="info@sapcod.com"

  # Optional Modular Integrations
  REMINDER_POLL_INTERVAL_MS=600000
  GEMINI_API_KEY=""
  GEMINI_MODEL="gemini-2.0-flash"
  TELEGRAM_BOT_TOKEN=""
  TELEGRAM_CHAT_ID=""
  N8N_WEBHOOK_URL=""
  N8N_WEBHOOK_SECRET=""
  ```

- [ ] **3. Apply Database Migrations:**
  ```bash
  npx prisma migrate deploy
  ```

- [ ] **4. Build Next.js Production Standalone Bundle:**
  ```bash
  npm run build
  cp -r public .next/standalone/
  cp -r .next/static .next/standalone/.next/
  cp prisma/prod.db .next/standalone/prisma/ 2>/dev/null || true
  ```

- [ ] **5. Configure PM2 for Web & Scheduler Services:**
  In `/var/www/sapcod/ecosystem.config.js`:
  ```javascript
  module.exports = {
    apps: [
      {
        name: 'sapcod-web',
        script: '.next/standalone/server.js',
        instances: 1, // Must be 1 for in-memory demo sandbox isolation
        autorestart: true,
        max_memory_restart: '1G',
        env: {
          NODE_ENV: 'production',
          PORT: 3000,
        },
      },
      {
        name: 'sapcod-reminders',
        script: 'node_modules/.bin/tsx',
        args: 'scripts/appointment-reminder-scheduler.ts',
        instances: 1,
        autorestart: true,
        max_memory_restart: '256M',
        env: {
          NODE_ENV: 'production',
        },
      },
    ],
  };
  ```
  Start via:
  ```bash
  pm2 start ecosystem.config.js
  pm2 save
  ```

- [ ] **6. Set Up SQLite Hot Backup Schedule:**
  ```bash
  0 2 * * * sqlite3 /var/www/sapcod/prisma/prod.db ".backup '/var/backups/sapcod/sapcod_$(date +\%F).db'" && find /var/backups/sapcod/ -name "*.db" -mtime +14 -delete
  ```

---

## 3. ROLLBACK PLAN

In the event of an unexpected runtime failure during production deployment:

1. **Revert PM2 Application:**
   ```bash
   pm2 stop sapcod-reminders
   pm2 restart sapcod-web
   ```
2. **Revert Database:**
   Restore previous SQLite database backup:
   ```bash
   cp /var/backups/sapcod/latest.db /var/www/sapcod/prisma/prod.db
   ```
3. **Revert Git Release:**
   ```bash
   git checkout <previous-release-tag>
   npm run build
   pm2 restart sapcod-web
   ```

