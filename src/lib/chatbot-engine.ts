import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import { ALL_FAQS } from '@/lib/faq-data';
import { SAPCOD_KNOWLEDGE_BASE, queryKnowledgeBase } from '@/lib/knowledge-base';
import { IST_SLOTS } from '@/lib/timezone';
import { nextQuoteRef } from '@/lib/ref-numbers';
import { sanitizeEmail, sanitizePhone, sanitizeText } from '@/lib/sanitize';
import { hashPassword } from '@/lib/auth';
import {
  processContactInquiryWithAi,
  processStage1Inquiry,
} from '@/lib/ai-engine';
import {
  sendAdminLeadAlert,
  sendBrandedEmail,
  sendQuoteAndAccountEmail,
} from '@/lib/email';
import { executeWorkflow } from '@/lib/workflow-engine';
import { normalizeWhatsAppPhone } from '@/lib/whatsapp-cloud';
import { extractMemoryCandidate, persistMemory } from '@/lib/ai-memory-engine';
import { DepartmentType } from '@prisma/client';

export type ChatChannel = 'WHATSAPP' | 'WEB';

export interface ChatActionButton {
  id: string;
  title: string;
}

export interface ChatListOption {
  id: string;
  title: string;
  description?: string;
}

export interface ChatbotResponse {
  sessionId: string;
  reply: string;
  mode: 'AI' | 'MENU' | 'APPOINTMENT' | 'QUOTE' | 'CONTACT';
  buttons?: ChatActionButton[];
  list?: {
    header: string;
    buttonLabel: string;
    sectionTitle?: string;
    rows: ChatListOption[];
  };
  completedAction?: {
    type: 'APPOINTMENT' | 'QUOTE' | 'CONTACT';
    ref?: string;
    meetingLink?: string;
  };
}

export interface IncomingChatMessage {
  channel: ChatChannel;
  sessionId: string;
  text: string;
  actionId?: string;
  senderPhone?: string;
  senderName?: string;
  ipAddress?: string;
}

type FlowStep =
  | 'IDLE'
  | 'APT_DATE'
  | 'APT_SLOT'
  | 'APT_SERVICE'
  | 'APT_NAME'
  | 'APT_EMAIL'
  | 'APT_PHONE'
  | 'QT_SERVICE'
  | 'QT_DETAILS'
  | 'QT_BUDGET'
  | 'QT_NAME'
  | 'QT_EMAIL'
  | 'QT_PHONE'
  | 'CT_NAME'
  | 'CT_EMAIL'
  | 'CT_PHONE'
  | 'CT_MESSAGE';

interface FlowDraft {
  step: FlowStep;
  date?: string;
  slotIndex?: number;
  service?: string;
  details?: string;
  budget?: string;
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
  updatedAt: number;
}

interface LocalHistoryItem {
  role: 'user' | 'assistant';
  content: string;
  at: number;
}

const SERVICE_CATALOG = [
  { id: 'svc_sebi', label: 'SEBI RA / IA Automation', desc: 'KYC, eSign, audit vault & broadcasts' },
  { id: 'svc_saas', label: 'Web & SaaS MVP', desc: 'Next.js 15, payments & dashboards' },
  { id: 'svc_erp', label: 'Custom ERP / CRM', desc: 'Zero per-seat bespoke software' },
  { id: 'svc_ai', label: 'AI Agents & Voice Bots', desc: 'WhatsApp bots, RAG & Hinglish AI' },
  { id: 'svc_algo', label: 'Algo Trading & FinTech', desc: 'TradingView/broker bots under NDA' },
  { id: 'svc_n8n', label: 'Workflow Automation (n8n)', desc: 'Self-hosted zero-Zapier pipelines' },
  { id: 'svc_geo', label: 'SEO, AEO & GEO Growth', desc: 'Google & AI search visibility' },
];

const BUDGET_TIERS = [
  { id: 'b_under_1l', label: 'Under ₹1L / <$1.2k' },
  { id: 'b_1l_3l', label: '₹1L – ₹3L / $1.2k–$3.5k' },
  { id: 'b_3l_10l', label: '₹3L – ₹10L / $3.5k–$12k' },
  { id: 'b_10l_plus', label: '₹10L+ / Custom Enterprise' },
];

const MAIN_MENU_BUTTONS: ChatActionButton[] = [
  { id: 'act_book', title: 'Book Appointment' },
  { id: 'act_quote', title: 'Get a Quote' },
  { id: 'act_contact', title: 'Contact Team' },
];

// In-memory state caches (bounded TTL: 2 hours for flow state, 6 hours for fallback history)
const flowStateCache = new Map<string, FlowDraft>();
const localHistoryCache = new Map<string, LocalHistoryItem[]>();
const FLOW_TTL_MS = 2 * 60 * 60 * 1000;
const HISTORY_TTL_MS = 6 * 60 * 60 * 1000;

if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, val] of flowStateCache.entries()) {
      if (now - val.updatedAt > FLOW_TTL_MS) flowStateCache.delete(key);
    }
    for (const [key, list] of localHistoryCache.entries()) {
      const last = list[list.length - 1];
      if (!last || now - last.at > HISTORY_TTL_MS) localHistoryCache.delete(key);
    }
  }, 10 * 60 * 1000);
}

function getFlowDraft(sessionId: string): FlowDraft {
  const existing = flowStateCache.get(sessionId);
  if (existing && Date.now() - existing.updatedAt <= FLOW_TTL_MS) {
    return existing;
  }
  const fresh: FlowDraft = { step: 'IDLE', updatedAt: Date.now() };
  flowStateCache.set(sessionId, fresh);
  return fresh;
}

function setFlowDraft(sessionId: string, next: Partial<FlowDraft>): FlowDraft {
  const current = getFlowDraft(sessionId);
  const updated: FlowDraft = {
    ...current,
    ...next,
    updatedAt: Date.now(),
  };
  flowStateCache.set(sessionId, updated);
  return updated;
}

function resetFlowDraft(sessionId: string): void {
  flowStateCache.set(sessionId, { step: 'IDLE', updatedAt: Date.now() });
}

function pushLocalHistory(sessionId: string, role: 'user' | 'assistant', content: string): void {
  const list = localHistoryCache.get(sessionId) || [];
  list.push({ role, content: content.slice(0, 1500), at: Date.now() });
  localHistoryCache.set(sessionId, list.slice(-16));
}

function getLocalHistory(sessionId: string): Array<{ role: string; content: string }> {
  return (localHistoryCache.get(sessionId) || []).slice(-10).map((m) => ({
    role: m.role,
    content: m.content,
  }));
}

function resolveDepartment(serviceCategory: string): DepartmentType {
  const s = serviceCategory.toLowerCase();
  if (s.includes('trading') || s.includes('fintech') || s.includes('algo')) return DepartmentType.AI_TRADING;
  if (s.includes('workflow') || s.includes('automation') || s.includes('n8n')) return DepartmentType.OPERATIONS;
  if (s.includes('marketing') || s.includes('geo') || s.includes('seo') || s.includes('branding')) return DepartmentType.MARKETING;
  return DepartmentType.DEVELOPER;
}

function getUpcomingDateIsoList(days = 7): string[] {
  const dates: string[] = [];
  const now = new Date();
  // Convert to IST date baseline (+05:30)
  const istNow = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  for (let i = 1; i <= days; i++) {
    const d = new Date(istNow);
    d.setUTCDate(istNow.getUTCDate() + i);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    dates.push(`${yyyy}-${mm}-${dd}`);
  }
  return dates;
}

function formatReadableDate(isoDate: string): string {
  try {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
  } catch {
    return isoDate;
  }
}

function parseUserDateInput(raw: string): string | null {
  const lower = raw.trim().toLowerCase();
  const now = new Date();
  const istNow = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);

  const toIso = (dt: Date) => {
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  if (/^(today|aaj)$/.test(lower)) return toIso(istNow);
  if (/^(tomorrow|kal|tmrw)$/.test(lower)) {
    const d = new Date(istNow);
    d.setUTCDate(istNow.getUTCDate() + 1);
    return toIso(d);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(lower)) {
    return lower;
  }
  if (lower.startsWith('date_')) {
    const candidate = lower.slice(5);
    if (/^\d{4}-\d{2}-\d{2}$/.test(candidate)) return candidate;
  }
  // Support DD/MM/YYYY or DD-MM-YYYY
  const dmy = lower.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    const dd = dmy[1].padStart(2, '0');
    const mm = dmy[2].padStart(2, '0');
    return `${dmy[3]}-${mm}-${dd}`;
  }
  return null;
}

async function getAvailableSlotsForDate(dateStr: string): Promise<typeof IST_SLOTS> {
  try {
    await ensureCoreDatabaseReady();
    const booked = await withDbRetry(() =>
      prisma.appointment.findMany({
        where: {
          scheduledDate: dateStr,
          status: { in: ['BOOKED', 'COMPLETED'] },
        },
        select: { slotIndex: true },
      })
    );
    const bookedSet = new Set(booked.map((b) => b.slotIndex));
    return IST_SLOTS.filter((s) => !bookedSet.has(s.slotIndex));
  } catch {
    return IST_SLOTS;
  }
}

async function getUpcomingOpenDates(): Promise<Array<{ iso: string; label: string; openCount: number }>> {
  const candidates = getUpcomingDateIsoList(6);
  const results: Array<{ iso: string; label: string; openCount: number }> = [];
  for (const iso of candidates) {
    const slots = await getAvailableSlotsForDate(iso);
    if (slots.length > 0) {
      results.push({ iso, label: formatReadableDate(iso), openCount: slots.length });
    }
    if (results.length >= 5) break;
  }
  return results;
}

async function syncDbSession(
  sessionId: string,
  channel: ChatChannel,
  data: {
    name?: string;
    email?: string;
    phone?: string;
    service?: string;
    budget?: string;
    onboardingStep?: string;
    leadCaptured?: boolean;
  }
): Promise<string | null> {
  try {
    await ensureCoreDatabaseReady();
    const session = await withDbRetry(() =>
      prisma.aiVisitorSession.upsert({
        where: { sessionId },
        update: {
          ...(data.name ? { visitorName: data.name.slice(0, 120) } : {}),
          ...(data.email ? { visitorEmail: data.email.slice(0, 120) } : {}),
          ...(data.phone ? { visitorPhone: data.phone.slice(0, 40) } : {}),
          ...(data.service ? { serviceInterest: data.service.slice(0, 150) } : {}),
          ...(data.budget ? { budgetRange: data.budget.slice(0, 80) } : {}),
          ...(data.onboardingStep ? { onboardingStep: data.onboardingStep.slice(0, 40) } : {}),
          ...(data.leadCaptured ? { leadCaptured: true } : {}),
        },
        create: {
          sessionId,
          title: channel === 'WHATSAPP' ? `WhatsApp Chat (${data.phone || sessionId})` : 'Website AI Chat',
          visitorName: data.name ? data.name.slice(0, 120) : null,
          visitorEmail: data.email ? data.email.slice(0, 120) : null,
          visitorPhone: data.phone ? data.phone.slice(0, 40) : null,
          serviceInterest: data.service ? data.service.slice(0, 150) : null,
          budgetRange: data.budget ? data.budget.slice(0, 80) : null,
          onboardingStep: (data.onboardingStep || 'IDLE').slice(0, 40),
          leadCaptured: Boolean(data.leadCaptured),
        },
      })
    );
    return session.id;
  } catch {
    return null;
  }
}

async function logDbMessage(dbSessionId: string | null, role: 'user' | 'assistant', content: string): Promise<void> {
  if (!dbSessionId) return;
  try {
    await prisma.aiVisitorMessage.create({
      data: {
        sessionId: dbSessionId,
        role,
        content: content.slice(0, 190), // Safe for MySQL VARCHAR(191) default column
      },
    });
  } catch {
    // non-fatal
  }
}

function findRelevantFaqs(query: string, maxItems = 5): string {
  const words = query
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

  if (words.length === 0) {
    return ALL_FAQS.slice(0, 4)
      .map((f) => `Q: ${f.question}\nA: ${f.shortAnswer}`)
      .join('\n\n');
  }

  const scored = ALL_FAQS.map((faq) => {
    const hay = `${faq.question} ${faq.shortAnswer} ${faq.category}`.toLowerCase();
    let score = 0;
    for (const w of words) {
      if (hay.includes(w)) score += 1;
      if (faq.question.toLowerCase().includes(w)) score += 2;
    }
    return { faq, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxItems);

  const items = scored.length > 0 ? scored.map((s) => s.faq) : ALL_FAQS.slice(0, 4);
  return items.map((f) => `Q: ${f.question}\nA: ${f.shortAnswer}`).join('\n\n');
}

function detectIntent(text: string, actionId?: string): 'MENU' | 'BOOK' | 'QUOTE' | 'CONTACT' | 'CANCEL' | null {
  const act = (actionId || '').toLowerCase();
  if (act === 'act_book') return 'BOOK';
  if (act === 'act_quote') return 'QUOTE';
  if (act === 'act_contact') return 'CONTACT';
  if (act === 'act_menu') return 'MENU';
  if (act === 'act_cancel') return 'CANCEL';

  const clean = text.trim().toLowerCase();
  if (/^(cancel|exit|stop|reset|abort|band karo|ruko)$/.test(clean)) return 'CANCEL';
  if (/^(hi|hello|hey|namaste|menu|start|help|options|hii+|helo)$/.test(clean)) return 'MENU';

  if (
    /\b(book|schedule|fix|reserve)\b.*\b(appointment|meeting|call|demo|consultation|slot)\b/.test(clean) ||
    /\b(appointment|meeting|call|slot)\b.*\b(book|chahiye|lena|karna|schedule|fix)\b/.test(clean) ||
    /^(appointment|book appointment|book call|book demo|meeting)$/.test(clean)
  ) {
    return 'BOOK';
  }

  if (
    /\b(get|need|want|request|send)\b.*\b(quote|quotation|estimate|proposal|rfq)\b/.test(clean) ||
    /\b(quote|quotation|proposal|rfq)\b.*\b(chahiye|lena|banao|do|send|cost)\b/.test(clean) ||
    /^(quote|quotation|get quote|get a quote|proposal|estimate)$/.test(clean)
  ) {
    return 'QUOTE';
  }

  if (
    /\b(contact|callback|call back|talk to|speak to|human|agent|team|support ticket)\b/.test(clean) &&
    clean.split(/\s+/).length <= 8
  ) {
    return 'CONTACT';
  }

  return null;
}

function matchServiceLabel(text: string, actionId?: string): string {
  if (actionId) {
    const found = SERVICE_CATALOG.find((s) => s.id === actionId);
    if (found) return found.label;
  }
  const lower = text.trim().toLowerCase();
  const byExact = SERVICE_CATALOG.find((s) => s.label.toLowerCase() === lower);
  if (byExact) return byExact.label;

  if (/sebi|ra\/ia|research analyst|investment adviser/.test(lower)) return 'SEBI RA / IA Automation';
  if (/algo|trading|zerodha|angelone|tradingview|fintech/.test(lower)) return 'Algo Trading & FinTech';
  if (/n8n|workflow|zapier/.test(lower)) return 'Workflow Automation (n8n)';
  if (/ai|agent|bot|voice|rag|whatsapp/.test(lower)) return 'AI Agents & Voice Bots';
  if (/erp|crm|custom software/.test(lower)) return 'Custom ERP / CRM';
  if (/seo|aeo|geo|marketing|brand/.test(lower)) return 'SEO, AEO & GEO Growth';
  if (/web|saas|mvp|website|app|flutter|next/.test(lower)) return 'Web & SaaS MVP';

  return sanitizeText(text, 120) || 'General Technical Consultation';
}

function matchBudgetLabel(text: string, actionId?: string): string {
  if (actionId) {
    const found = BUDGET_TIERS.find((b) => b.id === actionId);
    if (found) return found.label;
  }
  return sanitizeText(text, 80) || 'Flexible / Custom Scope';
}

async function generateGeminiAnswer(
  userQuery: string,
  history: Array<{ role: string; content: string }>,
  channel: ChatChannel,
  visitorName?: string
): Promise<string> {
  const kbContext = queryKnowledgeBase(userQuery);
  const faqContext = findRelevantFaqs(userQuery, 5);
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || 'gemini-2.0-flash').trim();

  if (apiKey) {
    const systemPrompt = `You are SapCod Innovation Lab's official AI Assistant on ${
      channel === 'WHATSAPP' ? 'WhatsApp (+91 7838020709)' : 'sapcod.com live chat'
    }.
Company: SapCod Innovation Lab (New Delhi, India | https://sapcod.com | info@sapcod.com | +91-7838020709).
Founder: Sanjeev Kumar.
Services: SEBI RA/IA 0%-commission automation, Next.js Web & SaaS MVPs, Custom ERP/CRM, Applied AI Agents & WhatsApp/Voice Bots, Algorithmic Trading & FinTech bridges, Self-hosted n8n Workflow Automation, and SEO/AEO/GEO Growth.

RULES:
1. Reply in the SAME language the user uses (English, Hindi, or Hinglish). Keep it natural, polite, and sharp.
2. Keep replies concise and easy to scan (3-6 lines or short bullets). ${
      channel === 'WHATSAPP' ? 'Use simple WhatsApp formatting (*bold*, bullets). No markdown tables.' : 'Keep clean formatting without huge walls of text.'
    }
3. Answer ONLY using the verified SapCod context below. If unsure about a specific custom price or legal guarantee, honestly say our team will confirm on a quick call or tailored quote.
4. When relevant, gently mention the user can tap or type: "Book Appointment", "Get a Quote", or "Contact Team".
${visitorName ? `5. User name: ${visitorName}.` : ''}

VERIFIED KNOWLEDGE BASE:
${kbContext}

VERIFIED FAQS:
${faqContext}`;

    const contents = [
      ...history.slice(-6).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content.slice(0, 1000) }],
      })),
      {
        role: 'user',
        parts: [{ text: userQuery.slice(0, 1500) }],
      },
    ];

    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 450,
          },
        }),
        signal: AbortSignal.timeout(12000),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text === 'string' && text.trim().length > 0) {
          return text.trim();
        }
      } else {
        console.warn('[Chatbot Gemini API Error]', res.status, await res.text().catch(() => '').then((t) => t.slice(0, 160)));
      }
    } catch (err) {
      console.warn('[Chatbot Gemini Fetch Failed]', err instanceof Error ? err.message : err);
    }
  }

  // Smart local fallback using verified FAQ & Knowledge Base
  const qLower = userQuery.toLowerCase();
  const isHinglish = /\b(hai|kya|kaise|kitna|chahiye|karna|batao|bata|sakte|hum|aap|mera|meri|paise|fees)\b/.test(qLower);

  const matchedFaq = ALL_FAQS.map((faq) => {
    const hay = `${faq.question} ${faq.shortAnswer}`.toLowerCase();
    const score = qLower
      .split(/\s+/)
      .filter((w) => w.length > 2)
      .reduce((acc, w) => acc + (hay.includes(w) ? (faq.question.toLowerCase().includes(w) ? 3 : 1) : 0), 0);
    return { faq, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)[0];

  if (matchedFaq) {
    return isHinglish
      ? `${matchedFaq.faq.shortAnswer}\n\nAgar aap detail me discuss karna chahte hain, to *Book Appointment* ya *Get a Quote* choose kar sakte hain! 😊`
      : `${matchedFaq.faq.shortAnswer}\n\nWould you like to *Book Appointment*, *Get a Quote*, or talk to our team?`;
  }

  const matchedKb = SAPCOD_KNOWLEDGE_BASE.find((item) =>
    item.tags.some((t) => qLower.includes(t))
  );
  if (matchedKb) {
    return isHinglish
      ? `${matchedKb.content}\n\nNext step ke liye *Book Appointment*, *Get a Quote*, ya *Contact Team* select karein.`
      : `${matchedKb.content}\n\nYou can also tap *Book Appointment*, *Get a Quote*, or *Contact Team* below.`;
  }

  return isHinglish
    ? `Main *SapCod Innovation Lab* ka AI Assistant hoon! Hum SEBI RA/IA automation, Algo Trading bots, AI Agents, n8n workflows, Custom ERP/CRM, aur Next.js SaaS platforms banate hain.\n\nAap apna sawaal pooch sakte hain ya neeche se option choose karein:`
    : `I'm the *SapCod Innovation Lab* AI Assistant. We build SEBI RA/IA automation, Algo Trading bots, AI Agents, n8n workflows, Custom ERP/CRM, and Next.js SaaS MVPs.\n\nAsk me anything or pick an option below:`;
}

async function finalizeAppointment(draft: FlowDraft, channel: ChatChannel): Promise<ChatbotResponse['completedAction']> {
  const year = new Date().getFullYear();
  const hex = crypto.randomBytes(3).toString('hex').toUpperCase();
  const appointmentRef = `SAP-APT-${year}-${hex}`;
  const meetingLink = `https://meet.jit.si/SapCod-${year}-${hex}`;

  const dateStr = draft.date || getUpcomingDateIsoList(1)[0];
  const slotObj = IST_SLOTS.find((s) => s.slotIndex === draft.slotIndex) || IST_SLOTS[0];
  const clientName = draft.name || 'Valued Client';
  const email = draft.email || '';
  const phone = draft.phone || '';
  const serviceInterest = draft.service || 'General Technical Consultation';

  try {
    await ensureCoreDatabaseReady();
    const existingCount = await withDbRetry(() =>
      prisma.appointment.count({
        where: { scheduledDate: dateStr, status: { in: ['BOOKED', 'COMPLETED'] } },
      })
    );
    if (existingCount >= 5) {
      throw new Error('SLOTS_FULL');
    }

    const existingSlot = await withDbRetry(() =>
      prisma.appointment.findUnique({
        where: { scheduledDate_slotIndex: { scheduledDate: dateStr, slotIndex: slotObj.slotIndex } },
      })
    );

    if (existingSlot && existingSlot.status === 'CANCELLED') {
      await withDbRetry(() =>
        prisma.appointment.update({
          where: { id: existingSlot.id },
          data: {
            appointmentRef,
            clientName,
            email,
            phone,
            serviceInterest,
            clientTimezone: 'Asia/Kolkata',
            istTimeSlot: slotObj.istLabel,
            clientTimeSlot: slotObj.istLabel,
            status: 'BOOKED',
            meetingLink,
            adminNotes: JSON.stringify({ source: `${channel}_CHATBOT` }),
          },
        })
      );
    } else if (!existingSlot) {
      await withDbRetry(() =>
        prisma.appointment.create({
          data: {
            appointmentRef,
            clientName,
            email,
            phone,
            serviceInterest,
            clientTimezone: 'Asia/Kolkata',
            scheduledDate: dateStr,
            slotIndex: slotObj.slotIndex,
            istTimeSlot: slotObj.istLabel,
            clientTimeSlot: slotObj.istLabel,
            status: 'BOOKED',
            meetingLink,
            adminNotes: JSON.stringify({ source: `${channel}_CHATBOT` }),
          },
        })
      );
    } else {
      throw new Error('SLOT_TAKEN');
    }
  } catch (err) {
    if (err instanceof Error && (err.message === 'SLOTS_FULL' || err.message === 'SLOT_TAKEN')) {
      throw err;
    }
    console.warn('[Chatbot Appointment DB Fallback]:', err instanceof Error ? err.message : err);
  }

  // Fire emails + workflow safely non-blocking
  await Promise.allSettled([
    email
      ? sendBrandedEmail({
          to: email,
          subject: `Strategy Consultation Confirmed [${appointmentRef}] - SapCod Innovation Lab`,
          badge: 'Consultation Confirmed',
          html: `
            <h2>Consultation Confirmed (via ${channel === 'WHATSAPP' ? 'WhatsApp' : 'Live Chat'})</h2>
            <p>Hi <strong>${clientName}</strong>,</p>
            <p><strong>Reference:</strong> #${appointmentRef}<br/>
            <strong>Topic:</strong> ${serviceInterest}<br/>
            <strong>Date:</strong> ${dateStr}<br/>
            <strong>Time:</strong> ${slotObj.istLabel}<br/>
            <strong>Meeting Link:</strong> <a href="${meetingLink}">${meetingLink}</a></p>
          `,
        })
      : Promise.resolve(),
    sendAdminLeadAlert({
      type: `Meeting Booked via ${channel} Bot: ${serviceInterest}`,
      senderName: clientName,
      senderEmail: email || 'N/A',
      senderPhone: phone || undefined,
      details: `Ref: ${appointmentRef}\nDate: ${dateStr} | Slot: ${slotObj.istLabel}\nMeet Link: ${meetingLink}`,
    }),
    executeWorkflow({
      workflowId: 'WF-006',
      workflowName: 'Strategy Consultation Scheduled',
      triggerType: 'WEBHOOK',
      payload: { appointmentRef, clientName, email, phone, scheduledDate: dateStr, istTimeSlot: slotObj.istLabel, meetingLink, serviceInterest },
    }),
  ]);

  return { type: 'APPOINTMENT', ref: appointmentRef, meetingLink };
}

async function finalizeQuote(draft: FlowDraft, channel: ChatChannel, ipAddress?: string): Promise<ChatbotResponse['completedAction']> {
  const quoteRef = await nextQuoteRef();
  const fullName = draft.name || 'Valued Client';
  const email = draft.email || '';
  const phone = draft.phone || '';
  const serviceCategory = draft.service || 'General Technical Consultation';
  const projectDetails = draft.details || 'Submitted via AI Chatbot';
  const budgetRange = draft.budget || 'Flexible / Custom Scope';
  const currency = /\$/.test(budgetRange) && !/₹/.test(budgetRange) ? 'USD' : 'INR';
  const assignedDept = resolveDepartment(serviceCategory);

  let createdQuoteId: string | null = null;
  let isNewClient = false;
  let autoPassword = '';

  try {
    await ensureCoreDatabaseReady();
    let clientUser = await withDbRetry(() => prisma.user.findUnique({ where: { email } }));
    if (!clientUser && email) {
      isNewClient = true;
      autoPassword = `Client@${crypto.randomBytes(2).toString('hex').toUpperCase()}${Math.floor(10 + Math.random() * 89)}`;
      const passwordHash = await hashPassword(autoPassword);
      try {
        clientUser = await withDbRetry(() =>
          prisma.user.create({
            data: {
              email,
              fullName,
              phone: phone || null,
              passwordHash,
              role: 'CLIENT',
              isActive: true,
              clientProfile: { create: { country: 'India' } },
            },
          })
        );
      } catch (uErr: any) {
        if (uErr?.code === 'P2002') {
          clientUser = await prisma.user.findUnique({ where: { email } });
          isNewClient = false;
          autoPassword = '';
        }
      }
    }

    const q = await withDbRetry(() =>
      prisma.quotation.create({
        data: {
          quoteRef,
          fullName,
          email,
          phone,
          country: 'India',
          serviceCategory,
          projectDetails,
          budgetRange,
          currency,
          timeline: 'To be finalized on call',
          referralSource: `${channel}_CHATBOT`,
          status: 'SUBMITTED',
          clientUserId: clientUser?.id || null,
          ipAddress: ipAddress || '127.0.0.1',
        },
      })
    );
    createdQuoteId = q.id;
  } catch (err) {
    console.warn('[Chatbot Quote DB Fallback]:', err instanceof Error ? err.message : err);
  }

  if (createdQuoteId) {
    try {
      await processStage1Inquiry(createdQuoteId, {
        isNewClient,
        tempPassword: autoPassword,
        assignedDepartment: assignedDept,
      });
    } catch (e) {
      console.warn('[Chatbot Stage1 AI skipped]:', e);
    }
  }

  await Promise.allSettled([
    email
      ? sendQuoteAndAccountEmail({
          to: email,
          fullName,
          quoteRef,
          serviceCategory,
          budgetRange,
          currency,
          timeline: 'To be finalized on call',
          tempPassword: autoPassword,
          isNewClient,
        })
      : Promise.resolve(),
    sendAdminLeadAlert({
      type: `Quote Request via ${channel} Bot [#${quoteRef}]`,
      senderName: fullName,
      senderEmail: email || 'N/A',
      senderPhone: phone || undefined,
      details: `Quote Ref: #${quoteRef}\nService: ${serviceCategory}\nBudget: ${budgetRange}\n\nDetails:\n${projectDetails}`,
    }),
  ]);

  return { type: 'QUOTE', ref: quoteRef };
}

async function finalizeContact(draft: FlowDraft, channel: ChatChannel, ipAddress?: string): Promise<ChatbotResponse['completedAction']> {
  const name = draft.name || 'Website Visitor';
  const email = draft.email || '';
  const phone = draft.phone || '';
  const message = draft.message || 'Callback / support request via chatbot';

  let inquiryId: string | undefined;
  try {
    await ensureCoreDatabaseReady();
    const inquiry = await withDbRetry(() =>
      prisma.contactInquiry.create({
        data: {
          name,
          email,
          phone: phone || null,
          subject: `${channel === 'WHATSAPP' ? 'WhatsApp' : 'Live Chat'} Inquiry`,
          message,
          source: channel === 'WHATSAPP' ? 'whatsapp_chatbot' : 'web_ai_chatbot',
          ipAddress: ipAddress || '127.0.0.1',
        },
      })
    );
    inquiryId = inquiry.id;
  } catch (err) {
    console.warn('[Chatbot Contact DB Fallback]:', err instanceof Error ? err.message : err);
  }

  if (inquiryId) {
    try {
      await processContactInquiryWithAi(inquiryId);
    } catch {
      // non-fatal
    }
  }

  await Promise.allSettled([
    email
      ? sendBrandedEmail({
          to: email,
          subject: `Inquiry Received — SapCod Innovation Lab`,
          badge: 'Inquiry Confirmation',
          html: `
            <h2>Thank You for Reaching Out</h2>
            <p>Hi <strong>${name}</strong>,</p>
            <p>We received your message via our ${channel === 'WHATSAPP' ? 'WhatsApp' : 'Website'} Assistant and will reply within 24 business hours.</p>
            <p><strong>Your Message:</strong> ${message}</p>
          `,
        })
      : Promise.resolve(),
    sendAdminLeadAlert({
      type: `Contact Inquiry via ${channel} Bot`,
      senderName: name,
      senderEmail: email || 'N/A',
      senderPhone: phone || undefined,
      details: message,
    }),
    executeWorkflow({
      workflowId: 'WF-001',
      workflowName: 'Inbound Contact Lead Capture',
      triggerType: 'WEBHOOK',
      payload: { leadId: inquiryId, fullName: name, email, phone, message, serviceCategory: `${channel} Bot` },
    }),
  ]);

  return { type: 'CONTACT', ref: inquiryId ? inquiryId.slice(0, 8).toUpperCase() : 'INQ' };
}

/**
 * Main entrypoint shared by BOTH Meta WhatsApp Cloud API Webhook and Website AI Chat Widget.
 */
export async function handleChatbotMessage(input: IncomingChatMessage): Promise<ChatbotResponse> {
  const sessionId = sanitizeText(input.sessionId, 100);
  const rawText = sanitizeText(input.text || '', 2000);
  const actionId = input.actionId ? sanitizeText(input.actionId, 100) : undefined;
  const normalizedPhone = input.senderPhone ? normalizeWhatsAppPhone(input.senderPhone) : '';

  const draft = getFlowDraft(sessionId);
  if (normalizedPhone && !draft.phone) {
    draft.phone = `+${normalizedPhone}`;
  }
  if (input.senderName && !draft.name) {
    draft.name = sanitizeText(input.senderName, 100);
  }

  pushLocalHistory(sessionId, 'user', rawText || actionId || '');
  const dbSessionId = await syncDbSession(sessionId, input.channel, {
    name: draft.name,
    email: draft.email,
    phone: draft.phone,
    service: draft.service,
    budget: draft.budget,
    onboardingStep: draft.step,
  });
  await logDbMessage(dbSessionId, 'user', rawText || actionId || '');

  // Safe non-blocking memory capture
  if (draft.step === 'IDLE' && rawText.length > 5) {
    const candidate = extractMemoryCandidate(rawText);
    if (candidate) {
      persistMemory(sessionId, candidate.key, candidate.value, candidate.category, 'AI_EXTRACTED').catch(() => {});
    }
  }

  const respond = async (resp: Omit<ChatbotResponse, 'sessionId'>): Promise<ChatbotResponse> => {
    pushLocalHistory(sessionId, 'assistant', resp.reply);
    await logDbMessage(dbSessionId, 'assistant', resp.reply);
    return { sessionId, ...resp };
  };

  const intent = detectIntent(rawText, actionId);

  // Global reset/cancel from any step
  if (intent === 'CANCEL') {
    resetFlowDraft(sessionId);
    return respond({
      mode: 'MENU',
      reply: `No problem! Current step cancel kar diya gaya hai. Aur kya help karoon?`,
      buttons: MAIN_MENU_BUTTONS,
    });
  }

  // Triggered explicitly via button or command
  if (intent === 'BOOK') {
    const openDates = await getUpcomingOpenDates();
    if (openDates.length === 0) {
      return respond({
        mode: 'CONTACT',
        reply: `Abhi agle 6 dino ke saare slots full hain. Aap *Contact Team* choose karein, hum aapko priority callback karenge!`,
        buttons: [
          { id: 'act_contact', title: 'Request Callback' },
          { id: 'act_quote', title: 'Get a Quote' },
        ],
      });
    }
    setFlowDraft(sessionId, { step: 'APT_DATE', phone: draft.phone, name: draft.name, email: draft.email });
    return respond({
      mode: 'APPOINTMENT',
      reply: `Great! Chaliye aapki 1-on-1 Consultation book karte hain. 📅\nKaunsi date suit karegi? (Option select karein ya \`YYYY-MM-DD\` likhein; cancel ke liye "cancel")`,
      list: {
        header: 'Select Date',
        buttonLabel: 'Pick Date',
        sectionTitle: 'Available Dates',
        rows: openDates.map((d) => ({
          id: `date_${d.iso}`,
          title: d.label,
          description: `${d.iso} • ${d.openCount} slot(s) open`,
        })),
      },
    });
  }

  if (intent === 'QUOTE') {
    setFlowDraft(sessionId, { step: 'QT_SERVICE', phone: draft.phone, name: draft.name, email: draft.email });
    return respond({
      mode: 'QUOTE',
      reply: `Awesome! Main aapka tailored project quote register kar deta hoon. 🧾\nAapko kaunsi service chahiye?`,
      list: {
        header: 'Select Service',
        buttonLabel: 'Choose Service',
        sectionTitle: 'SapCod Services',
        rows: SERVICE_CATALOG.map((s) => ({
          id: s.id,
          title: s.label,
          description: s.desc,
        })),
      },
    });
  }

  if (intent === 'CONTACT') {
    if (draft.name) {
      setFlowDraft(sessionId, { step: draft.email ? (draft.phone ? 'CT_MESSAGE' : 'CT_PHONE') : 'CT_EMAIL' });
      const nextStep = getFlowDraft(sessionId).step;
      if (nextStep === 'CT_EMAIL') {
        return respond({
          mode: 'CONTACT',
          reply: `Sure ${draft.name}! Hamari team se connect karne ke liye apna *Email Address* share karein:`,
        });
      }
      if (nextStep === 'CT_PHONE') {
        return respond({
          mode: 'CONTACT',
          reply: `Apna *Phone / WhatsApp Number* share karein:`,
        });
      }
      return respond({
        mode: 'CONTACT',
        reply: `Aapka message ya requirement likhein, main seedha SapCod team ko bhej dunga:`,
      });
    }
    setFlowDraft(sessionId, { step: 'CT_NAME' });
    return respond({
      mode: 'CONTACT',
      reply: `Sure! Main aapka message seedha SapCod team ko bhej deta hoon. 📬\nSabse pehle apna *Full Name* batayein:`,
    });
  }

  if (intent === 'MENU' && draft.step === 'IDLE') {
    return respond({
      mode: 'MENU',
      reply: `Namaste! 👋 Main *SapCod Innovation Lab* ka AI Assistant hoon.\n\nAap mujhse koi bhi sawaal pooch sakte hain (SEBI RA/IA, AI Agents, Algo Trading, n8n, SaaS, pricing, timeline), ya neeche se instant action lein:`,
      buttons: MAIN_MENU_BUTTONS,
    });
  }

  // ===== ACTIVE MULTI-STEP FLOWS =====
  switch (draft.step) {
    // --- APPOINTMENT FLOW ---
    case 'APT_DATE': {
      const parsedDate = parseUserDateInput(actionId || rawText);
      if (!parsedDate) {
        return respond({
          mode: 'APPOINTMENT',
          reply: `Please ek valid date choose karein ya \`YYYY-MM-DD\` format me likhein (e.g. \`${getUpcomingDateIsoList(1)[0]}\`).`,
        });
      }
      const openSlots = await getAvailableSlotsForDate(parsedDate);
      if (openSlots.length === 0) {
        return respond({
          mode: 'APPOINTMENT',
          reply: `${formatReadableDate(parsedDate)} (${parsedDate}) ke saare 5 slots booked hain. Please koi aur date choose karein!`,
        });
      }
      setFlowDraft(sessionId, { step: 'APT_SLOT', date: parsedDate });
      return respond({
        mode: 'APPOINTMENT',
        reply: `📅 *${formatReadableDate(parsedDate)}* (${parsedDate}) ke liye available IST slots:`,
        list: {
          header: 'Select Time Slot',
          buttonLabel: 'Pick Slot',
          sectionTitle: 'IST Slots',
          rows: openSlots.map((s) => ({
            id: `slot_${s.slotIndex}`,
            title: s.istLabel.replace(' IST', ''),
            description: `Slot #${s.slotIndex} (IST)`,
          })),
        },
      });
    }

    case 'APT_SLOT': {
      const slotSource = actionId || rawText;
      const m = slotSource.match(/(?:slot_)?([1-5])/i);
      const slotIdx = m ? Number(m[1]) : 0;
      if (!slotIdx || slotIdx < 1 || slotIdx > 5) {
        return respond({
          mode: 'APPOINTMENT',
          reply: `Please list se ek time slot choose karein ya 1 se 5 ke beech number type karein.`,
        });
      }
      setFlowDraft(sessionId, { step: 'APT_SERVICE', slotIndex: slotIdx });
      return respond({
        mode: 'APPOINTMENT',
        reply: `Perfect! Kis topic par discussion karna chahte hain?`,
        list: {
          header: 'Select Service Focus',
          buttonLabel: 'Choose Topic',
          sectionTitle: 'SapCod Services',
          rows: SERVICE_CATALOG.map((s) => ({
            id: s.id,
            title: s.label,
            description: s.desc,
          })),
        },
      });
    }

    case 'APT_SERVICE': {
      const svc = matchServiceLabel(rawText, actionId);
      const nextStep: FlowStep = !draft.name ? 'APT_NAME' : !draft.email ? 'APT_EMAIL' : !draft.phone ? 'APT_PHONE' : 'APT_PHONE';
      setFlowDraft(sessionId, { service: svc, step: nextStep });
      if (draft.name && draft.email && draft.phone) {
        try {
          const done = await finalizeAppointment(getFlowDraft(sessionId), input.channel);
          resetFlowDraft(sessionId);
          return respond({
            mode: 'APPOINTMENT',
            completedAction: done,
            reply: `✅ *Appointment Confirmed!*\n\n📌 *Ref:* ${done?.ref}\n🎯 *Topic:* ${svc}\n📅 *Date:* ${draft.date}\n🕒 *Slot:* ${(IST_SLOTS.find((s) => s.slotIndex === draft.slotIndex) || IST_SLOTS[0]).istLabel}\n🔗 *Meet Link:* ${done?.meetingLink}\n\nConfirmation email *${draft.email}* par bhej diya gaya hai!`,
            buttons: MAIN_MENU_BUTTONS,
          });
        } catch (err) {
          setFlowDraft(sessionId, { step: 'APT_DATE' });
          return respond({
            mode: 'APPOINTMENT',
            reply: `Oh, woh slot abhi-abhi book ho gaya! Please koi aur date/slot choose karein.`,
          });
        }
      }
      if (!draft.name) {
        return respond({ mode: 'APPOINTMENT', reply: `Topic: *${svc}* ✅\nAb apna *Full Name* batayein:` });
      }
      if (!draft.email) {
        return respond({ mode: 'APPOINTMENT', reply: `Apna *Email Address* batayein (meeting invite bhejne ke liye):` });
      }
      return respond({ mode: 'APPOINTMENT', reply: `Apna *Phone / WhatsApp Number* batayein:` });
    }

    case 'APT_NAME': {
      if (rawText.length < 2) {
        return respond({ mode: 'APPOINTMENT', reply: `Please apna valid Full Name enter karein:` });
      }
      if (draft.email && draft.phone) {
        const updated = setFlowDraft(sessionId, { name: rawText });
        try {
          const done = await finalizeAppointment(updated, input.channel);
          resetFlowDraft(sessionId);
          return respond({
            mode: 'APPOINTMENT',
            completedAction: done,
            reply: `✅ *Appointment Confirmed!*\n\n📌 *Ref:* ${done?.ref}\n🎯 *Topic:* ${updated.service}\n📅 *Date:* ${updated.date}\n🕒 *Slot:* ${(IST_SLOTS.find((s) => s.slotIndex === updated.slotIndex) || IST_SLOTS[0]).istLabel}\n🔗 *Meet Link:* ${done?.meetingLink}\n\nConfirmation email *${updated.email}* par bhej diya gaya hai!`,
            buttons: MAIN_MENU_BUTTONS,
          });
        } catch {
          resetFlowDraft(sessionId);
          return respond({ mode: 'MENU', reply: `Slot just fill ho gaya. Dobara try karne ke liye *Book Appointment* tap karein.`, buttons: MAIN_MENU_BUTTONS });
        }
      }
      setFlowDraft(sessionId, { name: rawText, step: 'APT_EMAIL' });
      return respond({ mode: 'APPOINTMENT', reply: `Thanks ${rawText}! Ab apna *Email Address* batayein (Google/Jitsi Meet link email par jayega):` });
    }

    case 'APT_EMAIL': {
      const email = sanitizeEmail(rawText);
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return respond({ mode: 'APPOINTMENT', reply: `Please ek valid email address likhein (e.g. \`name@company.com\`).` });
      }
      const updated = setFlowDraft(sessionId, { email });
      if (!updated.phone) {
        setFlowDraft(sessionId, { step: 'APT_PHONE' });
        return respond({ mode: 'APPOINTMENT', reply: `Great! Ab apna *WhatsApp / Phone Number* share karein:` });
      }
      try {
        const done = await finalizeAppointment(updated, input.channel);
        resetFlowDraft(sessionId);
        await syncDbSession(sessionId, input.channel, { name: updated.name, email, phone: updated.phone, leadCaptured: true });
        return respond({
          mode: 'APPOINTMENT',
          completedAction: done,
          reply: `✅ *Appointment Confirmed!*\n\n📌 *Ref:* ${done?.ref}\n🎯 *Topic:* ${updated.service}\n📅 *Date:* ${updated.date}\n🕒 *Slot:* ${(IST_SLOTS.find((s) => s.slotIndex === updated.slotIndex) || IST_SLOTS[0]).istLabel}\n🔗 *Meet Link:* ${done?.meetingLink}\n\nConfirmation email *${email}* par bhej diya gaya hai. Milte hain call par! 🙌`,
          buttons: MAIN_MENU_BUTTONS,
        });
      } catch {
        resetFlowDraft(sessionId);
        return respond({ mode: 'MENU', reply: `Yeh slot abhi fill ho gaya. Please dubara *Book Appointment* choose karein.`, buttons: MAIN_MENU_BUTTONS });
      }
    }

    case 'APT_PHONE': {
      const phone = sanitizePhone(rawText);
      if (phone.replace(/\D/g, '').length < 10) {
        return respond({ mode: 'APPOINTMENT', reply: `Please ek valid 10-digit phone/WhatsApp number enter karein:` });
      }
      const updated = setFlowDraft(sessionId, { phone });
      try {
        const done = await finalizeAppointment(updated, input.channel);
        resetFlowDraft(sessionId);
        await syncDbSession(sessionId, input.channel, { name: updated.name, email: updated.email, phone, leadCaptured: true });
        return respond({
          mode: 'APPOINTMENT',
          completedAction: done,
          reply: `✅ *Appointment Confirmed!*\n\n📌 *Ref:* ${done?.ref}\n🎯 *Topic:* ${updated.service}\n📅 *Date:* ${updated.date}\n🕒 *Slot:* ${(IST_SLOTS.find((s) => s.slotIndex === updated.slotIndex) || IST_SLOTS[0]).istLabel}\n🔗 *Meet Link:* ${done?.meetingLink}\n\nConfirmation email *${updated.email}* par bhej diya gaya hai! 🙌`,
          buttons: MAIN_MENU_BUTTONS,
        });
      } catch {
        resetFlowDraft(sessionId);
        return respond({ mode: 'MENU', reply: `Yeh slot abhi fill ho gaya. Please dubara *Book Appointment* choose karein.`, buttons: MAIN_MENU_BUTTONS });
      }
    }

    // --- QUOTE FLOW ---
    case 'QT_SERVICE': {
      const svc = matchServiceLabel(rawText, actionId);
      setFlowDraft(sessionId, { service: svc, step: 'QT_DETAILS' });
      return respond({
        mode: 'QUOTE',
        reply: `Selected: *${svc}* ✅\nAb short me apni *project requirement* batayein (kya banana hai, features, goal):`,
      });
    }

    case 'QT_DETAILS': {
      if (rawText.length < 5) {
        return respond({ mode: 'QUOTE', reply: `Please thoda detail me apni project requirement likhein (min 5 characters):` });
      }
      setFlowDraft(sessionId, { details: rawText, step: 'QT_BUDGET' });
      return respond({
        mode: 'QUOTE',
        reply: `Got it! Aapka approximate *Budget Range* kya hai?`,
        list: {
          header: 'Select Budget',
          buttonLabel: 'Pick Budget',
          sectionTitle: 'Estimated Budget',
          rows: BUDGET_TIERS.map((b) => ({ id: b.id, title: b.label })),
        },
      });
    }

    case 'QT_BUDGET': {
      const budget = matchBudgetLabel(rawText, actionId);
      const updated = setFlowDraft(sessionId, { budget });
      if (!updated.name) {
        setFlowDraft(sessionId, { step: 'QT_NAME' });
        return respond({ mode: 'QUOTE', reply: `Budget: *${budget}* ✅\nAb apna *Full Name* batayein:` });
      }
      if (!updated.email) {
        setFlowDraft(sessionId, { step: 'QT_EMAIL' });
        return respond({ mode: 'QUOTE', reply: `Apna *Email Address* share karein (official quote & portal login yahin jayega):` });
      }
      if (!updated.phone) {
        setFlowDraft(sessionId, { step: 'QT_PHONE' });
        return respond({ mode: 'QUOTE', reply: `Apna *Phone / WhatsApp Number* share karein:` });
      }
      const done = await finalizeQuote(updated, input.channel, input.ipAddress);
      resetFlowDraft(sessionId);
      await syncDbSession(sessionId, input.channel, { name: updated.name, email: updated.email, phone: updated.phone, service: updated.service, budget, leadCaptured: true });
      return respond({
        mode: 'QUOTE',
        completedAction: done,
        reply: `✅ *Quote Request Submitted!*\n\n📌 *Quote Ref:* #${done?.ref}\n💼 *Service:* ${updated.service}\n💰 *Budget:* ${budget}\n📧 *Email:* ${updated.email}\n\nHamari team 24 hours ke andar tailored proposal aur timeline aapke email + Client Portal (https://sapcod.com/portal/login) par share karegi!`,
        buttons: MAIN_MENU_BUTTONS,
      });
    }

    case 'QT_NAME': {
      if (rawText.length < 2) {
        return respond({ mode: 'QUOTE', reply: `Please apna valid Full Name likhein:` });
      }
      setFlowDraft(sessionId, { name: rawText, step: 'QT_EMAIL' });
      return respond({ mode: 'QUOTE', reply: `Thanks ${rawText}! Apna *Email Address* batayein (quote PDF aur Client Portal login email par jayega):` });
    }

    case 'QT_EMAIL': {
      const email = sanitizeEmail(rawText);
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return respond({ mode: 'QUOTE', reply: `Please ek valid email address enter karein:` });
      }
      const updated = setFlowDraft(sessionId, { email });
      if (!updated.phone) {
        setFlowDraft(sessionId, { step: 'QT_PHONE' });
        return respond({ mode: 'QUOTE', reply: `Almost done! Apna *WhatsApp / Phone Number* share karein:` });
      }
      const done = await finalizeQuote(updated, input.channel, input.ipAddress);
      resetFlowDraft(sessionId);
      await syncDbSession(sessionId, input.channel, { name: updated.name, email, phone: updated.phone, service: updated.service, budget: updated.budget, leadCaptured: true });
      return respond({
        mode: 'QUOTE',
        completedAction: done,
        reply: `✅ *Quote Request Submitted!*\n\n📌 *Quote Ref:* #${done?.ref}\n💼 *Service:* ${updated.service}\n💰 *Budget:* ${updated.budget}\n📧 *Email:* ${email}\n\nAapko quote confirmation aur Client Portal details email kar di gayi hain. 24 hours me tailored proposal mil jayega! 🚀`,
        buttons: MAIN_MENU_BUTTONS,
      });
    }

    case 'QT_PHONE': {
      const phone = sanitizePhone(rawText);
      if (phone.replace(/\D/g, '').length < 10) {
        return respond({ mode: 'QUOTE', reply: `Please ek valid 10-digit phone/WhatsApp number likhein:` });
      }
      const updated = setFlowDraft(sessionId, { phone });
      const done = await finalizeQuote(updated, input.channel, input.ipAddress);
      resetFlowDraft(sessionId);
      await syncDbSession(sessionId, input.channel, { name: updated.name, email: updated.email, phone, service: updated.service, budget: updated.budget, leadCaptured: true });
      return respond({
        mode: 'QUOTE',
        completedAction: done,
        reply: `✅ *Quote Request Submitted!*\n\n📌 *Quote Ref:* #${done?.ref}\n💼 *Service:* ${updated.service}\n💰 *Budget:* ${updated.budget}\n📧 *Email:* ${updated.email}\n\nConfirmation email aur Client Portal access bhej diya gaya hai. Proposal 24 hours me share hoga! 🚀`,
        buttons: MAIN_MENU_BUTTONS,
      });
    }

    // --- CONTACT FLOW ---
    case 'CT_NAME': {
      if (rawText.length < 2) {
        return respond({ mode: 'CONTACT', reply: `Please apna valid Full Name likhein:` });
      }
      setFlowDraft(sessionId, { name: rawText, step: 'CT_EMAIL' });
      return respond({ mode: 'CONTACT', reply: `Thanks ${rawText}! Apna *Email Address* share karein:` });
    }

    case 'CT_EMAIL': {
      const email = sanitizeEmail(rawText);
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return respond({ mode: 'CONTACT', reply: `Please ek valid email address likhein:` });
      }
      const updated = setFlowDraft(sessionId, { email });
      if (!updated.phone) {
        setFlowDraft(sessionId, { step: 'CT_PHONE' });
        return respond({ mode: 'CONTACT', reply: `Apna *Phone / WhatsApp Number* share karein:` });
      }
      setFlowDraft(sessionId, { step: 'CT_MESSAGE' });
      return respond({ mode: 'CONTACT', reply: `Apna message / sawaal likhein, main seedha SapCod team ko forward kar dunga:` });
    }

    case 'CT_PHONE': {
      const phone = sanitizePhone(rawText);
      if (phone.replace(/\D/g, '').length < 10) {
        return respond({ mode: 'CONTACT', reply: `Please ek valid 10-digit phone number likhein:` });
      }
      setFlowDraft(sessionId, { phone, step: 'CT_MESSAGE' });
      return respond({ mode: 'CONTACT', reply: `Great! Ab apna message / requirement likhein:` });
    }

    case 'CT_MESSAGE': {
      if (rawText.length < 3) {
        return respond({ mode: 'CONTACT', reply: `Please apna message thoda clearly likhein:` });
      }
      const updated = setFlowDraft(sessionId, { message: rawText });
      const done = await finalizeContact(updated, input.channel, input.ipAddress);
      resetFlowDraft(sessionId);
      await syncDbSession(sessionId, input.channel, { name: updated.name, email: updated.email, phone: updated.phone, leadCaptured: true });
      return respond({
        mode: 'CONTACT',
        completedAction: done,
        reply: `✅ *Message Sent to SapCod Team!*\n\n📌 *Ref:* #${done?.ref}\nHamari team 24 business hours ke andar *${updated.email}* ya aapke WhatsApp par reply karegi. Aur koi sawaal ho to yahin pooch sakte hain!`,
        buttons: MAIN_MENU_BUTTONS,
      });
    }

    // --- DEFAULT AI Q&A MODE ---
    case 'IDLE':
    default: {
      const history = getLocalHistory(sessionId);
      const aiReply = await generateGeminiAnswer(rawText, history, input.channel, draft.name);
      return respond({
        mode: 'AI',
        reply: aiReply,
        buttons: MAIN_MENU_BUTTONS,
      });
    }
  }
}
