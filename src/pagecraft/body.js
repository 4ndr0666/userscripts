/* ═══════════════════════════════════════════════════════════════════════════
 * PageCraft — consolidated all-sites utility belt (superset of 4 legacy scripts)
 * ----------------------------------------------------------------------------
 * Absorbs, with zero feature loss (GUP superset gate):
 *   • SelectAllCheckboxes v1.2     → checkboxes module. The jQuery @require
 *     (the suite's ONLY runtime dependency) is eliminated: selection,
 *     range-selection via common-ancestor indices, and alt-hover activation
 *     are re-implemented natively with identical interaction semantics.
 *   • BrokenImgFixer v1.2          → imgfix module. The :-moz-broken feature
 *     probe, cache-bust idempotency (delete-then-set), hash-append
 *     fallback, and one-hop frame broadcast are preserved verbatim.
 *   • Collapse All Images v1.2.0   → collapse module. The hover-expand CSS
 *     (200px → 100% on hover) is preserved; now toggleable without reload
 *     and with a configurable thumbnail size (additive).
 *   • InfiniteBrave v1.0           → brave module. Offset paging, snippet
 *     cloning, insertion-point strategy, and hasMore detection preserved.
 *
 * New capabilities (additive): glass settings console; per-module toggles;
 * Alt+R wired through the collision-aware hotkey registry.
 * ═══════════════════════════════════════════════════════════════════════ */

const store = Ψ.store.ns('pagecraft');
const legacyHostwarpStore = Ψ.store.ns('hostwarp');
const { $, $$, $new, waitFor } = Ψ.core;

/* Delimiter-free RegExp source for SearXNG sticky preferences (merged from HostWarp). */
const SEARXNG_PATTERN_DEFAULT = '^http://192\\.168\\.1\\.1(:\\d+)?/?$';

const MODULES = [
    { key: 'checkboxes', label: 'Bulk checkbox control', dflt: true,
      hint: 'Ctrl+Alt+Click = select all · Shift+Click = range · Alt+Hover = paint' },
    { key: 'imgfix', label: 'Broken-image auto-repair', dflt: true,
      hint: 'Detects failed images, reloads with cache-bust (Alt+R)' },
    { key: 'collapse', label: 'Collapse images (I/O governor)', dflt: false,
      hint: 'Thumbnails at 200px, full-size on hover — reduces page I/O' },
    { key: 'brave', label: 'Brave infinite scroll', dflt: true,
      hint: 'Auto-appends search result pages while scrolling' },
    { key: 'imagehosts', label: 'Image-host interstitial bypass', dflt: true,
      hint: 'imagetwist, imgspice, turboimagehost, acidimg, imx.to, pixhost, imagebam, imgbox, kropic, vipr.im, imagevenue' },
    { key: 'mega', label: 'MEGA embed redirect + autoplay', dflt: true,
      hint: 'mega.nz/file → /embed with autoplay + fullscreen' },
    { key: 'planetsuzy', label: 'PlanetSuzy mobile skin', dflt: true,
      hint: 'Forces styleid=4 (faster skin)' },
    { key: 'telegram', label: 't.me "Open in Web" button', dflt: true,
      hint: 'Glass button + hides desktop-only banner' },
    { key: 'searxng', label: 'SearXNG sticky preferences', dflt: true,
      hint: 'Applies your preferences hash on every visit' },
    { key: 'gemini', label: 'Gemini Answer Now', dflt: true,
      hint: 'Restores immediate-response control (Ctrl+Shift+A)' },
];

/* Migrate legacy HostWarp store keys transparently on first read. */
for (const k of ['mod:imagehosts', 'mod:mega', 'mod:planetsuzy', 'mod:telegram', 'mod:searxng', 'mod:gemini', 'searxng:pattern', 'searxng:hash']) {
    if (store.get(k, null) === null) {
        const legacyVal = legacyHostwarpStore.get(k, null);
        if (legacyVal !== null) store.set(k, legacyVal);
    }
}

const enabled = (key) => store.get(`mod:${key}`, MODULES.find((m) => m.key === key).dflt);

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: checkboxes — superset of SelectAllCheckboxes v1.2 (de-jQueryed)
 * ═══════════════════════════════════════════════════════════════════════ */

(function checkboxesModule() {
    const CHECKBOX_SELECTOR = 'input[type="checkbox"]:enabled, .checkbox';
    let previousElement = null;

    const isCheckboxInput = (el) => el.tagName === 'INPUT' && el.type === 'checkbox';

    /** Click an element if it is an unchecked native checkbox or a custom
     *  checkbox-like node — a native .click() triggers all host listeners. */
    function checkElementIfNeeded(element) {
        try {
            if (isCheckboxInput(element) && element.checked) return;
            element.click();
        } catch (error) {
            console.error('[PageCraft] check element failed:', error, element);
        }
    }

    function selectAll() {
        try {
            for (const el of document.querySelectorAll(CHECKBOX_SELECTOR)) {
                checkElementIfNeeded(el);
            }
        } catch (error) {
            console.error('[PageCraft] selectAll failed:', error);
        }
    }

    /** Nearest common ancestor of two elements — native replacement for the
     *  legacy jQuery closest(parents().add().get().reverse()) construct. */
    function commonAncestor(a, b) {
        const seen = new Set();
        for (let n = a; n; n = n.parentElement) seen.add(n);
        for (let n = b; n; n = n.parentElement) {
            if (seen.has(n)) return n;
        }
        return null;
    }

    function selectRange(startElem, endElem) {
        if (!startElem || !endElem || startElem === endElem) return;

        const parent = commonAncestor(startElem, endElem);
        if (!parent) {
            console.warn('[PageCraft] no common parent — checking endpoints only.');
            checkElementIfNeeded(startElem);
            checkElementIfNeeded(endElem);
            return;
        }

        const inScope = Array.from(parent.querySelectorAll(CHECKBOX_SELECTOR));
        const startIndex = inScope.indexOf(startElem);
        const endIndex = inScope.indexOf(endElem);
        if (startIndex === -1 || endIndex === -1) {
            console.warn('[PageCraft] range markers not found in common parent.');
            return;
        }
        const lo = Math.min(startIndex, endIndex), hi = Math.max(startIndex, endIndex);
        for (const el of inScope.slice(lo, hi + 1)) checkElementIfNeeded(el);
    }

    /* Delegated mousedown — capture interaction semantics from the legacy
     * jQuery handlers exactly (primary button only, same modifier gates). */
    document.addEventListener('mousedown', (event) => {
        if (!enabled('checkboxes')) return;
        const target = event.target.closest ? event.target.closest(CHECKBOX_SELECTOR) : null;
        if (!target || event.button !== 0) return;

        try {
            if (event.ctrlKey && event.altKey && !event.shiftKey) {
                event.preventDefault();
                selectAll();
            } else if (event.shiftKey && !event.ctrlKey && !event.altKey && previousElement) {
                event.preventDefault();
                selectRange(previousElement, target);
            }
        } catch (error) {
            console.error('[PageCraft] mousedown handler failed:', error);
        }
        previousElement = target;
    }, true);

    /* Alt+hover paint (mouseenter ≈ pointerover with pointer-type mouse). */
    document.addEventListener('mouseover', (event) => {
        if (!enabled('checkboxes')) return;
        if (!(event.altKey && !event.shiftKey && !event.ctrlKey)) return;
        const target = event.target.closest ? event.target.closest(CHECKBOX_SELECTOR) : null;
        if (!target) return;
        try { checkElementIfNeeded(target); }
        catch (error) { console.error('[PageCraft] hover activation failed:', error); }
    }, true);

    if (typeof GM_registerMenuCommand === 'function') {
        const userLang = navigator.language || 'en';
        GM_registerMenuCommand(userLang.startsWith('zh') ? 'Ψ PageCraft — 全选' : 'Ψ PageCraft — Select All', selectAll);
    }
})();

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: imgfix — superset of BrokenImgFixer v1.2
 * ═══════════════════════════════════════════════════════════════════════ */

(function imgfixModule() {
    /* Debug hook (legacy BrokenImgFixer capability preserved): ship silent;
     * toggle in DevTools console — `window.__BIF_DEBUG = true` (legacy name
     * honored) or `window.__PAGECRAFT_DEBUG = true`. */
    const dbg = (...args) => {
        if (window.__BIF_DEBUG || window.__PAGECRAFT_DEBUG) {
            console.log('[PageCraft]', ...args);
        }
    };

    /* Feature-detect: `:-moz-broken` throws SyntaxError in Chromium. */
    let MOZ_BROKEN_SUPPORTED = false;
    try {
        document.querySelectorAll('[src]:-moz-broken');
        MOZ_BROKEN_SUPPORTED = true;
    } catch (e) {
        MOZ_BROKEN_SUPPORTED = false;
    }

    function isBroken(img) {
        if (!img.hasAttribute('src') || img.src === '') return false;
        if (img.complete && img.naturalWidth === 0) return true;
        if (MOZ_BROKEN_SUPPORTED) {
            try { if (img.matches('[src]:-moz-broken')) return true; }
            catch (e) { console.debug('PBJ interceptor:', e); /* feature-detect false positive — suppressed */ }
        }
        return false;
    }

    function reloadImages() {
        const bustValue = String(Date.now());
        let count = 0;
        for (const img of document.images) {
            if (!isBroken(img)) continue;
            try {
                const url = new URL(img.src, window.location.href);
                url.searchParams.delete('_cache_bust');   // idempotent bust
                url.searchParams.set('_cache_bust', bustValue);
                img.src = url.toString();
                count++;
            } catch (error) {
                console.warn('[PageCraft] src parse failed; hash-append fallback.',
                    { src: img.src, error: error.message });
                const stripped = img.src.replace(/#.*$/, '');
                if (stripped) { img.src = stripped + '#'; count++; }
            }
        }
        dbg(`reloadImages: repaired ${count} broken image(s)`);
        return count;
    }

    function broadcastEvent() {
        for (const win of window.frames) {
            try {
                win.postMessage('RELOAD_BROKEN_IMAGES', '*');
            } catch (error) {
                if (error instanceof DOMException) {
                    if (error.name !== 'SecurityError') {
                        console.warn('[PageCraft] frame broadcast DOMException:', error.name, error.message);
                    }
                } else {
                    console.error('[PageCraft] unexpected frame broadcast error:', error);
                }
            }
        }
    }

    const initialScan = () => {
        dbg(`imgfix initial scan starting`);
        if (enabled('imgfix')) reloadImages();
    };

    /* Alt+R manual retrigger — now through the collision-aware registry
     * (legacy hard-bind collided with Recon's Alt+R when co-installed). */
    Ψ.hotkeys.register('Alt+R', () => {
        if (!enabled('imgfix')) return;
        const n = reloadImages();
        broadcastEvent();
        Ψ.glass.toast(n > 0 ? `Repaired ${n} broken image(s)` : 'No broken images found', { type: 'info' });
    }, { id: 'imgfix-reload', script: 'PageCraft' });

    window.addEventListener('message', (e) => {
        /* WO-01 round-1 (2-b F-22): lineage guard — broadcastEvent posts
         * DOWN to child frames only, so the only legitimate sources for this
         * message are this window itself and its parent. A hostile embedded
         * frame posting UP, or any unrelated window, is rejected. */
        if ((e.source === window || e.source === window.parent) && e.data === 'RELOAD_BROKEN_IMAGES' && enabled('imgfix')) {
            reloadImages();
            broadcastEvent();
        }
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialScan, { once: true });
    } else {
        initialScan();
    }
})();

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: collapse — superset of Collapse All Images v1.2.0
 * Legacy behavior: fixed 200px thumbnails expanding to full size on hover.
 * Additive: size configurable (100–480px), live toggle without reload.
 * ═══════════════════════════════════════════════════════════════════════ */

(function collapseModule() {
    const STYLE_ID = 'a4-pagecraft-collapse';

    function applyCollapse() {
        document.getElementById(STYLE_ID)?.remove();
        if (!enabled('collapse')) return;
        const size = store.get('collapse:size', 200);
        const style = $new('style', { id: STYLE_ID });
        style.textContent = `
img {
    transition: max-width 0.4s ease-in-out, max-height 0.4s ease-in-out;
    max-width: ${Number(size) || 200}px;
    max-height: ${Number(size) || 200}px;
    object-fit: contain;
}
img:hover { max-width: 100%; max-height: 100%; }`;
        (document.head || document.documentElement).append(style);
    }

    store.watch('mod:collapse', applyCollapse);
    store.watch('collapse:size', applyCollapse);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyCollapse, { once: true });
    } else {
        applyCollapse();
    }
})();

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: brave — superset of InfiniteBrave v1.0
 * ═══════════════════════════════════════════════════════════════════════ */

(function braveModule() {
    if (!/^(www\.)?search\.brave\.com$/.test(window.location.hostname)) return;

    const currentUrlParams = new URLSearchParams(window.location.search);
    const currentOffset = parseInt(currentUrlParams.get('offset') || '0', 10);
    let pageNumber = currentOffset + 1;
    let isLoading = false;
    let hasMore = true;

    const fetchNextPage = async () => {
        const baseUrl = new URL(window.location.href);
        baseUrl.searchParams.set('offset', pageNumber);
        try {
            const response = await fetch(baseUrl.toString());
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const text = await response.text();
            /* v1.4.2: TT-safe parse — Ψ.core.parseHTML policy-wraps the
             * string when the host enforces require-trusted-types-for. */
            const newDoc = Ψ.core.parseHTML(text);

            const container = $new('div', { id: `page-${pageNumber}`, style: { marginTop: '20px' } });
            const results = newDoc.querySelectorAll('#results > .snippet');
            if (results.length === 0) { hasMore = false; return; }
            for (const result of results) container.append(result.cloneNode(true));

            const insertionPoint = document.querySelector('#pagination-snippet') ||
                (document.querySelector('#results') || {}).lastElementChild;
            if (insertionPoint) {
                insertionPoint.before(container);
            } else {
                const resultsContainer = document.querySelector('#results');
                if (resultsContainer) resultsContainer.append(container);
            }

            hasMore = !!newDoc.querySelector('a[href*="offset="]:not([disabled])');
            if (hasMore) pageNumber++;
        } catch (error) {
            console.error('[PageCraft] next page fetch failed:', error);
            hasMore = false;
        }
    };

    const onScroll = Ψ.core.throttle(async () => {
        if (!enabled('brave')) return;
        if (document.documentElement.scrollHeight <= window.innerHeight) return;
        const scrollThreshold = 1000;
        const scrollPosition = window.innerHeight + window.scrollY;
        const scrollMax = document.documentElement.scrollHeight - scrollThreshold;
        if (!isLoading && hasMore && scrollPosition >= scrollMax) {
            isLoading = true;
            try { await fetchNextPage(); } finally { isLoading = false; }
        }
    }, 200);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('beforeunload', onScroll.cancel, { once: true });
})();

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: imagehosts — superset of HDImgsOnly v1.1
 * Every selector and click-through flow preserved verbatim; the 100 ms
 * polling `waitForElement` is replaced by the kernel's MutationObserver-
 * based `waitFor` (identical 3 s budget, zero idle CPU).
 * ═══════════════════════════════════════════════════════════════════════ */

/** Redirect to the raw image behind an interstitial selector. */
function redirectToImage(selector) {
    const img = document.querySelector(selector);
    if (img && typeof img.src === 'string' && img.src.length > 0) {
        window.location.href = img.src;
        return true;
    }
    return false;
}

const IMAGE_HOST_HANDLERS = [
    /* WO-01 round-18 (R18-F01): every handler returns a completion signal —
     * `true` = acted (redirect armed / continue clicked), `false` = nothing
     * found in the current DOM (the dispatcher re-offers the handler at
     * DOMContentLoaded instead of latching a document-start no-op). The
     * acidimg/imx click-throughs return synchronously once the button is
     * clicked (the waitFor chain is time-based, not dispatch-based) — the
     * async bodies became sync-signaling .then chains for exactly that. */
    ['imagetwist.com', () => {
        if (redirectToImage('.pic')) return true;
        const continueButton = $$('a').find((el) => el.innerText === 'Continue to your image');
        if (continueButton) { continueButton.click(); return true; }
        return false;
    }],
    ['imgspice.com', () => redirectToImage('#imgpreview')],
    ['turboimagehost.com', () => redirectToImage('.uImage')],
    ['acidimg.cc', () => {
        const submitButton = $('input[type=\'submit\']');
        if (!submitButton) return redirectToImage('.centred');
        submitButton.click();
        waitFor('.centred', { timeout: 3000 })
            .then(() => { redirectToImage('.centred'); })
            .catch((error) => { console.error('Ψ-PageCraft:', error.message); });
        return true;
    }],
    ['imx.to', () => {
        const blueButton = $('.button') || $('#continuebutton');
        if (!blueButton) return redirectToImage('.centred');
        blueButton.click();
        waitFor('.centred', { timeout: 3000 })
            .then(() => { redirectToImage('.centred'); })
            .catch((error) => { console.error('Ψ-PageCraft:', error.message); });
        return true;
    }],
    ['pixhost.to', () => redirectToImage('img#image')],
    ['imagebam.com', () => {
        if (redirectToImage('img.main-image')) return true;
        const anchor = $('#continue > a');
        if (anchor) { anchor.click(); return true; }
        return false;
    }],
    ['imgbox.com', () => redirectToImage('img.image-content')],
    ['kropic.com', () => {
        if (redirectToImage('img.pic')) return true;
        const continueButton = $$('input[type=\'submit\']').find((el) => el.value === 'Continue to image...');
        if (continueButton) { continueButton.click(); return true; }
        return false;
    }],
    ['vipr.im', () => redirectToImage('.img-responsive')],
    ['imagevenue.com', () => redirectToImage('#main-image')],
];

for (const [domain, handler] of IMAGE_HOST_HANDLERS) {
    Ψ.hosts.on(domain, () => {
        if (!enabled('imagehosts')) return;
        /* The handler's completion signal rides through — `false` tells the
         * dispatcher "DOM not ready / nothing found — re-dispatch me at
         * DOMContentLoaded" (the r18 retry contract). */
        return handler();
    }, { id: `imagehosts:${domain}`, script: 'PageCraft' });
}

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: mega — superset of MegaEmbedRedirector v1.0.0
 * ═══════════════════════════════════════════════════════════════════════ */

Ψ.hosts.on('mega.nz', () => {
    if (!enabled('mega')) return;

    /* Redirect standard file URLs to embed URLs (regex preserved). */
    const url = window.location.href;
    const fileRegex = /^https:\/\/mega\.nz\/file\/([a-zA-Z0-9_-]+)(#[\w-]+)?$/;
    const match = url.match(fileRegex);
    if (match) {
        window.location.replace(`https://mega.nz/embed/${match[1]}${match[2] || ''}`);
        return;
    }

    if (!url.startsWith('https://mega.nz/embed/')) return;

    /* Enhance playback on embed pages: autoplay + cross-vendor fullscreen. */
    const enhance = () => {
        const video = document.querySelector('video');
        if (!video) return false;
        video.addEventListener('loadedmetadata', () => {
            const playPromise = video.play();
            if (playPromise === undefined) return;
            playPromise.then(() => {
                /* WO-01 round-5 (5-b F01): the 1.1.5 commit message claimed this
                 * catch but only its toast half landed — requestFullscreen()
                 * rejects without user activation on every muted-autoplay embed
                 * and the dropped promise surfaced as uncaught-in-promise console
                 * noise per page-load. Every vendor form now routes through tryFs
                 * (legacy non-promise forms return undefined and pass through). */
                const tryFs = (p) => { if (p && typeof p.catch === 'function') p.catch(function (e) { console.debug('[HostWarp] fullscreen request deferred:', e && e.message ? e.message : e); }); };
                if (video.requestFullscreen) tryFs(video.requestFullscreen());
                else if (video.mozRequestFullScreen) tryFs(video.mozRequestFullScreen());
                else if (video.webkitRequestFullscreen) tryFs(video.webkitRequestFullscreen());
                else if (video.msRequestFullscreen) tryFs(video.msRequestFullscreen());
            }).catch((e) => { console.debug('[HostWarp] autoplay deferred until user gesture:', e && e.message ? e.message : e); });
        });
        return true;
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            if (!enhance()) waitFor('video', { timeout: 15000 }).then(enhance).catch((e) => { console.debug('[HostWarp] mega video wait timed out:', e.message); });
        }, { once: true });
    } else if (!enhance()) {
        waitFor('video', { timeout: 15000 }).then(enhance).catch((e) => { console.debug('[HostWarp] mega video wait timed out:', e.message); });
    }
}, { id: 'mega', script: 'PageCraft' });

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: planetsuzy — superset of PlanetsuzyMobileSkinRedirect v1.2.0
 * ═══════════════════════════════════════════════════════════════════════ */

Ψ.hosts.on('planetsuzy.org', () => {
    if (!enabled('planetsuzy')) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get('styleid') !== '4') {
        url.searchParams.set('styleid', '4');
        window.location.replace(url.toString());
    }
}, { id: 'planetsuzy', script: 'PageCraft' });

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: telegram — superset of Telegram Web Redirect v1.0.0
 * The legacy glass button CSS is preserved (it predates the kernel and is
 * already 3lectric-Glass compliant); the channel-id parser, the fragment
 * encoding bug-fix, and the observer flow are carried over verbatim.
 * ═══════════════════════════════════════════════════════════════════════ */

const TELEGRAM_CSS = `
.tg4-web-action { margin-top: 12px; }
.tg4-web-btn {
    display: inline-flex; align-items: center; justify-content: center;
    padding: 0.55rem 1.4rem; gap: 8px;
    font-family: 'JetBrains Mono', monospace; font-size: 0.875rem; font-weight: 500;
    letter-spacing: 0.05em; text-transform: uppercase; text-decoration: none; cursor: pointer;
    background: rgba(10, 19, 26, 0.25);
    backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(0, 229, 255, 0.2);
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    border-left: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 6px;
    box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37), 0 8px 32px 0 rgba(0, 229, 255, 0.15);
    color: rgba(0,229,255,0.7);
    transition: all 300ms ease-in-out;
}
@supports not (backdrop-filter: blur(1px)) { .tg4-web-btn { background: rgba(10, 19, 26, 0.92); } }
.tg4-web-btn:hover {
    color: #00E5FF; border-color: rgba(0, 229, 255, 0.5);
    background-color: rgba(0, 229, 255, 0.05);
    box-shadow: 0 0 15px rgba(0, 229, 255, 0.4), 0 8px 32px 0 rgba(0, 0, 0, 0.37);
}
.tg4-web-btn:active {
    color: #67E8F9; background-color: rgba(0, 229, 255, 0.2);
    border-color: #00E5FF; box-shadow: 0 0 20px rgba(0, 229, 255, 0.4);
}
.tg4-web-btn:focus-visible { outline: 2px solid #00E5FF; outline-offset: 2px; }
.tg4-web-btn svg { width: 16px; height: 16px; flex-shrink: 0; stroke: currentColor; fill: none;
    stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
`;

function telegramChannelId(url) {
    let decoded;
    try { decoded = decodeURIComponent(url); } catch (e) { decoded = url; }
    const m = decoded.match(/t\.me\/(?:s\/)?(\+?[^&?/]+)/);
    return m ? m[1] : null;
}

Ψ.hosts.on('t.me', () => {
    if (!enabled('telegram')) return;

    Ψ.glass.injectStyles();
    const style = $new('style');
    style.textContent = TELEGRAM_CSS;
    (document.head || document.documentElement).append(style);

    const channelId = telegramChannelId(window.location.href);
    if (!channelId) return;

    const injectWebButton = () => {
        const desktopCta = document.querySelector('.tgme_page_action');
        if (!desktopCta) return false;
        if (document.querySelector('.tg4-web-action')) return true;

        const wrapper = $new('div', { class: 'tgme_page_action tg4-web-action' });
        /* Fragment content is never percent-decoded by Telegram Web's router
         * (legacy bug-fix preserved): pass channelId as-is after the anchor. */
        const anchor = channelId.startsWith('+')
            ? `https://web.telegram.org/a/#${channelId}`
            : `https://web.telegram.org/a/#@${channelId}`;
        const link = $new('a', {
            class: 'tg4-web-btn', href: anchor, target: '_blank',
            rel: 'noopener noreferrer', 'aria-label': 'Open channel in Telegram Web',
        });
        const NS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        const circle = document.createElementNS(NS, 'circle');
        circle.setAttribute('cx', '12'); circle.setAttribute('cy', '12'); circle.setAttribute('r', '9');
        const p1 = document.createElementNS(NS, 'path');
        p1.setAttribute('d', 'M12 3 C9 7 9 17 12 21 M12 3 C15 7 15 17 12 21');
        const p2 = document.createElementNS(NS, 'path');
        p2.setAttribute('d', 'M3 12 h18');
        const p3 = document.createElementNS(NS, 'path');
        p3.setAttribute('d', 'M4.5 7.5 h15 M4.5 16.5 h15');
        svg.append(circle, p1, p2, p3);
        link.append(svg, $new('span', null, 'Open in Web'));
        wrapper.append(link);
        desktopCta.insertAdjacentElement('afterend', wrapper);

        const banner = document.querySelector('.tgme_page_context_link_wrap');
        if (banner) banner.style.display = 'none';
        return true;
    };

    if (injectWebButton()) return;
    waitFor('.tgme_page_action', { timeout: 15000 }).then(injectWebButton).catch((e) => { console.debug('[HostWarp] telegram action wait timed out:', e.message); });
}, { id: 'telegram', script: 'PageCraft' });

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: searxng — superset of Searxng Sticky Settings v1.1
 * The legacy script shipped `const settingsHash = "PLACEHOLDER"` — a hard
 * gap. HostWarp promotes both the host pattern and the preferences hash to
 * first-class persisted settings, editable from the glass console.
 * ═══════════════════════════════════════════════════════════════════════ */

/* WO-01 round-1 (2-b F-20): the module no longer registers the literal
 * current hostname as a hosts handler — that made the searxng body execute
 * (dormant) on EVERY page and polluted the hosts registry + the settings
 * console's About tab with every page's own hostname. The module is now
 * top-level pattern-gated, exactly like its dormant-by-configuration
 * semantics always were. */
(() => {
    const patternSrc = store.get('searxng:pattern', SEARXNG_PATTERN_DEFAULT);
    let pattern;
    try {
        pattern = new RegExp(patternSrc);
    } catch (e) {
        console.debug('[HostWarp] searxng pattern invalid:', e.message);
        return;
    }
    if (!pattern.test(window.location.origin + '/')) return;   /* not a SearXNG host per the configured pattern */
    Ψ.hosts.on(window.location.hostname, () => {
        if (!enabled('searxng')) return;
        const hash = store.get('searxng:hash', '');
        if (!hash) return; // nothing configured — module dormant
        if (!window.location.hash.startsWith('#/preferences?preferences=')) {
            window.location.hash = hash;
            window.location.reload();
        }
    }, { id: 'searxng', script: 'PageCraft' });
})();

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: gemini — superset of Gemini Answer Now v1.0
 * Fixes carried in: (1) `button[contains("Stop")]` and `div:contains(...)`
 * are invalid CSS that threw SyntaxError on every invocation — replaced
 * with valid selectors only; (2) dead `thinking` selector removed;
 * (3) hotkey now runs through the collision-aware registry.
 * ═══════════════════════════════════════════════════════════════════════ */

Ψ.hosts.on('gemini.google.com', () => {
    if (!enabled('gemini')) return;

    const GEMINI_SELECTORS = {
        input: 'textarea[placeholder*="Ask Gemini"], div[role="textbox"], [data-placeholder*="Ask"]',
        sendButton: 'button[aria-label*="Send"], button[data-test-id*="send"]',
        stopButton: 'button[aria-label*="Stop"], button svg path[d*="pause"]',
    };

    let answerNowBtn = null;

    const forceImmediateAnswer = () => {
        const input = document.querySelector(GEMINI_SELECTORS.input);
        if (!input) return;

        const hasValueProp = typeof input.value === 'string';
        const promptText = (hasValueProp ? input.value : (input.textContent || '')).trim();
        if (promptText) {
            const forceText = '\n\nAnswer immediately. No thinking steps. Output only the final answer right now.';
            if (!promptText.endsWith(forceText)) {
                if (hasValueProp) input.value = promptText + forceText;
                else input.textContent = promptText + forceText;
            }
        }

        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));

        setTimeout(() => {
            for (const btn of document.querySelectorAll(GEMINI_SELECTORS.sendButton)) {
                if (btn.offsetParent !== null) btn.click();
            }
        }, 50);

        setTimeout(() => {
            for (const btn of document.querySelectorAll(GEMINI_SELECTORS.stopButton)) {
                btn.click();
            }
        }, 150);

        Ψ.glass.toast('⚡ Answer Now — immediate response forced', { type: 'success' });
    };

    const createAnswerNowButton = () => {
        if (answerNowBtn && answerNowBtn.isConnected) return;
        const container = document.querySelector('main') || document.body;
        if (!container) return;

        Ψ.glass.injectStyles();
        answerNowBtn = $new('button', { class: 'a4-btn', id: 'a4-answer-now-btn' }, '⚡ Answer Now');
        Object.assign(answerNowBtn.style, {
            position: 'fixed', bottom: '24px', right: '120px', zIndex: '2147483647',
        });
        answerNowBtn.classList.add('a4-scope');
        answerNowBtn.addEventListener('click', forceImmediateAnswer);
        container.append(answerNowBtn);
    };

    /* Ctrl/Cmd+Shift+A — registered through the collision-aware registry. */
    Ψ.hotkeys.register('Ctrl+Shift+A', forceImmediateAnswer, {
        id: 'gemini-answer-now', script: 'PageCraft',
        allowInEditable: true, // the whole point is firing from the prompt box
    });

    const stopWatch = Ψ.core.watchDOM(document.documentElement, createAnswerNowButton, { debounceMs: 400 });
    window.addEventListener('beforeunload', stopWatch, { once: true });
    setTimeout(createAnswerNowButton, 800);
    setTimeout(createAnswerNowButton, 2500);
}, { id: 'gemini', script: 'PageCraft' });

/* ═══════════════════════════════════════════════════════════════════════
 * Settings console (3lectric-Glass, toggleable) + manager menu
 * ═══════════════════════════════════════════════════════════════════════ */

function buildSettingsHud() {
    Ψ.glass.injectStyles();
    return Ψ.glass.hud({
        id: 'pagecraft-settings',
        title: 'PAGECRAFT',
        subtitle: 'unified utility belt + host warp — ' + Ψ.brand.SUITE,
        width: 440, height: 420,
        tabs: [
            {
                id: 'modules', label: 'MODULES',
                render: (contentEl) => {
                    const schema = MODULES.map((m) => ({
                        key: `mod:${m.key}`, type: 'bool', label: m.label, default: m.dflt, hint: m.hint,
                    }));
                    schema.push({
                        key: 'collapse:size', type: 'number', label: 'Collapse thumbnail size (px)',
                        default: 200, min: 100, max: 480, hint: 'Applies live',
                    });
                    Ψ.glass.settingsConsole(contentEl, 'pagecraft', schema, (key) => {
                        if (key.startsWith('mod:')) {
                            Ψ.glass.toast(`${key.slice(4)} toggled`, { type: 'info' });
                        }
                    });
                },
            },
            {
                id: 'searxng', label: 'SEARXNG',
                render: (contentEl) => {
                    Ψ.glass.settingsConsole(contentEl, 'pagecraft', [
                        { key: 'searxng:pattern', type: 'text', label: 'Host pattern (RegExp source)',
                          default: SEARXNG_PATTERN_DEFAULT,
                          hint: 'Tested against location.origin + "/"' },
                        { key: 'searxng:hash', type: 'text', label: 'Preferences hash',
                          default: '', hint: 'e.g. #/preferences?preferences=…' },
                    ], () => Ψ.glass.toast('SearXNG settings saved — reload to apply the host pattern', { type: 'success' }));
                },
            },
            {
                id: 'hotkeys', label: 'KEYS',
                render: (contentEl) => {
                    const rows = Ψ.hotkeys.listBindings()
                        .map((b) => $new('div', { class: 'a4-panel', style: { fontSize: '12px' } },
                            `${b.combo}  →  ${b.id} (${b.script})`));
                    contentEl.append(...(rows.length ? rows
                        : [$new('div', { class: 'a4-panel' }, 'No hotkeys registered on this page.')]));
                },
            },
            {
                id: 'about', label: 'Ψ',
                render: (contentEl) => {
                    contentEl.append($new('div', { class: 'a4-panel' },
                        $new('p', { style: { fontSize: '11px', lineHeight: '1.6' } },
                            'PageCraft v2.0.0 unifies PageCraft + HostWarp (10 modules in one engine). ' +
                            'Active host rules on this page: ' + (Ψ.hosts.resolve()
                                ? 'matched — ' + Ψ.hosts.listDomains().filter((d) => location.hostname === d || location.hostname.endsWith('.' + d)).join(', ')
                                : 'none') +
                            '.')));
                },
            },
        ],
    });
}

function toggleSettings() {
    try {
        const existing = typeof Ψ.glass.getHud === 'function' ? Ψ.glass.getHud('pagecraft-settings') : null;
        if (existing) {
            existing.toggle();
            return existing;
        }
        const hud = buildSettingsHud();
        hud.show();
        return hud;
    } catch (e) {
        console.error('[Ψ PageCraft] settings console failed:', e);
        try { Ψ.glass.toast(`Settings console error: ${e && e.message ? e.message : e}`, { type: 'error' }); }
        catch (_) { alert(`Ψ PageCraft — settings console error:\n${e && e.message ? e.message : e}`); }
        return null;
    }
}

function openSettings() {
    return toggleSettings();
}

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const existing = typeof Ψ.glass.getHud === 'function' ? Ψ.glass.getHud('pagecraft-settings') : null;
    if (existing && typeof existing.isOpen === 'function' && existing.isOpen()) {
        existing.hide();
    }
});

if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('Ψ PageCraft — toggle settings console', toggleSettings);
}

/* Boot host-warp rules: dispatch at document-start, retry once at DOMContentLoaded
 * for late-registered or DOM-incomplete handlers (r18 retry contract). */
Ψ.hosts.run();
document.addEventListener('DOMContentLoaded', () => Ψ.hosts.run(), { once: true });
