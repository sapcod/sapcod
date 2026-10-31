# Hostinger Email & SMTP Setup Guide for SapCod (`info@sapcod.com`)

Ye document Hostinger email server setup aur project ke environment configuration ko explain karta hai.

---

## 1. Hostinger SMTP Server Details
Hostinger webmail / custom domain emails ke official configuration standards:

| Parameter | Recommended Value (SSL) | Alternative Value (TLS) |
|---|---|---|
| **SMTP Host** | `smtp.hostinger.com` | `smtp.hostinger.com` |
| **Port** | `465` | `587` |
| **Encryption** | SSL | STARTTLS |
| **Username** | `info@sapcod.com` | `info@sapcod.com` |
| **Password** | *Your Hostinger Email Account Password* | *Your Hostinger Email Account Password* |
| **IMAP Host (Incoming)** | `imap.hostinger.com` | `imap.hostinger.com` |
| **IMAP Port** | `993` (SSL) | - |
| **POP3 Host (Incoming)** | `pop.hostinger.com` | `pop.hostinger.com` |
| **POP3 Port** | `995` (SSL) | - |

---

## 2. Environment Variables (.env & .env.production)
Project root me `.env` aur `.env.production` me ye keys ready hain:

```env
SMTP_HOST="smtp.hostinger.com"
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER="info@sapcod.com"
SMTP_PASS="YOUR_HOSTINGER_EMAIL_PASSWORD_HERE"

# Where new lead alerts are received:
ADMIN_ALERT_EMAIL="info@sapcod.com"
```

> **Important**: Bas Hostinger me banaya hua `info@sapcod.com` ka password `SMTP_PASS` me daalna hai. Agar password blank rehta hai, to system crash nahi hoga, balki safely simulation mode me log karega. Jaise hi password daalenge, live branded email direct Hostinger SMTP se deliver hona shuru ho jayenge.

---

## 3. Automated Emails Triggered across SapCod:
1. **Contact Form Inquiries (`/api/contact`)**:
   - Client ko confirmation branded email bheja jata hai.
   - Internal `info@sapcod.com` inbox pe new lead alert automatically deliver hoti hai.
2. **Strategy & Architecture Consultations (`/api/appointment`)**:
   - Client ko Google Meet link aur appointment reference ID ke sath confirmation email jata hai.
   - Internal `info@sapcod.com` inbox pe notification deliver hoti hai.
3. **Immediate Callback Requests (`/api/callback`)**:
   - Customer ko callback acknowledgement email jata hai.
   - Team ko urgent call lead notification milti hai.
4. **Quotation & Proposal Inquiries (`/api/quote`)**:
   - Client ko automated AI qualification aur quotation reference email send hoti hai.

