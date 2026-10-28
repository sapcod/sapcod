<?php
/**
 * SAPCOD - Diwali Sales Campaign 2026 reusable popup
 * Include once before </body> / before footer output on any PHP page:
 * require_once 'diwali-campaign-popup.php';
 */
?>
<style>
/* SAPCOD Diwali Popup — fully scoped */
#sapcodDiwaliPopup {
    --dp-blue: #0066ff;
    --dp-green: #339966;
    --dp-bg: #ffffff;
    --dp-card: #ffffff;
    --dp-text: #07111f;
    --dp-muted: #64748b;
    --dp-line: rgba(15, 23, 42, .11);
    --dp-soft-blue: rgba(0, 102, 255, .08);
    --dp-soft-green: rgba(51, 153, 102, .10);
    --dp-shadow: 0 32px 90px rgba(7, 17, 31, .26);
    position: fixed;
    inset: 0;
    z-index: 999999;
    display: grid;
    place-items: center;
    padding: 18px;
    font-family: inherit;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition: opacity .24s ease, visibility .24s ease;
}

#sapcodDiwaliPopup.dp-show {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
}

#sapcodDiwaliPopup,
#sapcodDiwaliPopup *,
#sapcodDiwaliPopup *::before,
#sapcodDiwaliPopup *::after { box-sizing: border-box; }

#sapcodDiwaliPopup .dp-backdrop {
    position: absolute;
    inset: 0;
    background: rgba(4, 10, 20, .58);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
}

#sapcodDiwaliPopup .dp-dialog {
    position: relative;
    width: min(760px, 100%);
    max-height: min(88vh, 720px);
    overflow: auto;
    overscroll-behavior: contain;
    border: 1px solid var(--dp-line);
    border-radius: 26px;
    background:
        radial-gradient(circle at 92% 2%, rgba(51,153,102,.15), transparent 31%),
        radial-gradient(circle at 0 8%, rgba(0,102,255,.13), transparent 30%),
        var(--dp-card);
    color: var(--dp-text);
    box-shadow: var(--dp-shadow);
    transform: translateY(18px) scale(.975);
    transition: transform .28s cubic-bezier(.2,.75,.25,1);
    scrollbar-width: thin;
}

#sapcodDiwaliPopup.dp-show .dp-dialog { transform: translateY(0) scale(1); }

#sapcodDiwaliPopup .dp-close {
    position: absolute;
    top: 14px;
    right: 14px;
    z-index: 4;
    width: 38px;
    height: 38px;
    display: grid;
    place-items: center;
    border: 1px solid var(--dp-line);
    border-radius: 50%;
    background: color-mix(in srgb, var(--dp-card) 88%, transparent);
    color: var(--dp-text);
    font: 700 22px/1 inherit;
    cursor: pointer;
    transition: .2s ease;
}

#sapcodDiwaliPopup .dp-close:hover {
    transform: rotate(6deg) scale(1.04);
    border-color: rgba(0,102,255,.3);
    color: var(--dp-blue);
}

#sapcodDiwaliPopup .dp-layout {
    display: grid;
    grid-template-columns: .88fr 1.12fr;
    min-height: 430px;
}

#sapcodDiwaliPopup .dp-art {
    position: relative;
    overflow: hidden;
    padding: 34px 28px;
    color: #fff;
    background:
        radial-gradient(circle at 78% 16%, rgba(255,255,255,.18), transparent 23%),
        linear-gradient(145deg, #0055d7 0%, #0066ff 47%, #339966 100%);
    border-radius: 25px 0 0 25px;
}

#sapcodDiwaliPopup .dp-art::before,
#sapcodDiwaliPopup .dp-art::after {
    content: '';
    position: absolute;
    border-radius: 50%;
    border: 1px solid rgba(255,255,255,.16);
}

#sapcodDiwaliPopup .dp-art::before {
    width: 230px; height: 230px; left: -100px; bottom: -80px;
    box-shadow: 0 0 0 34px rgba(255,255,255,.035), 0 0 0 70px rgba(255,255,255,.025);
}

#sapcodDiwaliPopup .dp-art::after {
    width: 130px; height: 130px; right: -48px; top: 76px;
}

#sapcodDiwaliPopup .dp-art-inner { position: relative; z-index: 2; height: 100%; display: flex; flex-direction: column; }
#sapcodDiwaliPopup .dp-mini-brand { font-size: 13px; font-weight: 900; letter-spacing: .08em; text-transform: uppercase; opacity: .9; }
#sapcodDiwaliPopup .dp-festive-mark { margin: auto 0 22px; font-size: 82px; line-height: 1; filter: drop-shadow(0 12px 28px rgba(0,0,0,.18)); }
#sapcodDiwaliPopup .dp-art h3 { margin: 0; font-size: clamp(25px, 4vw, 37px); line-height: 1.04; letter-spacing: -.04em; }
#sapcodDiwaliPopup .dp-art p { margin: 12px 0 0; font-size: 13px; line-height: 1.6; color: rgba(255,255,255,.84); }

#sapcodDiwaliPopup .dp-content {
    padding: 46px 42px 38px;
    display: flex;
    flex-direction: column;
    justify-content: center;
}

#sapcodDiwaliPopup .dp-badge {
    width: fit-content;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 7px 11px;
    border: 1px solid rgba(0,102,255,.16);
    border-radius: 999px;
    color: var(--dp-blue);
    background: var(--dp-soft-blue);
    font-size: 11px;
    font-weight: 900;
    letter-spacing: .055em;
    text-transform: uppercase;
}

#sapcodDiwaliPopup .dp-content h2 {
    margin: 14px 0 12px;
    font-size: clamp(30px, 5vw, 45px);
    line-height: 1.01;
    letter-spacing: -.045em;
}

#sapcodDiwaliPopup .dp-gradient {
    background: linear-gradient(100deg, var(--dp-blue), var(--dp-green));
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
}

#sapcodDiwaliPopup .dp-content > p {
    margin: 0;
    color: var(--dp-muted);
    font-size: 14px;
    line-height: 1.7;
}

#sapcodDiwaliPopup .dp-points {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 9px 14px;
    margin: 20px 0 22px;
}

#sapcodDiwaliPopup .dp-point {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    color: var(--dp-text);
    font-size: 12px;
    font-weight: 750;
    line-height: 1.4;
}

#sapcodDiwaliPopup .dp-check { color: var(--dp-green); font-weight: 950; }

#sapcodDiwaliPopup .dp-actions { display: flex; gap: 10px; flex-wrap: wrap; }
#sapcodDiwaliPopup .dp-btn {
    min-height: 47px;
    padding: 0 17px;
    border-radius: 12px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    text-decoration: none !important;
    font-size: 13px;
    font-weight: 850;
    transition: .2s ease;
}

#sapcodDiwaliPopup .dp-btn-primary {
    color: #fff !important;
    background: linear-gradient(105deg, var(--dp-blue), #1678ff 55%, var(--dp-green));
    box-shadow: 0 12px 30px rgba(0,102,255,.22);
}
#sapcodDiwaliPopup .dp-btn-primary:hover { transform: translateY(-2px); box-shadow: 0 16px 36px rgba(0,102,255,.28); }
#sapcodDiwaliPopup .dp-btn-secondary { color: var(--dp-text) !important; border: 1px solid var(--dp-line); background: var(--dp-card); }
#sapcodDiwaliPopup .dp-btn-secondary:hover { transform: translateY(-2px); color: var(--dp-blue) !important; border-color: rgba(0,102,255,.26); }

#sapcodDiwaliPopup .dp-footnote { margin-top: 14px; color: var(--dp-muted); font-size: 10px; line-height: 1.5; }

/* Dark theme: supports system preference and common website theme hooks */
@media (prefers-color-scheme: dark) {
    #sapcodDiwaliPopup {
        --dp-bg: #07111f;
        --dp-card: #0d1827;
        --dp-text: #f4f7fb;
        --dp-muted: #aeb9c8;
        --dp-line: rgba(255,255,255,.12);
        --dp-soft-blue: rgba(0,102,255,.16);
        --dp-soft-green: rgba(51,153,102,.16);
        --dp-shadow: 0 34px 100px rgba(0,0,0,.52);
    }
}

html[data-theme="dark"] #sapcodDiwaliPopup,
body[data-theme="dark"] #sapcodDiwaliPopup,
html.dark #sapcodDiwaliPopup,
body.dark #sapcodDiwaliPopup,
body.dark-mode #sapcodDiwaliPopup {
    --dp-bg: #07111f;
    --dp-card: #0d1827;
    --dp-text: #f4f7fb;
    --dp-muted: #aeb9c8;
    --dp-line: rgba(255,255,255,.12);
    --dp-soft-blue: rgba(0,102,255,.16);
    --dp-soft-green: rgba(51,153,102,.16);
    --dp-shadow: 0 34px 100px rgba(0,0,0,.52);
}

html[data-theme="light"] #sapcodDiwaliPopup,
body[data-theme="light"] #sapcodDiwaliPopup,
html.light #sapcodDiwaliPopup,
body.light #sapcodDiwaliPopup {
    --dp-card: #ffffff;
    --dp-text: #07111f;
    --dp-muted: #64748b;
    --dp-line: rgba(15,23,42,.11);
    --dp-soft-blue: rgba(0,102,255,.08);
    --dp-soft-green: rgba(51,153,102,.10);
    --dp-shadow: 0 32px 90px rgba(7,17,31,.26);
}

@media (max-width: 720px) {
    #sapcodDiwaliPopup { padding: 12px; }
    #sapcodDiwaliPopup .dp-dialog { width: min(520px, 100%); max-height: 92vh; border-radius: 22px; }
    #sapcodDiwaliPopup .dp-layout { grid-template-columns: 1fr; min-height: 0; }
    #sapcodDiwaliPopup .dp-art { min-height: 175px; padding: 24px 22px; border-radius: 21px 21px 0 0; }
    #sapcodDiwaliPopup .dp-festive-mark { position: absolute; right: 22px; top: 46px; margin: 0; font-size: 64px; opacity: .9; }
    #sapcodDiwaliPopup .dp-art h3 { max-width: 72%; margin-top: 46px; font-size: 27px; }
    #sapcodDiwaliPopup .dp-art p { max-width: 76%; font-size: 11px; }
    #sapcodDiwaliPopup .dp-content { padding: 27px 22px 24px; }
    #sapcodDiwaliPopup .dp-content h2 { font-size: 34px; }
}

@media (max-width: 430px) {
    #sapcodDiwaliPopup .dp-dialog { max-height: 94vh; }
    #sapcodDiwaliPopup .dp-art { min-height: 154px; }
    #sapcodDiwaliPopup .dp-art h3 { margin-top: 35px; max-width: 78%; font-size: 23px; }
    #sapcodDiwaliPopup .dp-art p { display: none; }
    #sapcodDiwaliPopup .dp-festive-mark { font-size: 54px; right: 18px; top: 54px; }
    #sapcodDiwaliPopup .dp-content { padding: 24px 18px 20px; }
    #sapcodDiwaliPopup .dp-content h2 { font-size: 30px; margin-top: 12px; }
    #sapcodDiwaliPopup .dp-points { grid-template-columns: 1fr; gap: 7px; margin: 16px 0 18px; }
    #sapcodDiwaliPopup .dp-actions { display: grid; grid-template-columns: 1fr; }
    #sapcodDiwaliPopup .dp-btn { width: 100%; }
}

@media (prefers-reduced-motion: reduce) {
    #sapcodDiwaliPopup,
    #sapcodDiwaliPopup .dp-dialog,
    #sapcodDiwaliPopup .dp-close,
    #sapcodDiwaliPopup .dp-btn { transition: none !important; }
}
</style>

<div id="sapcodDiwaliPopup" aria-hidden="true">
    <div class="dp-backdrop" data-dp-close="true"></div>

    <section class="dp-dialog" role="dialog" aria-modal="true" aria-labelledby="dpTitle" aria-describedby="dpDescription">
        <button class="dp-close" type="button" aria-label="Close Diwali campaign popup" data-dp-close="true">×</button>

        <div class="dp-layout">
            <div class="dp-art" aria-hidden="true">
                <div class="dp-art-inner">
                    <span class="dp-mini-brand">SAPCOD • FESTIVE 2026</span>
                    <div class="dp-festive-mark">🪔</div>
                    <h3>Make Your Brand Shine This Diwali.</h3>
                    <p>Digital campaign strategy, creatives, ads and lead-focused landing experiences.</p>
                </div>
            </div>

            <div class="dp-content">
                <span class="dp-badge">✦ Limited Festive Window</span>
                <h2 id="dpTitle">Diwali Sales <span class="dp-gradient">Campaign 2026</span></h2>
                <p id="dpDescription">Turn festive attention into enquiries with a complete SAPCOD campaign built for your business.</p>

                <div class="dp-points">
                    <div class="dp-point"><span class="dp-check">✓</span><span>Festive creatives & reels</span></div>
                    <div class="dp-point"><span class="dp-check">✓</span><span>Meta Ads campaign setup</span></div>
                    <div class="dp-point"><span class="dp-check">✓</span><span>Conversion landing page</span></div>
                    <div class="dp-point"><span class="dp-check">✓</span><span>WhatsApp lead funnel</span></div>
                </div>

                <div class="dp-actions">
                    <a class="dp-btn dp-btn-primary" href="/diwali-sales-campaign-2026.php">Explore Campaign →</a>
                    <a class="dp-btn dp-btn-secondary" href="https://wa.me/917838020709?text=Hi%20SAPCOD%2C%20I%20am%20interested%20in%20the%20Diwali%20Sales%20Campaign%202026." target="_blank" rel="noopener">WhatsApp Us</a>
                </div>

                <div class="dp-footnote">Festive campaign scope and delivery depend on your business requirements and selected services.</div>
            </div>
        </div>
    </section>
</div>

<script>
(function () {
    'use strict';

    const popup = document.getElementById('sapcodDiwaliPopup');
    if (!popup || popup.dataset.initialized === '1') return;
    popup.dataset.initialized = '1';

    const dialog = popup.querySelector('.dp-dialog');
    const closeButtons = popup.querySelectorAll('[data-dp-close="true"]');

    // Popup timing
    const ONE_MINUTE = 60 * 1000;
    const FIRST_OPEN_DELAY = 700;

    let timer = null;
    let previousFocus = null;

    function clearPopupTimer() {
        if (timer) {
            window.clearTimeout(timer);
            timer = null;
        }
    }

    function scheduleNextPopup(delay = ONE_MINUTE) {
        clearPopupTimer();

        timer = window.setTimeout(function () {
            showPopup();
        }, delay);
    }

    function showPopup() {
        clearPopupTimer();

        // If popup is already visible, do nothing.
        if (popup.classList.contains('dp-show')) return;

        previousFocus = document.activeElement;

        popup.classList.add('dp-show');
        popup.setAttribute('aria-hidden', 'false');
        document.documentElement.style.overflow = 'hidden';

        const closeBtn = popup.querySelector('.dp-close');
        if (closeBtn) {
            window.setTimeout(function () {
                try {
                    closeBtn.focus({ preventScroll: true });
                } catch (e) {
                    closeBtn.focus();
                }
            }, 50);
        }
    }

    function hidePopup() {
        if (!popup.classList.contains('dp-show')) return;

        popup.classList.remove('dp-show');
        popup.setAttribute('aria-hidden', 'true');
        document.documentElement.style.overflow = '';

        if (previousFocus && typeof previousFocus.focus === 'function') {
            try {
                previousFocus.focus({ preventScroll: true });
            } catch (e) {
                try { previousFocus.focus(); } catch (ignore) {}
            }
        }

        // After the user closes it, show it again after 1 minute.
        scheduleNextPopup(ONE_MINUTE);
    }

    closeButtons.forEach(function (el) {
        el.addEventListener('click', hidePopup);
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && popup.classList.contains('dp-show')) {
            hidePopup();
            return;
        }

        // Keep keyboard focus inside the popup while it is open.
        if (event.key === 'Tab' && popup.classList.contains('dp-show') && dialog) {
            const focusables = dialog.querySelectorAll(
                'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            );

            if (!focusables.length) return;

            const first = focusables[0];
            const last = focusables[focusables.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }
    });

    /*
     * REQUIRED BEHAVIOUR:
     * 1. Every fresh page load / refresh: show popup again.
     * 2. After closing: show popup again after 1 minute.
     *
     * No sessionStorage/localStorage is used, so refreshing the homepage
     * always starts a fresh popup cycle.
     */
    scheduleNextPopup(FIRST_OPEN_DELAY);

    // Also handle browser back/forward cache restores.
    window.addEventListener('pageshow', function (event) {
        if (event.persisted && !popup.classList.contains('dp-show')) {
            scheduleNextPopup(FIRST_OPEN_DELAY);
        }
    });
})();
</script>