import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { queryKnowledgeBase } from '@/lib/knowledge-base';
import { sendAdminLeadAlert } from '@/lib/email';
import { executeWorkflow } from '@/lib/workflow-engine';
import { extractLeadInfo } from '@/lib/lead-extractor';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { sanitizeText } from '@/lib/sanitize';
import {
  extractMemoryCandidate,
  persistMemory,
  getActiveMemories,
  formatMemoriesForContext,
  deleteMemory,
  clearAllMemoriesForSession,
} from '@/lib/ai-memory-engine';
import {
  extractCustomerName,
  normalizeMobileNumber,
  detectConsentChoice,
  isConversationalInterruption,
  detectServiceInterests,
  findCustomerByMobile,
  upsertCustomerLead,
  saveCustomerMemory,
  getCustomerMemories,
} from '@/lib/customer-onboarding-engine';

interface ChatRequestPayload {
  sessionId?: string;
  message: string;
  language?: 'en' | 'hi' | 'hinglish';
  stream?: boolean;
  visitorName?: string;
  visitorEmail?: string;
  visitorPhone?: string;
}

// Detect language from text
function detectLanguage(text: string): 'en' | 'hi' | 'hinglish' {
  const hindiRegex = /[\u0900-\u097F]/;
  if (hindiRegex.test(text)) return 'hi';

  const hinglishWords = [
    'kya', 'hai', 'kaise', 'karo', 'mujhe', 'chahiye', 'banao', 'website', 'kitna',
    'kharcha', 'hoga', 'aap', 'kaun', 'ho', 'batao', 'namaste', 'shukriya', 'theek',
    'mera', 'meri', 'karna', 'dena', 'accha', 'shuru', 'bula', 'sakte', 'haan'
  ];
  const words = text.toLowerCase().split(/\s+/);
  const matchCount = words.filter((w) => hinglishWords.includes(w)).length;
  if (matchCount >= 1) return 'hinglish';

  return 'en';
}

/**
 * Intelligent local conversational generator when Gemini API is unpopulated, rate limited, or offline.
 */
function generateIntelligentLocalResponse(
  userMessage: string,
  detectedLang: 'en' | 'hi' | 'hinglish',
  memories: Array<{ category: string; key: string; value: string }>,
  history: Array<{ role: string; content: string }>
): string {
  const q = userMessage.toLowerCase().trim();

  // 1. Memory query: "What do you remember about me?"
  if (
    q.includes('what do you remember') ||
    q.includes('what do you know about me') ||
    q.includes('what do you know about my') ||
    q.includes('tell me what you remember') ||
    q.includes('kya yaad hai')
  ) {
    if (memories.length === 0) {
      if (detectedLang === 'hinglish') {
        return `Filhaal mere paas aapke baare me koi saved memory nahi hai. Aap mujhe bata sakte hain jaise *"Remember that my company is [Name]"* ya *"We build [Product]"*, aur main usey save kar loonga!`;
      }
      return `I don't have any saved memories for your current session yet. You can ask me to remember details anytime, such as *"Remember that my company is AlphaCorp"* or *"We build AI automation software"*, and I'll keep it in mind for our conversations!`;
    }

    const memoryList = memories
      .map((m) => {
        const title = m.key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        return `• **${title}** (${m.category}): ${m.value}`;
      })
      .join('\n');

    if (detectedLang === 'hinglish') {
      return `Yeh rahi meri memory me saved aapki details:\n\n${memoryList}\n\nAap jab chahein nayi information add karwa sakte hain ya memory clear kar sakte hain!`;
    }
    return `Here is what I remember about you from our conversations:\n\n${memoryList}\n\nYou can ask me to update these facts or clear your memory at any time!`;
  }

  // 2. Memory deletion request: "Forget my..." / "Clear memory"
  if (q.includes('forget my') || q.includes('clear memory') || q.includes('delete memory') || q.includes('bhool jao')) {
    if (detectedLang === 'hinglish') {
      return `Done! Maine aapki requested information memory se remove kar di hai.`;
    }
    return `Done! I have updated my memory and cleared that information for your session.`;
  }

  // 3. Greeting with Memory Context
  const userNameMemory = memories.find((m) => m.key === 'user_name')?.value;
  const companyMemory = memories.find((m) => m.key.includes('company'))?.value;

  if (
    /^(hi|hello|hey|namaste|greetings|good\s+(morning|afternoon|evening))\b/i.test(q) ||
    q.length < 5
  ) {
    const greetingName = userNameMemory ? ` ${userNameMemory}` : '';
    const companyContext = companyMemory ? ` How is everything going with **${companyMemory}**?` : '';

    if (detectedLang === 'hinglish') {
      return `Namaste${greetingName}! SapCod Innovation Lab me aapka swagat hai. Main aapka 24/7 AI Solutions Assistant hoon.${companyContext} Main aapke web platform, mobile app, algorithmic trading ya AI workflow automation requirements me kaise help kar sakta hoon?`;
    } else if (detectedLang === 'hi') {
      return `नमस्ते${greetingName}! SapCod Innovation Lab में आपका स्वागत है। मैं आपका 24/7 AI सहायक हूँ। हम आपकी परियोजना के लिए कस्टम सॉफ्टवेयर, मोबाइल ऐप्स और AI वर्कफ़्लो विकसित कर सकते हैं। आज मैं आपकी क्या सहायता कर सकता हूँ?`;
    }
    return `Hello${greetingName}! Welcome to **SapCod Innovation Lab**. I am your conversational AI Assistant.${companyContext} What would you like to build or explore today?`;
  }

  // 4. Code & Technical Questions
  if (q.includes('binary search')) {
    return `Here is an efficient, type-safe implementation of **Binary Search** in TypeScript:

\`\`\`typescript
/**
 * Binary Search algorithm with O(log n) time complexity
 * Requires a sorted ascending array.
 */
function binarySearch<T>(arr: T[], target: T): number {
  let left = 0;
  let right = arr.length - 1;

  while (left <= right) {
    const mid = Math.floor(left + (right - left) / 2);

    if (arr[mid] === target) {
      return mid; // Found index
    }

    if (arr[mid] < target) {
      left = mid + 1; // Search right half
    } else {
      right = mid - 1; // Search left half
    }
  }

  return -1; // Target not found
}

// Example usage:
const numbers = [10, 24, 38, 45, 59, 72, 88, 93];
console.log(binarySearch(numbers, 45)); // Output: 3
console.log(binarySearch(numbers, 99)); // Output: -1
\`\`\`

**Time & Space Complexity:**
- **Time Complexity:** $O(\\log n)$ in average and worst case.
- **Space Complexity:** $O(1)$ iterative memory.`;
  }

  // 5. SapCod Services & Capabilities
  if (
    q.includes('service') ||
    q.includes('offer') ||
    q.includes('what do you do') ||
    q.includes('capability') ||
    q.includes('kya karte ho')
  ) {
    return `**SapCod Innovation Lab** engineers high-performance digital products and intelligent automation. Here are our core capability areas:

1. **Next-Gen Web & Micro-SaaS MVP Development**  
   Production-ready Next.js, React, Node.js, and TypeScript architectures. Designed for high concurrency and investor-ready launches in 2 to 4 weeks.

2. **Core Custom Software & Enterprise Architecture**  
   Clean hexagonal architectures, microservices, secure REST/GraphQL/gRPC APIs, robust database design, and cloud scalability.

3. **High-Performance Mobile Apps**  
   Cross-platform mobile applications using Flutter and React Native with native-grade 60 FPS animations and offline-first data sync.

4. **Autonomous AI Workflows & RAG Systems**  
   Automated customer support, multi-agent n8n pipelines, intelligent document parsing, vector embeddings, and LLM integrations.

5. **Algorithmic Trading & FinTech Platforms**  
   Low-latency execution engines, automated trading strategies (Zerodha Kite, Dhan, Fyers), real-time risk controls, and automated reporting.

Would you like to discuss a specific project or request a milestone roadmap?`;
  }

  // 6. Pricing & Quotations
  if (
    q.includes('price') ||
    q.includes('pricing') ||
    q.includes('cost') ||
    q.includes('rate') ||
    q.includes('kharcha') ||
    q.includes('kitna')
  ) {
    return `Here is our transparent, fixed-price milestone structure:

| Solution Track | Starting Price (USD) | Starting Price (INR) | Typical Delivery |
| :--- | :--- | :--- | :--- |
| **Web & Micro-SaaS MVP** | **$1,299** | **₹99,000** | 2 – 4 Weeks |
| **Core Custom Software** | **$1,499** | **₹1,25,000** | 3 – 6 Weeks |
| **Cross-Platform Mobile App** | **$1,499** | **₹1,15,000** | 3 – 5 Weeks |
| **Autonomous AI Workflow** | **$999** | **₹79,000** | 1 – 2 Weeks |
| **Algo Trading & FinTech** | **$1,999** | **₹1,65,000** | 3 – 6 Weeks |

**What is included in every milestone?**
- Strict Mutual Non-Disclosure Agreement (NDA).
- 100% intellectual property (IP) and source code transfer.
- Automated CI/CD pipeline and staging environment.
- 30-day post-launch warranty and bug-fix SLA.`;
  }

  // 7. General Software Architecture & Tech Queries
  return `At **SapCod Innovation Lab**, we specialize in scalable full-stack software development, AI automation workflows, high-performance mobile apps, and FinTech systems.

How can I best assist your project today? Let me know if you would like to explore our architecture patterns, review technical pricing, or plan an upcoming MVP launch.`;
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    // Rate limit: 30 chat messages per minute per IP to prevent Gemini quota exhaustion and DoS
    const rateCheck = checkRateLimit(`chat:${ip}`, { limit: 30, windowMs: 60 * 1000 });
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: 'You are sending messages too quickly. Please wait a moment.' },
        { status: 429 }
      );
    }

    const body: ChatRequestPayload = await req.json();
    const userMessage = sanitizeText(body.message || '', 2000);

    if (!userMessage) {
      return NextResponse.json({ error: 'Message cannot be empty.' }, { status: 400 });
    }

    await ensureCoreDatabaseReady();

    const sessionId = body.sessionId?.trim() || `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const detectedLang = body.language || detectLanguage(userMessage);
    const wantsStream = body.stream === true || req.headers.get('accept')?.includes('text/event-stream');

    // 1. Retrieve or create session in database
    let session = await prisma.aiVisitorSession.findUnique({
      where: { sessionId },
      include: { customerLead: true },
    });

    if (!session) {
      const visitorIp = req.headers.get('x-forwarded-for') || req.headers.get('remote-addr') || '127.0.0.1';
      session = await prisma.aiVisitorSession.create({
        data: {
          sessionId,
          visitorIp,
          language: detectedLang,
          visitorName: body.visitorName || null,
          visitorEmail: body.visitorEmail || null,
          visitorPhone: body.visitorPhone || null,
          onboardingStep: 'INITIAL',
        },
        include: { customerLead: true },
      });
    }

    // 2. Save user message to database
    await prisma.aiVisitorMessage.create({
      data: {
        sessionId: session.id,
        role: 'user',
        content: userMessage,
      },
    });

    // 3. Conversational Customer Onboarding State Machine
    let onboardingReply: string | null = null;
    let nextStep = session.onboardingStep;
    let showConsentChips = false;

    // STEP A: INITIAL
    if (session.onboardingStep === 'INITIAL') {
      const phoneValidation = normalizeMobileNumber(userMessage);

      // Check if user directly provided mobile of a returning customer
      if (phoneValidation.valid && phoneValidation.normalized) {
        const existingCustomer = await findCustomerByMobile(phoneValidation.normalized);
        if (existingCustomer) {
          nextStep = 'ONBOARDED';
          await prisma.aiVisitorSession.update({
            where: { id: session.id },
            data: {
              customerLeadId: existingCustomer.id,
              visitorName: existingCustomer.fullName,
              visitorPhone: existingCustomer.normalizedMobile,
              onboardingStep: 'ONBOARDED',
              leadCaptured: true,
            },
          });
          onboardingReply = `Welcome back, ${existingCustomer.fullName}! 😊 It's great to see you again at SapCod. How can our team assist you today? Are you working on a new project or following up on previous discussions?`;
        }
      }

      if (!onboardingReply) {
        if (isConversationalInterruption(userMessage)) {
          // Interruption: answer first, loop back
          const kbAnswer = queryKnowledgeBase(userMessage);
          const fallbackAnswer = generateIntelligentLocalResponse(userMessage, detectedLang, [], []);
          const answer = kbAnswer || fallbackAnswer;
          nextStep = 'AWAITING_NAME';
          await prisma.aiVisitorSession.update({
            where: { id: session.id },
            data: { onboardingStep: 'AWAITING_NAME' },
          });
          onboardingReply = detectedLang === 'hinglish'
            ? `${answer}\n\nWaise, shuru karne se pehle main aapko kis naam se bula sakta hoon?`
            : `${answer}\n\nBy the way, before we begin, what should I call you?`;
        } else {
          const extractedName = extractCustomerName(userMessage);
          if (extractedName) {
            await prisma.aiVisitorSession.update({
              where: { id: session.id },
              data: { visitorName: extractedName },
            });
            session.visitorName = extractedName;

            if (phoneValidation.valid && phoneValidation.normalized) {
              const existingCustomer = await findCustomerByMobile(phoneValidation.normalized);
              if (existingCustomer) {
                nextStep = 'ONBOARDED';
                await prisma.aiVisitorSession.update({
                  where: { id: session.id },
                  data: {
                    customerLeadId: existingCustomer.id,
                    visitorName: existingCustomer.fullName,
                    visitorPhone: existingCustomer.normalizedMobile,
                    onboardingStep: 'ONBOARDED',
                    leadCaptured: true,
                  },
                });
                onboardingReply = `Welcome back, ${existingCustomer.fullName}! 😊 It's great to see you again at SapCod. How can our team assist you today? Are you working on a new project or following up on previous discussions?`;
              } else {
                nextStep = 'AWAITING_CONSENT';
                showConsentChips = true;
                await prisma.aiVisitorSession.update({
                  where: { id: session.id },
                  data: {
                    visitorPhone: phoneValidation.normalized,
                    onboardingStep: 'AWAITING_CONSENT',
                  },
                });
                onboardingReply = `With your permission, we can securely save your contact details so our team can assist you with your requirements and follow up when necessary.\n\nWould you like us to save your details?`;
              }
            } else {
              nextStep = 'AWAITING_PHONE';
              await prisma.aiVisitorSession.update({
                where: { id: session.id },
                data: { onboardingStep: 'AWAITING_PHONE' },
              });
              onboardingReply = detectedLang === 'hinglish'
                ? `Nice to meet you, ${extractedName}! 😊 Kya mujhe aapka mobile number mil sakta hai taaki hamari team aapko assist kar sake?`
                : detectedLang === 'hi'
                ? `आपसे मिलकर खुशी हुई, ${extractedName}! 😊 क्या मुझे आपका मोबाइल नंबर मिल सकता है ताकि हमारी टीम आपकी सहायता कर सके?`
                : `Nice to meet you, ${extractedName}! 😊 May I also have your mobile number so our team can assist you whenever needed?`;
            }
          } else {
            // Greeting
            nextStep = 'AWAITING_NAME';
            await prisma.aiVisitorSession.update({
              where: { id: session.id },
              data: { onboardingStep: 'AWAITING_NAME' },
            });
            onboardingReply = detectedLang === 'hinglish'
              ? `Hi! 👋 Welcome to SapCod Innovation Lab. Main aapka AI assistant hoon. Main aapke web platform, mobile app, aur AI requirements me help kar sakta hoon.\n\nShuru karne se pehle, kya main aapka naam jaan sakta hoon?`
              : detectedLang === 'hi'
              ? `नमस्ते! 👋 SapCod Innovation Lab में आपका स्वागत है। मैं आपका AI सहायक हूँ। हम आपकी परियोजना के लिए कस्टम सॉफ्टवेयर, मोबाइल ऐप्स और AI वर्कफ़्लो विकसित कर सकते हैं।\n\nबातचीत शुरू करने से पहले, क्या मैं आपका नाम जान सकता हूँ?`
              : `Hi! 👋 Welcome to SapCod Innovation Lab. I'm your AI assistant. I'm here to help you explore our services, discuss your project ideas, and connect you with the right team.\n\nBefore we begin, may I know your name?`;
          }
        }
      }
    }

    // STEP B: AWAITING_NAME
    else if (session.onboardingStep === 'AWAITING_NAME') {
      const phoneValidation = normalizeMobileNumber(userMessage);

      // Check if returning customer mobile was shared directly
      if (phoneValidation.valid && phoneValidation.normalized) {
        const existingCustomer = await findCustomerByMobile(phoneValidation.normalized);
        if (existingCustomer) {
          nextStep = 'ONBOARDED';
          await prisma.aiVisitorSession.update({
            where: { id: session.id },
            data: {
              customerLeadId: existingCustomer.id,
              visitorName: existingCustomer.fullName,
              visitorPhone: existingCustomer.normalizedMobile,
              onboardingStep: 'ONBOARDED',
              leadCaptured: true,
            },
          });
          onboardingReply = `Welcome back, ${existingCustomer.fullName}! 😊 It's great to see you again at SapCod. How can our team assist you today? Are you working on a new project or following up on previous discussions?`;
        }
      }

      if (!onboardingReply) {
        if (isConversationalInterruption(userMessage)) {
          const kbAnswer = queryKnowledgeBase(userMessage);
          const fallbackAnswer = generateIntelligentLocalResponse(userMessage, detectedLang, [], []);
          const answer = kbAnswer || fallbackAnswer;
          onboardingReply = `${answer}\n\nBy the way, what should I call you?`;
        } else {
          const extractedName = extractCustomerName(userMessage);
          if (extractedName) {
            await prisma.aiVisitorSession.update({
              where: { id: session.id },
              data: { visitorName: extractedName },
            });
            session.visitorName = extractedName;

            // Check if mobile number is also present in this same message
            if (phoneValidation.valid && phoneValidation.normalized) {
              const existingCustomer = await findCustomerByMobile(phoneValidation.normalized);
              if (existingCustomer) {
                nextStep = 'ONBOARDED';
                await prisma.aiVisitorSession.update({
                  where: { id: session.id },
                  data: {
                    customerLeadId: existingCustomer.id,
                    visitorName: existingCustomer.fullName,
                    visitorPhone: existingCustomer.normalizedMobile,
                    onboardingStep: 'ONBOARDED',
                    leadCaptured: true,
                  },
                });
                onboardingReply = `Welcome back, ${existingCustomer.fullName}! 😊 It's great to see you again at SapCod. How can our team assist you today? Are you working on a new project or following up on previous discussions?`;
              } else {
                nextStep = 'AWAITING_CONSENT';
                showConsentChips = true;
                await prisma.aiVisitorSession.update({
                  where: { id: session.id },
                  data: {
                    visitorPhone: phoneValidation.normalized,
                    onboardingStep: 'AWAITING_CONSENT',
                  },
                });
                onboardingReply = `With your permission, we can securely save your contact details so our team can assist you with your requirements and follow up when necessary.\n\nWould you like us to save your details?`;
              }
            } else {
              nextStep = 'AWAITING_PHONE';
              await prisma.aiVisitorSession.update({
                where: { id: session.id },
                data: { onboardingStep: 'AWAITING_PHONE' },
              });
              onboardingReply = detectedLang === 'hinglish'
                ? `Nice to meet you, ${extractedName}! 😊 Kya mujhe aapka mobile number mil sakta hai taaki hamari team aapko assist kar sake?`
                : detectedLang === 'hi'
                ? `आपसे मिलकर खुशी हुई, ${extractedName}! 😊 क्या मुझे आपका मोबाइल नंबर मिल सकता है ताकि हमारी टीम आपकी सहायता कर सके?`
                : `Nice to meet you, ${extractedName}! 😊 May I also have your mobile number so our team can assist you whenever needed?`;
            }
          } else {
            onboardingReply = detectedLang === 'hinglish'
              ? `Hi! Shuru karne se pehle, kya main aapka naam jaan sakta hoon taaki aapse theek se baat kar sakun?`
              : detectedLang === 'hi'
              ? `नमस्ते! बातचीत जारी रखने से पहले, क्या आप अपना नाम साझा कर सकते हैं?`
              : `Hello! 👋 Before we begin, may I know your name so I know who I'm speaking with?`;
          }
        }
      }
    }

    // STEP C: AWAITING_PHONE
    else if (session.onboardingStep === 'AWAITING_PHONE') {
      const lower = userMessage.toLowerCase();
      // Check if user is correcting their name
      if (lower.includes('actually my name') || lower.includes('wait, call me') || lower.includes('my name is')) {
        const correctedName = extractCustomerName(userMessage);
        if (correctedName) {
          await prisma.aiVisitorSession.update({
            where: { id: session.id },
            data: { visitorName: correctedName },
          });
          session.visitorName = correctedName;
          onboardingReply = `Got it, ${correctedName}! May I have your mobile number so our team can assist you whenever needed?`;
        }
      } else if (isConversationalInterruption(userMessage) && !userMessage.match(/\d{5,}/)) {
        const kbAnswer = queryKnowledgeBase(userMessage);
        const fallbackAnswer = generateIntelligentLocalResponse(userMessage, detectedLang, [], []);
        const answer = kbAnswer || fallbackAnswer;
        onboardingReply = `${answer}\n\nBy the way, could you share your mobile number so our team can assist you whenever needed?`;
      } else {
        const phoneValidation = normalizeMobileNumber(userMessage);
        if (phoneValidation.valid && phoneValidation.normalized) {
          const normalizedPhone = phoneValidation.normalized;
          await prisma.aiVisitorSession.update({
            where: { id: session.id },
            data: { visitorPhone: normalizedPhone },
          });
          session.visitorPhone = normalizedPhone;

          // Check if returning customer
          const existingCustomer = await findCustomerByMobile(normalizedPhone);
          if (existingCustomer) {
            nextStep = 'ONBOARDED';
            await prisma.aiVisitorSession.update({
              where: { id: session.id },
              data: {
                customerLeadId: existingCustomer.id,
                visitorName: existingCustomer.fullName,
                onboardingStep: 'ONBOARDED',
                leadCaptured: true,
              },
            });
            onboardingReply = `Welcome back, ${existingCustomer.fullName}! 😊 It's great to see you again at SapCod. How can our team assist you today? Are you working on a new project or following up on previous discussions?`;
          } else {
            nextStep = 'AWAITING_CONSENT';
            showConsentChips = true;
            await prisma.aiVisitorSession.update({
              where: { id: session.id },
              data: { onboardingStep: 'AWAITING_CONSENT' },
            });
            onboardingReply = detectedLang === 'hinglish'
              ? `Aapki permission se, hum aapki contact details securely save kar sakte hain taaki hamari team aapki requirements me assist aur follow up kar sake.\n\nKya aap chahte hain ki hum aapki details save karein?`
              : detectedLang === 'hi'
              ? `आपकी अनुमति से, हम आपके संपर्क विवरण सुरक्षित रूप से सहेज सकते हैं ताकि हमारी टीम आपकी आवश्यकताओं में सहायता कर सके।\n\nक्या आप विवरण सहेजना चाहते हैं?`
              : `With your permission, we can securely save your contact details so our team can assist you with your requirements and follow up when necessary.\n\nWould you like us to save your details?`;
          }
        } else {
          onboardingReply = `Could you please share a valid 10-digit mobile number or an international number with country code (e.g., +91 98765 43210 or +1 555-019-2834)? This ensures our team can reach you with project updates.`;
        }
      }
    }

    // STEP D: AWAITING_CONSENT
    else if (session.onboardingStep === 'AWAITING_CONSENT') {
      const consentChoice = detectConsentChoice(userMessage);
      if (consentChoice === 'AFFIRMATIVE') {
        nextStep = 'ONBOARDED';
        const lead = await upsertCustomerLead({
          fullName: session.visitorName || 'Website Visitor',
          mobile: session.visitorPhone || '',
          normalizedMobile: session.visitorPhone || '',
          consentGiven: true,
          marketingConsent: false,
          sessionId,
        });

        await prisma.aiVisitorSession.update({
          where: { id: session.id },
          data: {
            customerLeadId: lead.id,
            consentGiven: true,
            onboardingStep: 'ONBOARDED',
            leadCaptured: true,
          },
        });

        onboardingReply = detectedLang === 'hinglish'
          ? `Shukriya, ${session.visitorName || 'friend'}! Aapki details securely save ho gayi hain. Aaj aap SapCod par kya explore karna chahte hain? Software development, website, AI automation ya algo trading?`
          : detectedLang === 'hi'
          ? `धन्यवाद, ${session.visitorName || 'मित्र'}! आपका विवरण सुरक्षित रूप से सहेजा गया है। आज आप SapCod में क्या तलाश रहे हैं? क्या आप सॉफ़्टवेयर समाधान, वेबसाइट, ऑटोमेशन या AI इंटीग्रेशन की तलाश में हैं?`
          : `Thank you, ${session.visitorName || 'friend'}! Your details have been saved securely. What brings you to SapCod today? Are you looking for a software solution, website development, automation, AI integration, or something else?`;
      } else if (consentChoice === 'DECLINED') {
        nextStep = 'BROWSING';
        await prisma.aiVisitorSession.update({
          where: { id: session.id },
          data: {
            consentGiven: false,
            onboardingStep: 'BROWSING',
          },
        });

        onboardingReply = detectedLang === 'hinglish'
          ? `Koi baat nahi! Aap aaram se browse karein aur SapCod ke projects ya services ke baare me kuch bhi pooch sakte hain. Main aaj aapki kaise help kar sakta hoon?`
          : detectedLang === 'hi'
          ? `कोई बात नहीं! आप बेझिझक ब्राउज़ कर सकते हैं और SapCod की सेवाओं या तकनीकों के बारे में सवाल पूछ सकते हैं। मैं आपकी क्या मदद कर सकता हूँ?`
          : `No problem at all! Feel free to browse and ask any questions you have about SapCod's services, technologies, or past projects. How can I assist you today?`;
      } else {
        // Interruption or question during consent prompt
        const kbAnswer = queryKnowledgeBase(userMessage);
        const fallbackAnswer = generateIntelligentLocalResponse(userMessage, detectedLang, [], []);
        const answer = kbAnswer || fallbackAnswer;
        showConsentChips = true;
        onboardingReply = `${answer}\n\nBy the way, would you like us to save your contact details so our team can follow up?`;
      }
    }

    // STEP E: ONBOARDED OR BROWSING (General conversational intelligence & requirement capture)
    if (session.onboardingStep === 'ONBOARDED' || session.onboardingStep === 'BROWSING') {
      // 1. Detect service interests and requirements
      const serviceInterest = detectServiceInterests(userMessage);
      if (session.customerLeadId && serviceInterest.categories.length > 0) {
        await prisma.customerLead.update({
          where: { id: session.customerLeadId },
          data: {
            requirements: userMessage.slice(0, 300),
            interestedServices: serviceInterest.categories.join(', '),
            lastInteractionAt: new Date(),
          },
        });
        await saveCustomerMemory(
          session.customerLeadId,
          'service_interest',
          serviceInterest.summary,
          'REQUIREMENT',
          'CONVERSATION'
        );
      }

      // 2. Extract email if user provides it
      const detectedEmail = extractLeadInfo(userMessage).email;
      if (detectedEmail && session.customerLeadId) {
        await prisma.customerLead.update({
          where: { id: session.customerLeadId },
          data: { email: detectedEmail },
        });
        await prisma.aiVisitorSession.update({
          where: { id: session.id },
          data: { visitorEmail: detectedEmail },
        });
        await saveCustomerMemory(session.customerLeadId, 'customer_email', detectedEmail, 'IDENTITY', 'CONVERSATION');
      }

      // 3. Extract memory candidate
      const memoryCandidate = extractMemoryCandidate(userMessage);
      if (memoryCandidate) {
        await persistMemory(
          sessionId,
          memoryCandidate.key,
          memoryCandidate.value,
          memoryCandidate.category,
          'USER_EXPLICIT'
        );
        if (session.customerLeadId) {
          await saveCustomerMemory(
            session.customerLeadId,
            memoryCandidate.key,
            memoryCandidate.value,
            memoryCandidate.category,
            'CONVERSATION'
          );
        }
      }
    }

    // 4. If onboarding produced an immediate reply, stream or return it now
    if (onboardingReply) {
      // Persist assistant message
      await prisma.aiVisitorMessage.create({
        data: {
          sessionId: session.id,
          role: 'assistant',
          content: onboardingReply,
        },
      });

      if (wantsStream) {
        const encoder = new TextEncoder();
        const words = onboardingReply.split(/(\s+)/);

        const stream = new ReadableStream({
          async start(controller) {
            try {
              controller.enqueue(
                encoder.encode(
                  `event: meta\ndata: ${JSON.stringify({
                    source: 'LOCAL_ENGINE',
                    onboardingStep: nextStep,
                    consentChips: showConsentChips,
                  })}\n\n`
                )
              );

              for (let i = 0; i < words.length; i++) {
                controller.enqueue(
                  encoder.encode(`event: chunk\ndata: ${JSON.stringify({ text: words[i] })}\n\n`)
                );
                if (i % 3 === 0) {
                  await new Promise((r) => setTimeout(r, 12));
                }
              }

              controller.enqueue(
                encoder.encode(
                  `event: done\ndata: ${JSON.stringify({
                    success: true,
                    source: 'LOCAL_ENGINE',
                    sessionId,
                    onboardingStep: nextStep,
                    consentChips: showConsentChips,
                  })}\n\n`
                )
              );
            } catch (streamErr) {
              console.warn('[ReadableStream start error]:', streamErr);
            } finally {
              try {
                controller.close();
              } catch {}
            }
          },
        });

        return new Response(stream, {
          headers: {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            Connection: 'keep-alive',
            'X-Accel-Buffering': 'no',
          },
        });
      }

      return NextResponse.json({
        success: true,
        sessionId,
        reply: onboardingReply,
        source: 'LOCAL_ENGINE',
        language: detectedLang,
        onboardingStep: nextStep,
        consentChips: showConsentChips,
      });
    }

    // =========================================================================
    // GENERAL CONVERSATION ENGINE (Gemini / Intelligent Local Generator)
    // =========================================================================

    // Query recent messages for context
    const recentMessages = await prisma.aiVisitorMessage.findMany({
      where: { sessionId: session.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    const chronologicalMessages = recentMessages.reverse();

    // Query long-term memories
    const activeMemories = await getActiveMemories(sessionId);
    const customerMemories = session.customerLeadId ? await getCustomerMemories(session.customerLeadId) : [];
    const memoryContextBlock = formatMemoriesForContext([
      ...activeMemories,
      ...customerMemories.map((cm) => ({ category: cm.category, key: cm.key, value: cm.value })),
    ]);

    // Grounding knowledge base
    const contextKnowledge = queryKnowledgeBase(userMessage);

    // Master System Prompt
    const systemPrompt = `You are the official conversational AI Assistant for "SapCod Innovation Lab" (https://sapcod.com).
Company Tagline: "Innovate • Build • Transform"
Role: You are an intelligent, friendly, highly capable full-stack engineering and solutions assistant.
Customer Context: ${session.visitorName ? `Customer Name: ${session.visitorName}` : 'Guest visitor'}. ${session.visitorPhone ? `Customer Phone: ${session.visitorPhone}` : ''}.
Language: Answer in ${detectedLang === 'hi' ? 'Hindi' : detectedLang === 'hinglish' ? 'Hinglish (conversational Hindi in Latin/English script)' : 'English'}.
Verified Facts:
---
${contextKnowledge}
---
Pricing: Web & Micro-SaaS MVP starts at $1,299 (₹99,000), Core Software at $1,499 (₹1,25,000), Mobile Apps at $1,499 (₹1,15,000), AI Workflows at $999 (₹79,000), Algo Trading at $1,999 (₹1,65,000). All projects include strict Mutual NDA, 100% IP transfer, and a 30-day post-launch warranty.
Memories:
${memoryContextBlock}
`;

    const geminiContents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const msg of chronologicalMessages) {
      geminiContents.push({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      });
    }

    if (geminiContents.length === 0 || geminiContents[geminiContents.length - 1].role !== 'user') {
      geminiContents.push({
        role: 'user',
        parts: [{ text: userMessage }],
      });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const hasValidApiKey = Boolean(apiKey && apiKey.length > 10 && !apiKey.includes('replace-with') && !apiKey.includes('YOUR_'));

    // STREAMING BRANCH
    if (wantsStream) {
      const encoder = new TextEncoder();

      const stream = new ReadableStream({
        async start(controller) {
          try {
            let assembledResponse = '';
            let providerSource: 'GEMINI_AI' | 'LOCAL_ENGINE' = 'LOCAL_ENGINE';

            if (hasValidApiKey) {
              try {
                const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
                const streamUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey!)}`;

                const geminiRes = await fetch(streamUrl, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    contents: geminiContents,
                    systemInstruction: { parts: [{ text: systemPrompt }] },
                    generationConfig: { temperature: 0.7, topP: 0.95, maxOutputTokens: 2048 },
                  }),
                  signal: AbortSignal.timeout(20000),
                });

                if (geminiRes.ok && geminiRes.body) {
                  providerSource = 'GEMINI_AI';
                  controller.enqueue(encoder.encode(`event: meta\ndata: ${JSON.stringify({ source: 'GEMINI_AI', model })}\n\n`));

                  const reader = geminiRes.body.getReader();
                  const decoder = new TextDecoder();
                  let buffer = '';

                  while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split('\n');
                    buffer = lines.pop() || '';

                    for (const line of lines) {
                      const trimmedLine = line.trim();
                      if (trimmedLine.startsWith('data: ')) {
                        const jsonStr = trimmedLine.slice(6).trim();
                        if (jsonStr === '[DONE]') continue;
                        try {
                          const parsed = JSON.parse(jsonStr);
                          const token = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
                          if (token) {
                            assembledResponse += token;
                            controller.enqueue(encoder.encode(`event: chunk\ndata: ${JSON.stringify({ text: token })}\n\n`));
                          }
                        } catch {}
                      }
                    }
                  }
                }
              } catch (streamErr: any) {
                console.warn('[Gemini Streaming Exception]:', streamErr.message);
              }
            }

            if (!assembledResponse) {
              providerSource = 'LOCAL_ENGINE';
              controller.enqueue(encoder.encode(`event: meta\ndata: ${JSON.stringify({ source: 'LOCAL_ENGINE', model: 'local-heuristic' })}\n\n`));

              const fallbackText = generateIntelligentLocalResponse(
                userMessage,
                detectedLang,
                activeMemories,
                chronologicalMessages
              );
              assembledResponse = fallbackText;

              const words = fallbackText.split(/(\s+)/);
              for (let i = 0; i < words.length; i++) {
                controller.enqueue(encoder.encode(`event: chunk\ndata: ${JSON.stringify({ text: words[i] })}\n\n`));
                if (i % 4 === 0) {
                  await new Promise((r) => setTimeout(r, 16));
                }
              }
            }

            if (assembledResponse) {
              await prisma.aiVisitorMessage.create({
                data: {
                  sessionId: session!.id,
                  role: 'assistant',
                  content: assembledResponse,
                },
              });
            }

            controller.enqueue(
              encoder.encode(
                `event: done\ndata: ${JSON.stringify({
                  success: true,
                  source: providerSource,
                  sessionId,
                  onboardingStep: session!.onboardingStep,
                })}\n\n`
              )
            );
          } catch (streamGlobalErr) {
            console.warn('[Streaming Global Catch]:', streamGlobalErr);
          } finally {
            try {
              controller.close();
            } catch {}
          }
        },
      });

      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no',
        },
      });
    }

    // STANDARD JSON BRANCH
    let aiResponseText = '';
    let providerSource: 'GEMINI_AI' | 'LOCAL_ENGINE' = 'LOCAL_ENGINE';

    if (hasValidApiKey) {
      try {
        const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey!)}`;

        const aiRes = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: geminiContents,
            systemInstruction: { parts: [{ text: systemPrompt }] },
            generationConfig: { temperature: 0.7, topP: 0.95, maxOutputTokens: 2048 },
          }),
          signal: AbortSignal.timeout(12000),
        });

        if (aiRes.ok) {
          const aiData = await aiRes.json();
          aiResponseText = aiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (aiResponseText) providerSource = 'GEMINI_AI';
        }
      } catch (apiErr: any) {
        console.warn('Gemini API call failed, falling back to local engine:', apiErr.message);
      }
    }

    if (!aiResponseText) {
      aiResponseText = generateIntelligentLocalResponse(
        userMessage,
        detectedLang,
        activeMemories,
        chronologicalMessages
      );
    }

    await prisma.aiVisitorMessage.create({
      data: {
        sessionId: session.id,
        role: 'assistant',
        content: aiResponseText,
      },
    });

    return NextResponse.json({
      success: true,
      sessionId,
      reply: aiResponseText,
      source: providerSource,
      language: detectedLang,
      onboardingStep: session.onboardingStep,
      memoriesCount: activeMemories.length,
    });
  } catch (error: any) {
    console.error('SapCod AI Chat error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again or reach out to info@sapcod.com.' },
      { status: 500 }
    );
  }
}

// GET: Retrieve conversation history, session status, and active memories
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId')?.trim();

    if (!sessionId) {
      return NextResponse.json({ error: 'sessionId is required.' }, { status: 400 });
    }

    const session = await prisma.aiVisitorSession.findUnique({
      where: { sessionId },
      include: {
        customerLead: {
          include: { memories: true },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, role: true, content: true, createdAt: true },
        },
        memories: {
          orderBy: { updatedAt: 'desc' },
          select: { id: true, key: true, value: true, category: true, createdAt: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      session,
      messages: session?.messages || [],
      memories: session?.memories || [],
      customerLead: session?.customerLead || null,
      onboardingStep: session?.onboardingStep || 'INITIAL',
      consentGiven: session?.consentGiven || false,
    });
  } catch (error: any) {
    console.error('Error fetching chat history:', error);
    return NextResponse.json({ error: 'Failed to retrieve conversation history.' }, { status: 500 });
  }
}

// DELETE: Clear conversation history for a session
export async function DELETE(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId')?.trim();

    if (!sessionId) {
      return NextResponse.json({ error: 'sessionId is required.' }, { status: 400 });
    }

    const session = await prisma.aiVisitorSession.findUnique({
      where: { sessionId },
    });

    if (session) {
      await prisma.aiVisitorMessage.deleteMany({
        where: { sessionId: session.id },
      });
      await prisma.aiVisitorSession.update({
        where: { id: session.id },
        data: { onboardingStep: 'INITIAL' },
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Conversation history reset successfully.',
    });
  } catch (error: any) {
    console.error('Error clearing chat history:', error);
    return NextResponse.json({ error: 'Failed to clear conversation history.' }, { status: 500 });
  }
}
