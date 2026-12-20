/**
 * Recursively unwraps nested JSON note wrappers and strips raw HTML/CSS tags
 * so Latest Note previews are always clean, concise, and easy to read.
 */
export function cleanReadableNote(raw: unknown): string {
  if (!raw) return '';
  let val: unknown = raw;
  for (let depth = 0; depth < 4; depth++) {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('"')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (parsed && typeof parsed === 'object' && 'notes' in parsed) {
            val = (parsed as { notes?: unknown }).notes;
            continue;
          }
          if (typeof parsed === 'string') {
            val = parsed;
            continue;
          }
        } catch {
          // Not valid JSON; treat as plain/HTML text
        }
      }
      break;
    } else if (val && typeof val === 'object' && 'notes' in val) {
      val = (val as { notes?: unknown }).notes;
    } else {
      break;
    }
  }
  const str = typeof val === 'string' ? val : '';
  if (!str) return '';
  return str
    .replace(/<!DOCTYPE[^>]*>/gi, ' ')
    .replace(/<head[\s\S]*?<\/head>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&bull;/gi, '•')
    .replace(/&rarr;/gi, '→')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}
