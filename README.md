# SapCod Innovation Lab

> **Enterprise Software Architecture, Applied AI Systems & Algorithmic Trading Infrastructure**

SapCod Innovation Lab is a full-stack, enterprise-grade web application and technology laboratory specializing in high-concurrency software development, autonomous AI workflows, institutional algorithmic trading bridges, and client portal management.

---

## 🌟 Key Features

- **Conversational AI Customer Onboarding & CRM:**
  - Warm, human-like visitor engagement powered by Google Gemini API.
  - Multi-step customer onboarding (name extraction, E.164 phone normalization, consent validation).
  - Cross-session persistent customer memory with warm welcome for returning visitors.
  - Dedicated **AI Leads & Phone Directory** (`/admin/customers`) with search, filter, and CSV export.
  - Dedicated **AI Chat Logs & Quality Audit Lab** (`/admin/ai-chats`) with WhatsApp-style dual-bubble chat view, rating system, and transcript downloads.

- **Multi-Role Enterprise Portal:**
  - **Super Admin Portal** (`/portal/super-admin`): Executive oversight, team assignments, task board, and live telemetry.
  - **Manager Portal** (`/portal/manager`): Project timelines, deliverables, and client communications.
  - **Staff / Developer Portal** (`/portal/staff`): Sprint tasks, codebase assignments, and internal team chat.
  - **Client Portal** (`/portal/client`): Project milestones, proposal reviews, and dual-currency invoice downloads.

- **Interactive Portfolio & Demos:**
  - Live interactive demos showcasing SaaS ERP, algorithmic trading backtesting clusters, CRM dashboards, and headless commerce.

- **Enterprise Security & Compliance:**
  - RS-256 JWT multi-tenant authentication.
  - Zero secret leakage policy and strict TLS verification on all external integrations.
  - Complete GDPR compliance with customer data deletion and privacy consent controls.

---

## 🛠️ Tech Stack

- **Framework:** Next.js 15 (App Router, Server Components & Dynamic API Routes)
- **Language:** TypeScript 5.x, React 19
- **Database & ORM:** SQLite with Prisma ORM 6.x
- **AI Integration:** Google Gemini Interactions & Streaming API
- **Styling:** Custom Obsidian Slate Design System with Dark/Light Theme Switching
- **Icons & Fonts:** FontAwesome 6, Plus Jakarta Sans, Inter, JetBrains Mono

---

## 🚀 Getting Started

### 1. Prerequisites

- **Node.js:** v18.17+ or v20+ recommended
- **npm:** v9+

### 2. Installation

```bash
# Clone the repository
git clone https://github.com/snldigitalinfotech-oss/sapcod.git
cd sapcod

# Install dependencies
npm install

# Initialize Prisma schema and database
npx prisma generate
npx prisma db push
```

### 3. Environment Configuration

Copy the example environment configuration:

```bash
cp .env.example .env
```

Ensure your `.env` contains:
- `DATABASE_URL="file:./dev.db"`
- `JWT_SECRET`
- `GEMINI_API_KEY` (for AI Assistant live generation)

### 4. Running the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Production Build

```bash
npm run build
npm start
```

---

## 🧪 Verification & Maintenance

Run TypeScript compilation check:

```bash
npx tsc --noEmit
```

Verify Hostinger SMTP handshake and clean test/dummy records:

```bash
npx tsx scripts/verify-smtp-connection.ts
npm run prisma:clean
```

---

## 📂 Project Structure

```
sapcod/
├── prisma/               # Prisma schema, migrations & SQLite database (dev.db)
├── public/               # Static assets, branding, and icons
├── scripts/              # Database seeding, dummy cleanup, SMTP check & reminder scheduler
├── src/
│   ├── app/              # Next.js 15 App Router pages & API routes
│   │   ├── acquisition/  # B2B Client Acquisition Master Console (15 modules)
│   │   ├── admin/        # Customer directory, AI chat audit & demo monitoring
│   │   ├── api/          # Chat, CRM, auth, quote, appointment & acquisition APIs
│   │   ├── demo/         # Interactive showcase applications
│   │   ├── portal/       # Super Admin, Manager, Staff, and Client portals
│   │   └── portfolio/    # Portfolio showcase pages
│   ├── components/       # Reusable UI components & AI widget
│   ├── lib/              # Auth, DB self-healing, AI engine, onboarding logic & Prisma client
│   └── styles/           # Global and modular stylesheets
└── README.md
```

---

## 📄 License

Proprietary — All rights reserved by **SapCod Innovation Lab**.
