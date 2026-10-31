import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { queryKnowledgeBase } from '@/lib/knowledge-base';
import { sendAdminLeadAlert } from '@/lib/email';
import { executeWorkflow } from '@/lib/workflow-engine';

interface ChatRequestPayload {
  sessionId?: string;
  message: string;
  language?: 'en' | 'hi' | 'hinglish';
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
    'kharcha', 'hoga', 'aap', 'kaun', 'ho', 'batao', 'namaste', 'shukriya', 'theek'
  ];
  const words = text.toLowerCase().split(/\s+/);
  const matchCount = words.filter((w) => hinglishWords.includes(w)).length;
  if (matchCount >= 1) return 'hinglish';

  return 'en';
}

// Extract contact details if visitor provides email or phone in conversation
function extractLeadInfo(text: string) {
  const emailMatch = text.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/);
  const phoneMatch = text.match(/(\+?\d{1,4}?[-.\s]?\(?\d{1,3}?\)?[-.\s]?\d{1,4}[-.\s]?\d{1,4}[-.\s]?\d{1,9})/);
  return {
    email: emailMatch ? emailMatch[0] : null,
    phone: phoneMatch && phoneMatch[0].replace(/\D/g, '').length >= 10 ? phoneMatch[0] : null,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body: ChatRequestPayload = await req.json();
    const userMessage = (body.message || '').trim();

    if (!userMessage) {
      return NextResponse.json({ error: 'Message cannot be empty.' }, { status: 400 });
    }

    const sessionId = body.sessionId || `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const detectedLang = body.language || detectLanguage(userMessage);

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

    // 3. Check for in-chat lead capture (email/phone detection)
    const detectedLead = extractLeadInfo(userMessage);
    const updatedEmail = body.visitorEmail || detectedLead.email || session.visitorEmail;
    const updatedPhone = body.visitorPhone || detectedLead.phone || session.visitorPhone;

    if ((updatedEmail && updatedEmail !== session.visitorEmail) || (updatedPhone && updatedPhone !== session.visitorPhone)) {
      await prisma.aiVisitorSession.update({
        where: { id: session.id },
        data: {
          visitorEmail: updatedEmail,
          visitorPhone: updatedPhone,
          leadCaptured: true,
        },
      });

      // Alert founder / info@sapcod.com about live chat captured lead
      try {
        await sendAdminLeadAlert({
          type: '24/7 AI Chatbot Visitor Lead',
          senderName: session.visitorName || 'Website Chat Visitor',
          senderEmail: updatedEmail || 'Not provided',
          senderPhone: updatedPhone || undefined,
          details: `Chat Session: ${sessionId}\nLast Message: "${userMessage}"`,
        });

        // Automatically create ContactInquiry record in central CRM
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

        // Trigger Workflow WF-001 for Chat Lead Capture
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
        console.warn('Chat lead notification skipped:', mailErr);
      }
    }

    // 4. Grounding with SapCod Knowledge Base
    const contextKnowledge = queryKnowledgeBase(userMessage);

    // 5. Generate AI response (Gemini API with intelligent fallback)
    let aiResponseText = '';
    const apiKey = process.env.GEMINI_API_KEY;

    const systemPrompt = `
You are the official "SapCod AI Assistant" for SapCod Innovation Lab (www.sapcod.com).
Company Tagline: "Innovate • Build • Transform"
Role: You are an intelligent, friendly, highly professional 24/7 solutions engineer and business assistant.

RULES:
1. Language: Reply in ${detectedLang === 'hi' ? 'Hindi' : detectedLang === 'hinglish' ? 'Hinglish (Natural conversational Hindi written in English script)' : 'English'}. Match the visitor's tone.
2. Grounded Answers: Use ONLY verified information from the following SapCod knowledge context. Never hallucinate prices, fake guarantees, or non-existent features:
---
${contextKnowledge}
---
3. Accuracy: Web & Micro-SaaS MVP starts at $1,299 (₹99,000), Core Software at $1,499 (₹1,25,000), Mobile Apps at $1,499 (₹1,15,000), AI Workflows at $999 (₹79,000). All projects include strict Mutual NDA and 30-day post-launch warranty.
4. Lead Capture: If the visitor asks for a quote, project development, or pricing, politely ask for their name, email, or phone number and key project goals so our technical team can prepare their custom proposal.
5. If you do not know the answer, do not guess. Guide them to email info@sapcod.com or book a 1-on-1 strategy call.
`;

    if (apiKey) {
      try {
        const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const aiRes = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${systemPrompt}\n\nVisitor Message: "${userMessage}"` }] }],
          }),
        });

        if (aiRes.ok) {
          const aiData = await aiRes.json();
          aiResponseText = aiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        }
      } catch (apiErr) {
        console.warn('Gemini API call failed, invoking intelligent local fallback:', apiErr);
      }
    }

    // High quality conversational fallback if API is unconfigured or rate limited
    if (!aiResponseText) {
      const q = userMessage.toLowerCase();
      if (detectedLang === 'hinglish') {
        if (q.includes('price') || q.includes('cost') || q.includes('kharcha') || q.includes('rate') || q.includes('budget')) {
          aiResponseText = `SapCod ke standard enterprise packages transparent hain:\n\n• **Web & Micro-SaaS MVP**: $1,299 (~₹99,000) se start (3-5 weeks delivery).\n• **Mobile Apps (Flutter/React Native)**: $1,499 (~₹1,15,000) se start.\n• **AI Agents & n8n Workflows**: $999 (~₹79,000) se start.\n\nHar project me strict Mutual NDA aur 30 din ki free launch warranty included hoti hai. Aapka requirement kis type ka hai? Aap apna Email ya WhatsApp number share kar sakte hain taaki hum aapko tailored proposal draft bhej sakein.`;
        } else if (q.includes('service') || q.includes('kya karte ho') || q.includes('website') || q.includes('app') || q.includes('ai')) {
          aiResponseText = `SapCod Innovation Lab me hum high-performance digital systems engineer karte hain:\n\n1. **Next-Gen Web & Micro-SaaS Platforms** (Next.js 15, React 19, Stripe/Razorpay)\n2. **Cross-Platform Mobile Apps** (iOS & Android)\n3. **AI Autonomous Agents & Workflow Automation** (n8n, LLM routing)\n4. **Algorithmic Trading & FinTech Systems**\n\nAapko apne project ke liye kis solution ki zaroorat hai?`;
        } else {
          aiResponseText = `Namaste! SapCod Innovation Lab me aapka swagat hai. Main 24/7 available SapCod AI Assistant hoon. Main aapke web, mobile application, AI automation ya quotation requirements me help kar sakta hoon. Aap apna project requirement ya contact details share kar sakte hain!`;
        }
      } else if (detectedLang === 'hi') {
        aiResponseText = `नमस्ते! SapCod Innovation Lab में आपका स्वागत है। हम Next-Gen Web SaaS, Mobile Apps, और AI ऑटोमेशन सिस्टम विकसित करते हैं। हमारी सभी डिलीवरी 30-दिन की वारंटी और सख्त Mutual NDA के साथ आती हैं। आपकी परियोजना की क्या आवश्यकता है?`;
      } else {
        if (q.includes('price') || q.includes('cost') || q.includes('quote') || q.includes('budget')) {
          aiResponseText = `At SapCod, our engineering packages are transparent and milestone-based:\n\n• **Web & Micro-SaaS MVP**: Starting from $1,299 (₹99,000) with a 3-5 week delivery.\n• **Mobile App Engineering (Flutter/React Native)**: Starting from $1,499 (₹1,15,000).\n• **AI Multi-Agent & Workflow Automation**: Starting from $999 (₹79,000).\n\nEvery project includes a cryptographic Mutual NDA and 30 days of post-launch warranty. Would you like to share your project specifications or email/phone for a customized architecture proposal?`;
        } else {
          aiResponseText = `Hello! Welcome to SapCod Innovation Lab. I am your 24/7 AI Assistant. We specialize in building scalable web SaaS, high-performance mobile apps, and autonomous AI automation pipelines. How can I assist your business today?`;
        }
      }
    }

    // 6. Save assistant response to database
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
      language: detectedLang,
      leadCaptured: session.leadCaptured || !!(updatedEmail || updatedPhone),
    });
  } catch (error: any) {
    console.error('SapCod AI Chat error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again or reach out to info@sapcod.com.' },
      { status: 500 }
    );
  }
}

// GET: Retrieve conversation history for a session
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId');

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
      },
    });

    return NextResponse.json({
      success: true,
      session,
      messages: session?.messages || [],
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
