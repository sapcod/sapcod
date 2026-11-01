# SAPCOD INNOVATION LAB — PRODUCTION DEPLOYMENT MANUAL

**Target Platform:** Linux VPS (Hostinger / Ubuntu 22.04 LTS / Debian 12)  
**Stack:** Next.js 15 Standalone + Node.js 20+ LTS + Prisma SQLite + PM2 + Nginx + Let's Encrypt SSL  

---

## 1. SERVER PREREQUISITES

Ensure your Linux VPS has the following packages installed:
```bash
# Update package repositories
sudo apt update && sudo apt upgrade -y

# Install Node.js 20.x LTS via NodeSource
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs nginx sqlite3 certbot python3-certbot-nginx git

# Install PM2 globally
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

# Checkout verified release branch
git checkout feature/phase3-milestone-3.3b-quantflow
```

---

## 3. PRODUCTION CONFIGURATION

Create `/var/www/sapcod/.env.production` from the template:
```bash
cp .env.example .env.production
chmod 600 .env.production
nano .env.production
```

Configure the following values:
```ini
PORT=3000
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://sapcod.com

DATABASE_URL="file:./prisma/prod.db"

# High-entropy secrets (Generate with: openssl rand -base64 32)
JWT_SECRET="<generate-minimum-32-char-random-secret>"
DEMO_JWT_SECRET="<generate-separate-minimum-32-char-random-secret>"

# Hostinger SMTP
SMTP_HOST="smtp.hostinger.com"
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER="contact@sapcod.com"
SMTP_PASS="<your-hostinger-mailbox-password>"
SMTP_FROM="SapCod Innovation Lab <contact@sapcod.com>"
```

---

## 4. BUILD & DATABASE INITIALIZATION

```bash
cd /var/www/sapcod

# Install production and development dependencies for building
npm ci

# Generate Prisma Client & Run Database Migrations
npx prisma generate
npx prisma db push

# Seed initial portal staff and manager accounts (if fresh deployment)
node scripts/seed.mjs

# Build optimized standalone bundle
npm run build

# Copy public directory and static assets into standalone output
cp -r public .next/standalone/
cp -r .next/static .next/standalone/.next/
cp prisma/prod.db .next/standalone/prisma/ 2>/dev/null || true
```

---

## 5. PROCESS SUPERVISION WITH PM2

Create an `ecosystem.config.js` in `/var/www/sapcod`:
```javascript
module.exports = {
  apps: [
    {
      name: 'sapcod',
      script: '.next/standalone/server.js',
      instances: 1, // MUST be 1 for in-process demo memory store isolation
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};
```

Start the service and configure autostart on system boot:
```bash
pm2 start ecosystem.config.js --env production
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

Enable site and provision SSL certificate:
```bash
sudo ln -s /etc/nginx/sites-available/sapcod.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# Install SSL certificate
sudo certbot --nginx -d sapcod.com -d www.sapcod.com
```

---

## 7. AUTOMATED BACKUP SCHEDULE

Configure an online hot backup cron job for SQLite:
```bash
sudo mkdir -p /var/backups/sapcod
crontab -e
```
Add the daily 02:00 UTC backup schedule:
```cron
0 2 * * * sqlite3 /var/www/sapcod/prisma/prod.db ".backup '/var/backups/sapcod/sapcod_$(date +\%F).db'" && find /var/backups/sapcod/ -name "*.db" -mtime +14 -delete
```

---

## 8. POST-DEPLOYMENT VERIFICATION SMOKE TESTS

After deployment, verify the live system:
```bash
# 1. Check HTTP response
curl -I https://sapcod.com/

# 2. Check demo sandbox route
curl -I https://sapcod.com/demo/saas/apex-revenue-crm

# 3. Check admin console authorization gate (Must return HTTP 401 unauth)
curl -s -o /dev/null -w "%{http_code}\n" https://sapcod.com/api/admin/demo-monitoring

# 4. Check PM2 status
pm2 status sapcod
```
