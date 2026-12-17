const MONTH_MAP: Record<string, string> = {
  JAN: "01",
  FEB: "02",
  MAR: "03",
  APR: "04",
  MAY: "05",
  JUN: "06",
  JUL: "07",
  AUG: "08",
  SEP: "09",
  OCT: "10",
  NOV: "11",
  DEC: "12",
};

function pad2(value: number | string): string {
  return String(value).padStart(2, "0");
}

function isValidYmd(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  return true;
}

/**
 * Normalizes common Indian/ISO DOB formats (YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY,
 * DD-MMM-YYYY, ISO timestamps) into YYYY-MM-DD for exact comparison.
 */
export function normalizeDobToIso(rawDob?: string | null): string | null {
  if (!rawDob) return null;
  const trimmed = rawDob.trim();
  if (!trimmed) return null;

  // Strip time portion from ISO timestamps like 1990-05-14T00:00:00.000Z
  const datePart = trimmed.split("T")[0]?.trim() ?? trimmed;

  // YYYY-MM-DD or YYYY/MM/DD
  const ymdMatch = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(datePart);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    if (isValidYmd(year, month, day)) {
      return `${year}-${pad2(month)}-${pad2(day)}`;
    }
  }

  // DD-MM-YYYY or DD/MM/YYYY or DD.MM.YYYY
  const dmyMatch = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(datePart);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    if (isValidYmd(year, month, day)) {
      return `${year}-${pad2(month)}-${pad2(day)}`;
    }
  }

  // DD-MMM-YYYY or DD MMM YYYY (e.g. 14-MAY-1990)
  const dMonYMatch = /^(\d{1,2})[-\s/]([A-Za-z]{3})[-\s/](\d{4})$/.exec(datePart);
  if (dMonYMatch) {
    const day = Number(dMonYMatch[1]);
    const mon = MONTH_MAP[dMonYMatch[2].toUpperCase()];
    const year = Number(dMonYMatch[3]);
    if (mon && isValidYmd(year, Number(mon), day)) {
      return `${year}-${mon}-${pad2(day)}`;
    }
  }

  return null;
}

function normalizeNameTokens(rawName?: string | null): string[] {
  if (!rawName) return [];
  const cleaned = rawName
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];
  return cleaned.split(" ").filter(Boolean);
}

function levenshteinSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const curr = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j += 1) {
      prev[j] = curr[j];
    }
  }

  return 1 - prev[b.length] / maxLen;
}

/**
 * Computes a 0..1 similarity score between two PAN holder names.
 * Supports reordered tokens (e.g. "SHARMA RAHUL" vs "RAHUL SHARMA"),
 * middle names, and initials, while rejecting distinct names (< 0.6).
 */
export function computeNameSimilarity(a?: string | null, b?: string | null): number {
  const tokensA = normalizeNameTokens(a);
  const tokensB = normalizeNameTokens(b);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  if (tokensA.join(" ") === tokensB.join(" ")) {
    return 1;
  }

  const usedB = new Set<number>();
  let totalScore = 0;

  // Pass 1: exact token matches (order-independent)
  const unmatchedA: number[] = [];
  for (let i = 0; i < tokensA.length; i += 1) {
    const exactIdx = tokensB.findIndex((tb, j) => !usedB.has(j) && tb === tokensA[i]);
    if (exactIdx !== -1) {
      usedB.add(exactIdx);
      totalScore += 1;
    } else {
      unmatchedA.push(i);
    }
  }

  // Pass 2: high-confidence fuzzy / initial token matches
  for (const i of unmatchedA) {
    const ta = tokensA[i];
    let bestIdx = -1;
    let bestWeight = 0;

    for (let j = 0; j < tokensB.length; j += 1) {
      if (usedB.has(j)) continue;
      const tb = tokensB[j];

      let weight = 0;
      if ((ta.length === 1 && tb.startsWith(ta)) || (tb.length === 1 && ta.startsWith(tb))) {
        weight = 0.7;
      } else {
        const sim = levenshteinSimilarity(ta, tb);
        if (sim >= 0.75) {
          weight = sim;
        }
      }

      if (weight > bestWeight) {
        bestWeight = weight;
        bestIdx = j;
      }
    }

    if (bestIdx !== -1) {
      usedB.add(bestIdx);
      totalScore += bestWeight;
    }
  }

  const denom = Math.max(tokensA.length, tokensB.length);
  return Math.round((totalScore / denom) * 100) / 100;
}
