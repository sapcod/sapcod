<?php
/**
 * SAPCOD - Diwali Sales Campaign 2026 Landing Page
 * Place this file in your website root (same level as index.php).
 * It reuses your existing header and footer.
 */
$page_title = 'Diwali Sales Campaign 2026 | SAPCOD';
$meta_description = 'Launch your Diwali 2026 business campaign with SAPCOD. Festive creatives, reels, landing pages, Meta Ads and WhatsApp marketing packages for Indian businesses.';
$canonical_url = 'https://www.sapcod.com/diwali-sales-campaign-2026.php';

require_once 'config.php';
include 'header.php';
?>

<style>
/* =====================================================
   SAPCOD - Diwali Sales Campaign 2026
   Scoped styles only. Header/footer remain untouched.
   ===================================================== */
.diwali-campaign {
    --dc-blue: #0066ff;
    --dc-blue-dark: #004fc7;
    --dc-green: #339966;
    --dc-green-dark: #247a51;
    --dc-ink: #07111f;
    --dc-text: #334155;
    --dc-muted: #64748b;
    --dc-line: rgba(15, 23, 42, .10);
    --dc-soft-blue: rgba(0, 102, 255, .08);
    --dc-soft-green: rgba(51, 153, 102, .09);
    --dc-white: #fff;
    font-family: inherit;
    color: var(--dc-ink);
    background: #fff;
    overflow: hidden;
}

.diwali-campaign *,
.diwali-campaign *::before,
.diwali-campaign *::after { box-sizing: border-box; }

.diwali-campaign a { text-decoration: none; }
.diwali-campaign img { max-width: 100%; display: block; }

.dc-container {
    width: min(1180px, calc(100% - 40px));
    margin-inline: auto;
}

.dc-section { padding: 88px 0; position: relative; }
.dc-section-soft { background: linear-gradient(180deg, #f8fbff 0%, #fff 100%); }
.dc-section-green { background: linear-gradient(180deg, #f7fcf9 0%, #fff 100%); }

.dc-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 13px;
    border: 1px solid rgba(0,102,255,.14);
    border-radius: 999px;
    color: var(--dc-blue);
    background: var(--dc-soft-blue);
    font-size: 13px;
    font-weight: 800;
    letter-spacing: .02em;
}

.dc-section-head { max-width: 760px; margin: 0 auto 42px; text-align: center; }
.dc-section-head h2 {
    margin: 14px 0 14px;
    font-size: clamp(30px, 4vw, 48px);
    line-height: 1.08;
    letter-spacing: -.035em;
}
.dc-section-head p {
    margin: 0;
    color: var(--dc-muted);
    font-size: 17px;
    line-height: 1.7;
}

/* HERO */
.dc-hero {
    position: relative;
    min-height: 720px;
    display: flex;
    align-items: center;
    padding: 84px 0 72px;
    background:
        radial-gradient(circle at 85% 18%, rgba(51,153,102,.16), transparent 34%),
        radial-gradient(circle at 8% 30%, rgba(0,102,255,.15), transparent 30%),
        linear-gradient(180deg, #f8fbff 0%, #ffffff 78%);
}
.dc-hero::before,
.dc-hero::after {
    content: '';
    position: absolute;
    border-radius: 50%;
    pointer-events: none;
}
.dc-hero::before {
    width: 360px; height: 360px; right: -160px; top: 80px;
    border: 1px solid rgba(0,102,255,.10);
    box-shadow: 0 0 0 46px rgba(0,102,255,.03), 0 0 0 94px rgba(51,153,102,.025);
}
.dc-hero::after {
    width: 220px; height: 220px; left: -120px; bottom: 30px;
    border: 1px dashed rgba(51,153,102,.16);
}
.dc-hero-grid {
    position: relative;
    z-index: 2;
    display: grid;
    grid-template-columns: 1.12fr .88fr;
    gap: 56px;
    align-items: center;
}
.dc-hero h1 {
    margin: 16px 0 18px;
    font-size: clamp(43px, 6vw, 76px);
    line-height: .98;
    letter-spacing: -.055em;
    max-width: 820px;
}
.dc-gradient-text {
    background: linear-gradient(100deg, var(--dc-blue), var(--dc-green));
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
}
.dc-hero-copy > p {
    margin: 0;
    max-width: 700px;
    color: var(--dc-text);
    font-size: clamp(17px, 2vw, 20px);
    line-height: 1.7;
}
.dc-hero-actions { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 28px; }
.dc-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    min-height: 50px;
    padding: 0 21px;
    border-radius: 12px;
    font-weight: 800;
    font-size: 15px;
    transition: .22s ease;
    cursor: pointer;
    border: 0;
    font-family: inherit;
}
.dc-btn-primary {
    color: #fff;
    background: linear-gradient(105deg, var(--dc-blue), #1678ff 55%, var(--dc-green));
    box-shadow: 0 14px 35px rgba(0,102,255,.20);
}
.dc-btn-primary:hover { transform: translateY(-2px); box-shadow: 0 18px 42px rgba(0,102,255,.28); color: #fff; }
.dc-btn-outline { color: var(--dc-ink); border: 1px solid var(--dc-line); background: rgba(255,255,255,.82); }
.dc-btn-outline:hover { transform: translateY(-2px); border-color: rgba(0,102,255,.25); color: var(--dc-blue); }

.dc-hero-points { display: flex; gap: 17px; flex-wrap: wrap; margin-top: 24px; color: var(--dc-muted); font-size: 13px; font-weight: 700; }
.dc-hero-points span { display: inline-flex; gap: 7px; align-items: center; }
.dc-check { color: var(--dc-green); font-weight: 900; }

.dc-visual-card {
    position: relative;
    background: rgba(255,255,255,.86);
    border: 1px solid rgba(15,23,42,.08);
    border-radius: 26px;
    padding: 26px;
    box-shadow: 0 35px 90px rgba(15, 42, 80, .14);
    backdrop-filter: blur(12px);
}
.dc-visual-top { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:20px; }
.dc-live { display:inline-flex; align-items:center; gap:8px; font-size:12px; font-weight:800; color:var(--dc-green-dark); }
.dc-live::before { content:''; width:8px; height:8px; border-radius:50%; background:var(--dc-green); box-shadow:0 0 0 6px rgba(51,153,102,.10); }
.dc-mini-brand { font-size:13px; font-weight:900; color:var(--dc-blue); }
.dc-offer-preview {
    border-radius: 20px;
    min-height: 210px;
    padding: 28px;
    display:flex;
    flex-direction:column;
    justify-content:flex-end;
    color:#fff;
    background:
      radial-gradient(circle at 80% 10%, rgba(255,255,255,.18), transparent 25%),
      linear-gradient(135deg, #0057dc 0%, #0066ff 46%, #339966 100%);
    overflow:hidden;
    position:relative;
}
.dc-offer-preview::after { content:'✦'; position:absolute; right:22px; top:16px; font-size:58px; color:rgba(255,255,255,.18); transform:rotate(15deg); }
.dc-offer-preview small { font-weight:800; opacity:.84; letter-spacing:.08em; text-transform:uppercase; }
.dc-offer-preview strong { font-size:30px; line-height:1.05; margin-top:8px; max-width:300px; }
.dc-offer-preview p { margin:10px 0 0; font-size:13px; opacity:.9; }
.dc-metrics { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-top:12px; }
.dc-metric { padding:13px; border:1px solid var(--dc-line); border-radius:14px; background:#fff; }
.dc-metric b { display:block; font-size:19px; }
.dc-metric span { color:var(--dc-muted); font-size:11px; }

.dc-countdown { margin-top:16px; display:grid; grid-template-columns:repeat(4,1fr); gap:8px; }
.dc-time { background:#07111f; color:#fff; border-radius:13px; padding:11px 8px; text-align:center; }
.dc-time b { display:block; font-size:21px; line-height:1; }
.dc-time span { display:block; margin-top:5px; font-size:9px; text-transform:uppercase; letter-spacing:.08em; opacity:.65; }

/* VALUE STRIP */
.dc-strip { border-top:1px solid var(--dc-line); border-bottom:1px solid var(--dc-line); background:#fff; }
.dc-strip-grid { display:grid; grid-template-columns:repeat(4,1fr); }
.dc-strip-item { padding:22px 18px; text-align:center; border-right:1px solid var(--dc-line); }
.dc-strip-item:last-child { border-right:0; }
.dc-strip-item b { display:block; font-size:15px; margin-bottom:3px; }
.dc-strip-item span { color:var(--dc-muted); font-size:12px; }

/* SERVICES */
.dc-service-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:18px; }
.dc-service-card {
    padding:26px;
    border:1px solid var(--dc-line);
    border-radius:20px;
    background:#fff;
    transition:.22s ease;
    min-height:220px;
}
.dc-service-card:hover { transform:translateY(-5px); box-shadow:0 20px 50px rgba(15,42,80,.09); border-color:rgba(0,102,255,.18); }
.dc-icon {
    width:48px; height:48px; border-radius:14px;
    display:grid; place-items:center;
    background:linear-gradient(135deg,var(--dc-soft-blue),var(--dc-soft-green));
    color:var(--dc-blue); font-size:23px; margin-bottom:18px;
}
.dc-service-card h3 { margin:0 0 9px; font-size:20px; }
.dc-service-card p { margin:0; color:var(--dc-muted); font-size:14px; line-height:1.65; }

/* PACKAGES */
.dc-package-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:20px; align-items:stretch; }
.dc-package {
    position:relative;
    padding:28px;
    background:#fff;
    border:1px solid var(--dc-line);
    border-radius:22px;
    box-shadow:0 10px 30px rgba(15,42,80,.04);
}
.dc-package.featured {
    border-color:rgba(0,102,255,.38);
    box-shadow:0 24px 65px rgba(0,102,255,.12);
    transform:translateY(-8px);
}
.dc-popular {
    position:absolute; right:20px; top:18px;
    padding:6px 9px; border-radius:999px;
    background:var(--dc-soft-green); color:var(--dc-green-dark);
    font-size:10px; font-weight:900; letter-spacing:.06em; text-transform:uppercase;
}
.dc-package h3 { margin:0; font-size:22px; }
.dc-package-sub { margin:7px 0 20px; color:var(--dc-muted); font-size:13px; min-height:38px; }
.dc-price { display:flex; align-items:flex-end; gap:4px; margin-bottom:22px; }
.dc-price b { font-size:38px; line-height:1; letter-spacing:-.04em; }
.dc-price span { color:var(--dc-muted); font-size:12px; padding-bottom:4px; }
.dc-package ul { list-style:none; padding:0; margin:0 0 24px; display:grid; gap:11px; }
.dc-package li { display:flex; gap:10px; color:var(--dc-text); font-size:13px; line-height:1.45; }
.dc-package .dc-btn { width:100%; }
.dc-note { margin-top:20px; text-align:center; color:var(--dc-muted); font-size:12px; }

/* INDUSTRIES */
.dc-chip-wrap { display:flex; justify-content:center; flex-wrap:wrap; gap:10px; }
.dc-chip { padding:11px 14px; border:1px solid var(--dc-line); border-radius:999px; background:#fff; font-weight:750; font-size:13px; color:var(--dc-text); }

/* PROCESS */
.dc-process { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; }
.dc-step { position:relative; padding:24px; border:1px solid var(--dc-line); border-radius:18px; background:#fff; }
.dc-step-no { width:34px; height:34px; display:grid; place-items:center; border-radius:10px; color:#fff; background:linear-gradient(135deg,var(--dc-blue),var(--dc-green)); font-size:12px; font-weight:900; margin-bottom:16px; }
.dc-step h3 { margin:0 0 8px; font-size:18px; }
.dc-step p { margin:0; color:var(--dc-muted); line-height:1.6; font-size:13px; }

/* FORM */
.dc-lead-wrap {
    display:grid;
    grid-template-columns:.9fr 1.1fr;
    gap:38px;
    padding:42px;
    border-radius:28px;
    background:
      radial-gradient(circle at 0 0, rgba(0,102,255,.12), transparent 33%),
      radial-gradient(circle at 100% 100%, rgba(51,153,102,.13), transparent 35%),
      #07111f;
    color:#fff;
}
.dc-lead-copy h2 { margin:12px 0 14px; font-size:clamp(30px,4vw,48px); line-height:1.05; letter-spacing:-.04em; }
.dc-lead-copy p { color:rgba(255,255,255,.72); line-height:1.7; margin:0; }
.dc-contact-list { display:grid; gap:11px; margin-top:24px; font-size:13px; color:rgba(255,255,255,.82); }
.dc-contact-list a { color:#fff; font-weight:800; }
.dc-form { background:#fff; color:var(--dc-ink); border-radius:20px; padding:24px; }
.dc-form-grid { display:grid; grid-template-columns:1fr 1fr; gap:13px; }
.dc-field { display:grid; gap:6px; }
.dc-field.full { grid-column:1/-1; }
.dc-field label { font-size:11px; font-weight:850; color:var(--dc-text); }
.dc-field input, .dc-field select, .dc-field textarea {
    width:100%;
    border:1px solid rgba(15,23,42,.12);
    border-radius:11px;
    padding:12px 13px;
    font:inherit;
    font-size:13px;
    color:var(--dc-ink);
    background:#fff;
    outline:none;
    transition:.2s ease;
}
.dc-field textarea { min-height:92px; resize:vertical; }
.dc-field input:focus, .dc-field select:focus, .dc-field textarea:focus { border-color:var(--dc-blue); box-shadow:0 0 0 3px rgba(0,102,255,.08); }
.dc-form .dc-btn { width:100%; margin-top:14px; }
.dc-form-note { margin:10px 0 0; text-align:center; color:var(--dc-muted); font-size:10px; }

/* FAQ */
.dc-faq { max-width:860px; margin:0 auto; display:grid; gap:11px; }
.dc-faq details { border:1px solid var(--dc-line); border-radius:15px; background:#fff; padding:0 18px; }
.dc-faq summary { cursor:pointer; list-style:none; padding:18px 0; font-weight:800; font-size:15px; }
.dc-faq summary::-webkit-details-marker { display:none; }
.dc-faq details p { margin:0; padding:0 0 18px; color:var(--dc-muted); line-height:1.65; font-size:13px; }

/* FINAL CTA */
.dc-final { text-align:center; padding:70px 0; background:linear-gradient(110deg, rgba(0,102,255,.07), rgba(51,153,102,.08)); border-top:1px solid var(--dc-line); }
.dc-final h2 { margin:0 0 12px; font-size:clamp(28px,4vw,44px); letter-spacing:-.035em; }
.dc-final p { max-width:700px; margin:0 auto 22px; color:var(--dc-muted); line-height:1.7; }

@media (max-width: 980px) {
    .dc-hero { min-height:auto; }
    .dc-hero-grid, .dc-lead-wrap { grid-template-columns:1fr; }
    .dc-hero-grid { gap:34px; }
    .dc-service-grid, .dc-package-grid { grid-template-columns:1fr 1fr; }
    .dc-package.featured { transform:none; }
    .dc-process { grid-template-columns:1fr 1fr; }
    .dc-strip-grid { grid-template-columns:1fr 1fr; }
    .dc-strip-item:nth-child(2) { border-right:0; }
    .dc-strip-item:nth-child(-n+2) { border-bottom:1px solid var(--dc-line); }
}

@media (max-width: 640px) {
    .dc-container { width:min(100% - 28px, 1180px); }
    .dc-section { padding:62px 0; }
    .dc-hero { padding:58px 0 48px; }
    .dc-hero h1 { font-size:44px; }
    .dc-hero-actions .dc-btn { width:100%; }
    .dc-service-grid, .dc-package-grid, .dc-process { grid-template-columns:1fr; }
    .dc-metrics { grid-template-columns:1fr 1fr 1fr; }
    .dc-visual-card { padding:17px; border-radius:20px; }
    .dc-offer-preview { min-height:185px; padding:22px; }
    .dc-lead-wrap { padding:24px 18px; border-radius:22px; }
    .dc-form-grid { grid-template-columns:1fr; }
    .dc-field.full { grid-column:auto; }
    .dc-section-head { margin-bottom:28px; }
}
</style>

<main class="diwali-campaign">

    <!-- HERO -->
    <section class="dc-hero">
        <div class="dc-container dc-hero-grid">
            <div class="dc-hero-copy">
                <span class="dc-eyebrow">✦ FESTIVE GROWTH CAMPAIGN • 2026</span>
                <h1>Turn Diwali Attention Into <span class="dc-gradient-text">Real Business.</span></h1>
                <p>Launch a complete festive marketing campaign with SAPCOD — social creatives, reels, landing pages, Meta Ads and WhatsApp marketing built to help your business reach more customers before Diwali.</p>

                <div class="dc-hero-actions">
                    <a href="#get-started" class="dc-btn dc-btn-primary">Start My Diwali Campaign →</a>
                    <a href="https://wa.me/917838020709?text=Hi%20SAPCOD%2C%20I%20am%20interested%20in%20the%20Diwali%20Sales%20Campaign%202026." class="dc-btn dc-btn-outline" target="_blank" rel="noopener">WhatsApp SAPCOD</a>
                </div>

                <div class="dc-hero-points">
                    <span><b class="dc-check">✓</b> Fast festive launch</span>
                    <span><b class="dc-check">✓</b> Mobile-first campaigns</span>
                    <span><b class="dc-check">✓</b> Designed for Indian businesses</span>
                </div>
            </div>

            <div class="dc-visual-card" aria-label="Campaign preview">
                <div class="dc-visual-top">
                    <span class="dc-live">CAMPAIGN READY</span>
                    <span class="dc-mini-brand">SAPCOD / 2026</span>
                </div>

                <div class="dc-offer-preview">
                    <small>Diwali Sales Campaign 2026</small>
                    <strong>Be visible when customers are ready to buy.</strong>
                    <p>Creative + Ads + Landing Page + WhatsApp Funnel</p>
                </div>

                <div class="dc-metrics">
                    <div class="dc-metric"><b>360°</b><span>Campaign setup</span></div>
                    <div class="dc-metric"><b>Mobile</b><span>First design</span></div>
                    <div class="dc-metric"><b>Lead</b><span>Focused flow</span></div>
                </div>

                <div class="dc-countdown" id="dcCountdown" aria-label="Countdown to Diwali 2026">
                    <div class="dc-time"><b id="dcDays">--</b><span>Days</span></div>
                    <div class="dc-time"><b id="dcHours">--</b><span>Hours</span></div>
                    <div class="dc-time"><b id="dcMinutes">--</b><span>Minutes</span></div>
                    <div class="dc-time"><b id="dcSeconds">--</b><span>Seconds</span></div>
                </div>
            </div>
        </div>
    </section>

    <!-- QUICK VALUE -->
    <div class="dc-strip">
        <div class="dc-container dc-strip-grid">
            <div class="dc-strip-item"><b>Festive Creatives</b><span>Posts, stories & offer graphics</span></div>
            <div class="dc-strip-item"><b>Short Video Reels</b><span>Built for attention & sharing</span></div>
            <div class="dc-strip-item"><b>Meta Ads Setup</b><span>Campaign structure & targeting</span></div>
            <div class="dc-strip-item"><b>Lead Funnel</b><span>Landing page + WhatsApp CTA</span></div>
        </div>
    </div>

    <!-- WHAT WE BUILD -->
    <section class="dc-section dc-section-soft" id="services">
        <div class="dc-container">
            <div class="dc-section-head">
                <span class="dc-eyebrow">WHAT YOU GET</span>
                <h2>Everything Your Business Needs for a Strong Diwali Push</h2>
                <p>A focused festive campaign — designed as one connected customer journey instead of disconnected posts and ads.</p>
            </div>

            <div class="dc-service-grid">
                <article class="dc-service-card"><div class="dc-icon">✦</div><h3>Festive Social Creatives</h3><p>Branded Diwali posts, stories, offer banners and WhatsApp creatives consistent with your business identity.</p></article>
                <article class="dc-service-card"><div class="dc-icon">▶</div><h3>Reels & Video Ads</h3><p>Short-form promotional video concepts made for Instagram, Facebook and WhatsApp sharing.</p></article>
                <article class="dc-service-card"><div class="dc-icon">⌁</div><h3>Diwali Landing Page</h3><p>A fast, mobile-friendly conversion page that explains your offer clearly and sends visitors toward enquiry or purchase.</p></article>
                <article class="dc-service-card"><div class="dc-icon">◎</div><h3>Meta Ads Campaign</h3><p>Facebook and Instagram campaign setup with audience planning, ad structure and conversion-focused creatives.</p></article>
                <article class="dc-service-card"><div class="dc-icon">◈</div><h3>WhatsApp Lead Funnel</h3><p>Click-to-WhatsApp calls-to-action and ready-to-use campaign messaging that reduces friction for enquiries.</p></article>
                <article class="dc-service-card"><div class="dc-icon">↗</div><h3>Campaign Optimization</h3><p>Performance review and creative adjustments during the campaign period based on available campaign data.</p></article>
            </div>
        </div>
    </section>

    <!-- PACKAGES -->
    <section class="dc-section" id="packages">
        <div class="dc-container">
            <div class="dc-section-head">
                <span class="dc-eyebrow">DIWALI 2026 PACKAGES</span>
                <h2>Choose the Campaign Level That Fits Your Business</h2>
                <p>Simple fixed packages for a fast festive launch. Ad media spend, influencer fees and third-party costs are separate unless specifically quoted.</p>
            </div>

            <div class="dc-package-grid">
                <article class="dc-package">
                    <h3>Starter</h3>
                    <div class="dc-package-sub">For local businesses that need a professional festive presence.</div>
                    <div class="dc-price"><b>₹4,999</b><span>campaign</span></div>
                    <ul>
                        <li><span class="dc-check">✓</span> 10 Diwali social creatives</li>
                        <li><span class="dc-check">✓</span> 3 short promotional reels</li>
                        <li><span class="dc-check">✓</span> WhatsApp festive poster set</li>
                        <li><span class="dc-check">✓</span> Google Business festive banner</li>
                        <li><span class="dc-check">✓</span> 1 campaign landing page</li>
                    </ul>
                    <a href="#get-started" class="dc-btn dc-btn-outline dc-package-select" data-package="Starter - ₹4,999">Choose Starter</a>
                </article>

                <article class="dc-package featured">
                    <span class="dc-popular">Most Popular</span>
                    <h3>Growth</h3>
                    <div class="dc-package-sub">For businesses ready to actively generate festive enquiries.</div>
                    <div class="dc-price"><b>₹14,999</b><span>campaign</span></div>
                    <ul>
                        <li><span class="dc-check">✓</span> 20 festive social creatives</li>
                        <li><span class="dc-check">✓</span> 8 promotional reels / videos</li>
                        <li><span class="dc-check">✓</span> Conversion landing page</li>
                        <li><span class="dc-check">✓</span> Meta Ads campaign setup</li>
                        <li><span class="dc-check">✓</span> WhatsApp marketing creatives</li>
                        <li><span class="dc-check">✓</span> Campaign tracking setup</li>
                    </ul>
                    <a href="#get-started" class="dc-btn dc-btn-primary dc-package-select" data-package="Growth - ₹14,999">Choose Growth →</a>
                </article>

                <article class="dc-package">
                    <h3>Premium</h3>
                    <div class="dc-package-sub">For brands that want a complete managed festive campaign.</div>
                    <div class="dc-price"><b>₹29,999+</b><span>campaign</span></div>
                    <ul>
                        <li><span class="dc-check">✓</span> Complete festive creative campaign</li>
                        <li><span class="dc-check">✓</span> Video ad production package</li>
                        <li><span class="dc-check">✓</span> Landing page / mini campaign site</li>
                        <li><span class="dc-check">✓</span> Meta Ads management</li>
                        <li><span class="dc-check">✓</span> WhatsApp lead funnel</li>
                        <li><span class="dc-check">✓</span> Retargeting campaign setup</li>
                    </ul>
                    <a href="#get-started" class="dc-btn dc-btn-outline dc-package-select" data-package="Premium - ₹29,999+">Discuss Premium</a>
                </article>
            </div>
            <p class="dc-note">Final scope and delivery schedule depend on your business, number of products/offers and campaign requirements.</p>
        </div>
    </section>

    <!-- INDUSTRIES -->
    <section class="dc-section dc-section-green">
        <div class="dc-container">
            <div class="dc-section-head">
                <span class="dc-eyebrow">BUILT FOR FESTIVE DEMAND</span>
                <h2>Perfect for Businesses Selling More Around Diwali</h2>
                <p>We adapt the campaign messaging and creatives to your actual offer, location, audience and sales process.</p>
            </div>
            <div class="dc-chip-wrap">
                <span class="dc-chip">Jewellery</span><span class="dc-chip">Restaurants & Cafés</span><span class="dc-chip">Sweet Shops</span>
                <span class="dc-chip">Fashion & Clothing</span><span class="dc-chip">Salons & Spas</span><span class="dc-chip">Real Estate</span>
                <span class="dc-chip">Automobile Dealers</span><span class="dc-chip">Electronics</span><span class="dc-chip">Hotels</span>
                <span class="dc-chip">Home Decor</span><span class="dc-chip">Coaching & Education</span><span class="dc-chip">Professional Services</span>
                <span class="dc-chip">D2C & E-commerce</span><span class="dc-chip">Local Retail</span><span class="dc-chip">Corporate Gifting</span>
            </div>
        </div>
    </section>

    <!-- PROCESS -->
    <section class="dc-section">
        <div class="dc-container">
            <div class="dc-section-head">
                <span class="dc-eyebrow">HOW IT WORKS</span>
                <h2>From Offer to Live Campaign in Four Clear Steps</h2>
                <p>A lean process built for the short festive window.</p>
            </div>
            <div class="dc-process">
                <article class="dc-step"><div class="dc-step-no">01</div><h3>Share Your Offer</h3><p>Tell us your business, Diwali offer, location, audience and sales goal.</p></article>
                <article class="dc-step"><div class="dc-step-no">02</div><h3>Campaign Build</h3><p>We prepare the campaign structure, messaging, creatives and conversion page.</p></article>
                <article class="dc-step"><div class="dc-step-no">03</div><h3>Launch</h3><p>Approved assets go live across your selected channels and ad campaigns.</p></article>
                <article class="dc-step"><div class="dc-step-no">04</div><h3>Improve</h3><p>We review available campaign signals and make practical optimization changes.</p></article>
            </div>
        </div>
    </section>

    <!-- LEAD FORM -->
    <section class="dc-section dc-section-soft" id="get-started">
        <div class="dc-container">
            <div class="dc-lead-wrap">
                <div class="dc-lead-copy">
                    <span class="dc-eyebrow" style="color:#fff;border-color:rgba(255,255,255,.16);background:rgba(255,255,255,.08)">START YOUR CAMPAIGN</span>
                    <h2>Make This Diwali Your Business's Strongest Digital Push.</h2>
                    <p>Send your requirements and SAPCOD will continue the conversation on WhatsApp. The form generates a structured enquiry automatically.</p>
                    <div class="dc-contact-list">
                        <span>✉ <a href="mailto:info@sapcod.com">info@sapcod.com</a></span>
                        <span>☎ <a href="tel:+917838020709">+91 7838 02 0709</a></span>
                        <span>◉ New Delhi, India</span>
                    </div>
                </div>

                <form class="dc-form" id="dcLeadForm">
                    <div class="dc-form-grid">
                        <div class="dc-field">
                            <label for="dcName">YOUR NAME *</label>
                            <input id="dcName" type="text" required placeholder="Your name">
                        </div>
                        <div class="dc-field">
                            <label for="dcPhone">PHONE / WHATSAPP *</label>
                            <input id="dcPhone" type="tel" required placeholder="+91 ...">
                        </div>
                        <div class="dc-field">
                            <label for="dcBusiness">BUSINESS NAME</label>
                            <input id="dcBusiness" type="text" placeholder="Business / brand name">
                        </div>
                        <div class="dc-field">
                            <label for="dcIndustry">INDUSTRY</label>
                            <input id="dcIndustry" type="text" placeholder="Jewellery, retail, restaurant...">
                        </div>
                        <div class="dc-field">
                            <label for="dcPackage">PACKAGE *</label>
                            <select id="dcPackage" required>
                                <option value="">Select package</option>
                                <option>Starter - ₹4,999</option>
                                <option>Growth - ₹14,999</option>
                                <option>Premium - ₹29,999+</option>
                                <option>Need Custom Quote</option>
                            </select>
                        </div>
                        <div class="dc-field">
                            <label for="dcCity">CITY / TARGET LOCATION</label>
                            <input id="dcCity" type="text" placeholder="Delhi / Pan India / etc.">
                        </div>
                        <div class="dc-field full">
                            <label for="dcOffer">YOUR DIWALI OFFER / REQUIREMENT</label>
                            <textarea id="dcOffer" placeholder="Tell us what you want to promote this Diwali..."></textarea>
                        </div>
                    </div>
                    <button type="submit" class="dc-btn dc-btn-primary">Send Enquiry on WhatsApp →</button>
                    <p class="dc-form-note">By continuing, you agree to be contacted regarding this campaign enquiry.</p>
                </form>
            </div>
        </div>
    </section>

    <!-- FAQ -->
    <section class="dc-section">
        <div class="dc-container">
            <div class="dc-section-head">
                <span class="dc-eyebrow">FAQ</span>
                <h2>Before You Start</h2>
            </div>
            <div class="dc-faq">
                <details open><summary>Is the ad budget included in the package price?</summary><p>No. The package covers the services listed in the selected plan. Meta/Facebook/Instagram media spend is paid separately by the client unless a written custom quote states otherwise.</p></details>
                <details><summary>Can SAPCOD create the campaign for a local shop?</summary><p>Yes. The campaign can be adapted for local retail, restaurants, jewellery, fashion, salons, home decor, professional services and other businesses.</p></details>
                <details><summary>Can I use only creatives without running ads?</summary><p>Yes. Choose the Starter package or request a custom scope for only creatives, reels, landing page or another specific requirement.</p></details>
                <details><summary>Do you guarantee sales or leads?</summary><p>No responsible marketing campaign can guarantee a fixed sales or lead result. SAPCOD focuses on campaign quality, conversion flow, targeting setup and practical optimization based on available data.</p></details>
                <details><summary>What do you need from my business to start?</summary><p>Your logo/brand assets, Diwali offer, product or service information, target location, customer profile, contact details and any existing photos/videos you want us to use.</p></details>
            </div>
        </div>
    </section>

    <!-- FINAL CTA -->
    <section class="dc-final">
        <div class="dc-container">
            <h2>Your Customers Are Preparing for Diwali. <span class="dc-gradient-text">Your Campaign Should Be Too.</span></h2>
            <p>Start early enough to test creatives, reach the right audience and build momentum before the main festive buying days.</p>
            <div class="dc-hero-actions" style="justify-content:center;margin-top:0">
                <a href="#get-started" class="dc-btn dc-btn-primary">Get My Diwali Campaign →</a>
                <a href="tel:+917838020709" class="dc-btn dc-btn-outline">Call +91 7838 02 0709</a>
            </div>
        </div>
    </section>

</main>

<?php require_once __DIR__ . '/includes/diwali-campaign-popup.php'; ?>

<script>
(function () {
    // Diwali 2026: 8 November 2026 (India). Countdown uses IST explicitly.
    const target = new Date('2026-11-08T00:00:00+05:30').getTime();
    const $ = (id) => document.getElementById(id);

    function updateCountdown() {
        const diff = Math.max(0, target - Date.now());
        const days = Math.floor(diff / 86400000);
        const hours = Math.floor((diff % 86400000) / 3600000);
        const minutes = Math.floor((diff % 3600000) / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        if ($('dcDays')) $('dcDays').textContent = String(days).padStart(2, '0');
        if ($('dcHours')) $('dcHours').textContent = String(hours).padStart(2, '0');
        if ($('dcMinutes')) $('dcMinutes').textContent = String(minutes).padStart(2, '0');
        if ($('dcSeconds')) $('dcSeconds').textContent = String(seconds).padStart(2, '0');
    }
    updateCountdown();
    setInterval(updateCountdown, 1000);

    document.querySelectorAll('.dc-package-select').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const sel = $('dcPackage');
            if (sel) sel.value = btn.dataset.package || '';
        });
    });

    const form = $('dcLeadForm');
    if (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            const name = $('dcName').value.trim();
            const phone = $('dcPhone').value.trim();
            const business = $('dcBusiness').value.trim();
            const industry = $('dcIndustry').value.trim();
            const pack = $('dcPackage').value;
            const city = $('dcCity').value.trim();
            const offer = $('dcOffer').value.trim();

            const msg = [
                'Hi SAPCOD, I am interested in Diwali Sales Campaign 2026.',
                '',
                'Name: ' + name,
                'Phone: ' + phone,
                'Business: ' + (business || '-'),
                'Industry: ' + (industry || '-'),
                'Package: ' + pack,
                'Target Location: ' + (city || '-'),
                'Requirement: ' + (offer || '-')
            ].join('\n');

            window.open('https://wa.me/917838020709?text=' + encodeURIComponent(msg), '_blank', 'noopener');
        });
    }
})();
</script>

<?php require_once 'footer.php'; ?>
