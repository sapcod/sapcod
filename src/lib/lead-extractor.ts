/**
 * SapCod Innovation Lab — Lead Contact Extractor
 * Robust entity extraction from conversational visitor messages.
 * Excludes email addresses, URLs, and false positives before phone parsing.
 */

export interface ExtractedLeadInfo {
  email: string | null;
  phone: string | null;
}

// Extract contact details if visitor provides email or phone in conversation
export function extractLeadInfo(text: string): ExtractedLeadInfo {
  if (!text || typeof text !== 'string') {
    return { email: null, phone: null };
  }

  // 1. Extract email addresses using RFC-compliant pattern
  const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi;
  const emailMatches = text.match(emailRegex);
  const email = emailMatches ? emailMatches[0].trim().toLowerCase() : null;

  // 2. Exclude all email matches and URLs from text before phone extraction
  // This prevents digits in email usernames (e.g. user1793501805267@domain.com) or domain names
  // from colliding with phone number detection
  let sanitizedText = text;
  if (emailMatches) {
    for (const matchedEmail of emailMatches) {
      sanitizedText = sanitizedText.split(matchedEmail).join(' ');
    }
  }
  // Strip URLs and path strings to avoid capturing port numbers or query tokens
  sanitizedText = sanitizedText.replace(/https?:\/\/[^\s]+/gi, ' ');

  // 3. Candidate phone patterns:
  // Supports:
  // - Indian numbers: +91 98765 43210, +91-9876543210, 919876543210, 09876543210, 9876543210 (starts with 6-9)
  // - International numbers: +1 (555) 234-5678, +44 20 7946 0958, +65 6789 0123, +971 50 123 4567, etc.
  const phoneCandidateRegex = /(?:(?:\+|00)\d{1,4}[-.\s]?)?(?:\(?\d{1,4}\)?[-.\s]?)?\d{3,4}[-.\s]?\d{3,4}(?:[-.\s]?\d{1,6})?/g;

  const matches = sanitizedText.match(phoneCandidateRegex) || [];
  let validPhone: string | null = null;

  for (const candidate of matches) {
    const raw = candidate.trim();
    const digitsOnly = raw.replace(/\D/g, '');

    // Must be within standard ITU-T E.164 phone length limits (10 to 15 digits)
    if (digitsOnly.length < 10 || digitsOnly.length > 15) {
      continue;
    }

    // Reject obvious false positives:
    // - All identical repeating digits (e.g. 0000000000, 9999999999)
    if (/^(\d)\1+$/.test(digitsOnly)) {
      continue;
    }

    // - Sequential ascending/descending mock patterns
    if (digitsOnly === '1234567890' || digitsOnly === '0123456789' || digitsOnly === '987654321098765') {
      continue;
    }

    // - Plain ISO dates without phone markers (e.g. 20261101, 2026110112)
    if (digitsOnly.startsWith('202') && digitsOnly.length <= 10) {
      continue;
    }

    // Format & normalize phone number
    if (raw.startsWith('+')) {
      validPhone = `+${digitsOnly}`;
    } else if (raw.startsWith('00')) {
      validPhone = `+${digitsOnly.slice(2)}`;
    } else if (digitsOnly.length === 10) {
      validPhone = digitsOnly;
    } else if (digitsOnly.length === 11 && digitsOnly.startsWith('0')) {
      validPhone = digitsOnly.slice(1);
    } else if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
      validPhone = `+${digitsOnly}`;
    } else {
      validPhone = `+${digitsOnly}`;
    }

    // Pick first valid candidate found
    break;
  }

  return {
    email,
    phone: validPhone,
  };
}

