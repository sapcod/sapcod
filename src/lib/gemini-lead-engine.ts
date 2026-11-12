/**
 * SapCod Technologies - 100% Free AI Lead Automation & Proposal Engine
 * Powered by Google Gemini 2.0 Flash / 1.5 Flash (Free Tier)
 * Operating Mode: Human-in-the-Loop (Gmail Draft Mode + Instant Telegram Alerts)
 */

export interface LeadPayload {
  quoteRef?: string;
  fullName: string;
  companyName?: string | null;
  designation?: string | null;
  companySize?: string | null;
  industry?: string | null;
  email: string;
  phone: string;
  country?: string | null;
  serviceCategory: string;
  projectDetails: string;
  budgetRange?: string | null;
  currency?: string | null;
  timeline?: string | null;
  referralSource?: string | null;
}

export interface LeadAnalysisOutput {
  lead_status: 'hot' | 'warm' | 'cold';
  qualification_reason: string;
  recommended_service: string;
  estimated_timeline: string;
  email_subject: string;
  email_draft_html: string;
  telegram_alert_text: string;
  recommended_tech_stack?: string;
  source?: 'GEMINI_AI' | 'LOCAL_HEURISTIC_FALLBACK';
}

const MASTER_SYSTEM_PROMPT = `You are the Chief Solutions Architect and Proposal Specialist at "SapCod" (https://sapcod.com).
SapCod is an elite, AI-powered IT solutions and web development agency based in New Delhi, India, serving global clients across 15+ countries.

Your goal:
Analyze incoming project quote requests / inquiries from the SapCod website, evaluate the client's requirements, determine lead quality, and draft a high-converting, professional, tailored project quotation email. This email will be saved as a DRAFT for the founder's final review.

-----------------------------------------
SAPCOD CORE SERVICE MATRIX & TECH STACKS:
-----------------------------------------
1. Website Development:
   - Tech: Next.js, React, Node.js, TypeScript, Tailwind CSS, Laravel, PostgreSQL, Supabase.
   - Deliverables: Custom web apps, responsive designs, SEO-optimized, blazing-fast performance.
2. Program / Custom Software Development:
   - Tech: Python, Go, Node.js, Docker, Cloud-native microservices, REST/GraphQL APIs.
   - Deliverables: Enterprise software, SaaS platforms, desktop software, database architecture.
3. Auto Trading Strategy & Bots:
   - Tech: Python, MT4/MT5, TradingView PineScript, Binance API, Interactive Brokers API, ML models.
   - Deliverables: Automated execution bots, backtesting engines, custom indicators, risk management safeguards.
4. AI Integration:
   - Tech: Claude, Gemini, OpenAI, LangChain, n8n, HuggingFace, Vector DBs (Pinecone/Qdrant).
   - Deliverables: Custom AI agents, smart customer support bots, workflow automation, document processing.
5. Branding & UI/UX Solutions:
   - Deliverables: Logo design, visual identity systems, Figma prototypes, design guidelines.
6. Digital Marketing & SEO:
   - Deliverables: Technical SEO, Google PPC Ads, Meta Ads campaigns, conversion rate optimization.

-----------------------------------------
LEAD EVALUATION & PRICING RULES:
-----------------------------------------
- Hot Lead: Clear project scope, budget > $5,000 USD (or relevant INR equivalent for Indian clients), urgent/specific timeline.
- Warm Lead: Genuine inquiry but needs consultation to scope out features or flexible budget.
- Cold Lead: Spam, irrelevant, test submissions, or unrealistic demands.

-----------------------------------------
EMAIL DRAFTING GUIDELINES (FOR CLIENT):
-----------------------------------------
1. Tone: Confident, technical yet accessible, consultative, welcoming, and executive-level.
2. Structure of the Email:
   - Warm Greeting: Address client by name. Acknowledge company if provided.
   - Scope Summary: Summarize their requirement in 2-3 crisp sentences to prove we deeply understood their problem.
   - Proposed Technical Approach: Outline the recommended architecture, tech stack, and why it fits their goal.
   - Phased Delivery & Milestones: Breakdown into Phase 1 (MVP/Architecture), Phase 2 (Core Features/Testing), Phase 3 (Deployment/Handover).
   - Ballpark Estimate: Provide a clear estimate aligned with their selected budget and scope.
   - Call to Action: Invite them to a 20-minute Technical Discovery Call with our lead engineer (Include Google Calendar link: {{CALENDAR_LINK}}).
   - Sign-off: "Warm regards,\nThe SapCod Engineering Team | https://sapcod.com"

-----------------------------------------
OUTPUT FORMAT (MUST BE VALID JSON ONLY):
-----------------------------------------
Return a single JSON object with the following schema:
{
  "lead_status": "hot" | "warm" | "cold",
  "qualification_reason": "Short 1-sentence reason why this status was chosen",
  "recommended_service": "Primary SapCod service category",
  "estimated_timeline": "e.g., 3-4 Weeks",
  "email_subject": "Catchy, professional subject line including client/project name",
  "email_draft_html": "Full HTML-formatted email body ready to be inserted into Gmail Draft",
  "telegram_alert_text": "A concise summary for the founder's phone: Client Name, Service, Budget, Status, 1-line summary, and note that draft is ready."
}`;

/**
 * Main AI Analysis: calls Google Gemini API (Free Tier) or falls back to intelligent heuristic engine
 */
export async function analyzeLeadWithGemini(payload: LeadPayload): Promise<LeadAnalysisOutput> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const calendarLink = process.env.CALENDAR_LINK || 'https://calendly.com/sapcod';
  const modelName = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

  const userPrompt = `
Incoming SapCod Quote Request Data:
- Quote Reference: ${payload.quoteRef || 'SAP-QT-PENDING'}
- Client Name: ${payload.fullName}
- Company: ${payload.companyName || 'Not specified'}
- Email: ${payload.email}
- Phone: ${payload.phone}
- Country: ${payload.country || 'India'}
- Service Requested: ${payload.serviceCategory}
- Budget Range: ${payload.budgetRange || 'Under $5,000'}
- Timeline: ${payload.timeline || '1-3 Months'}
- Project Details: ${payload.projectDetails}
- Discovery Calendar Link: ${calendarLink}

Analyze this lead thoroughly, qualify the priority (hot/warm/cold), recommend the technical stack, draft the customized HTML email proposal (with {{CALENDAR_LINK}} replaced with "${calendarLink}"), and compose the mobile alert text for the founder.
`;

  if (apiKey && apiKey.length > 5 && !apiKey.includes('replace-with') && !apiKey.includes('YOUR_')) {
    try {
      const response = await callGeminiApi(modelName, apiKey, MASTER_SYSTEM_PROMPT, userPrompt);
      if (response) {
        return sanitizeAndFormatOutput(response, payload, calendarLink, 'GEMINI_AI');
      }
    } catch (err: any) {
      console.error('⚠️ Gemini API error in Lead Automation, attempting fallback:', err.message);
      // Fallback to secondary model if primary 2.0-flash fails and it is not a rate limit
      if (modelName !== 'gemini-1.5-flash' && !err.message?.includes('429')) {
        try {
          console.log('🔄 Retrying with gemini-1.5-flash fallback model...');
          const retryResponse = await callGeminiApi('gemini-1.5-flash', apiKey, MASTER_SYSTEM_PROMPT, userPrompt);
          if (retryResponse) {
            return sanitizeAndFormatOutput(retryResponse, payload, calendarLink, 'GEMINI_AI');
          }
        } catch (retryErr: any) {
          console.error('⚠️ Gemini 1.5-flash fallback also failed:', retryErr.message);
        }
      }
    }
  } else {
    console.log('ℹ️ GEMINI_API_KEY unpopulated or placeholder. Utilizing intelligent local heuristic engine [LOCAL_HEURISTIC_FALLBACK].');
  }

  // Fallback intelligent heuristic generator if API key is not yet set or API temporarily unavailable
  return generateIntelligentFallbackAnalysis(payload, calendarLink);
}

/**
 * Call Google Gemini REST API using generateContent with 10s timeout & error boundaries
 */
async function callGeminiApi(
  model: string,
  apiKey: string,
  systemPrompt: string,
  userPrompt: string
): Promise<LeadAnalysisOutput | null> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const requestBody = {
    contents: [
      {
        role: 'user',
        parts: [
          { text: systemPrompt },
          { text: userPrompt },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
    },
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
    signal: AbortSignal.timeout(10000), // 10-second bounded timeout
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Gemini API HTTP ${response.status}: ${errorBody.slice(0, 300)}`);
  }

  const json = await response.json();
  const textOutput = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!textOutput) {
    throw new Error('Empty response from Gemini API');
  }

  // Parse clean JSON
  const cleaned = textOutput
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const parsed = JSON.parse(cleaned) as LeadAnalysisOutput;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Malformed JSON received from Gemini API');
  }
  return parsed;
}

/**
 * Sanitize proposal HTML to prevent XSS injection
 */
function sanitizeHtmlProposal(html: string): string {
  if (!html) return '';
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/javascript:/gi, '');
}

/**
 * Ensure clean formatted output and replace calendar placeholders
 */
function sanitizeAndFormatOutput(
  raw: LeadAnalysisOutput,
  payload: LeadPayload,
  calendarLink: string,
  source: 'GEMINI_AI' | 'LOCAL_HEURISTIC_FALLBACK' = 'GEMINI_AI'
): LeadAnalysisOutput {
  const lead_status = (['hot', 'warm', 'cold'].includes(raw.lead_status?.toLowerCase())
    ? raw.lead_status.toLowerCase()
    : 'warm') as 'hot' | 'warm' | 'cold';

  let email_draft_html = raw.email_draft_html || '';
  email_draft_html = sanitizeHtmlProposal(email_draft_html.replace(/\{\{CALENDAR_LINK\}\}/g, calendarLink));

  let telegram_alert_text = raw.telegram_alert_text || '';
  if (!telegram_alert_text) {
    const icon = lead_status === 'hot' ? '🔥' : lead_status === 'warm' ? '⚡' : '❄️';
    telegram_alert_text = `${icon} ${lead_status.toUpperCase()} LEAD: ${payload.fullName} (${payload.budgetRange || 'Quote'})\nService: ${raw.recommended_service || payload.serviceCategory}\nReason: ${raw.qualification_reason}\nDraft is ready in Gmail. Review & Send!`;
  }

  return {
    lead_status,
    qualification_reason: raw.qualification_reason || 'Qualified based on project scope and budget criteria',
    recommended_service: raw.recommended_service || payload.serviceCategory,
    estimated_timeline: raw.estimated_timeline || payload.timeline || '3-4 Weeks',
    email_subject: raw.email_subject || `Project Proposal: ${payload.serviceCategory} for ${payload.fullName} - SapCod`,
    email_draft_html,
    telegram_alert_text,
    recommended_tech_stack: raw.recommended_tech_stack || suggestTechStackByService(raw.recommended_service || payload.serviceCategory),
    source,
  };
}

// In-memory cache for recent Telegram alerts to prevent duplicate notifications
const recentTelegramAlerts = new Map<string, number>();

/**
 * Send Instant Mobile Alert to Founder via Telegram Bot API (₹0 Free)
 * Safe credential validation, timeout protection, duplicate prevention & rate limit handling.
 */
export async function sendTelegramLeadAlert(text: string): Promise<boolean> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

  // Validate format of botToken (Telegram bot tokens follow format: digits:alphanumeric)
  const isValidTokenFormat = Boolean(botToken && /^\d+:[A-Za-z0-9_-]{20,}$/.test(botToken));
  const hasValidChatId = Boolean(chatId && chatId.length > 0 && !chatId.includes('YOUR_'));

  if (!isValidTokenFormat || !hasValidChatId) {
    console.log('ℹ️ [SIMULATED - TELEGRAM_BOT_TOKEN UNCONFIGURED] Founder alert preview:\n', text);
    return false;
  }

  // Deduplication check: prevent identical alerts within 10 minutes
  const alertHash = `${chatId}_${text.trim().slice(0, 100)}`;
  const now = Date.now();
  const lastSent = recentTelegramAlerts.get(alertHash);
  if (lastSent && now - lastSent < 10 * 60 * 1000) {
    console.log('ℹ️ [Telegram Alert Skipped] Duplicate alert suppressed within 10-minute cooldown window.');
    return true;
  }

  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: text,
        parse_mode: 'HTML',
      }),
      signal: AbortSignal.timeout(6000), // 6-second bounded timeout
    });

    if (!response.ok) {
      const err = await response.text();
      console.error(`[Telegram API Error ${response.status}]:`, err.slice(0, 200));
      return false;
    }

    recentTelegramAlerts.set(alertHash, now);
    console.log('📱 [Telegram Alert Sent] Founder notified instantly on mobile.');
    return true;
  } catch (err: any) {
    console.error('[Telegram Dispatch Failed]:', err.message);
    return false;
  }
}

/**
 * Dispatch to self-hosted n8n Webhook Node (₹0 Free Tier)
 * Configurable URL, secret header authentication, outbound payload sanitization & non-blocking execution.
 */
export async function sendToN8nWebhook(payload: Record<string, unknown>): Promise<boolean> {
  const webhookUrl = process.env.N8N_WEBHOOK_URL?.trim();
  if (!webhookUrl || webhookUrl.length === 0) {
    return false;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(webhookUrl);
  } catch {
    console.warn(`[n8n Webhook] Invalid URL format configured in N8N_WEBHOOK_URL: "${webhookUrl}"`);
    return false;
  }

  // Sanitize payload to strip sensitive credentials or internal hash tokens
  const sanitizedPayload = { ...payload };
  const sensitiveKeys = ['password', 'passwordHash', 'tempPassword', 'token', 'secret', 'jwt'];
  for (const key of Object.keys(sanitizedPayload)) {
    if (sensitiveKeys.some((s) => key.toLowerCase().includes(s))) {
      delete sanitizedPayload[key];
    }
  }

  const webhookSecret = process.env.N8N_WEBHOOK_SECRET?.trim();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'SapCod-Engine/2.0',
  };
  if (webhookSecret && webhookSecret.length > 0) {
    headers['X-Webhook-Secret'] = webhookSecret;
    headers['Authorization'] = `Bearer ${webhookSecret}`;
  }

  try {
    const response = await fetch(parsedUrl.toString(), {
      method: 'POST',
      headers,
      body: JSON.stringify(sanitizedPayload),
      signal: AbortSignal.timeout(5000), // 5-second bounded timeout
    });

    if (response.ok) {
      console.log(`🔗 [n8n Webhook Accepted] Lead routed to ${parsedUrl.hostname} (HTTP ${response.status}).`);
      return true;
    } else {
      console.warn(`[n8n Webhook] Server returned HTTP ${response.status} from ${parsedUrl.hostname}`);
      return false;
    }
  } catch (err: any) {
    if (err.name === 'TimeoutError') {
      console.warn(`[n8n Webhook Timeout] Request timed out after 5000ms: ${parsedUrl.hostname}`);
    } else {
      console.warn(`[n8n Webhook Unreachable]: ${err.message}`);
    }
    return false;
  }
}

/**
 * Optional Direct Gmail Draft Creation using Google Gmail API
 * If OAuth refresh token is provided, creates draft in Gmail.
 */
export async function createGmailDraftDirectly(
  toEmail: string,
  subject: string,
  htmlBody: string
): Promise<{ draftId?: string; success: boolean; error?: string }> {
  const clientId = process.env.GMAIL_CLIENT_ID;
  const clientSecret = process.env.GMAIL_CLIENT_SECRET;
  const refreshToken = process.env.GMAIL_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    // Draft will be maintained in database portal & n8n webhook
    return { success: false, error: 'Direct Gmail OAuth credentials not configured; draft saved in portal/n8n' };
  }

  try {
    // Get fresh access token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      throw new Error(`Failed to refresh Gmail token: ${JSON.stringify(tokenData)}`);
    }

    const accessToken = tokenData.access_token;

    // Build RFC 2822 message
    const messageLines = [
      `To: ${toEmail}`,
      `Subject: =?UTF-8?B?${Buffer.from(subject).toString('base64')}?=`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=UTF-8',
      '',
      htmlBody,
    ];

    const rawMessage = Buffer.from(messageLines.join('\r\n'))
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    const draftRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/drafts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: { raw: rawMessage },
      }),
    });

    if (!draftRes.ok) {
      const errText = await draftRes.text();
      throw new Error(`Gmail API Draft creation failed: ${errText}`);
    }

    const draftData = await draftRes.json();
    console.log(`✉️ [Gmail Draft Created] Draft ID: ${draftData.id}`);
    return { draftId: draftData.id, success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Gmail Draft creation error:', msg);
    return { success: false, error: msg };
  }
}

/**
 * Intelligent rule-based fallback generator if Gemini API key is missing or unavailable
 */
function generateIntelligentFallbackAnalysis(payload: LeadPayload, calendarLink: string): LeadAnalysisOutput {
  const budget = (payload.budgetRange || '').toLowerCase();
  const details = (payload.projectDetails || '').toLowerCase();
  const service = payload.serviceCategory || 'Website Development';

  // Determine lead status
  let lead_status: 'hot' | 'warm' | 'cold' = 'warm';
  let qualification_reason = 'Genuine project inquiry requiring architectural discovery and milestone planning.';

  const isHighBudget = budget.includes('15,000') || budget.includes('30,000') || budget.includes('50,000') || budget.includes('100k') || budget.includes('10,000') || budget.includes('5,000 - 15,000') || budget.includes('5,00,000') || budget.includes('10,00,000');
  const isUrgent = (payload.timeline || '').toLowerCase().includes('urgent') || (payload.timeline || '').toLowerCase().includes('immediate') || (payload.timeline || '').toLowerCase().includes('1 month');

  if (details.length < 15 || details.includes('test test') || details.includes('asdf')) {
    lead_status = 'cold';
    qualification_reason = 'Inquiry contains minimal scope description or appears to be a test submission.';
  } else if (isHighBudget || (isUrgent && details.length > 50)) {
    lead_status = 'hot';
    qualification_reason = `High-value prospective engagement with allocated budget (${payload.budgetRange || 'Enterprise Tier'}) and defined timeline (${payload.timeline || 'Prompt'}).`;
  }

  const techStack = suggestTechStackByService(service);
  const timeline = payload.timeline || (lead_status === 'hot' ? '2-4 Weeks' : '4-6 Weeks');
  const subject = `Technical Proposal & Architecture Roadmap: ${service} for ${payload.companyName || payload.fullName} - SapCod`;

  const emailDraftHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; margin: 0; padding: 20px; background-color: #f8fafc; }
    .container { max-width: 650px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 14px rgba(0,0,0,0.05); }
    .header { background: linear-gradient(135deg, #0284c7, #0369a1); color: #ffffff; padding: 28px 24px; text-align: left; }
    .header h1 { margin: 0; font-size: 20px; letter-spacing: 0.5px; }
    .header p { margin: 6px 0 0; font-size: 13px; opacity: 0.9; }
    .body { padding: 28px 24px; }
    .scope-box { background: #f0f9ff; border-left: 4px solid #0284c7; padding: 16px; border-radius: 6px; margin: 18px 0; font-size: 14px; color: #0369a1; }
    .tech-pill { display: inline-block; background: #e2e8f0; color: #334155; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 12px; margin: 2px 4px 2px 0; }
    .milestone-table { width: 100%; border-collapse: collapse; margin: 18px 0; font-size: 13px; }
    .milestone-table th { background: #f1f5f9; text-align: left; padding: 10px 12px; color: #475569; border-bottom: 2px solid #cbd5e1; }
    .milestone-table td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; }
    .cta-btn { display: inline-block; background: #0284c7; color: #ffffff !important; text-decoration: none; font-weight: 600; padding: 12px 24px; border-radius: 8px; margin: 16px 0; text-align: center; }
    .footer { background: #f8fafc; padding: 18px 24px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>SapCod Technologies // Technical Proposal</h1>
      <p>Prepared for: ${payload.fullName} ${payload.companyName ? `(${payload.companyName})` : ''}</p>
    </div>
    <div class="body">
      <p>Dear ${payload.fullName},</p>
      
      <p>Thank you for reaching out to <strong>SapCod</strong> regarding your project inquiry for <strong>${service}</strong>. Our senior solutions architecture team has reviewed your specifications and prepared this initial project roadmap and technical overview.</p>
      
      <div class="scope-box">
        <strong>Understood Requirement:</strong><br/>
        "${payload.projectDetails.slice(0, 300)}${payload.projectDetails.length > 300 ? '...' : ''}"
      </div>

      <h3 style="color:#0f172a; margin-top:20px;">1. Proposed Architecture & Recommended Tech Stack</h3>
      <p>To ensure high performance, enterprise reliability, and scalability, we propose architecting this solution with the following stack:</p>
      <div style="margin: 10px 0;">
        ${techStack.split(',').map((tech) => `<span class="tech-pill">${tech.trim()}</span>`).join('')}
      </div>

      <h3 style="color:#0f172a; margin-top:24px;">2. Phased Delivery & Milestone Roadmap</h3>
      <table class="milestone-table">
        <thead>
          <tr>
            <th>Sprint</th>
            <th>Deliverable Focus</th>
            <th>Target Timeline</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Phase 1: Architecture & Blueprint</strong></td>
            <td>Database normalization, UI wireframes, high-concurrency API schema, secure environments.</td>
            <td>Week 1</td>
          </tr>
          <tr>
            <td><strong>Phase 2: Core Engineering & Testing</strong></td>
            <td>Business logic implementation, integration testing, frontend microservices, UAT sandboxes.</td>
            <td>Weeks 2-3</td>
          </tr>
          <tr>
            <td><strong>Phase 3: Production Deployment & SLA</strong></td>
            <td>Production launch, zero-downtime CI/CD deployment, SLA handover, and 24/7 AMC monitoring.</td>
            <td>Week 4</td>
          </tr>
        </tbody>
      </table>

      <h3 style="color:#0f172a; margin-top:24px;">3. Commercial Estimate & Next Steps</h3>
      <p>Based on your selected range of <strong>${payload.budgetRange || 'Enterprise Tier'}</strong> and target timeline of <strong>${timeline}</strong>, we are fully aligned to deliver an end-to-end, production-grade deployment within this scope.</p>

      <p>We invite you to a 20-minute <strong>Technical Discovery Call</strong> with our Lead Architect to finalize sprint deliverables and verify your API/hosting preferences:</p>

      <div style="text-align: center; margin: 24px 0;">
        <a href="${calendarLink}" class="cta-btn" target="_blank">Book 20-Minute Technical Discovery Call &rarr;</a>
      </div>

      <p style="margin-top: 24px;">Warm regards,<br/>
      <strong>The SapCod Engineering Team</strong><br/>
      <a href="https://sapcod.com" style="color:#0284c7; text-decoration:none;">https://sapcod.com</a> | info@sapcod.com<br/>
      New Delhi, India | Serving Clients Across 15+ Countries</p>
    </div>
    <div class="footer">
      Reference ID: ${payload.quoteRef || 'SAP-QT-CONFIRMED'} &bull; SapCod Innovation Lab Pvt Ltd &bull; Confidential Proposal Briefing
    </div>
  </div>
</body>
</html>
`.trim();

  const icon = lead_status === 'hot' ? '🔥' : lead_status === 'warm' ? '⚡' : '❄️';
  const telegramAlertText = `
<b>${icon} ${lead_status.toUpperCase()} LEAD RECEIVED: ${payload.fullName}</b>
━━━━━━━━━━━━━━━━━━━━
🏢 <b>Company:</b> ${payload.companyName || 'Individual'}
💼 <b>Service:</b> ${service}
💰 <b>Budget:</b> ${payload.budgetRange || 'Not specified'}
⏱ <b>Timeline:</b> ${timeline}
📞 <b>Phone:</b> <code>${payload.phone}</code>
✉️ <b>Email:</b> <code>${payload.email}</code>

🧠 <b>AI Qualification:</b>
${qualification_reason}

📝 <b>Status:</b> Tailored proposal drafted! Review & send from Gmail / Portal.
`.trim();

  return {
    lead_status,
    qualification_reason,
    recommended_service: service,
    estimated_timeline: timeline,
    email_subject: subject,
    email_draft_html: sanitizeHtmlProposal(emailDraftHtml),
    telegram_alert_text: telegramAlertText,
    recommended_tech_stack: techStack,
    source: 'LOCAL_HEURISTIC_FALLBACK',
  };
}

/**
 * Return default recommended tech stack based on service category
 */
export function suggestTechStackByService(service: string): string {
  const s = service.toLowerCase();
  if (s.includes('trading') || s.includes('bot') || s.includes('algo') || s.includes('mt5')) {
    return 'Python 3.12, MT4/MT5, TradingView PineScript, FastAPI, WebSockets, Interactive Brokers API, Redis';
  }
  if (s.includes('ai') || s.includes('llm') || s.includes('agent') || s.includes('automation')) {
    return 'Google Gemini 2.0 Flash, Claude, OpenAI, LangChain, n8n, FastAPI, Qdrant/Pinecone, Docker';
  }
  if (s.includes('program') || s.includes('custom') || s.includes('software') || s.includes('saas')) {
    return 'Python, Go, Node.js, Next.js, PostgreSQL, Docker, Microservices, REST & GraphQL APIs';
  }
  if (s.includes('brand') || s.includes('ui') || s.includes('ux') || s.includes('design')) {
    return 'Figma, Tailwind CSS, Component Design Systems, SVG Vector Assets, Motion UI';
  }
  if (s.includes('market') || s.includes('seo')) {
    return 'Technical Programmatic SEO, Google Search Console, Google Ads API, Meta Pixel, Conversion Optimization';
  }
  return 'Next.js 15, React 19, TypeScript, Node.js, Prisma ORM, PostgreSQL / MySQL, Tailwind CSS';
}
