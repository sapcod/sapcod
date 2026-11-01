# SAPCOD INNOVATION LAB — AI ASSISTANT SYSTEM AUDIT REPORT

**Date:** 2026-11-01  
**Auditor:** Principal Software Architect & Senior Full-Stack Engineer  
**Component Audited:** Public AI Assistant (`SapCodAiAssistant.tsx` & `/api/ai/chat/route.ts`)  
**Audit Purpose:** Comprehensive end-to-end diagnostic of frontend UI, backend API, Gemini integration, conversation context, memory, and performance prior to rebuild.

---

## EXECUTIVE SUMMARY

An exhaustive investigation was conducted into the existing SapCod AI Assistant implementation across the frontend client component (`src/components/SapCodAiAssistant.tsx`), the backend API route (`src/app/api/ai/chat/route.ts`), the database models (`prisma/schema.prisma`), and the AI engine utilities (`src/lib/gemini-lead-engine.ts`, `src/lib/knowledge-base.ts`, `src/lib/lead-extractor.ts`).

The audit revealed that while basic message dispatch and SQLite persistence exist, the AI assistant suffers from critical architectural limitations:
1. **Zero Multi-Turn Context Sent to Gemini:** Every request sends only the single latest user message; prior conversation turns are completely omitted.
2. **Conversation History Wiped on Refresh:** The frontend initializes `messages` with a static welcome message and never fetches historical messages from `GET /api/ai/chat?sessionId=...`.
3. **No Real Streaming:** Responses are returned as a monolithic JSON payload after full generation; no streaming chunks or SSE are implemented.
4. **Outdated Branding & Distracting Loading UI:** Header displays `SapCod AI Assistant` and the loading state renders a spinning circle with verbose text `Thinking & composing response...` rather than subtle animated dots.
5. **No Persistent Long-Term Memory:** The assistant lacks any mechanism to remember user preferences, company details, or project scope across sessions, and offers zero user-facing memory management.
6. **No Request Cancellation or Concurrency Guards:** Rapid submissions trigger parallel API requests, causing race conditions in message ordering.
7. **Basic Markdown & Code Block Support Absent:** Messages are rendered with `whiteSpace: 'pre-line'` with no markdown parsing, syntax highlighting, or copy actions.

---

## 1. DETAILED INVESTIGATION OF THE 10 KEY AUDIT QUESTIONS

### 1. Do user messages actually reach the backend?
- **Finding:** **YES.**
- **Details:** When the user clicks Send or hits Enter, `handleSendMessage()` dispatches a `POST` request to `/api/ai/chat` with `{ sessionId, message, language }`. The backend receives the payload, extracts IP headers, and creates or retrieves an `AiVisitorSession` in Prisma.

### 2. Does the backend call Gemini successfully?
- **Finding:** **PARTIALLY / CONDITIONAL.**
- **Details:** If `GEMINI_API_KEY` is present in the environment and contains a valid key, the backend performs a REST call to `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`. However:
  - If `GEMINI_API_KEY` is empty, unset, or a placeholder, the backend logs a notice and falls back to a hardcoded keyword matcher.
  - The Gemini call does not pass `systemInstruction` as a native API field; instead, it concatenates system rules directly into the user text prompt string.
  - The API call does not implement streaming (`streamGenerateContent`).

### 3. Are Gemini responses correctly returned?
- **Finding:** **YES (when Gemini succeeds), BUT WITH NO STREAMING.**
- **Details:** The candidate text at `aiData?.candidates?.[0]?.content?.parts?.[0]?.text` is extracted and returned in `{ success: true, reply: aiResponseText }`. However, if Gemini errors (e.g. quota limits, timeouts), the error is caught and a static keyword response is substituted without indicating to the frontend that a fallback occurred.

### 4. Does the frontend render the actual AI response?
- **Finding:** **YES, BUT IN A PLAIN TEXT CONTAINER.**
- **Details:** The response string is appended to `messages` state with `role: 'assistant'`. It renders inside a `<div>` with `whiteSpace: 'pre-line'`. It cannot render bullet lists, tables, bold markdown formatting, or syntax-highlighted code blocks.

### 5. Is conversation context preserved across turns?
- **Finding:** **CRITICAL DEFECT — NO.**
- **Root Cause:**
  - In `src/app/api/ai/chat/route.ts` line 167:
    ```typescript
    contents: [{ parts: [{ text: `${systemPrompt}\n\nVisitor Message: "${userMessage}"` }] }]
    ```
    The request payload to Gemini contains **only the current message**. It does not query or include previous `AiVisitorMessage` records. Gemini has zero knowledge of what the user said two seconds prior.
  - In the frontend, reopening or refreshing the browser retains the `sessionId` in `localStorage`, but `useEffect` never calls `GET /api/ai/chat?sessionId=...`. It immediately resets state to the single hardcoded welcome message.

### 6. Do multiple messages cause race conditions?
- **Finding:** **YES.**
- **Details:** While `loading` state disables the submit button, rapid successive clicks or Enter presses before React state updates can dispatch multiple overlapping requests. Furthermore, there is no `AbortController` to cancel an in-flight request if the user switches conversations or closes the modal.

### 7. Are API errors silently ignored?
- **Finding:** **YES.**
- **Details:** In `src/app/api/ai/chat/route.ts`:
  ```typescript
  try { ... } catch (apiErr) {
    console.warn('Gemini API call failed, invoking intelligent local fallback:', apiErr);
  }
  ```
  The client has no idea whether the response came from Gemini 2.0 Flash or the keyword heuristic rule. If the keyword matcher fails to match words like "price" or "service", it returns a generic greeting repeatedly, creating an unresponsive illusion.

### 8. Does the assistant get stuck on "Thinking & composing response..."?
- **Finding:** **YES, ON NETWORK TIMEOUTS.**
- **Details:** The `fetch` call in the frontend does not specify an `AbortSignal.timeout()`. If the backend hangs on an upstream connection, the loading state persists indefinitely until the browser network timeout kicks in. The user cannot retry or cancel.

### 9. Do loading indicators work correctly?
- **Finding:** **NO — POOR UX.**
- **Details:** The loading indicator displays:
  ```html
  <i class="fas fa-circle-notch fa-spin"></i>
  <span>Thinking &amp; composing response...</span>
  ```
  This is clunky, distracting, and explicitly violates the requirement for clean, modern WhatsApp-style three animated dots.

### 10. Do mobile and desktop interactions work?
- **Finding:** **SUB-OPTIMAL ON MOBILE.**
- **Details:**
  - On mobile screens, the chat window uses a fixed `width: '400px'` with `maxWidth: 'calc(100vw - 32px)'` and `bottom: '24px'`. When the virtual keyboard appears, it obscures messages and causes layout clipping.
  - The input field is a single-line `<input type="text">` rather than an auto-expanding `<textarea>`. It does not support multi-line prompts via Shift+Enter.

---

## 2. COMPONENT & CODE INVENTORY

| File / Component | Purpose | Current State & Issues |
|---|---|---|
| `src/components/SapCodAiAssistant.tsx` | Main floating client chatbot | Uses outdated heading, no streaming, no markdown, no persistent history restore, verbose loading text, robot icon. |
| `src/app/api/ai/chat/route.ts` | Chatbot backend endpoint | Only sends 1 turn to Gemini, returns monolithic JSON, falls back to static strings without context, no streaming. |
| `src/lib/gemini-lead-engine.ts` | AI proposal & qualification engine | Used for RFQ quotes; has 10s timeout and sanitizer, but not integrated into real-time chat streaming. |
| `src/lib/knowledge-base.ts` | Static SapCod grounding facts | Good grounding corpus, but poorly integrated with multi-turn prompt engineering. |
| `src/lib/lead-extractor.ts` | Entity extractor for phone/email | Works well; safely captures leads without phone regex collision. |
| `prisma/schema.prisma` | Persistence schema | Has `AiVisitorSession` and `AiVisitorMessage`. Missing `UserMemory` and multi-conversation management. |

---

## 3. REMEDIATION & ARCHITECTURE BLUEPRINT

To transform the assistant into a world-class conversational experience, the following architecture will be implemented:

1. **Brand & Header Overhaul:**
   - Eliminate "SapCod AI Assistance".
   - Introduce greeting: *"Hi, ask me anything."* with subtitle *"I'm here to help. What would you like to know?"*.
   - Replace generic robot icon with an animated cybernetic AI spark/orb.
2. **Realistic WhatsApp-Style Typing Indicator:**
   - Replace verbose text with 3 sequentially bouncing circular dots.
   - Distinct state machine: `idle` -> `submitting` -> `thinking` -> `streaming` -> `completed` / `error`.
   - `prefers-reduced-motion` compliance.
3. **Real SSE Response Streaming:**
   - Server-Sent Events or chunked transfer stream via `GET` / `POST` supporting progressive token delivery.
   - Integration with Google Gemini `streamGenerateContent?alt=sse`.
   - Client-side stream consumer with auto-scroll and manual scroll pause.
4. **Short-Term Conversational Memory:**
   - Multi-turn sliding context window (last 10 turns) formatted properly for Gemini (`contents: [{ role: 'user'|'model', parts: [...] }]`).
   - Client automatically restores active conversation history on mount from SQLite database.
5. **Long-Term User Memory System:**
   - New `UserMemory` model in Prisma.
   - Automatic memory extraction (e.g. user name, company name, ongoing requirements).
   - User-facing Memory Management drawer: users can view saved memories, delete individual memories, or clear all.
6. **Rich Markdown & Code Rendering:**
   - Support for headings, bold/italic, lists, tables, and fenced code blocks with 1-click "Copy Code" action.
7. **Robust Error Boundaries & Honest Status:**
   - Transparent indication of provider source (`GEMINI_AI` vs local resilient fallback).
   - Explicit retry button on failed messages.
   - `AbortController` for request cancellation.

