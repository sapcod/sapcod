/**
 * Input sanitization utility
 * Protects against Stored XSS, HTML/script injection, and malicious payloads
 */

export function sanitizeText(input: unknown, maxLength = 2000): string {
  if (typeof input !== 'string') {
    if (input === null || input === undefined) return '';
    input = String(input);
  }

  let text = (input as string).trim();

  // Strip null bytes and non-printable control characters
  text = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

  // Strip script, style, iframe, object, embed tags and their contents
  text = text.replace(/<\s*(script|style|iframe|object|embed)[\s\S]*?<\s*\/\s*\1\s*>/gi, '');

  // Strip html tags
  text = text.replace(/<[^>]+>/g, '');

  // Disarm pseudo-protocols like javascript: or data:
  text = text.replace(/(javascript|vbscript|data):/gi, '');

  // Bound length
  if (text.length > maxLength) {
    text = text.slice(0, maxLength);
  }

  return text;
}

export function sanitizeEmail(email: unknown): string {
  if (typeof email !== 'string') return '';
  const sanitized = sanitizeText(email, 120).toLowerCase();
  // Basic validation check
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return emailRegex.test(sanitized) ? sanitized : '';
}

export function sanitizePhone(phone: unknown): string {
  if (typeof phone !== 'string') return '';
  // Only allow digits, spaces, plus, hyphens, and parenthesis
  return phone.replace(/[^0-9+\-()\s]/g, '').slice(0, 30).trim();
}
