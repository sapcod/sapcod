# SAPCOD INNOVATION LAB — AI ASSISTANT MEMORY ARCHITECTURE SPECIFICATION

**Document Version:** 2.0.0  
**Status:** Architecture Blueprint & Implementation Specification  
**Scope:** Short-Term Context Window, Long-Term Persistent Memory, User Privacy Controls, and Gemini Grounding

---

## 1. ARCHITECTURAL OVERVIEW

The SapCod Conversational Memory Architecture is structured as a two-tier cognitive persistence system:
1. **Tier 1: Short-Term Conversational Context (Session-Scoped Multi-Turn Window)**
   - Tracks the active conversational turns within a session.
   - Preserves back-and-forth dialogue across turns.
   - Automatically loaded upon browser refresh or returning to the chat window.
   - Passed directly to Google Gemini via role-paired message arrays (`role: 'user'` and `role: 'model'`).
2. **Tier 2: Long-Term User & Enterprise Memory (Cross-Session Persistent Vault)**
   - Persists key user facts, preferences, project requirements, and company identity across separate conversations.
   - Explicitly or heuristically extracted during conversational dialogue (e.g. *"Remember that my company is AlphaCorp"*, *"We use PostgreSQL and Flutter"*).
   - Injected into the Gemini system context as a dedicated `[USER_MEMORY_CONTEXT]` grounding block.
   - Fully controllable by the user via transparent UI controls (View, Edit, Delete, Clear All).

```
   ┌────────────────────────────────────────────────────────┐
   │                  USER / CLIENT CHAT UI                 │
   └───────────────────────────┬────────────────────────────┘
                               │
            ┌──────────────────┴──────────────────┐
            ▼                                     ▼
   ┌───────────────────────┐             ┌───────────────────────┐
   │  Tier 1: Multi-Turn   │             │   Tier 2: Persistent  │
   │  Session Messages     │             │   User Memory Vault   │
   │ (AiVisitorMessage)    │             │   (UserMemory Model)  │
   └───────────┬───────────┘             └───────────┬───────────┘
               │                                     │
               │ [Last 10 Turns]                     │ [Extracted Key-Values]
               ▼                                     ▼
   ┌────────────────────────────────────────────────────────┐
   │             GEMINI 2.0 FLASH STREAMING ENGINE          │
   │   - System Instruction: Grounding + Memory Vault       │
   │   - Role-paired Contents: Multi-Turn Conversation      │
   └────────────────────────────────────────────────────────┘
```

---

## 2. TIER 1: SHORT-TERM CONTEXT SPECIFICATION

### 2.1 Sliding Window Management
To optimize token usage, response latency, and context density:
- **Maximum Context Length:** 10 recent messages (5 user + 5 assistant turns).
- **Format for Gemini:**
  ```json
  [
    { "role": "user", "parts": [{ "text": "My company name is SapCod." }] },
    { "role": "model", "parts": [{ "text": "Nice to meet you! What does SapCod specialize in?" }] },
    { "role": "user", "parts": [{ "text": "We build AI automation software." }] }
  ]
  ```
- **Context Summarization:** When conversation length exceeds 20 turns, earlier turns are summarized into `AiVisitorSession.summary` and prepended to the system context.

### 2.2 Client-Side Session Restoration
- Client maintains a unique `sessionId` in `localStorage` (`sapcod_ai_session`).
- On component mount, the client calls `GET /api/ai/chat?sessionId={sessionId}`.
- If messages exist in SQLite, they are seamlessly restored into the conversation view with timestamps, preserving continuity across page navigation.

---

## 3. TIER 2: LONG-TERM USER MEMORY SPECIFICATION

### 3.1 Data Model (`UserMemory`)
```prisma
model UserMemory {
  id          String   @id @default(uuid())
  sessionId   String   // Guest session identifier for anonymous visitors
  userId      String?  // Relation to User if authenticated
  user        User?    @relation(fields: [userId], references: [id], onDelete: Cascade)
  category    String   @default("GENERAL") // IDENTITY, COMPANY, PROJECT, PREFERENCE, TECH_STACK
  key         String   // Normalized attribute key (e.g. company_name, industry)
  value       String   // Sanitized text content (e.g. "Builds AI automation SaaS")
  source      String   @default("USER_EXPLICIT") // "USER_EXPLICIT" | "AI_EXTRACTED"
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@unique([sessionId, key])
  @@index([sessionId])
  @@index([userId])
}
```

### 3.2 Memory Extraction Pipeline
When a user submits a prompt, the memory analyzer scans for:
1. **Explicit Memory Directives:**
   - *"Remember that [fact]"*
   - *"Please note that my name is [name]"*
   - *"Save my company name as [company]"*
2. **Implicit Identity & Entity Signals:**
   - *"My name is [name]"* -> `key: "user_name"`, `category: "IDENTITY"`
   - *"My company is [company]"* -> `key: "company_name"`, `category: "COMPANY"`
   - *"Our budget is [$X]"* -> `key: "budget_range"`, `category: "PROJECT"`
   - *"We are building [product]"* -> `key: "project_description"`, `category: "PROJECT"`
   - *"We prefer [tech/language]"* -> `key: "preferred_tech"`, `category: "TECH_STACK"`

### 3.3 Memory Injection into Gemini
When generating answers, the active memories for the current `sessionId` or `userId` are retrieved and formatted into a system context block:

```text
[CURRENT VISITOR KNOWN CONTEXT & MEMORIES]
• User Name: Sanjeev
• Company: SapCod Technologies
• Specialization: High-concurrency Web SaaS and Algorithmic Trading Systems
• Preferred Tech: Next.js 15, TypeScript, Flutter
(Use this context naturally to personalize answers without repeating it verbatim.)
```

---

## 4. USER PRIVACY & TRANSPARENT CONTROLS

### 4.1 Sensitive Data Defense (Blacklist)
The memory engine strictly rejects and redacts sensitive data before persistence:
- Passwords, credentials, PINs, auth tokens, JWTs, and API keys.
- Credit card numbers, CVVs, bank account numbers.
- Social Security Numbers (SSN), Aadhaar, government IDs.
- Medical health records or confidential legal documents.

Any memory candidate matching sensitive patterns is immediately discarded with an internal security log.

### 4.2 User Management API Endpoints
| HTTP Method | Route | Description |
|---|---|---|
| `GET` | `/api/ai/memory?sessionId=...` | Retrieves all saved memories for the active session. |
| `POST` | `/api/ai/memory` | Explicitly creates or updates a memory key-value pair. |
| `DELETE` | `/api/ai/memory?sessionId=...&id=...` | Deletes a specific saved memory. |
| `DELETE` | `/api/ai/memory?sessionId=...&all=true` | Clears all memories for the session. |

### 4.3 Conversational Memory Commands
The assistant natively understands conversational memory instructions:
- *"What do you remember about me?"* -> Lists all saved facts in friendly language.
- *"Forget my company name"* -> Deletes `company_name` from `UserMemory`.
- *"Clear your memory"* -> Purges all records in `UserMemory` for the session.

---

## 5. SESSION ISOLATION & GUEST PRIVACY
- Guest sessions are isolated via cryptographically random session tokens (`sess_${timestamp}_${random}`).
- Anonymous visitors cannot inspect or modify other visitors' memories.
- When an anonymous visitor logs in, their guest session memories can optionally be migrated and linked to their authenticated `User` record via `userId`.
- All database operations are scoped by `sessionId` or authenticated `userId`.

