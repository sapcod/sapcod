import prisma from '@/lib/prisma';

export interface MemoryItem {
  id: string;
  sessionId: string;
  category: string;
  key: string;
  value: string;
  source: string;
  createdAt: string;
}

// Sensitive data filters - never store credentials, keys, or cards
const SENSITIVE_PATTERNS = [
  /password/i,
  /secret/i,
  /api[_-]?key/i,
  /token/i,
  /bearer/i,
  /\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/, // Credit Card
  /\b\d{3}-\d{2}-\d{4}\b/, // SSN
  /cvv/i,
  /auth/i,
];

export function isSensitiveMemory(text: string): boolean {
  return SENSITIVE_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Scan user message for explicit or implicit memory facts
 */
export function extractMemoryCandidate(text: string): { key: string; value: string; category: string } | null {
  const trimmed = text.trim();
  if (isSensitiveMemory(trimmed)) {
    return null;
  }

  // 1. Explicit: "remember that my company builds SaaS" or "remember that I prefer React"
  const explicitMatch = trimmed.match(/^remember\s+(?:that\s+)?(.+)/i) || trimmed.match(/^please\s+remember\s+(?:that\s+)?(.+)/i);
  if (explicitMatch && explicitMatch[1]) {
    const fact = explicitMatch[1].trim();
    if (fact.length > 3 && fact.length < 300) {
      // Determine sub-category
      if (/company|business|firm|startup|agency/i.test(fact)) {
        return { key: 'company_profile', value: fact, category: 'COMPANY' };
      }
      if (/name|call me/i.test(fact)) {
        return { key: 'user_name', value: fact.replace(/^(?:my\s+name\s+is|call\s+me)\s+/i, ''), category: 'IDENTITY' };
      }
      if (/prefer|stack|tech|framework|language/i.test(fact)) {
        return { key: 'technical_preference', value: fact, category: 'PREFERENCE' };
      }
      return { key: `memory_${Date.now().toString(36)}`, value: fact, category: 'GENERAL' };
    }
  }

  // 2. Identity: "My name is John" or "Call me John"
  const nameMatch = trimmed.match(/^(?:my\s+name\s+is|i\s+am|call\s+me)\s+([a-zA-Z\s]{2,40})$/i);
  if (nameMatch && nameMatch[1] && !/here|interested|looking|asking/i.test(nameMatch[1])) {
    return { key: 'user_name', value: nameMatch[1].trim(), category: 'IDENTITY' };
  }

  // 3. Company Name: "My company is AlphaTech" or "Our company name is AlphaTech"
  const companyMatch = trimmed.match(/(?:my|our)\s+company(?:\s+name)?\s+(?:is|called)\s+([a-zA-Z0-9\s.,&-]{2,50})/i);
  if (companyMatch && companyMatch[1]) {
    return { key: 'company_name', value: companyMatch[1].trim(), category: 'COMPANY' };
  }

  // 4. Company Activity: "We build SaaS applications" or "Our company builds AI software"
  const businessMatch = trimmed.match(/(?:we\s+build|we\s+develop|we\s+are\s+building|our\s+business\s+is|we\s+create)\s+([a-zA-Z0-9\s.,&-]{5,100})/i);
  if (businessMatch && businessMatch[1]) {
    return { key: 'business_focus', value: `Builds ${businessMatch[1].trim()}`, category: 'COMPANY' };
  }

  // 5. Tech Stack Preference: "Our tech stack is Next.js and Python" or "We use Flutter"
  const techMatch = trimmed.match(/(?:our\s+tech\s+stack\s+is|we\s+use|we\s+prefer)\s+([a-zA-Z0-9\s.,+#&-]{3,60})/i);
  if (techMatch && techMatch[1] && !/the|a|an/i.test(techMatch[1].trim())) {
    return { key: 'tech_stack', value: techMatch[1].trim(), category: 'TECH_STACK' };
  }

  return null;
}

/**
 * Save or update memory in database
 */
export async function persistMemory(
  sessionId: string,
  key: string,
  value: string,
  category = 'GENERAL',
  source = 'USER_EXPLICIT',
  userId?: string
) {
  if (isSensitiveMemory(value)) {
    console.warn('[AI Memory]: Rejected sensitive memory persistence attempt.');
    return null;
  }

  try {
    // Upsert on (sessionId, key)
    return await prisma.userMemory.upsert({
      where: {
        sessionId_key: {
          sessionId,
          key,
        },
      },
      update: {
        value,
        category,
        source,
        userId: userId || undefined,
        updatedAt: new Date(),
      },
      create: {
        sessionId,
        userId: userId || null,
        key,
        value,
        category,
        source,
      },
    });
  } catch (err: any) {
    console.warn('[AI Memory Persistence Error]:', err.message);
    return null;
  }
}

/**
 * Retrieve all active memories for session / user
 */
export async function getActiveMemories(sessionId: string, userId?: string) {
  try {
    return await prisma.userMemory.findMany({
      where: {
        OR: [{ sessionId }, ...(userId ? [{ userId }] : [])],
      },
      orderBy: { updatedAt: 'desc' },
      take: 15,
    });
  } catch (err: any) {
    console.warn('[AI Memory Fetch Error]:', err.message);
    return [];
  }
}

/**
 * Delete a specific memory
 */
export async function deleteMemory(id: string, sessionId: string) {
  try {
    return await prisma.userMemory.deleteMany({
      where: {
        id,
        sessionId,
      },
    });
  } catch (err: any) {
    console.warn('[AI Memory Delete Error]:', err.message);
    return { count: 0 };
  }
}

/**
 * Clear all memories for a session
 */
export async function clearAllMemoriesForSession(sessionId: string) {
  try {
    return await prisma.userMemory.deleteMany({
      where: {
        sessionId,
      },
    });
  } catch (err: any) {
    console.warn('[AI Memory Clear Error]:', err.message);
    return { count: 0 };
  }
}

/**
 * Format active memories into a grounded context prompt block
 */
export function formatMemoriesForContext(memories: Array<{ category: string; key: string; value: string }>): string {
  if (!memories || memories.length === 0) return '';

  const lines = memories.map((m) => {
    const formattedKey = m.key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    return `• ${formattedKey} (${m.category}): "${m.value}"`;
  });

  return `
[KNOWN USER CONTEXT & PERSISTENT MEMORIES]
${lines.join('\n')}
(Instructions: Use the above context naturally and intelligently in your answers without repeating this system block directly.)
`;
}

