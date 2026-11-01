# SAPCOD INNOVATION LAB
## AI CRM Database & Architecture Report

---

### 1. Database Schema & Relational Model

The CRM database architecture centers on a single source of truth for customer identity, indexed by unique E.164 normalized mobile numbers (`normalizedMobile`).

```mermaid
erDiagram
    CustomerLead ||--o{ AiVisitorSession : "sessions"
    CustomerLead ||--o{ CustomerMemory : "memories"
    User ||--o{ CustomerLead : "assignedStaff"

    CustomerLead {
        string id PK
        string fullName
        string mobile
        string normalizedMobile UK
        string email
        string companyName
        string requirements
        string interestedServices
        string customerType
        string leadStatus
        string source
        datetime firstInteractionAt
        datetime lastInteractionAt
        boolean consentGiven
        datetime consentTimestamp
        boolean marketingConsent
        datetime marketingConsentAt
        string assignedStaffId FK
        string followUpStatus
        datetime followUpDate
        string internalNotes
        string customerPreferences
        datetime createdAt
        datetime updatedAt
    }

    CustomerMemory {
        string id PK
        string customerLeadId FK
        string category
        string key
        string value
        string source
        datetime createdAt
        datetime updatedAt
    }

    AiVisitorSession {
        string id PK
        string sessionId UK
        string customerLeadId FK
        string onboardingStep
        boolean consentGiven
        boolean marketingConsent
        string visitorName
        string visitorPhone
        string visitorEmail
        datetime createdAt
    }
```

---

### 2. Schema Specification & Constraints

#### Table `CustomerLead`:
- **`id`** (`String`, Primary Key, UUID): Immutable customer entity identifier.
- **`fullName`** (`String`): Customer's primary name.
- **`mobile`** (`String`): Raw mobile number as input by the visitor.
- **`normalizedMobile`** (`String`, Unique, Indexed): ITU-T E.164 formatted string (`+91XXXXXXXXXX`). Serves as the unique identity key across multi-device and returning sessions.
- **`email`** (`String?`, Indexed): Validated email address.
- **`companyName`** (`String?`): Customer's business or venture name.
- **`requirements`** (`String?`): Summarized project requirements captured by AI.
- **`interestedServices`** (`String?`): Comma-separated or JSON list of detected service categories (`SAAS_MVP`, `FINTECH_ALGO_TRADING`, `AI_AUTOMATION`, etc.).
- **`customerType`** (`String`, Default: `'PROSPECT'`): `'PROSPECT'`, `'CLIENT'`, `'PARTNER'`, `'VENDOR'`.
- **`leadStatus`** (`String`, Default: `'NEW'`, Indexed): `'NEW'`, `'CONTACTED'`, `'QUALIFIED'`, `'PROPOSAL_SENT'`, `'NEGOTIATING'`, `'CONVERTED'`, `'INACTIVE'`.
- **`consentGiven`** (`Boolean`, Default: `false`): Explicit user consent for customer service follow-ups.
- **`consentTimestamp`** (`DateTime?`): ISO audit timestamp of consent acceptance.
- **`marketingConsent`** (`Boolean`, Default: `false`): Separate consent for promotional marketing updates.
- **`assignedStaffId`** (`String?`, Foreign Key to `User.id`): Assigned sales engineer or account manager.
- **`followUpStatus`** (`String`, Default: `'PENDING'`): `'PENDING'`, `'SCHEDULED'`, `'COMPLETED'`, `'CANCELLED'`.
- **`followUpDate`** (`DateTime?`): Scheduled touchpoint date.
- **`internalNotes`** (`String?`): Team internal strategy and conversation notes.

#### Table `CustomerMemory`:
- **`id`** (`String`, Primary Key, UUID).
- **`customerLeadId`** (`String`, Foreign Key on `CustomerLead.id`, Cascade Delete).
- **`category`** (`String`): `'IDENTITY'`, `'COMPANY'`, `'TECH_STACK'`, `'REQUIREMENT'`, `'PREFERENCE'`, `'GENERAL'`.
- **`key`** (`String`): Normalized attribute identifier.
- **`value`** (`String`): Extracted non-sensitive fact.
- **Unique Constraint:** `@@unique([customerLeadId, key])` prevents memory duplication per customer.

---

### 3. Versioned Database Migration

- **Migration ID:** `20261101000003_add_customer_lead_crm`
- **Location:** `prisma/migrations/20261101000003_add_customer_lead_crm/migration.sql`
- **Verification:**
  1. Validated with `npx prisma validate`.
  2. Applied cleanly to a disposable SQLite test database (`test_disposable_onboarding.db`).
  3. Deployed to development SQLite database (`prisma/dev.db`).
  4. Prisma Client generated (v6.19.3).

---

### 4. Admin Management Dashboard & API

- **Dashboard URL:** `/admin/customers`
- **API Endpoint:** `/api/admin/customers`
- **Role-Based Access Control:** Restricted to `SUPER_ADMIN` and `MANAGER` roles via JWT cookies and Bearer tokens.
- **Features:**
  - Summary KPI cards: Total Leads, Qualified Leads, Pending Follow-Ups, Converted Clients.
  - Search across customer name, phone, email, requirements, and company.
  - Filters by Lead Status, Service Track, and Consent status.
  - Drawer detail view: Lead Status dropdown, Staff assignment, Follow-up date scheduling, and live internal notes editor.
  - Full conversational history transcripts and scoped customer memory inspect panel.
  - **1-Click CSV Export:** Generates formatted `sapcod-customer-leads.csv` with standard RFC headers.
  - **GDPR Deletion:** Allows complete erasure of customer record and associated memories.

