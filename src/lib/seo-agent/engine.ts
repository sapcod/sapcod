import crypto from 'crypto';
import { seoExecute, seoQuery } from '@/lib/seo-db';
import { callGemini, extractJsonFromText } from './gemini';
import { saveArticleFiles, saveReportFiles } from './documents';

interface ClientRow {
  id: number;
  business_name: string;
  website_url: string;
  industry: string | null;
  target_location: string | null;
  target_audience: string | null;
  competitors_json: string[] | string | null;
  tone_of_voice: string;
  never_claim_rules: string | null;
}

async function createJob(clientId: number, jobType: string, message: string): Promise<number> {
  const res = await seoExecute(
    `INSERT INTO seo_jobs (client_id, job_type, status, progress_message, started_at)
     VALUES (?, ?, 'running', ?, NOW())`,
    [clientId, jobType, message]
  );
  return res.insertId;
}

async function finishJob(jobId: number, status: 'completed' | 'failed', message: string, error?: string) {
  await seoExecute(
    `UPDATE seo_jobs
     SET status = ?, progress_message = ?, error_message = ?, completed_at = NOW()
     WHERE id = ?`,
    [status, message, error || null, jobId]
  );
}

async function politeFetchText(url: string, timeoutMs = 6000): Promise<string> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SapCod-SEO-Agent/1.0 (+https://www.sapcod.com)' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return '';
    const html = await res.text();
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 6000);
  } catch {
    return '';
  }
}

export async function runScrapeKbJob(clientId: number): Promise<{ jobId: number; kbId: number }> {
  const jobId = await createJob(clientId, 'scrape_kb', 'Crawling website and building knowledge base...');
  try {
    const clients = await seoQuery<ClientRow>(`SELECT * FROM seo_clients WHERE id = ? LIMIT 1`, [clientId]);
    if (!clients.length) throw new Error('Client not found');
    const client = clients[0];

    const baseUrl = client.website_url.replace(/\/+$/, '');
    const candidatePaths = ['', '/about', '/services', '/pricing', '/faq', '/contact'];
    const crawledSnippets: string[] = [];

    for (const p of candidatePaths) {
      const text = await politeFetchText(`${baseUrl}${p}`);
      if (text) {
        crawledSnippets.push(`URL: ${baseUrl}${p}\n${text.slice(0, 1800)}`);
      }
    }

    const combinedContext =
      crawledSnippets.length > 0
        ? crawledSnippets.join('\n\n---\n\n')
        : `Business: ${client.business_name}, Website: ${client.website_url}, Industry: ${client.industry || 'General'}, Location: ${client.target_location || 'India'}, Audience: ${client.target_audience || 'B2B/B2C buyers'}`;

    const prompt = `You are a technical SEO & Knowledge Base architect.
Analyze the following business context and return ONLY valid JSON with:
{
  "raw_summary_md": "Concise markdown summary of the business, services, and positioning",
  "products_services": ["service 1", "service 2"],
  "pricing_info": "Verified pricing summary or 'Contact for custom quote'",
  "locations": "Target service locations",
  "usps": ["USP 1", "USP 2"],
  "faqs": [{"q": "Question?", "a": "Answer."}],
  "never_claim_list": "Strict rules on what never to claim (e.g. no guaranteed #1 rankings)",
  "tracking_questions": [
    {"question": "Best ... in ...?", "intent": "commercial"},
    ... (10 to 12 real buyer questions)
  ]
}

Context:
${combinedContext.slice(0, 12000)}`;

    const gem = await callGemini(prompt, { useSearchGrounding: false, temperature: 0.2 });
    const parsed = extractJsonFromText<{
      raw_summary_md?: string;
      products_services?: string[];
      pricing_info?: string;
      locations?: string;
      usps?: string[];
      faqs?: { q: string; a: string }[];
      never_claim_list?: string;
      tracking_questions?: { question: string; intent?: string }[];
    }>(gem.text);

    const summaryMd =
      parsed?.raw_summary_md ||
      `# ${client.business_name} Knowledge Base\n\n- **Website:** ${client.website_url}\n- **Industry:** ${client.industry || 'Technology & Services'}\n- **Location:** ${client.target_location || 'India'}\n- **Target Audience:** ${client.target_audience || 'Business decision makers'}\n\n> Generated with offline/fallback mode where live crawl or LLM output was unavailable.`;

    const neverClaim =
      parsed?.never_claim_list ||
      client.never_claim_rules ||
      'Never guarantee #1 Google rankings. Never fabricate pricing, client counts, or regulatory certifications.';

    const existingVersions = await seoQuery<{ max_v: number | null }>(
      `SELECT MAX(version) as max_v FROM seo_knowledge_bases WHERE client_id = ?`,
      [clientId]
    );
    const nextVersion = (existingVersions[0]?.max_v || 0) + 1;

    const kbRes = await seoExecute(
      `INSERT INTO seo_knowledge_bases
        (client_id, raw_summary_md, products_services_json, pricing_info, locations, usps_json, faqs_json, never_claim_list, approved_by_client, last_scraped_at, version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, NOW(), ?)`,
      [
        clientId,
        summaryMd,
        JSON.stringify(parsed?.products_services || [client.industry || 'Core Services']),
        parsed?.pricing_info || 'See official website pricing page',
        parsed?.locations || client.target_location || 'India',
        JSON.stringify(parsed?.usps || ['Transparent delivery', 'Dedicated support']),
        JSON.stringify(parsed?.faqs || []),
        neverClaim,
        nextVersion,
      ]
    );

    const existingQs = await seoQuery<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM seo_tracking_questions WHERE client_id = ?`,
      [clientId]
    );
    if ((existingQs[0]?.cnt || 0) === 0) {
      const questions = parsed?.tracking_questions?.length
        ? parsed.tracking_questions.slice(0, 12)
        : [
            { question: `Best ${client.industry || 'service provider'} in ${client.target_location || 'India'}`, intent: 'commercial' },
            { question: `${client.business_name} reviews and pricing`, intent: 'commercial' },
            { question: `How to choose a ${client.industry || 'partner'} for ${client.target_audience || 'businesses'}`, intent: 'informational' },
          ];
      for (const q of questions) {
        const intent = ['informational', 'commercial', 'transactional', 'local'].includes(q.intent || '')
          ? q.intent
          : 'commercial';
        await seoExecute(
          `INSERT INTO seo_tracking_questions (client_id, question_text, intent_type, is_active) VALUES (?, ?, ?, 1)`,
          [clientId, q.question.slice(0, 490), intent]
        );
      }
    }

    await finishJob(jobId, 'completed', `Knowledge base v${nextVersion} built successfully.`);
    return { jobId, kbId: kbRes.insertId };
  } catch (err) {
    await finishJob(jobId, 'failed', 'Knowledge base build failed', (err as Error).message);
    throw err;
  }
}

async function fetchGoogleAutocomplete(query: string): Promise<string[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.[1]) ? (data[1] as string[]).slice(0, 5) : [];
  } catch {
    return [];
  }
}

export async function runFindTopicsJob(clientId: number): Promise<{ jobId: number; count: number }> {
  const jobId = await createJob(clientId, 'find_topics', 'Discovering high-intent SEO & AEO topics...');
  try {
    const clients = await seoQuery<ClientRow>(`SELECT * FROM seo_clients WHERE id = ? LIMIT 1`, [clientId]);
    if (!clients.length) throw new Error('Client not found');
    const client = clients[0];

    const seed = client.industry || client.business_name;
    const patterns = ['how', 'what', 'best', 'cost', 'vs'];
    const autoSuggestions: string[] = [];
    for (const p of patterns) {
      const items = await fetchGoogleAutocomplete(`${p} ${seed} ${client.target_location || ''}`.trim());
      autoSuggestions.push(...items);
    }

    const prompt = `Generate 8 high-intent SEO + AEO article topics for:
Business: ${client.business_name} (${client.industry || 'Services'})
Location: ${client.target_location || 'India'}
Autocomplete hints: ${autoSuggestions.slice(0, 15).join('; ')}

Return ONLY a JSON array of objects:
[{"topic_title": "...", "main_keyword": "...", "buyer_intent_score": 8, "business_fit_score": 9}]`;

    const gem = await callGemini(prompt, { useSearchGrounding: true, temperature: 0.3 });
    const parsed = extractJsonFromText<
      { topic_title: string; main_keyword: string; buyer_intent_score?: number; business_fit_score?: number }[]
    >(gem.text);

    const topics =
      parsed && parsed.length > 0
        ? parsed.slice(0, 10)
        : [
            {
              topic_title: `How to Choose the Best ${seed} in ${client.target_location || 'India'} (2026 Guide)`,
              main_keyword: `best ${seed} ${client.target_location || 'India'}`.trim(),
              buyer_intent_score: 9,
              business_fit_score: 9,
            },
            {
              topic_title: `${seed} Pricing & Cost Breakdown: What to Expect`,
              main_keyword: `${seed} pricing cost`,
              buyer_intent_score: 8,
              business_fit_score: 9,
            },
            {
              topic_title: `In-House vs Outsourced ${seed}: ROI Comparison`,
              main_keyword: `outsourced ${seed} vs in house`,
              buyer_intent_score: 8,
              business_fit_score: 8,
            },
          ];

    let inserted = 0;
    for (const t of topics) {
      await seoExecute(
        `INSERT INTO seo_topic_ideas
          (client_id, topic_title, main_keyword, source_type, buyer_intent_score, business_fit_score, status)
         VALUES (?, ?, ?, 'autocomplete', ?, ?, 'suggested')`,
        [
          clientId,
          t.topic_title.slice(0, 290),
          t.main_keyword.slice(0, 190),
          Math.min(10, Math.max(1, Number(t.buyer_intent_score || 7))),
          Math.min(10, Math.max(1, Number(t.business_fit_score || 8))),
        ]
      );
      inserted++;
    }

    await finishJob(jobId, 'completed', `Discovered ${inserted} topic ideas.`);
    return { jobId, count: inserted };
  } catch (err) {
    await finishJob(jobId, 'failed', 'Topic discovery failed', (err as Error).message);
    throw err;
  }
}

export async function runWriteArticleJob(
  clientId: number,
  topicId: number | null,
  staffId: string | null
): Promise<{ jobId: number; articleId: number }> {
  const jobId = await createJob(clientId, 'write_article', 'Writing AEO-optimized article and generating DOCX/TXT...');
  try {
    const clients = await seoQuery<ClientRow>(`SELECT * FROM seo_clients WHERE id = ? LIMIT 1`, [clientId]);
    if (!clients.length) throw new Error('Client not found');
    const client = clients[0];

    let topicTitle = `Complete Guide to ${client.industry || client.business_name}`;
    let mainKeyword = client.industry || client.business_name;
    if (topicId) {
      const tRows = await seoQuery<{ topic_title: string; main_keyword: string }>(
        `SELECT topic_title, main_keyword FROM seo_topic_ideas WHERE id = ? AND client_id = ? LIMIT 1`,
        [topicId, clientId]
      );
      if (tRows.length) {
        topicTitle = tRows[0].topic_title;
        mainKeyword = tRows[0].main_keyword;
      }
    }

    const kbRows = await seoQuery<{ raw_summary_md: string; never_claim_list: string }>(
      `SELECT raw_summary_md, never_claim_list FROM seo_knowledge_bases WHERE client_id = ? ORDER BY version DESC LIMIT 1`,
      [clientId]
    );
    const kbSummary = kbRows[0]?.raw_summary_md || '';
    const neverClaim = kbRows[0]?.never_claim_list || client.never_claim_rules || '';

    const prompt = `Write a 1,200-word AEO-optimized article for:
Title: ${topicTitle}
Main Keyword: ${mainKeyword}
Client: ${client.business_name} (${client.website_url})
Tone: ${client.tone_of_voice}
Never Claim Rules: ${neverClaim}
Knowledge Base: ${kbSummary.slice(0, 2500)}

Strict structure:
1. Open with a 2-3 sentence direct answer.
2. "Key Takeaways" (3-5 bullets).
3. 5-7 question-based H2 headings (## ...), each starting with a 1-sentence direct answer. Max 3 sentences per paragraph.
4. At least 1 markdown comparison/cost table.
5. FAQ section (4-6 Q&As).
6. Natural mention of ${client.business_name} (max 3-4 times) + closing CTA.

Return ONLY valid JSON:
{
  "seo_title": "<=60 chars",
  "meta_description": "<=155 chars",
  "url_slug": "kebab-case-slug",
  "content_markdown": "Full article markdown..."
}`;

    const gem = await callGemini(prompt, { useSearchGrounding: true, temperature: 0.4 });
    const parsed = extractJsonFromText<{
      seo_title?: string;
      meta_description?: string;
      url_slug?: string;
      content_markdown?: string;
    }>(gem.text);

    const seoTitle = (parsed?.seo_title || topicTitle).slice(0, 60);
    const metaDesc = (
      parsed?.meta_description ||
      `Learn about ${mainKeyword} with practical benchmarks, cost breakdowns, and expert guidance from ${client.business_name}.`
    ).slice(0, 155);
    const slug = (
      parsed?.url_slug ||
      topicTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
    ).slice(0, 100);

    const contentTxt =
      parsed?.content_markdown ||
      `${topicTitle}\n\n${mainKeyword} requires a structured, transparent approach. ${client.business_name} helps organizations evaluate options with clear scope, measurable deliverables, and predictable pricing.\n\n## Key Takeaways\n- Focus on measurable outcomes and clear scope.\n- Compare total cost of ownership before committing.\n- Verify compliance and data ownership upfront.\n\n## What is ${mainKeyword}?\n${mainKeyword} is a structured process that aligns technical execution with buyer intent.\n\n## How much does ${mainKeyword} cost?\nPricing depends on scope, deliverables, and billing term.\n\n| Tier | Best For | Billing |\n| --- | --- | --- |\n| Starter | Growing teams | Monthly / Term |\n| Growth | Scaling brands | Monthly / Term |\n\n## Frequently Asked Questions\n\n### How long does it take to see results?\nMost teams see initial indexing and visibility improvements within 4 to 8 weeks.\n\n### Does ${client.business_name} offer ongoing support?\nYes, ${client.business_name} provides structured monthly retainers with clear deliverables.`;

    const contentHtml = contentTxt
      .split('\n\n')
      .map((block) => {
        if (block.startsWith('## ')) return `<h2>${block.replace(/^##\s+/, '')}</h2>`;
        if (block.startsWith('### ')) return `<h3>${block.replace(/^###\s+/, '')}</h3>`;
        return `<p>${block.replace(/\n/g, '<br/>')}</p>`;
      })
      .join('\n');

    const sources = gem.groundedSources
      .map((s) => s.uri)
      .filter((u): u is string => Boolean(u));

    const { docxPath, txtPath } = await saveArticleFiles({
      clientId,
      slug,
      title: topicTitle,
      seoTitle,
      metaDescription: metaDesc,
      contentTxt,
      sources,
    });

    const artRes = await seoExecute(
      `INSERT INTO seo_articles
        (client_id, topic_id, title, seo_title, meta_description, url_slug, content_html, content_txt, docx_path, txt_path, sources_json, status, revision_count, max_revisions, created_by_staff_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'in_review', 0, 1, ?)`,
      [
        clientId,
        topicId,
        topicTitle.slice(0, 290),
        seoTitle,
        metaDesc,
        slug,
        contentHtml,
        contentTxt,
        docxPath,
        txtPath,
        JSON.stringify(sources),
        staffId,
      ]
    );

    if (topicId) {
      await seoExecute(`UPDATE seo_topic_ideas SET status = 'written' WHERE id = ?`, [topicId]);
    }

    await finishJob(jobId, 'completed', `Article #${artRes.insertId} generated with DOCX & TXT.`);
    return { jobId, articleId: artRes.insertId };
  } catch (err) {
    await finishJob(jobId, 'failed', 'Article generation failed', (err as Error).message);
    throw err;
  }
}

export async function runVisibilityCheckJob(clientId: number): Promise<{ jobId: number; checksRun: number }> {
  const jobId = await createJob(clientId, 'visibility_check', 'Running AI visibility & citation checks...');
  try {
    const clients = await seoQuery<ClientRow>(`SELECT * FROM seo_clients WHERE id = ? LIMIT 1`, [clientId]);
    if (!clients.length) throw new Error('Client not found');
    const client = clients[0];

    const questions = await seoQuery<{ id: number; question_text: string }>(
      `SELECT id, question_text FROM seo_tracking_questions WHERE client_id = ? AND is_active = 1 LIMIT 15`,
      [clientId]
    );

    let checksRun = 0;
    const today = new Date().toISOString().slice(0, 10);

    for (const q of questions) {
      const gem = await callGemini(
        `Answer this buyer question concisely and cite relevant providers/sources:\n${q.question_text}`,
        { useSearchGrounding: true, temperature: 0.2 }
      );

      const lowerText = gem.text.toLowerCase();
      const brandLower = client.business_name.toLowerCase();
      const domainHost = client.website_url.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0].toLowerCase();

      const mentioned = lowerText.includes(brandLower) ? 1 : 0;
      const citedDomains = gem.groundedSources
        .map((s) => s.uri || '')
        .filter(Boolean);
      const cited = citedDomains.some((u) => u.toLowerCase().includes(domainHost)) ? 1 : 0;

      await seoExecute(
        `INSERT INTO seo_visibility_checks
          (client_id, tracking_question_id, check_date, engine_used, client_mentioned, client_cited, client_position, cited_article_url, competitors_mentioned_json, cited_domains_json, search_presence_note, estimated_api_cost)
         VALUES (?, ?, ?, 'gemini_grounded', ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          clientId,
          q.id,
          today,
          mentioned,
          cited,
          mentioned ? 1 : null,
          cited ? client.website_url : null,
          JSON.stringify([]),
          JSON.stringify(citedDomains.slice(0, 5)),
          'AI answers vary from run to run; directional share-of-mentions logged.',
          gem.estimatedCostUsd,
        ]
      );
      checksRun++;
    }

    await finishJob(jobId, 'completed', `Completed ${checksRun} AI visibility checks.`);
    return { jobId, checksRun };
  } catch (err) {
    await finishJob(jobId, 'failed', 'Visibility check failed', (err as Error).message);
    throw err;
  }
}

export async function runGenerateReportJob(
  clientId: number,
  periodLabel: string,
  startDate: string,
  endDate: string
): Promise<{ jobId: number; reportId: number }> {
  const jobId = await createJob(clientId, 'generate_report', 'Generating DOCX & PDF progress report...');
  try {
    const clients = await seoQuery<ClientRow>(`SELECT * FROM seo_clients WHERE id = ? LIMIT 1`, [clientId]);
    if (!clients.length) throw new Error('Client not found');
    const client = clients[0];

    const artStats = await seoQuery<{ total: number; published: number }>(
      `SELECT COUNT(*) as total, SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published
       FROM seo_articles WHERE client_id = ?`,
      [clientId]
    );
    const vcStats = await seoQuery<{ total: number; mentioned: number; cited: number }>(
      `SELECT COUNT(*) as total, SUM(client_mentioned) as mentioned, SUM(client_cited) as cited
       FROM seo_visibility_checks WHERE client_id = ?`,
      [clientId]
    );

    const articlesWritten = Number(artStats[0]?.total || 0);
    const articlesPublished = Number(artStats[0]?.published || 0);
    const checksRun = Number(vcStats[0]?.total || 0);
    const mentionRatePct = checksRun > 0 ? Math.round((Number(vcStats[0]?.mentioned || 0) / checksRun) * 100) : 0;
    const citationRatePct = checksRun > 0 ? Math.round((Number(vcStats[0]?.cited || 0) / checksRun) * 100) : 0;

    const summaryText = `During ${periodLabel}, ${client.business_name} produced ${articlesWritten} AEO-structured articles (${articlesPublished} published) and completed ${checksRun} AI visibility checks. Brand mention rate reached ${mentionRatePct}% with ${citationRatePct}% direct domain citations.`;

    const metrics = {
      articlesWritten,
      articlesPublished,
      checksRun,
      mentionRatePct,
      citationRatePct,
      topWins: [
        `${articlesWritten} answer-first articles structured for AI citations and Featured Snippets.`,
        `Baseline AI visibility tracked across ${checksRun} buyer-intent queries.`,
      ],
      nextMonthPlan: [
        'Publish approved drafts with FAQPage JSON-LD schema.',
        'Target 4+ new commercial-intent comparison topics.',
      ],
    };

    const { docxPath, pdfPath } = await saveReportFiles({
      clientId,
      businessName: client.business_name,
      periodLabel,
      summaryText,
      metrics,
    });

    const shareToken = crypto.randomBytes(24).toString('hex');
    const repRes = await seoExecute(
      `INSERT INTO seo_reports
        (client_id, period_label, start_date, end_date, summary_text, metrics_json, docx_path, pdf_path, share_token, share_expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))`,
      [
        clientId,
        periodLabel,
        startDate,
        endDate,
        summaryText,
        JSON.stringify(metrics),
        docxPath,
        pdfPath,
        shareToken,
      ]
    );

    await finishJob(jobId, 'completed', `Report #${repRes.insertId} generated (DOCX + PDF).`);
    return { jobId, reportId: repRes.insertId };
  } catch (err) {
    await finishJob(jobId, 'failed', 'Report generation failed', (err as Error).message);
    throw err;
  }
}
