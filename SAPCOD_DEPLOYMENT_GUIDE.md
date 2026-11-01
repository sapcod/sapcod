# SAPCOD INNOVATION LAB — PRODUCTION DEPLOYMENT MANUAL

**Target Platform:** Linux VPS (Hostinger / Ubuntu 22.04 LTS / Debian 12)  
**Stack:** Next.js 15 Standalone + Node.js 20+ LTS + Prisma SQLite + PM2 + Nginx + Let's Encrypt SSL  
**Release Branch:** `main` (or verified release tag `v2.0.0`)

---

## 1. SERVER PREREQUISITES

Ensure your Linux VPS has the following packages installed:
```bash
# Update package repositories
sudo apt update && sudo apt upgrade -y

# Install Node.js 20.x LTS via NodeSource
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs nginx sqlite3 certbot python3-certbot-nginx git

# Install PM2 process manager globally
sudo npm install -g pm2
```

---

## 2. REPOSITORY & DIRECTORY SETUP

```bash
# Create application root directory
sudo mkdir -p /var/www/sapcod
sudo chown -R $USER:$USER /var/www/sapcod

# Clone repository
git clone https://github.com/snldigitalinfotech-oss/sapcod.git /var/www/sapcod
cd /var/www/sapcod

# Checkout production release branch
git checkout main
```

---

## 3. PRODUCTION CONFIGURATION

Create `/var/www/sapcod/.env.production` with strict file permissions:
```bash
cp .env.example .env.production
chmod 600 .env.production
nano .env.production
```

Configure the production parameters:
```ini
PORT=3000
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://sapcod.com
NEXT_PUBLIC_SITE_URL=https://sapcod.com
NEXT_PUBLIC_COMPANY_NAME=SapCod
NEXT_PUBLIC_OFFICIAL_EMAIL=info@sapcod.com

# SQLite Persistence
DATABASE_URL="file:./prisma/prod.db"

# High-Entropy Secrets (Generate via: openssl rand -hex 32)
JWT_SECRET="<generate-64-character-hex-secret>"
DEMO_JWT_SECRET="<generate-separate-64-character-hex-secret>"
CRON_SECRET="<generate-minimum-32-character-random-cron-secret>"

# Hostinger SMTP (Strict TLS v1.2)
SMTP_HOST="smtp.hostinger.com"
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER="info@sapcod.com"
SMTP_PASS="<your-rotated-hostinger-mailbox-password>"
SMTP_FROM="SapCod Innovation Lab <info@sapcod.com>"
ADMIN_ALERT_EMAIL="info@sapcod.com"

# Background Scheduler & Optional Integrations
REMINDER_POLL_INTERVAL_MS=600000
GEMINI_API_KEY=""
GEMINI_MODEL="gemini-2.0-flash"
TELEGRAM_BOT_TOKEN=""
TELEGRAM_CHAT_ID=""
N8N_WEBHOOK_URL=""
N8N_WEBHOOK_SECRET=""
```

> [!IMPORTANT]
> **Hostinger SMTP Credential Rotation:**
> If you are deploying after historical secret remediation, you MUST rotate the mailbox password for `info@sapcod.com` in your Hostinger hPanel before starting the server.

---

## 4. BUILD & DATABASE MIGRATION

```bash
cd /var/www/sapcod

# Install production dependencies
npm ci

# Generate Prisma Client
npx prisma generate

# Apply versioned database migrations:
# A) On an existing production database (Phase 3 baseline):
#    1. Baseline existing tables: npx prisma migrate resolve --applied "20261101000000_baseline"
#    2. Apply new tables: npx prisma migrate deploy
# B) On a fresh production deployment:
#    npx prisma migrate deploy

# Seed initial portal staff and manager accounts (Only on fresh initial setup)
node scripts/seed.mjs

# Build optimized standalone Next.js bundle
npm run build

# Copy public directory and static assets into standalone bundle
cp -r public .next/standalone/
cp -r .next/static .next/standalone/.next/
cp prisma/prod.db .next/standalone/prisma/ 2>/dev/null || true
```

---

## 5. PROCESS SUPERVISION WITH PM2

The platform requires process supervision for both the web server and the appointment reminder scheduler.

Create `/var/www/sapcod/ecosystem.config.js`:
```javascript
module.exports = {
  apps: [
    {
      name: 'sapcod-web',
      script: '.next/standalone/server.js',
      instances: 1, // MUST be strictly 1 for in-memory demo sandbox session state
      autorestart: true,
      watch: false,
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
      watch: false,
      max_memory_restart: '256M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
```

> [!NOTE]
> **Why `instances: 1` is strictly required:**
> All 18 interactive demo sandbox applications maintain isolated in-memory session states. Spawning multiple cluster workers would fragment visitor sessions across different Node.js processes. To scale web traffic horizontally, front with an external load balancer using sticky sessions.

Start both services and configure automatic restart on server reboot:
```bash
pm2 start ecosystem.config.js
pm2 save
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u $USER --hp /home/$USER
```

---

## 6. NGINX REVERSE PROXY & SSL SETUP

Create `/etc/nginx/sites-available/sapcod.com`:
```nginx
server {
    server_name sapcod.com www.sapcod.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 90;
    }

    # Cache static assets
    location /_next/static {
        alias /var/www/sapcod/.next/static;
        expires 365d;
        access_log off;
    }
}
```

Enable site and provision Let's Encrypt SSL:
```bash
sudo ln -s /etc/nginx/sites-available/sapcod.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# Install SSL certificate
sudo certbot --nginx -d sapcod.com -d www.sapcod.com
```

---

## 7. AUTOMATED BACKUPS & DISASTER RECOVERY

Configure an online hot backup for the SQLite database:
```bash
sudo mkdir -p /var/backups/sapcod
crontab -e
```
Add daily backup at 02:00 UTC with 14-day rolling retention:
```cron
0 2 * * * sqlite3 /var/www/sapcod/prisma/prod.db ".backup '/var/backups/sapcod/sapcod_$(date +\%F).db'" && find /var/backups/sapcod/ -name "*.db" -mtime +14 -delete
```

### Rollback Procedure:
If a release must be rolled back:
1. Revert PM2 services:
   ```bash
   pm2 stop sapcod-reminders
   ```
2. Restore database from backup:
   ```bash
   cp /var/backups/sapcod/sapcod_PREVIOUS.db /var/www/sapcod/prisma/prod.db
   ```
3. Checkout prior release tag:
   ```bash
   git checkout <prior-tag>
   npm run build
   pm2 restart sapcod-web
   pm2 restart sapcod-reminders
   ```

---

## 8. POST-DEPLOYMENT SMOKE TESTS

```bash
# 1. Main landing page HTTP 200
curl -I https://sapcod.com/

# 2. Interactive demo sandbox HTTP 200
curl -I https://sapcod.com/demo/saas/apex-revenue-crm

# 3. Admin demo monitoring security gate (Must return HTTP 401 Unauthorized)
curl -s -o /dev/null -w "%{http_code}\n" https://sapcod.com/api/admin/demo-monitoring

# 4. Cron reminders authentication gate (Must return HTTP 401 Unauthorized)
curl -s -o /dev/null -w "%{http_code}\n" https://sapcod.com/api/cron/reminders

# 5. Check PM2 status
pm2 status
```
