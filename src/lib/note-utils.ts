export interface NoteEntry {
  id: string;
  text: string;
  by: string;
  at: string;
}

/**
 * Recursively unwraps nested/truncated JSON note wrappers and strips HTML/CSS
 * so Latest Note previews are always clean, human-readable plain text.
 */
export function cleanReadableNote(raw: unknown): string {
  if (!raw) return '';
  let val: unknown = raw;

  for (let depth = 0; depth < 6; depth++) {
    if (val && typeof val === 'object' && 'notes' in val) {
      val = (val as { notes?: unknown }).notes;
      continue;
    }
    if (typeof val !== 'string') break;

    const trimmed = val.trim();
    if (!trimmed) return '';

    // 1. Try standard JSON.parse
    if (trimmed.startsWith('{') || trimmed.startsWith('"')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed !== val) {
          val = parsed;
          continue;
        }
      } catch {
        // 2. Fallback for truncated/unescaped JSON like {"notes":"{\"notes\":\"...
        const nestedMatch = trimmed.match(/^(?:\{\s*"notes"\s*:\s*"|\\?"notes\\?"\s*:\s*\\?")([\s\S]*)$/);
        if (nestedMatch && nestedMatch[1]) {
          val = nestedMatch[1]
            .replace(/"\s*\}\s*$/, '')
            .replace(/\\"/g, '"')
            .replace(/\\\\n/g, '\n')
            .replace(/\\n/g, '\n')
            .replace(/\\t/g, ' ');
          continue;
        }
      }
    }
    break;
  }

  let str = typeof val === 'string' ? val : '';
  if (!str) return '';

  // Strip HTML documents, style/script blocks, and tags
  str = str
    .replace(/<!DOCTYPE[^>]*>/gi, ' ')
    .replace(/<head[\s\S]*?<\/head>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    // Strip complete or truncated CSS rule blocks (e.g. "body { font-family: ...")
    .replace(/[a-zA-Z0-9_.*#,: >+-]+\{[^}]*\}/g, ' ')
    .replace(/(?:body|html|\.[\w-]+|#[\w-]+|@media|h[1-6]|table|td|th)\s*\{[\s\S]*$/gi, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&bull;/gi, '•')
    .replace(/&rarr;/gi, '→')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // If the remaining text is still a JSON/CSS fragment, hide it cleanly
  if (
    !str ||
    str.startsWith('{"notes"') ||
    str.startsWith('{\\"notes\\"') ||
    /font-family\s*:/i.test(str)
  ) {
    return '';
  }

  return str;
}

export function parseNoteLog(
  rawList: unknown,
  fallbackNote?: unknown,
  fallbackBy?: string,
  fallbackAt?: string
): NoteEntry[] {
  const entries: NoteEntry[] = [];
  if (Array.isArray(rawList)) {
    for (const item of rawList) {
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        const text = cleanReadableNote(obj.text);
        if (text) {
          entries.push({
            id: typeof obj.id === 'string' && obj.id ? obj.id : `note-${entries.length}`,
            text,
            by: typeof obj.by === 'string' && obj.by ? obj.by : 'Team',
            at: typeof obj.at === 'string' && obj.at ? obj.at : new Date().toISOString(),
          });
        }
      }
    }
  }

  if (entries.length === 0) {
    const cleanFallback = cleanReadableNote(fallbackNote);
    if (cleanFallback) {
      entries.push({
        id: 'note-legacy-0',
        text: cleanFallback,
        by: fallbackBy || 'Team',
        at: fallbackAt || new Date().toISOString(),
      });
    }
  }

  return entries;
}
