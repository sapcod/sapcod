# SAPCOD INNOVATION LAB
## AI Customer Memory & Intelligence System Report

---

### 1. Dual-Layer Memory Architecture

The SapCod AI Assistant incorporates a hybrid two-tier memory architecture that bridges ephemeral visitor sessions and permanent customer relationship intelligence:

```mermaid
flowchart TD
    UserMsg["Visitor Message in Chat"] --> Extractor["Memory & Requirement Extractor"]
    
    subgraph Privacy_Filter ["Privacy & Security Guardrail"]
        SensitiveCheck{"Matches Sensitive Pattern?<br/>(password, token, card, ssn)"}
    end

    Extractor --> SensitiveCheck
    SensitiveCheck -- Yes --> Drop["Discard Silently (Zero Persistence)"]
    SensitiveCheck -- No --> ScopeCheck{"Customer Identified & Consented?"}

    subgraph Tier1 ["Tier 1: Ephemeral Session Memory (UserMemory)"]
        SessionStore["Scoped to Guest Session ID"]
    end

    subgraph Tier2 ["Tier 2: Permanent Customer CRM Memory (CustomerMemory)"]
        LeadStore["Scoped to CustomerLead.id (Survives New Devices & Incognito)"]
        LeadRecord["CustomerLead Requirements & Interested Services Updated"]
    end

    ScopeCheck -- Guest / Unconsented --> SessionStore
    ScopeCheck -- Consented Customer --> LeadStore
    ScopeCheck -- Consented Customer --> LeadRecord
    
    SessionStore --> ContextInjector["Injected into Master AI Prompt"]
    LeadStore --> ContextInjector
    ContextInjector --> GeminiEngine["Gemini 2.0 / Local Heuristic Generator"]
```

---

### 2. Scoped Memory Extraction Rules

The memory engine automatically analyzes conversational messages for both explicit user commands and implicit business facts:

| Memory Trigger | Category | Storage Key | Example Input | Extracted Memory Value |
| :--- | :--- | :--- | :--- | :--- |
| **Explicit Remember** | `COMPANY` | `company_profile` | *"Remember that my company is ApexQuant"* | `ApexQuant` |
| **Business Activity** | `COMPANY` | `business_focus` | *"We develop algorithmic trading platforms"* | `Builds algorithmic trading platforms` |
| **Tech Stack** | `TECH_STACK` | `tech_stack` | *"Our tech stack is Next.js and Python"* | `Next.js and Python` |
| **Identity** | `IDENTITY` | `user_name` | *"My name is Vikram Singhania"* | `Vikram Singhania` |
| **Contact Detail** | `IDENTITY` | `customer_email` | *"You can reach me at vikram@apexquant.io"* | `vikram@apexquant.io` |
| **Service Interest** | `REQUIREMENT` | `service_interest` | *"We need an automated n8n workflow for leads"* | `Interested in AI AUTOMATION` |

---

### 3. Customer Memory Isolation & Scope

- **Guest Sessions (`UserMemory`):** Scoped strictly to `sessionId`. Deleted upon session clear or browser cache wipe.
- **Consented Customers (`CustomerMemory`):** Scoped to `CustomerLead.id`. When the customer returns in any new session or incognito window, their stored memories are automatically retrieved and fed into the AI conversational context.
- **Unique Per-Attribute Constraint:** `@@unique([customerLeadId, key])` guarantees that updating a preference (e.g. updating tech stack from React to Next.js) replaces the previous value rather than creating bloat.

---

### 4. Admin Memory Management & Inspection

Administrators and staff can view and manage all customer memories in the Admin Customer Drawer (`/admin/customers`):
- Full transparency into every fact learned by the AI.
- Memory tags indicating category (`TECH_STACK`, `REQUIREMENT`, `COMPANY`, `IDENTITY`).
- One-click deletion of outdated or incorrect customer facts.

