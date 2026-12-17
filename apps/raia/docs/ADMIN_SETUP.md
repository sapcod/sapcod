# Admin User Setup Guide

## Default Seeded Admin Accounts
Running `npx tsx prisma/seed.ts` creates two initial Admin Panel accounts (change these passwords immediately before production deployment):

| Role | Email | Default Dev Password | Capabilities |
|---|---|---|---|
| `SUPER_ADMIN` | `admin@snstrades.in` | `Admin@SNS2026!` | Full access: clients, agreements, settings, activation, integrations |
| `COMPLIANCE_OFFICER` | `compliance@snstrades.in` | `Compliance@SNS2026!` | Client & KYC review, agreement inspection, audit logs |

## Login URL
- Public Website: `/`
- Public Customer Registration: `/register`
- Admin Login: `/admin/login`
- Admin Dashboard: `/admin`

## Creating Additional Admin Users
Use a Prisma script or secure database migration with `bcryptjs` (cost factor 12) to insert into `admin_users` with one of the supported roles: `SUPER_ADMIN`, `ADMIN`, `COMPLIANCE_OFFICER`, `VIEWER`.

## Authorizing Research Analyst Signature
By default (`RA_SIGNATURE_DEFAULT_AUTHORIZED="false"`), generated agreements display `[Pending Authorized Research Analyst Signature]` on Pages 8 and 12.
1. Place the authorized signature PNG in private storage (outside `public/`) and set `RA_SIGNATURE_IMAGE_PATH` in `.env`.
2. In `/admin/clients/[id]`, click **Authorize RA Signature** to stamp the authorized signature onto a fresh agreement version.
