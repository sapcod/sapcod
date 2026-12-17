import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthError, assertSameOrigin, requireAdmin } from "@/lib/auth";
import { getEffectiveIntegrationConfigs } from "@/lib/integrations/runtime-config";
import { syncCrmLeadFromTouchpoint } from "@/lib/crm-and-compliance";
import { recordAuditLog } from "@/lib/audit";
import { sanitizePostbackUrl } from "@/lib/affiliate-service";
import {
  cleanPersonOrBusinessName,
  extractStructuredContactsFromHtml,
  extractValidEmailsFromText,
  extractValidIndianMobilesFromText,
  hasBotOrCaptchaChallenge,
  isNoiseNewsUrl,
  matchesStrictLocation,
  satisfiesContactRule,
  type CleanScrapedProspect,
  type ContactRequirementMode,
} from "@/lib/scraper-engine";

async function runStrictLeadScrape(params: {
  source: string;
  query: string;
  location: string;
  targetUrl?: string;
  strictLocation: boolean;
  contactMode: ContactRequirementMode;
  segmentInterest: string;
  excludeKeywords: string[];
  limit: number;
}): Promise<{
  ok: boolean;
  blockedReason?: string;
  providerUsed: string;
  note?: string;
  candidates: CleanScrapedProspect[];
}> {
  const allCfg = await getEffectiveIntegrationConfigs();
  const scraperCfg = allCfg.data_scraper;
  const serperKey =
    scraperCfg.provider === "serper" && scraperCfg.apiKey
      ? scraperCfg.apiKey.trim()
      : String(process.env.SERPER_API_KEY || "").trim();
  const googleCseKey =
    scraperCfg.provider === "google_cse" && scraperCfg.apiKey
      ? scraperCfg.apiKey.trim()
      : String(process.env.GOOGLE_CSE_API_KEY || "").trim();
  const googleCseCx = String(scraperCfg.searchEngineId || "").trim();

  // MODE 1: Deep Public Directory / Contact URL Scrape (fetches main URL + up to 4 internal /contact or profile links)
  if (params.source === "CUSTOM_URL" && params.targetUrl) {
    const safeUrl = sanitizePostbackUrl(params.targetUrl);
    if (!safeUrl) {
      return {
        ok: false,
        blockedReason: "Invalid or blocked URL (only public http/https domains allowed).",
        providerUsed: "PUBLIC_HTTP_CRAWLER",
        candidates: [],
      };
    }

    const res = await fetch(safeUrl, {
      headers: {
        "User-Agent": "YourCompany-DirectoryIndexer/1.0 (+https://yourcompany.com)",
        Accept: "text/html,application/xhtml+xml,text/plain",
      },
      signal: AbortSignal.timeout(10000),
    });
    const html = await res.text();
    const challenge = hasBotOrCaptchaChallenge(res.status, html);
    if (challenge) {
      return {
        ok: false,
        blockedReason: challenge,
        providerUsed: "PUBLIC_HTTP_CRAWLER",
        candidates: [],
      };
    }
    if (!res.ok) {
      return {
        ok: false,
        blockedReason: `HTTP ${res.status} returned by target URL.`,
        providerUsed: "PUBLIC_HTTP_CRAWLER",
        candidates: [],
      };
    }

    const found = extractStructuredContactsFromHtml({
      html,
      pageUrl: safeUrl,
      location: params.location,
      strictLocation: params.strictLocation,
      contactMode: params.contactMode,
      segmentInterest: params.segmentInterest,
      excludeTerms: params.excludeKeywords,
      limit: params.limit,
    });

    // Crawl up to 3 same-origin contact/member sublinks if limit not reached
    if (found.length < params.limit) {
      const originUrl = new URL(safeUrl).origin;
      const hrefMatches = Array.from(
        html.matchAll(/href=["']([^"'#]+(?:contact|member|advisor|trader|profile|team|about)[^"'#]*)["']/gi)
      );
      const subLinks = Array.from(
        new Set(
          hrefMatches
            .map((m) => {
              try {
                const u = new URL(m[1], safeUrl);
                return u.origin === originUrl && u.toString() !== safeUrl ? u.toString() : null;
              } catch {
                return null;
              }
            })
            .filter((x): x is string => Boolean(x))
        )
      ).slice(0, 3);

      for (const sub of subLinks) {
        if (found.length >= params.limit) break;
        const subRes = await fetch(sub, {
          headers: { "User-Agent": "YourCompany-DirectoryIndexer/1.0" },
          signal: AbortSignal.timeout(6000),
        }).catch(() => null);
        if (!subRes || !subRes.ok) continue;
        const subHtml = await subRes.text();
        if (hasBotOrCaptchaChallenge(subRes.status, subHtml)) continue;
        const subContacts = extractStructuredContactsFromHtml({
          html: subHtml,
          pageUrl: sub,
          location: params.location,
          strictLocation: params.strictLocation,
          contactMode: params.contactMode,
          segmentInterest: params.segmentInterest,
          excludeTerms: params.excludeKeywords,
          limit: params.limit - found.length,
        });
        for (const c of subContacts) {
          if (!found.some((x) => (x.mobile && x.mobile === c.mobile) || (x.email && x.email === c.email))) {
            found.push(c);
          }
        }
      }
    }

    return {
      ok: true,
      providerUsed: "PUBLIC_HTTP_CRAWLER",
      note:
        found.length === 0
          ? `Scanned public page cleanly, but 0 contacts matched strict Location (${params.location}) and Contact Rule (${params.contactMode}).`
          : undefined,
      candidates: found,
    };
  }

  // MODE 2: Serper Google Search API (contact-focused search dork + strict verification)
  const contactDork =
    params.contactMode === "MOBILE_ONLY"
      ? `("+91" OR "mobile" OR "whatsapp" OR "call")`
      : `("@gmail.com" OR "@yahoo.com" OR "+91" OR "mobile" OR "contact")`;
  const effectiveQuery =
    params.source === "LINKEDIN_PUBLIC"
      ? `site:linkedin.com/in "${params.query}" "${params.location}" ${contactDork}`.trim()
      : `"${params.query}" "${params.location}" ${contactDork} -site:news.google.com`.trim();

  const seenContactKeys = new Set<string>();
  const collected: CleanScrapedProspect[] = [];

  const pushVerified = (c: CleanScrapedProspect) => {
    if (collected.length >= params.limit) return;
    if (!satisfiesContactRule(c.mobile, c.email, params.contactMode)) return;
    if (!matchesStrictLocation(`${c.fullName} ${c.rawSnippet} ${c.location}`, params.location, params.strictLocation)) {
      return;
    }
    const key = `${c.mobile || ""}|${c.email || ""}`;
    if (seenContactKeys.has(key)) return;
    seenContactKeys.add(key);
    collected.push(c);
  };

  if (serperKey) {
    const serperRes = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: { "X-API-KEY": serperKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        q: effectiveQuery,
        gl: "in",
        num: Math.min(20, params.limit * 2),
      }),
      signal: AbortSignal.timeout(12000),
    });

    const json = (await serperRes.json().catch(() => ({}))) as {
      organic?: Array<{ title?: string; link?: string; snippet?: string }>;
      message?: string;
    };

    if (!serperRes.ok) {
      return {
        ok: false,
        blockedReason: json.message || `Serper API returned HTTP ${serperRes.status}`,
        providerUsed: "SERPER_GOOGLE_API",
        candidates: [],
      };
    }

    for (const item of json.organic || []) {
      if (isNoiseNewsUrl(item.link)) continue;
      const combined = `${item.title || ""} ${item.snippet || ""}`;
      if (params.excludeKeywords.some((ex) => combined.toLowerCase().includes(ex))) continue;
      const mobs = extractValidIndianMobilesFromText(combined);
      const mails = extractValidEmailsFromText(combined);
      if (mobs.length > 0 || mails.length > 0) {
        pushVerified({
          fullName: cleanPersonOrBusinessName(item.title || "Trader Prospect"),
          mobile: mobs[0] || null,
          email: mails[0] || null,
          location: params.location,
          profileUrl: item.link || null,
          segmentInterest: params.segmentInterest,
          relevanceScore: mobs[0] && mails[0] ? 94 : 84,
          rawSnippet: (item.snippet || "").slice(0, 220),
        });
      } else if (item.link && collected.length < params.limit) {
        // Fetch public landing URL safely to inspect contact section if no phone/email in snippet
        const safeSub = sanitizePostbackUrl(item.link);
        if (!safeSub) continue;
        const pageRes = await fetch(safeSub, {
          headers: { "User-Agent": "YourCompany-DirectoryIndexer/1.0" },
          signal: AbortSignal.timeout(5000),
        }).catch(() => null);
        if (!pageRes || !pageRes.ok) continue;
        const html = await pageRes.text();
        if (hasBotOrCaptchaChallenge(pageRes.status, html)) continue;
        const extracted = extractStructuredContactsFromHtml({
          html,
          pageUrl: safeSub,
          location: params.location,
          strictLocation: params.strictLocation,
          contactMode: params.contactMode,
          segmentInterest: params.segmentInterest,
          excludeTerms: params.excludeKeywords,
          limit: 2,
        });
        for (const c of extracted) pushVerified(c);
      }
    }

    return { ok: true, providerUsed: "SERPER_GOOGLE_API", candidates: collected };
  }

  // MODE 3: Google Custom Search JSON API (when configured)
  if (googleCseKey && googleCseCx) {
    const cseUrl = new URL("https://www.googleapis.com/customsearch/v1");
    cseUrl.searchParams.set("key", googleCseKey);
    cseUrl.searchParams.set("cx", googleCseCx);
    cseUrl.searchParams.set("q", effectiveQuery);
    cseUrl.searchParams.set("num", String(Math.min(10, params.limit)));

    const cseRes = await fetch(cseUrl.toString(), { signal: AbortSignal.timeout(12000) });
    const cseJson = (await cseRes.json().catch(() => ({}))) as {
      items?: Array<{ title?: string; link?: string; snippet?: string }>;
      error?: { message?: string };
    };
    if (!cseRes.ok) {
      return {
        ok: false,
        blockedReason: cseJson.error?.message || `Google CSE error HTTP ${cseRes.status}`,
        providerUsed: "GOOGLE_CSE_API",
        candidates: [],
      };
    }

    for (const item of cseJson.items || []) {
      if (isNoiseNewsUrl(item.link)) continue;
      const combined = `${item.title || ""} ${item.snippet || ""}`;
      if (params.excludeKeywords.some((ex) => combined.toLowerCase().includes(ex))) continue;
      const mob = extractValidIndianMobilesFromText(combined)[0] || null;
      const mail = extractValidEmailsFromText(combined)[0] || null;
      pushVerified({
        fullName: cleanPersonOrBusinessName(item.title || "Trader Prospect"),
        mobile: mob,
        email: mail,
        location: params.location,
        profileUrl: item.link || null,
        segmentInterest: params.segmentInterest,
        relevanceScore: mob && mail ? 92 : 82,
        rawSnippet: (item.snippet || "").slice(0, 220),
      });
    }

    return { ok: true, providerUsed: "GOOGLE_CSE_API", candidates: collected };
  }

  // MODE 4: Unconfigured Live Public Profiles (GitHub Public Users with explicit Location + Public Email/Phone — ZERO news articles!)
  try {
    const locTerm =
      params.location && params.location.toLowerCase() !== "all india"
        ? ` location:"${params.location.split(",")[0].trim()}"`
        : " location:India";
    const ghUrl = `https://api.github.com/search/users?q=${encodeURIComponent(`${params.query}${locTerm} type:user`)}&per_page=15`;
    const ghRes = await fetch(ghUrl, {
      headers: { "User-Agent": "YourCompany-LeadFinder/1.0" },
      signal: AbortSignal.timeout(9000),
    });
    if (ghRes.ok) {
      const ghJson = (await ghRes.json()) as {
        items?: Array<{ login: string; html_url: string }>;
      };
      const logins = (ghJson.items || []).slice(0, 12);
      const profiles = await Promise.all(
        logins.map(async (u) => {
          const pRes = await fetch(`https://api.github.com/users/${encodeURIComponent(u.login)}`, {
            headers: { "User-Agent": "YourCompany-LeadFinder/1.0" },
            signal: AbortSignal.timeout(5000),
          }).catch(() => null);
          if (!pRes || !pRes.ok) return null;
          return (await pRes.json().catch(() => null)) as {
            login: string;
            name?: string;
            company?: string;
            blog?: string;
            location?: string;
            email?: string;
            bio?: string;
            html_url: string;
          } | null;
        })
      );

      for (const prof of profiles) {
        if (!prof || collected.length >= params.limit) continue;
        const bioAndLoc = `${prof.bio || ""} ${prof.company || ""} ${prof.location || ""}`;
        if (params.excludeKeywords.some((ex) => bioAndLoc.toLowerCase().includes(ex))) continue;
        const mob = extractValidIndianMobilesFromText(bioAndLoc)[0] || null;
        const mail =
          extractValidEmailsFromText(prof.email || "")[0] ||
          extractValidEmailsFromText(bioAndLoc)[0] ||
          null;
        pushVerified({
          fullName: cleanPersonOrBusinessName(prof.name || prof.login),
          mobile: mob,
          email: mail,
          location: prof.location || params.location,
          profileUrl: prof.html_url || prof.blog || null,
          segmentInterest: params.segmentInterest,
          relevanceScore: mob && mail ? 94 : 84,
          rawSnippet: `${prof.location || ""} · ${prof.bio || prof.company || "Verified Public Profile"}`.slice(0, 220),
        });
      }
    }
  } catch {
    // proceed to honest report below
  }

  return {
    ok: true,
    providerUsed: "STRICT_PUBLIC_PROFILES",
    note:
      collected.length === 0
        ? "Zero prospects met your strict filter (valid mobile/email + exact location, with news/spam filtered out). For broader Google/LinkedIn contact search, configure Serper or Google CSE API in Integrations -> Data Scraper, or use Direct Public Directory URL."
        : undefined,
    candidates: collected,
  };
}

export async function GET() {
  try {
    await requireAdmin();
    const [jobs, candidates] = await Promise.all([
      prisma.dataScraperJob.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { _count: { select: { candidates: true } } },
      }),
      prisma.scrapedLeadCandidate.findMany({
        orderBy: { createdAt: "desc" },
        take: 250,
        include: {
          job: { select: { source: true, query: true, location: true } },
        },
      }),
    ]);

    return NextResponse.json({
      jobs: jobs.map((j) => ({
        ...j,
        sourceType: j.source,
        totalFound: j.leadsFound,
        statusMessage: j.errorMessage || `Provider: ${j.providerUsed}`,
      })),
      candidates: candidates.map((c) => ({
        ...c,
        sourceUrl: c.profileUrl,
        snippet: c.rawSnippet,
        confidenceScore: c.relevanceScore,
        job: { sourceType: c.job.source, query: c.job.query, location: c.job.location },
      })),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load scraper workspace." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const admin = await requireAdmin();
    const raw = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(raw.action || "run_scrape");

    // 1. Approve & import selected verified leads into CRM
    if (action === "import_to_crm") {
      const candidateIds = Array.isArray(raw.candidateIds)
        ? raw.candidateIds.map(String)
        : [];
      if (candidateIds.length === 0) {
        return NextResponse.json(
          { error: "Select at least one approved lead to send to CRM." },
          { status: 400 }
        );
      }

      const rows = await prisma.scrapedLeadCandidate.findMany({
        where: { id: { in: candidateIds }, status: "NEW" },
      });

      const overrides =
        raw.overrides && typeof raw.overrides === "object"
          ? (raw.overrides as Record<string, { fullName?: string; mobile?: string; email?: string; location?: string }>)
          : {};

      let importedCount = 0;
      let skippedMissingContact = 0;

      for (const row of rows) {
        const ov = overrides[row.id] || {};
        const cleanName = cleanPersonOrBusinessName(ov.fullName || row.fullName);
        const cleanMobile = (ov.mobile ?? row.mobile ?? "").replace(/\D/g, "").slice(-10);
        const validMobile = /^[6-9]\d{9}$/.test(cleanMobile) ? cleanMobile : "";
        const cleanEmail = (ov.email ?? row.email ?? "").trim().toLowerCase();
        const validEmail = cleanEmail.includes("@") ? cleanEmail : "";
        const cleanLocation = (ov.location ?? row.location ?? "India").trim();

        if (!validMobile && !validEmail) {
          skippedMissingContact += 1;
          continue;
        }

        const emailVal = validEmail || `${validMobile}@scraper-lead.yourcompany.com`;
        const phoneVal = validMobile || "9000000000";

        const leadId = await syncCrmLeadFromTouchpoint({
          fullName: cleanName,
          mobile: phoneVal,
          email: emailVal,
          source: "DATA_SCRAPER",
          status: "NEW",
          callStatus: "FRESH",
          segmentInterest: row.segmentInterest || "Stock Market Trading",
          sourcePage: row.profileUrl || undefined,
          notes: `Location: ${cleanLocation}\nSource: ${row.profileUrl || "Verified Public Scraper"}`,
          activitySummary: `Admin approved scraped prospect (${cleanLocation}) and pushed to Lead CRM.`,
        });

        await prisma.scrapedLeadCandidate.update({
          where: { id: row.id },
          data: {
            fullName: cleanName,
            mobile: validMobile || null,
            email: validEmail || null,
            location: cleanLocation,
            status: "IMPORTED",
            importedLeadId: leadId || null,
          },
        });
        importedCount += 1;
      }

      return NextResponse.json({
        success: true,
        importedCount,
        skippedMissingContact,
        message: `Approved & sent ${importedCount} lead(s) to CRM.${
          skippedMissingContact > 0
            ? ` Skipped ${skippedMissingContact} row(s) missing valid mobile/email.`
            : ""
        }`,
      });
    }

    // 2. Hard-delete a single candidate row (never touches CrmLead!)
    if (action === "delete_candidate") {
      const candidateId = String(raw.candidateId || "");
      await prisma.scrapedLeadCandidate.deleteMany({
        where: { id: candidateId },
      });
      return NextResponse.json({ success: true, message: "Scraped row permanently deleted." });
    }

    // 3. Hard-delete checked candidate rows
    if (action === "delete_selected") {
      const candidateIds = Array.isArray(raw.candidateIds)
        ? raw.candidateIds.map(String)
        : [];
      if (candidateIds.length === 0) {
        return NextResponse.json({ error: "Select rows to delete." }, { status: 400 });
      }
      const del = await prisma.scrapedLeadCandidate.deleteMany({
        where: { id: { in: candidateIds } },
      });
      return NextResponse.json({
        success: true,
        deletedCount: del.count,
        message: `Deleted ${del.count} selected scraped record(s).`,
      });
    }

    // 4. Bulk purge ALL non-CRM scraped data cleanly (CRM-imported CrmLead rows stay safe!)
    if (action === "purge_unimported") {
      const delCandidates = await prisma.scrapedLeadCandidate.deleteMany({
        where: { status: { not: "IMPORTED" } },
      });
      // Optionally clean up jobs that now have 0 remaining candidates
      await prisma.dataScraperJob.deleteMany({
        where: { candidates: { none: {} } },
      });
      await recordAuditLog({
        actorType: "ADMIN",
        actorId: admin.adminId,
        actorEmail: admin.email,
        action: "DATA_SCRAPER_PURGED_UNIMPORTED",
        entityType: "ScrapedLeadCandidate",
        details: { deletedCount: delCandidates.count },
      });
      return NextResponse.json({
        success: true,
        deletedCount: delCandidates.count,
        message: `Cleared ${delCandidates.count} unapproved scraped records. All CRM-imported leads remain safely saved in Lead CRM.`,
      });
    }

    // 5. Run Strict Public Scrape Job
    const rawSource = String(raw.sourceType || "CUSTOM_URL").toUpperCase();
    const mappedSource =
      rawSource === "PUBLIC_URL" || rawSource === "CUSTOM_URL"
        ? "CUSTOM_URL"
        : rawSource === "LINKEDIN_PUBLIC"
          ? "LINKEDIN_PUBLIC"
          : "GOOGLE_SEARCH";

    const query = String(raw.query || "").trim();
    const location = String(raw.location || "").trim() || "India";
    const targetUrl = String(raw.targetUrl || "").trim();
    const strictLocation = raw.strictLocation !== false;
    const rawMode = String(raw.contactMode || "MOBILE_OR_EMAIL").toUpperCase();
    const contactMode: ContactRequirementMode =
      rawMode === "MOBILE_AND_EMAIL" || rawMode === "MOBILE_ONLY"
        ? rawMode
        : "MOBILE_OR_EMAIL";
    const segmentInterest = String(raw.segmentInterest || "Nifty Options").trim();
    const excludeKeywords = String(raw.excludeKeywords || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const limit = Math.max(3, Math.min(25, Number(raw.limit) || 10));

    if (mappedSource !== "CUSTOM_URL" && query.length < 2) {
      return NextResponse.json(
        { error: "Enter target keywords (e.g. Financial Advisor, Equity Trader)." },
        { status: 400 }
      );
    }
    if (mappedSource === "CUSTOM_URL" && !targetUrl) {
      return NextResponse.json({ error: "Enter a public http/https website/directory URL." }, { status: 400 });
    }

    const scrapeResult = await runStrictLeadScrape({
      source: mappedSource,
      query,
      location,
      targetUrl,
      strictLocation,
      contactMode,
      segmentInterest,
      excludeKeywords,
      limit,
    });

    if (!scrapeResult.ok) {
      await prisma.dataScraperJob.create({
        data: {
          source: mappedSource,
          query: mappedSource === "CUSTOM_URL" ? targetUrl : query,
          location,
          segmentFocus: segmentInterest,
          providerUsed: scrapeResult.providerUsed,
          status: "PARTIAL_BLOCKED",
          blockedCount: 1,
          errorMessage: scrapeResult.blockedReason || "Blocked by target gate",
          createdByAdminId: admin.adminId,
        },
      });
      return NextResponse.json(
        {
          error: scrapeResult.blockedReason || "Target blocked public scraping.",
          jobStatus: "PARTIAL_BLOCKED",
        },
        { status: 422 }
      );
    }

    const job = await prisma.dataScraperJob.create({
      data: {
        source: mappedSource,
        query: mappedSource === "CUSTOM_URL" ? targetUrl : query,
        location,
        segmentFocus: segmentInterest,
        providerUsed: scrapeResult.providerUsed,
        status: "COMPLETED",
        urlsScanned: 1,
        leadsFound: scrapeResult.candidates.length,
        errorMessage: scrapeResult.note || null,
        createdByAdminId: admin.adminId,
        candidates: {
          create: scrapeResult.candidates.map((c) => ({
            source: mappedSource,
            fullName: c.fullName,
            location: c.location,
            profileUrl: c.profileUrl,
            email: c.email,
            mobile: c.mobile,
            segmentInterest: c.segmentInterest,
            relevanceScore: c.relevanceScore,
            status: "NEW",
            rawSnippet: c.rawSnippet,
          })),
        },
      },
    });

    await recordAuditLog({
      actorType: "ADMIN",
      actorId: admin.adminId,
      actorEmail: admin.email,
      action: "DATA_SCRAPER_JOB_COMPLETED",
      entityType: "DataScraperJob",
      entityId: job.id,
      details: {
        source: mappedSource,
        location,
        strictLocation,
        contactMode,
        leadsFound: scrapeResult.candidates.length,
      },
    });

    return NextResponse.json({
      success: true,
      job,
      found: scrapeResult.candidates.length,
      note: scrapeResult.note,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/admin/scraper error:", err);
    return NextResponse.json({ error: "Data scraper execution failed." }, { status: 500 });
  }
}
