const EMAIL_REGEX = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
const INDIAN_MOBILE_REGEX = /(?:\+91[\s.-]?|0)?([6-9]\d{9})\b/g;

// Domains/patterns that belong to news articles, encyclopedias, or generic system boilerplate—not customer leads
const NON_PROSPECT_DOMAINS = [
  "news.google.com",
  "timesofindia",
  "economictimes",
  "moneycontrol",
  "livemint",
  "business-standard",
  "financialexpress",
  "ndtv.com",
  "reuters.com",
  "bloomberg.com",
  "wikipedia.org",
  "cnbc",
  "zeebiz",
  "hindustantimes",
  "indianexpress",
  "investing.com",
  "yahoo.com",
];

const JUNK_EMAIL_PREFIXES = [
  "noreply@",
  "no-reply@",
  "donotreply@",
  "webmaster@",
  "privacy@",
  "abuse@",
  "legal@",
  "press@",
  "news@",
  "editorial@",
  "support@github.com",
  "support@linkedin.com",
  "sentry",
  "example.com",
  "domain.com",
  "wixpress.com",
  "schema.org",
  "w3.org",
];

const KNOWN_INDIAN_CITIES = [
  "mumbai",
  "delhi",
  "new delhi",
  "noida",
  "gurgaon",
  "gurugram",
  "ahmedabad",
  "pune",
  "bengaluru",
  "bangalore",
  "surat",
  "jaipur",
  "hyderabad",
  "chennai",
  "kolkata",
  "indore",
  "lucknow",
  "chandigarh",
  "vadodara",
  "nagpur",
  "rajkot",
  "bhopal",
  "kochi",
  "patna",
  "ludhiana",
  "kanpur",
  "thane",
  "navi mumbai",
];

export type ContactRequirementMode =
  | "MOBILE_AND_EMAIL"
  | "MOBILE_ONLY"
  | "MOBILE_OR_EMAIL";

export function hasBotOrCaptchaChallenge(status: number, bodyText: string): string | null {
  const lower = bodyText.toLowerCase();
  if (
    status === 403 ||
    status === 429 ||
    status === 999 ||
    lower.includes("cf-turnstile") ||
    lower.includes("g-recaptcha") ||
    lower.includes("hcaptcha") ||
    lower.includes("verify you are human") ||
    lower.includes("unusual traffic") ||
    lower.includes("authwall") ||
    lower.includes("sign in to view")
  ) {
    return `Target blocked automated access with anti-bot/authwall/CAPTCHA gate (HTTP ${status}). Stopped cleanly without bypass.`;
  }
  return null;
}

export function isNoiseNewsUrl(urlStr: string | null | undefined): boolean {
  if (!urlStr) return false;
  const lower = urlStr.toLowerCase();
  return NON_PROSPECT_DOMAINS.some((d) => lower.includes(d));
}

export function cleanPersonOrBusinessName(raw: string, fallback = "Verified Prospect"): string {
  const cleaned = raw
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .split(/\s[-|•:]\s/)[0]
    ?.replace(/\b(Contact|Call|Email|Phone|Mobile|Address|Website|Home|About Us)\b/gi, "")
    .trim();
  if (!cleaned || cleaned.length < 2) return fallback;
  return cleaned.slice(0, 80);
}

export function matchesStrictLocation(
  textToSearch: string,
  locationFilter: string,
  strictMode: boolean
): boolean {
  const loc = locationFilter.trim().toLowerCase();
  if (!loc || loc === "india" || loc === "all india" || loc === "all") {
    return true;
  }
  const haystack = textToSearch.toLowerCase();
  // Split "Mumbai, Maharashtra" or "Delhi NCR" into individual tokens >= 3 chars
  const tokens = loc
    .split(/[\s,/|-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && t !== "india" && t !== "ncr");
  if (tokens.length === 0) return true;
  if (!strictMode) {
    return tokens.some((t) => haystack.includes(t)) || haystack.includes("india");
  }
  return tokens.some((t) => haystack.includes(t));
}

export function extractValidEmailsFromText(text: string): string[] {
  const raw = text.match(EMAIL_REGEX) || [];
  const unique = new Set<string>();
  for (const e of raw) {
    const lower = e.toLowerCase();
    if (
      lower.endsWith(".png") ||
      lower.endsWith(".jpg") ||
      lower.endsWith(".jpeg") ||
      lower.endsWith(".webp") ||
      lower.endsWith(".gif") ||
      lower.endsWith(".css") ||
      lower.endsWith(".js") ||
      lower.endsWith(".svg")
    ) {
      continue;
    }
    if (JUNK_EMAIL_PREFIXES.some((j) => lower.includes(j))) {
      continue;
    }
    unique.add(lower);
  }
  return Array.from(unique);
}

export function extractValidIndianMobilesFromText(text: string): string[] {
  const unique = new Set<string>();
  const re = new RegExp(INDIAN_MOBILE_REGEX.source, "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const digits = m[1];
    if (!digits || digits.length !== 10) continue;
    // Reject obvious dummy sequences (e.g. 9999999999, 9876543210, 9000000000)
    if (/^(\d)\1{9}$/.test(digits)) continue;
    if (digits === "9876543210" || digits === "9000000000") continue;
    unique.add(digits);
  }
  return Array.from(unique);
}

export function satisfiesContactRule(
  mobile: string | null,
  email: string | null,
  mode: ContactRequirementMode
): boolean {
  const hasMob = Boolean(mobile && /^[6-9]\d{9}$/.test(mobile));
  const hasMail = Boolean(email && email.includes("@"));
  if (mode === "MOBILE_AND_EMAIL") return hasMob && hasMail;
  if (mode === "MOBILE_ONLY") return hasMob;
  return hasMob || hasMail;
}

export interface CleanScrapedProspect {
  fullName: string;
  mobile: string | null;
  email: string | null;
  location: string;
  profileUrl: string | null;
  segmentInterest: string;
  relevanceScore: number;
  rawSnippet: string;
}

/**
 * Extracts structured contacts (Customer Name + Mobile + Email) from fetched HTML using:
 * 1) JSON-LD Person/LocalBusiness blocks
 * 2) mailto: / tel: anchor tags & surrounding heading/label text
 * 3) Contact-paired text windows around discovered Indian phones & emails
 */
export function extractStructuredContactsFromHtml(params: {
  html: string;
  pageUrl: string;
  location: string;
  strictLocation: boolean;
  contactMode: ContactRequirementMode;
  segmentInterest: string;
  excludeTerms?: string[];
  limit: number;
}): CleanScrapedProspect[] {
  const { html, pageUrl, location, strictLocation, contactMode, segmentInterest, limit } = params;
  const excludeLower = (params.excludeTerms || [])
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const titleMatch = /<title[^>]*>([^<]+)<\/title>/i.exec(html);
  const pageTitle = cleanPersonOrBusinessName(titleMatch?.[1] || new URL(pageUrl).hostname);

  // Strip head, all scripts (JSON-LD handled separately below), styles, and break block elements onto new lines
  const plainText = html
    .replace(/<head[\s\S]*?<\/head>/gi, "\n")
    .replace(/<script[\s\S]*?<\/script>/gi, "\n")
    .replace(/<style[\s\S]*?<\/style>/gi, "\n")
    .replace(/<\/?(?:div|li|tr|td|p|article|section|header|footer|h[1-6]|br|hr)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n+/g, "\n")
    .trim();

  const targetTokens = location
    .toLowerCase()
    .split(/[\s,/|-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && t !== "india" && t !== "ncr");

  const hasConflictingCity = (snippetLower: string): boolean => {
    if (targetTokens.length === 0) return false;
    return KNOWN_INDIAN_CITIES.some(
      (city) =>
        !targetTokens.some((t) => city.includes(t) || t.includes(city)) &&
        new RegExp(`\\b${city}\\b`, "i").test(snippetLower)
    );
  };

  const results: CleanScrapedProspect[] = [];
  const seenKeys = new Set<string>();

  const pushCandidate = (cand: {
    fullName: string;
    mobile: string | null;
    email: string | null;
    contextWindow: string;
  }) => {
    if (results.length >= limit) return;
    const context = cand.contextWindow || plainText.slice(0, 400);
    const contextLower = context.toLowerCase();
    if (excludeLower.some((ex) => contextLower.includes(ex))) return;
    if (!satisfiesContactRule(cand.mobile, cand.email, contactMode)) return;
    if (strictLocation) {
      if (hasConflictingCity(contextLower)) return;
      if (!matchesStrictLocation(`${context} ${pageTitle} ${pageUrl}`, location, true)) return;
    }

    const dedupeKey = `${cand.mobile || ""}|${cand.email || ""}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);

    results.push({
      fullName: cleanPersonOrBusinessName(cand.fullName, pageTitle),
      mobile: cand.mobile,
      email: cand.email,
      location: location || "India",
      profileUrl: pageUrl,
      segmentInterest,
      relevanceScore: cand.mobile && cand.email ? 95 : 85,
      rawSnippet: context.slice(0, 220),
    });
  };

  // 1) Parse schema.org JSON-LD blocks when present
  const ldMatches = Array.from(
    html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)
  );
  for (const m of ldMatches) {
    try {
      const parsed = JSON.parse(m[1] || "{}") as
        | Record<string, unknown>
        | Array<Record<string, unknown>>;
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        const name = String(item.name || item.legalName || pageTitle);
        const rawPhone = String(item.telephone || "");
        const rawEmail = String(item.email || "");
        const addr = JSON.stringify(item.address || "");
        const mob = extractValidIndianMobilesFromText(rawPhone)[0] || null;
        const mail = extractValidEmailsFromText(rawEmail)[0] || null;
        if (mob || mail) {
          pushCandidate({
            fullName: name,
            mobile: mob,
            email: mail,
            contextWindow: `${name} ${addr} ${rawPhone} ${rawEmail}`,
          });
        }
      }
    } catch {
      // ignore malformed JSON-LD
    }
  }

  // 2) Scan per-block lines around each discovered mobile number to pair closest Name + Email
  const lines = plainText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const allEmails = extractValidEmailsFromText(plainText);

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
    const line = lines[lineIdx];
    const lineMobiles = extractValidIndianMobilesFromText(line);
    if (lineMobiles.length === 0) continue;

    // Pair only the immediate line (or short adjacent line if needed) so neighboring cards don't bleed together
    const nearbyBlock = [
      lineIdx > 0 && lines[lineIdx - 1].length <= 80 ? lines[lineIdx - 1] : "",
      line,
      lineIdx + 1 < lines.length && lines[lineIdx + 1].length <= 80 ? lines[lineIdx + 1] : "",
    ]
      .filter(Boolean)
      .join(" | ");

    for (const mob of lineMobiles) {
      const idx = nearbyBlock.indexOf(mob);
      const nearEmails = extractValidEmailsFromText(nearbyBlock);
      const emailMatch = nearEmails[0] || (allEmails.length === 1 ? allEmails[0] : null);

      const prefix = idx >= 0 ? nearbyBlock.slice(Math.max(0, idx - 90), idx) : nearbyBlock;
      const nameMatch = /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,3})\s*(?:[-:,|]|\+?91|Mob|Phone|Tel|Call)?\s*$/i.exec(
        prefix
      );
      const fullName = nameMatch?.[1] || pageTitle;
      pushCandidate({
        fullName,
        mobile: mob,
        email: emailMatch,
        contextWindow: nearbyBlock,
      });
    }
  }

  // 3) For remaining emails that didn't pair with a mobile, emit only on their own block if rule allows
  if (contactMode !== "MOBILE_ONLY" && contactMode !== "MOBILE_AND_EMAIL") {
    for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
      const line = lines[lineIdx];
      const lineEmails = extractValidEmailsFromText(line);
      for (const mail of lineEmails) {
        const nearbyBlock = [
          lineIdx > 0 && lines[lineIdx - 1].length <= 80 ? lines[lineIdx - 1] : "",
          line,
        ]
          .filter(Boolean)
          .join(" | ");
        const idx = nearbyBlock.toLowerCase().indexOf(mail);
        const prefix = idx >= 0 ? nearbyBlock.slice(Math.max(0, idx - 80), idx) : nearbyBlock;
        const nameMatch = /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,2})\s*(?:[-:,|]|Email|Mail)?\s*$/i.exec(
          prefix
        );
        pushCandidate({
          fullName: nameMatch?.[1] || mail.split("@")[0],
          mobile: null,
          email: mail,
          contextWindow: nearbyBlock,
        });
      }
    }
  }

  return results;
}
