/**
 * SapCod Innovation Lab — Customer Onboarding & CRM Intelligence Engine
 * 
 * Provides:
 * 1. Conversational identity establishment (Name -> Mobile -> Consent -> Requirement)
 * 2. Strict mobile normalization (Indian E.164 +91 and International E.164)
 * 3. Dummy / invalid mobile rejection
 * 4. Separate service & marketing consent tracking
 * 5. Natural interruption & correction handling
 * 6. Returning customer recognition with duplicate prevention
 * 7. Scoped customer memories & requirement classification
 */

import prisma from '@/lib/prisma';
import { isSensitiveMemory } from '@/lib/ai-memory-engine';

export interface MobileValidationResult {
  valid: boolean;
  normalized?: string;
  raw?: string;
  reason?: string;
}

export interface CustomerLeadData {
  id?: string;
  fullName: string;
  mobile: string;
  normalizedMobile: string;
  email?: string | null;
  companyName?: string | null;
  requirements?: string | null;
  interestedServices?: string | null;
  customerType?: string;
  leadStatus?: string;
  source?: string;
  consentGiven: boolean;
  consentTimestamp?: Date | null;
  marketingConsent?: boolean;
  marketingConsentAt?: Date | null;
  assignedStaffId?: string | null;
  followUpStatus?: string;
  followUpDate?: Date | null;
  internalNotes?: string | null;
  customerPreferences?: string | null;
}

/**
 * 1. Extract and clean customer name from user input
 * Handles conversational prefixes like:
 * "My name is Sanjeev", "I am Rahul", "Call me Priya", "Dr. Sanjeev Sharma", "Sanjeev",
 * "Mera naam Rajiv hai", "Aap mujhe Amit bula sakte hain", "Actually my name is John"
 */
export function extractCustomerName(text: string): string | null {
  if (!text || typeof text !== 'string') return null;

  let cleaned = text.trim();

  // If text contains a question mark, it is an inquiry, not a name
  if (cleaned.includes('?')) {
    return null;
  }

  // Strip trailing punctuation
  cleaned = cleaned.replace(/[.,!?;:]+$/, '').trim();

  // Handle corrections: "Actually my name is Rajiv", "Wait, call me Priya", "Correction: it is Amit"
  const correctionMatch = cleaned.match(/(?:actually|wait|correction|sorry|no)\s*,?\s*(?:my\s+name\s+is|call\s+me|it\s+is|it's)?\s*([a-zA-Z\s.'-]{2,40})/i);
  if (correctionMatch && correctionMatch[1]) {
    cleaned = correctionMatch[1].trim();
  }

  // Remove common conversational prefixes
  const prefixPatterns = [
    /^(?:hi|hello|hey|namaste|greetings)?\s*,?\s*(?:my\s+name\s+is|i\s+am|i'm|myself|this\s+is|call\s+me|it\s+is|it's)\s+/i,
    /^(?:mera\s+naam|mujhe|aap\s+mujhe)\s+/i,
    /^(?:you\s+can\s+call\s+me|people\s+call\s+me)\s+/i,
  ];

  let hasPrefix = false;
  for (const pattern of prefixPatterns) {
    if (pattern.test(cleaned)) {
      hasPrefix = true;
      cleaned = cleaned.replace(pattern, '').trim();
      break;
    }
  }

  // Remove common Hindi/Hinglish suffixes (e.g. "naam hai", "bula sakte ho")
  cleaned = cleaned.replace(/\s+(?:naam\s+)?(?:hai|hoon|bula\s+sakte\s+ho|boliye)$/i, '').trim();

  // Strip titles if prefixing
  const titleMatch = cleaned.match(/^(?:mr\.|mrs\.|ms\.|dr\.|prof\.)\s+/i);
  let titlePrefix = '';
  if (titleMatch) {
    titlePrefix = titleMatch[0];
    cleaned = cleaned.substring(titlePrefix.length).trim();
  }

  // Reject common non-name query words, greetings, or consent phrases
  const nonNameKeywords = [
    // Greetings & pleasantries
    'hello', 'heloo', 'hellow', 'hlw', 'hlo', 'hi', 'hii', 'hiii', 'heyy', 'hey', 'hiya',
    'namaste', 'namaskar', 'pranam', 'pranaam', 'salaam', 'salam', 'adaab',
    'good morning', 'good afternoon', 'good evening', 'good day', 'morning',
    'yo', 'sup', 'hola', 'bonjour', 'howdy', 'test', 'testing', 'check',
    // Inquiries & business terms
    'services', 'service', 'pricing', 'price', 'cost', 'rates', 'rate', 'help',
    'what', 'how', 'why', 'who', 'where', 'when', 'sapcod', 'website', 'app', 'software', 'project',
    'quote', 'quotation', 'brochure', 'portfolio', 'contact', 'demo', 'bot', 'assistant',
    'kya', 'kaise', 'karo', 'chahiye', 'shukriya', 'good', 'fine', 'thanks', 'thank you',
    // Consent & short confirmations
    'yes', 'no', 'just browse', 'browse', 'no thanks', 'agree', 'skip', 'ok', 'okay', 'yup', 'nope'
  ];

  const lower = cleaned.toLowerCase();
  if (nonNameKeywords.includes(lower)) {
    return null;
  }

  // Reject regex variations of greetings without explicit identity prefix (e.g. "heloooo", "hiiii", "hey there")
  if (!hasPrefix && /^(?:hi+|he+l+o+|he+y+|namaste|hola|yo+|sup|greetings)\b/i.test(cleaned)) {
    return null;
  }

  // If no prefix was used, check if sentence looks like a question or phrase
  if (!hasPrefix) {
    if (/^(?:what|how|why|who|where|when|can\s+you|do\s+you|tell\s+me|is\s+there)\b/i.test(cleaned)) {
      return null;
    }
    if (/\b(?:services|service|pricing|cost|portfolio|quote|help)\b/i.test(cleaned)) {
      return null;
    }
  }

  // Must only contain letters, spaces, hyphens, dots, and apostrophes
  if (!/^[a-zA-Z\s.'-]+$/.test(cleaned)) {
    return null;
  }

  // Name length validation: between 2 and 40 characters
  if (cleaned.length < 2 || cleaned.length > 40) {
    return null;
  }

  // Word count check: names should be between 1 and 4 words
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length > 4) {
    return null;
  }

  // Re-attach title if present
  const finalName = titlePrefix ? `${titlePrefix}${cleaned}` : cleaned;
  
  // Format with title case
  return finalName
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/**
 * 2. Mobile Number Normalization & Validation
 * - Indian mobiles: 10-digit starting with 6-9 -> +91XXXXXXXXXX
 * - International mobiles: + followed by 10-15 digits -> ITU-T E.164
 * - Rejects dummy numbers: identical digits, sequences, invalid lengths
 */
export function normalizeMobileNumber(raw: string): MobileValidationResult {
  if (!raw || typeof raw !== 'string') {
    return { valid: false, reason: 'Empty phone number input.' };
  }

  const trimmed = raw.trim();
  
  // Extract digits and check for leading plus
  const hasPlus = trimmed.startsWith('+');
  const digitsOnly = trimmed.replace(/\D/g, '');

  // 1. Length bounds: Minimum 10 digits, Maximum 15 digits (ITU-T E.164)
  if (digitsOnly.length < 10) {
    return { valid: false, raw: trimmed, reason: 'Phone number must have at least 10 digits.' };
  }
  if (digitsOnly.length > 15) {
    return { valid: false, raw: trimmed, reason: 'Phone number exceeds maximum standard length of 15 digits.' };
  }

  // 2. Reject obvious dummy / placeholder numbers:
  // - All identical digits (e.g. 0000000000, 9999999999, 1111111111)
  if (/^(\d)\1+$/.test(digitsOnly)) {
    return { valid: false, raw: trimmed, reason: 'Invalid placeholder number with repeating identical digits.' };
  }

  // - Ascending / descending sequential dummy numbers
  const sequentialPatterns = [
    '1234567890',
    '0123456789',
    '9876543210',
    '0987654321',
    '12345678901',
    '98765432109',
  ];
  if (sequentialPatterns.includes(digitsOnly) || digitsOnly.includes('1234567890')) {
    return { valid: false, raw: trimmed, reason: 'Invalid sequential test number.' };
  }

  // 3. Indian Mobile Numbers
  // Standard format: starts with 6, 7, 8, or 9
  if (digitsOnly.length === 10) {
    const firstDigit = digitsOnly.charAt(0);
    if (!['6', '7', '8', '9'].includes(firstDigit)) {
      return { valid: false, raw: trimmed, reason: 'Indian 10-digit mobile numbers must begin with 6, 7, 8, or 9.' };
    }
    return { valid: true, normalized: `+91${digitsOnly}`, raw: trimmed };
  }

  // 11 digits starting with 0 (Indian local prefix with trunk 0)
  if (digitsOnly.length === 11 && digitsOnly.startsWith('0')) {
    const stripped = digitsOnly.slice(1);
    const firstDigit = stripped.charAt(0);
    if (!['6', '7', '8', '9'].includes(firstDigit)) {
      return { valid: false, raw: trimmed, reason: 'Indian mobile number must begin with 6, 7, 8, or 9.' };
    }
    return { valid: true, normalized: `+91${stripped}`, raw: trimmed };
  }

  // 12 digits starting with 91 (Indian country code without +)
  if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
    const stripped = digitsOnly.slice(2);
    const firstDigit = stripped.charAt(0);
    if (!['6', '7', '8', '9'].includes(firstDigit)) {
      return { valid: false, raw: trimmed, reason: 'Indian mobile number must begin with 6, 7, 8, or 9.' };
    }
    return { valid: true, normalized: `+91${stripped}`, raw: trimmed };
  }

  // 4. International Mobile Numbers with Country Code
  if (hasPlus || trimmed.startsWith('00')) {
    const cleanDigits = trimmed.startsWith('00') ? digitsOnly.slice(2) : digitsOnly;
    if (cleanDigits.length >= 10 && cleanDigits.length <= 15) {
      return { valid: true, normalized: `+${cleanDigits}`, raw: trimmed };
    }
  }

  // If provided as a standard 10-15 digit string without prefix
  if (digitsOnly.length >= 10 && digitsOnly.length <= 15) {
    return { valid: true, normalized: `+${digitsOnly}`, raw: trimmed };
  }

  return { valid: false, raw: trimmed, reason: 'Unable to validate mobile number.' };
}

/**
 * 3. Detect Consent Choice
 * Analyzes visitor's response to the contact details saving request.
 * Separate service communication from marketing consent.
 */
export function detectConsentChoice(text: string): 'AFFIRMATIVE' | 'DECLINED' | 'UNKNOWN' {
  if (!text || typeof text !== 'string') return 'UNKNOWN';

  const lower = text.toLowerCase().trim();

  // Affirmative patterns
  const affirmativeKeywords = [
    'yes', 'sure', 'save', 'save details', 'save my details', 'save it',
    'ok', 'okay', 'fine', 'go ahead', 'proceed', 'haan', 'ha', 'theek hai',
    'agree', 'i agree', 'yes please', 'of course', 'yup', 'yeah', 'yep',
    'yes, save my details', 'save my info', 'save contact', 'allow'
  ];

  for (const kw of affirmativeKeywords) {
    if (lower === kw || lower.startsWith(`${kw} `) || lower.endsWith(` ${kw}`) || lower.includes(` ${kw} `)) {
      return 'AFFIRMATIVE';
    }
  }

  // Declined patterns
  const declinedKeywords = [
    'no', 'nope', 'nah', 'not now', 'don\'t save', 'dont save', 'do not save',
    'just browse', 'only browse', 'skip', 'no thanks', 'nahi', 'nahi chahiye',
    'no, just browse', 'browse only', 'cancel', 'decline', 'refuse', 'pass'
  ];

  for (const kw of declinedKeywords) {
    if (lower === kw || lower.startsWith(`${kw} `) || lower.endsWith(` ${kw}`) || lower.includes(` ${kw} `)) {
      return 'DECLINED';
    }
  }

  return 'UNKNOWN';
}

/**
 * 4. Detect Conversational Interruption
 * Visitor asks an inquisitive question (about services, pricing, company)
 * before finishing the onboarding flow.
 */
export function isConversationalInterruption(text: string): boolean {
  if (!text || typeof text !== 'string') return false;

  const lower = text.toLowerCase().trim();

  // If user is introducing themselves, it's an identity statement, not an interruption
  if (/^(?:my\s+name\s+is|i\s+am|i'm|call\s+me|mera\s+naam|myself)\b/i.test(lower)) {
    return false;
  }

  const questionPatterns = [
    /^(?:what|how|why|who|can you|do you|is there|where|tell me)\b/i,
    /\b(?:services|service|pricing|cost|rates|portfolio|projects|case studies|technology|tech stack|team|office|location|quote|estimate)\b/i,
    /(?:kya karte ho|kya service|kitna kharcha|kaha par hai|kaise karte ho)/i,
    /\?$/,
  ];

  return questionPatterns.some((pattern) => pattern.test(lower));
}

/**
 * 5. Intelligent Requirement Categorization
 * Maps visitor conversation to SapCod service categories and summary
 */
export function detectServiceInterests(text: string): { categories: string[]; summary: string } {
  if (!text || typeof text !== 'string') {
    return { categories: [], summary: '' };
  }

  const lower = text.toLowerCase();
  const categories: string[] = [];

  if (/\b(?:saas|mvp|platform|startup|product development|portal|dashboard|b2b)\b/i.test(lower)) {
    categories.push('SAAS_MVP');
  }
  if (/\b(?:algo|algorithmic|trading|fintech|zerodha|broker|dhan|fyers|strategy|backtest|stock|crypto)\b/i.test(lower)) {
    categories.push('FINTECH_ALGO_TRADING');
  }
  if (/\b(?:ai|machine learning|automation|workflow|llm|agent|chatbot|rag|gemini|openai|n8n)\b/i.test(lower)) {
    categories.push('AI_AUTOMATION');
  }
  if (/\b(?:website|web design|web development|next\.js|react|landing page|frontend|tailwind)\b/i.test(lower)) {
    categories.push('WEB_DEVELOPMENT');
  }
  if (/\b(?:mobile app|ios|android|react native|flutter|app store|play store)\b/i.test(lower)) {
    categories.push('MOBILE_DEVELOPMENT');
  }
  if (/\b(?:erp|crm|custom software|backend|api|database|microservice|cloud architecture|aws)\b/i.test(lower)) {
    categories.push('CUSTOM_SOFTWARE');
  }
  if (/\b(?:consulting|audit|code review|architecture review|security audit|optimization)\b/i.test(lower)) {
    categories.push('CONSULTING');
  }

  const summary = categories.length > 0
    ? `Interested in ${categories.map((c) => c.replace(/_/g, ' ')).join(', ')}`
    : text.slice(0, 150);

  return { categories, summary };
}

/**
 * 6. Database Operations:
 * Find CustomerLead by normalizedMobile (Single customer identity)
 */
export async function findCustomerByMobile(normalizedMobile: string) {
  if (!normalizedMobile) return null;
  return await prisma.customerLead.findUnique({
    where: { normalizedMobile },
    include: {
      memories: true,
      sessions: {
        take: 5,
        orderBy: { createdAt: 'desc' },
      },
    },
  });
}

/**
 * Upsert CustomerLead & link with AiVisitorSession
 */
export async function upsertCustomerLead(data: {
  fullName: string;
  mobile: string;
  normalizedMobile: string;
  email?: string | null;
  companyName?: string | null;
  requirements?: string | null;
  interestedServices?: string | null;
  consentGiven: boolean;
  marketingConsent?: boolean;
  sessionId: string;
}) {
  const existing = await prisma.customerLead.findUnique({
    where: { normalizedMobile: data.normalizedMobile },
  });

  let customerLead;

  if (existing) {
    // Update existing customer record without creating duplicates
    customerLead = await prisma.customerLead.update({
      where: { id: existing.id },
      data: {
        fullName: data.fullName || existing.fullName,
        email: data.email || existing.email,
        companyName: data.companyName || existing.companyName,
        requirements: data.requirements || existing.requirements,
        interestedServices: data.interestedServices || existing.interestedServices,
        lastInteractionAt: new Date(),
        consentGiven: data.consentGiven,
        consentTimestamp: data.consentGiven ? (existing.consentTimestamp || new Date()) : existing.consentTimestamp,
        marketingConsent: data.marketingConsent ?? existing.marketingConsent,
        marketingConsentAt: data.marketingConsent ? (existing.marketingConsentAt || new Date()) : existing.marketingConsentAt,
      },
    });
  } else {
    // Create new structured customer lead record
    customerLead = await prisma.customerLead.create({
      data: {
        fullName: data.fullName,
        mobile: data.mobile,
        normalizedMobile: data.normalizedMobile,
        email: data.email || null,
        companyName: data.companyName || null,
        requirements: data.requirements || null,
        interestedServices: data.interestedServices || null,
        customerType: 'PROSPECT',
        leadStatus: 'NEW',
        source: 'AI_ASSISTANT',
        consentGiven: data.consentGiven,
        consentTimestamp: data.consentGiven ? new Date() : null,
        marketingConsent: data.marketingConsent || false,
        marketingConsentAt: data.marketingConsent ? new Date() : null,
        followUpStatus: 'PENDING',
      },
    });
  }

  // Link current session to customer lead
  await prisma.aiVisitorSession.updateMany({
    where: { sessionId: data.sessionId },
    data: {
      customerLeadId: customerLead.id,
      visitorName: customerLead.fullName,
      visitorPhone: customerLead.mobile,
      leadCaptured: true,
      consentGiven: data.consentGiven,
      marketingConsent: data.marketingConsent || false,
      onboardingStep: 'ONBOARDED',
    },
  });

  return customerLead;
}

/**
 * Save Scoped Customer Memory (associated directly with CustomerLead.id)
 */
export async function saveCustomerMemory(
  customerLeadId: string,
  key: string,
  value: string,
  category = 'GENERAL',
  source = 'CONVERSATION'
) {
  if (!customerLeadId || !key || !value) return null;

  if (isSensitiveMemory(value)) {
    console.warn('[Customer Memory]: Blocked sensitive memory item persistence.');
    return null;
  }

  return await prisma.customerMemory.upsert({
    where: {
      customerLeadId_key: {
        customerLeadId,
        key,
      },
    },
    update: {
      value,
      category,
      source,
      updatedAt: new Date(),
    },
    create: {
      customerLeadId,
      key,
      value,
      category,
      source,
    },
  });
}

/**
 * Retrieve all customer memories for a given customer lead
 */
export async function getCustomerMemories(customerLeadId: string) {
  if (!customerLeadId) return [];
  return await prisma.customerMemory.findMany({
    where: { customerLeadId },
    orderBy: { updatedAt: 'desc' },
  });
}
