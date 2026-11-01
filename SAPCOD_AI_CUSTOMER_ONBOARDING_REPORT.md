# SAPCOD INNOVATION LAB
## AI Customer Onboarding & Conversational Identity System Report

---

### Executive Summary

The SapCod Innovation Lab AI Assistant has been upgraded from a reactive chat widget into a human-like, customer-first conversational onboarding, relationship management, and CRM integration engine. The assistant acts like an experienced senior customer relationship executive at SapCod—welcoming visitors warmly, establishing identity (name, normalized mobile number, and explicit consent), understanding technical and business requirements, and maintaining long-term memory across turns.

---

### 1. Conversational Journey & Onboarding Architecture

```mermaid
stateDiagram-v2
    [*] --> INITIAL : Visitor Opens Chat / Sends First Greeting
    INITIAL --> AWAITING_NAME : Assistant Welcomes & Asks for Name
    INITIAL --> AWAITING_NAME : Visitor Asks Question First (Answers then asks Name)
    AWAITING_NAME --> AWAITING_PHONE : Name Provided & Validated
    AWAITING_NAME --> AWAITING_NAME : User Asks Question (Answers then asks Name)
    AWAITING_PHONE --> AWAITING_CONSENT : Mobile Validated (New Customer)
    AWAITING_PHONE --> ONBOARDED : Mobile Validated (Returning Customer Recognized)
    AWAITING_PHONE --> AWAITING_PHONE : User Corrects Name or Enquires
    AWAITING_CONSENT --> ONBOARDED : User Consents ("Yes, save my details")
    AWAITING_CONSENT --> BROWSING : User Declines ("No, just browse")
    ONBOARDED --> ONBOARDED : Conversational Inquiries & Lead Enrichment
    BROWSING --> BROWSING : Freely Answers Queries without Forced Registration
```

---

### 2. Conversational Stages & Human-Like Behavior

#### Step 1: Welcome & Name Prompt
- **Assistant Opening:**
  > *"Hi! 👋 Welcome to SapCod Innovation Lab. I'm your AI assistant. I'm here to help you explore our services, discuss your project ideas, and connect you with the right team.\n\nBefore we begin, may I know your name?"*
- **Multilingual Support:** Native Hindi and Hinglish greetings matching the visitor's tone.
- **Interruption Tolerance:** If a visitor asks *"What services do you provide?"* before giving their name, the assistant provides a comprehensive breakdown of SapCod services first, and then naturally loops back: *"By the way, what should I call you?"*

#### Step 2: Name Validation & Extraction
- Extracts clean names from casual conversational forms:
  - `"My name is Vikram Singhania"` &rarr; `Vikram Singhania`
  - `"I am Rahul Verma"` &rarr; `Rahul Verma`
  - `"Call me Priya"` &rarr; `Priya`
  - `"Mera naam Sanjay Patel hai"` &rarr; `Sanjay Patel`
- Filters out non-names, query words (`pricing`, `services`, `quote`), and title prefixes (`Dr.`, `Mr.`).
- Smoothly handles self-corrections: *"Wait, actually my name is Rajiv Kumar"*.

#### Step 3: Contact Number Collection & Strict E.164 Normalization
- Prompts warmly:
  > *"Nice to meet you, [Name]! 😊 May I also have your mobile number so our team can assist you whenever needed?"*
- **Indian Mobiles:** Validates 10-digit mobiles starting with 6, 7, 8, or 9, trunk `0` prefixes, and `+91` variations &rarr; normalized to `+91XXXXXXXXXX`.
- **International Mobiles:** Normalizes global ITU-T E.164 phone numbers (e.g. `+1 555-019-2834` &rarr; `+15550192834`).
- **Dummy Number Rejection:** Rejects repeating identical digits (`0000000000`, `9999999999`), sequential patterns (`1234567890`), or short numbers, providing gentle polite guidance.

#### Step 4: Transparent Consent & User Choice
- Explains data usage clearly:
  > *"With your permission, we can securely save your contact details so our team can assist you with your requirements and follow up when necessary.\n\nWould you like us to save your details?"*
- Presents interactive action chips in the chat UI:
  - `[✓ Yes, save my details]`
  - `[✗ No, just browse]`
- **Affirmative Response:** Details securely persisted to `CustomerLead` with `consentGiven = true`, timestamp recorded, and assistant prompts for project requirements.
- **Decline Response:** Privacy strictly respected. Session marked as `BROWSING`. The assistant never pesters or blocks the user, allowing full access to technical knowledge.

#### Step 5: Returning Customer Warm Recognition
- When a returning customer enters their phone number in a new session (e.g., incognito or new device), the system recognizes their single customer identity via `normalizedMobile`.
- Greeted personally:
  > *"Welcome back, Vikram Singhania! 😊 It's great to see you again at SapCod. How can our team assist you today? Are you working on a new project or following up on previous discussions?"*
- Linked directly to their existing customer record without creating duplicate entries.

---

### 3. Verification & Compliance Status

| Feature Requirement | Status | Verification Mechanism |
| :--- | :--- | :--- |
| Conversational Onboarding Flow | ✅ COMPLETED | `test-ai-customer-onboarding.ts` (Scenarios 1-3) |
| Name Extraction & Correction | ✅ COMPLETED | `test-ai-customer-onboarding.ts` (Scenarios 2, 7) |
| E.164 Mobile Normalization | ✅ COMPLETED | `test-ai-customer-onboarding.ts` (Scenarios 4-6) |
| Dual Consent (Service vs Marketing) | ✅ COMPLETED | `test-ai-customer-onboarding.ts` (Scenarios 9-10) |
| Unconsented Browsing Support | ✅ COMPLETED | `test-ai-customer-onboarding.ts` (Scenario 11) |
| Returning Customer Recognition | ✅ COMPLETED | `test-ai-customer-onboarding.ts` (Scenario 15) |
| Duplicate Lead Prevention | ✅ COMPLETED | `test-ai-customer-onboarding.ts` (Scenario 16) |
| Interruption Handling | ✅ COMPLETED | `test-ai-customer-onboarding.ts` (Scenario 18) |
| Multilingual (EN, HI, Hinglish) | ✅ COMPLETED | `test-ai-customer-onboarding.ts` (Scenario 19) |

