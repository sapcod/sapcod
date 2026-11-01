import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { queryKnowledgeBase } from '@/lib/knowledge-base';
import { sendAdminLeadAlert } from '@/lib/email';
import { executeWorkflow } from '@/lib/workflow-engine';
import { extractLeadInfo } from '@/lib/lead-extractor';
import {
  extractMemoryCandidate,
  persistMemory,
  getActiveMemories,
  formatMemoriesForContext,
  deleteMemory,
  clearAllMemoriesForSession,
} from '@/lib/ai-memory-engine';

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
    'mera', 'meri', 'karna', 'dena', 'accha', 'shuru'
  ];
  const words = text.toLowerCase().split(/\s+/);
  const matchCount = words.filter((w) => hinglishWords.includes(w)).length;
  if (matchCount >= 1) return 'hinglish';

  return 'en';
}

/**
 * Intelligent local conversational generator when Gemini API is unpopulated, rate limited, or offline.
 * Produces high-quality, grounded markdown responses instead of repetitive canned strings.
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

  // 4. Code & Technical Questions (e.g. binary search, typescript, nextjs, react, api)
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
      return mid; // Found target at index mid
    } else if (arr[mid] < target) {
      left = mid + 1; // Search right half
    } else {
      right = mid - 1; // Search left half
    }
  }

  return -1; // Target not found
}

// Example usage:
const numbers = [10, 24, 38, 45, 67, 89, 99];
console.log(binarySearch(numbers, 45)); // Output: 3
console.log(binarySearch(numbers, 50)); // Output: -1
\`\`\`

Would you like me to adapt this for complex objects or explain recursive variants?`;
  }

  // 5. Pricing & Packages
  if (q.includes('price') || q.includes('cost') || q.includes('kharcha') || q.includes('rate') || q.includes('budget') || q.includes('quote')) {
    if (detectedLang === 'hinglish') {
      return `SapCod ke standard engineering packages completely transparent aur milestone-based hain:

• **Web & Micro-SaaS MVP**: $1,299 (~₹99,000) se shuru (3-5 weeks delivery). Next.js 15, React 19, Stripe/Razorpay dual payment integration.
• **Cross-Platform Mobile Apps**: $1,499 (~₹1,15,000) se shuru (4-6 weeks). Flutter & React Native with offline SQLite sync.
• **AI Autonomous Agents & Workflows**: $999 (~₹79,000) se shuru (2-4 weeks). n8n, custom LLM tool routing, CRM automation.
• **Algorithmic Trading Bridges**: $1,999 (~₹1,65,000) se shuru. Zerodha/AngelOne low-latency order execution.

Sabhi projects me **100% IP Transfer, Mutual NDA, aur 30-Day Free Warranty** included hoti hai.

Aapka project kis category me aata hai? Aap apna Email ya Mobile share kar sakte hain taaki humari team aapko tailored blueprint send kar sake.`;
    }
    return `At SapCod, our engineering packages are transparent, milestone-driven, and structured for fast time-to-market:

| Service Track | Starting Price | Typical Timeline | Core Technologies |
|---|---|---|---|
| **Web & Micro-SaaS MVP** | $1,299 (₹99,000) | 3-5 Weeks | Next.js 15, React 19, Tailwind, Stripe/Razorpay |
| **Mobile App Engineering** | $1,499 (₹1,15,000) | 4-6 Weeks | Flutter, React Native, SQLite Offline Sync |
| **AI Agents & n8n Workflows** | $999 (₹79,000) | 2-4 Weeks | Gemini/Claude LLMs, n8n, WhatsApp Bots |
| **Algo Trading & FinTech** | $1,999 (₹1,65,000) | 4-8 Weeks | Zerodha, AngelOne, Backtest Engine, WebSockets |

**Guaranteed Inclusions:**
1. **Strict Mutual NDA** signed before kickoff.
2. **100% Unconditional IP & Source Code Ownership** transferred to you.
3. **30-Day Complimentary Post-Launch Bug Warranty** with 99.9% uptime SLA.

Would you like to share your project goals or email to receive a detailed technical quote?`;
  }

  // 6. Services & Capabilities
  if (q.includes('service') || q.includes('what do you do') || q.includes('kya karte ho') || q.includes('build') || q.includes('capabilities')) {
    return `SapCod Innovation Lab is a full-stack digital engineering and AI systems firm:

1. **Custom Core Software & Enterprise Architecture**: High-concurrency microservices, distributed relational databases, and multi-tenant platforms.
2. **Next-Gen Web & Micro-SaaS MVPs**: Ultra-fast web applications built on Next.js 15, React 19, and Tailwind CSS.
3. **Cross-Platform Mobile Apps**: High-performance iOS and Android applications using Flutter and React Native.
4. **Autonomous AI Agents & Workflows**: Production-grade LLM routing, enterprise RAG knowledge bases, and self-hosted n8n automation.
5. **Algorithmic Trading & FinTech Infrastructure**: Low-latency execution engines, multi-broker connectivity, and risk management systems.

Which of these solutions aligns with your current technical roadmap?`;
  }

  // 7. General Knowledge / Follow-up fallback
  const lastUserTurn = history.filter((h) => h.role === 'user').slice(-2, -1)[0]?.content;
  const followUpContext = lastUserTurn ? `Regarding your earlier mention of "${lastUserTurn.slice(0, 50)}...", ` : '';

  if (detectedLang === 'hinglish') {
    return `${followUpContext}Aapka sawaal bilkul clear hai. SapCod Innovation Lab me hum cutting-edge technologies (Next.js, Python, Flutter, AI models) ke sath custom enterprise solutions build karte hain.\n\nAap mujhe apne specific technical requirements, project timeline ya budget ke baare me bata sakte hain, aur main aapko exact architecture aur roadmap suggest karunga!`;
  }

  return `${followUpContext}That is a great question. At SapCod Innovation Lab, we specialize in translating complex technical requirements into scalable, production-ready software systems.\n\nWhether you need assistance with software architecture, API design, AI automation pipelines, or estimating a project roadmap, I am here to help. Feel free to share more specific details or requirements!`;
}

export async function POST(req: NextRequest) {
  try {
    const body: ChatRequestPayload = await req.json();
    const userMessage = (body.message || '').trim();

    if (!userMessage) {
      return NextResponse.json({ error: 'Message cannot be empty.' }, { status: 400 });
    }

    const sessionId = body.sessionId?.trim() || `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const detectedLang = body.language || detectLanguage(userMessage);
    const wantsStream = body.stream === true || req.headers.get('accept')?.includes('text/event-stream');

    // 1. Retrieve or create session in database
    let session = await prisma.aiVisitorSession.findUnique({
      where: { sessionId },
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
        },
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

    // 3. Long-term Memory Extraction & Storage
    const memoryCandidate = extractMemoryCandidate(userMessage);
    if (memoryCandidate) {
      await persistMemory(
        sessionId,
        memoryCandidate.key,
        memoryCandidate.value,
        memoryCandidate.category,
        'USER_EXPLICIT'
      );
    }

    // Handle explicit memory removal requests ("forget my...", "clear memory")
    const lowerMsg = userMessage.toLowerCase();
    if (lowerMsg.includes('clear memory') || lowerMsg.includes('clear your memory') || lowerMsg.includes('delete all memories')) {
      await clearAllMemoriesForSession(sessionId);
    } else if (lowerMsg.includes('forget my company')) {
      const companyMems = await prisma.userMemory.findMany({
        where: { sessionId, key: { in: ['company_name', 'company_profile', 'business_focus'] } },
      });
      for (const m of companyMems) {
        await deleteMemory(m.id, sessionId);
      }
    }

    // 4. In-chat Lead Capture (Email & Phone detection)
    const detectedLead = extractLeadInfo(userMessage);
    const updatedEmail = body.visitorEmail || detectedLead.email || session.visitorEmail;
    const updatedPhone = body.visitorPhone || detectedLead.phone || session.visitorPhone;

    let leadCapturedNow = false;
    if ((updatedEmail && updatedEmail !== session.visitorEmail) || (updatedPhone && updatedPhone !== session.visitorPhone)) {
      leadCapturedNow = true;
      await prisma.aiVisitorSession.update({
        where: { id: session.id },
        data: {
          visitorEmail: updatedEmail,
          visitorPhone: updatedPhone,
          leadCaptured: true,
        },
      });

      // Background founder notification & CRM lead creation
      try {
        await sendAdminLeadAlert({
          type: '24/7 AI Chatbot Visitor Lead',
          senderName: session.visitorName || 'Website Chat Visitor',
          senderEmail: updatedEmail || 'Not provided',
          senderPhone: updatedPhone || undefined,
          details: `Chat Session: ${sessionId}\nLast Message: "${userMessage}"`,
        });

        if (updatedEmail) {
          const existingInq = await prisma.contactInquiry.findFirst({
            where: { email: updatedEmail },
          });

          if (!existingInq) {
            await prisma.contactInquiry.create({
              data: {
                name: session.visitorName || 'AI Chat Visitor',
                email: updatedEmail,
                phone: updatedPhone || null,
                subject: 'Inquiry via 24/7 AI Chatbot',
                message: `Lead captured via AI Assistant conversation.\nLast context: "${userMessage}"`,
                status: 'NEW',
              },
            });
          }
        }

        await executeWorkflow({
          workflowId: 'WF-001',
          workflowName: '24/7 AI Chatbot Lead Auto-Sync',
          triggerType: 'EVENT',
          payload: {
            sessionId,
            visitorName: session.visitorName,
            email: updatedEmail,
            phone: updatedPhone,
            message: userMessage,
          },
        });
      } catch (mailErr) {
        console.warn('Chat lead notification error non-fatal:', mailErr);
      }
    }

    // 5. Query Multi-Turn Conversational History (Last 10 messages)
    const recentMessages = await prisma.aiVisitorMessage.findMany({
      where: { sessionId: session.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    const chronologicalMessages = recentMessages.reverse();

    // 6. Retrieve Active Long-Term Memories
    const activeMemories = await getActiveMemories(sessionId);
    const memoryContextBlock = formatMemoriesForContext(activeMemories);

    // 7. Grounding with SapCod Knowledge Base
    const contextKnowledge = queryKnowledgeBase(userMessage);

    // 8. Assemble Master System Prompt
    const systemPrompt = `You are the official conversational AI Assistant for "SapCod Innovation Lab" (https://sapcod.com).
Company Tagline: "Innovate • Build • Transform"
Role: You are an intelligent, friendly, highly capable full-stack engineering and solutions assistant.
You possess broad general knowledge: you can write and explain code, discuss software architecture, answer general questions, brainstorm ideas, and draft content.
At the same time, you are deeply knowledgeable about SapCod's verified services, technology stacks, transparent pricing, and workflows.

RULES OF ENGAGEMENT:
1. Language: Answer in ${detectedLang === 'hi' ? 'Hindi' : detectedLang === 'hinglish' ? 'Hinglish (conversational Hindi in Latin/English script)' : 'English'}. Match the visitor's conversational style.
2. Verified Facts: When discussing SapCod, use the following verified facts:
---
${contextKnowledge}
---
3. Pricing Accuracy: Web & Micro-SaaS MVP starts at $1,299 (₹99,000), Core Software at $1,499 (₹1,25,000), Mobile Apps at $1,499 (₹1,15,000), AI Workflows at $999 (₹79,000), Algo Trading at $1,999 (₹1,65,000). All projects include strict Mutual NDA, 100% IP transfer, and a 30-day post-launch warranty.
4. General Inquiries: You are NOT restricted to only SapCod topics. Answer general programming, architecture, and technology questions accurately and clearly using code blocks where helpful.
5. In-Chat Lead Assistance: If the visitor expresses interest in building a project or requesting a quote, politely invite them to share their name, email, or WhatsApp number so our engineering team can send a detailed milestone proposal.
6. Memory Awareness:
${memoryContextBlock}
`;

    // Format Gemini contents payload with multi-turn context
    const geminiContents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

    for (const msg of chronologicalMessages) {
      geminiContents.push({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      });
    }

    // Ensure the last message is the current user message
    if (geminiContents.length === 0 || geminiContents[geminiContents.length - 1].role !== 'user') {
      geminiContents.push({
        role: 'user',
        parts: [{ text: userMessage }],
      });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const hasValidApiKey = Boolean(
      apiKey &&
      apiKey.length > 10 &&
      !apiKey.includes('replace-with') &&
      !apiKey.includes('YOUR_')
    );

    // =========================================================================
    // BRANCH A: REAL-TIME STREAMING RESPONSE (SSE)
    // =========================================================================
    if (wantsStream) {
      const encoder = new TextEncoder();

      const stream = new ReadableStream({
        async start(controller) {
          let assembledResponse = '';
          let providerSource: 'GEMINI_AI' | 'LOCAL_ENGINE' = 'LOCAL_ENGINE';

          // Attempt Gemini Streaming if API key is configured
          if (hasValidApiKey) {
            try {
              const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
              const streamUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey!)}`;

              const geminiRes = await fetch(streamUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: geminiContents,
                  systemInstruction: {
                    parts: [{ text: systemPrompt }],
                  },
                  generationConfig: {
                    temperature: 0.7,
                    topP: 0.95,
                    maxOutputTokens: 2048,
                  },
                }),
                signal: AbortSignal.timeout(20000), // 20s streaming timeout
              });

              if (geminiRes.ok && geminiRes.body) {
                providerSource = 'GEMINI_AI';
                controller.enqueue(
                  encoder.encode(`event: meta\ndata: ${JSON.stringify({ source: 'GEMINI_AI', model })}\n\n`)
                );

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
                          controller.enqueue(
                            encoder.encode(`event: chunk\ndata: ${JSON.stringify({ text: token })}\n\n`)
                          );
                        }
                      } catch {
                        // ignore partial chunk parse errors
                      }
                    }
                  }
                }
              } else {
                console.warn(`[Gemini Stream HTTP ${geminiRes.status}]: falling back to local engine.`);
              }
            } catch (streamErr: any) {
              console.warn('[Gemini Streaming Exception]:', streamErr.message);
            }
          }

          // If Gemini streaming was unavailable or produced empty text, use local intelligent streaming engine
          if (!assembledResponse) {
            providerSource = 'LOCAL_ENGINE';
            controller.enqueue(
              encoder.encode(`event: meta\ndata: ${JSON.stringify({ source: 'LOCAL_ENGINE', model: 'local-heuristic' })}\n\n`)
            );

            const fallbackText = generateIntelligentLocalResponse(
              userMessage,
              detectedLang,
              activeMemories,
              chronologicalMessages
            );

            assembledResponse = fallbackText;

            // Stream words progressively
            const words = fallbackText.split(/(\s+)/);
            for (let i = 0; i < words.length; i++) {
              controller.enqueue(
                encoder.encode(`event: chunk\ndata: ${JSON.stringify({ text: words[i] })}\n\n`)
              );
              // Small micro-delay for natural streaming rhythm
              if (i % 4 === 0) {
                await new Promise((r) => setTimeout(r, 18));
              }
            }
          }

          // Persist assistant message to database
          if (assembledResponse) {
            await prisma.aiVisitorMessage.create({
              data: {
                sessionId: session!.id,
                role: 'assistant',
                content: assembledResponse,
              },
            });
          }

          // Emit completion event
          controller.enqueue(
            encoder.encode(
              `event: done\ndata: ${JSON.stringify({
                success: true,
                source: providerSource,
                leadCaptured: session!.leadCaptured || leadCapturedNow,
                sessionId,
              })}\n\n`
            )
          );
          controller.close();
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

    // =========================================================================
    // BRANCH B: STANDARD JSON RESPONSE (BACKWARD COMPATIBILITY & TEST HARNESS)
    // =========================================================================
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
            systemInstruction: {
              parts: [{ text: systemPrompt }],
            },
            generationConfig: {
              temperature: 0.7,
              topP: 0.95,
              maxOutputTokens: 2048,
            },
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

    // Save assistant response to database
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
      leadCaptured: session.leadCaptured || leadCapturedNow,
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

// GET: Retrieve conversation history and active memories for a session
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId')?.trim();

    if (!sessionId) {
      return NextResponse.json({ error: 'sessionId is required.' }, { status: 400 });
    }

    const session = await prisma.aiVisitorSession.findUnique({
      where: { sessionId },
      include: {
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
    });
  } catch (error: any) {
    console.error('Error fetching chat history:', error);
    return NextResponse.json({ error: 'Failed to retrieve conversation history.' }, { status: 500 });
  }
}

// DELETE: Clear conversation history for a session
export async function DELETE(req: NextRequest) {
  try {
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
    }

    return NextResponse.json({
      success: true,
      message: 'Conversation history cleared successfully.',
    });
  } catch (error: any) {
    console.error('Error clearing chat history:', error);
    return NextResponse.json({ error: 'Failed to clear conversation history.' }, { status: 500 });
  }
}
