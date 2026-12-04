// ==UserScript==
// @name         4ndr0tools - PageCraft
// @namespace    https://github.com/4ndr0666/userscripts
// @version      2.2.2
// @description  Unified all-sites page utility belt + per-host warp drive: bulk checkbox control, broken-image auto-repair, hover-collapse image I/O governor, Brave infinite scroll, image-host interstitial bypasses, MEGA embed redirect + autoplay, PlanetSuzy mobile skin, t.me Web button, SearXNG sticky preferences, and Gemini Answer Now — one engine, toggleable glass settings console, zero runtime dependencies.
// @author       4ndr0666
// @license      MIT
// @match        *://*/*
// @run-at       document-start
// @icon         data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%20128%20128%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20stroke%3D%22%2300E5FF%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M%2064%2C12%20A%2052%2C52%200%201%201%2063.9%2C12%20Z%22%20stroke-dasharray%3D%2221.78%2021.78%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M%2064%2C20%20A%2044%2C44%200%201%201%2063.9%2C20%20Z%22%20stroke-dasharray%3D%2210%2010%22%20stroke-width%3D%221.5%22%20opacity%3D%220.7%22%2F%3E%3Cpath%20d%3D%22M64%2030%20L91.3%2047%20L91.3%2081%20L64%2098%20L36.7%2081%20L36.7%2047%20Z%22%2F%3E%3Ctext%20x%3D%2264%22%20y%3D%2267%22%20text-anchor%3D%22middle%22%20dominant-baseline%3D%22middle%22%20fill%3D%22%2300E5FF%22%20stroke%3D%22none%22%20font-size%3D%2256%22%20font-weight%3D%22700%22%20font-family%3D%22Cinzel%20Decorative%2C%20serif%22%3E%CE%A8%3C%2Ftext%3E%3C%2Fsvg%3E
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_deleteValue
// @grant        GM_addValueChangeListener
// @grant        GM_listValues
// @downloadURL  https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20PageCraft.user.js
// @updateURL    https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20PageCraft.user.js
// ==/UserScript==

/* 4ndr0tools - PageCraft v2.2.2 — built from src/pagecraft + kernel {brand, core, glass, store, hotkeys, hosts}
 * Unified all-sites page utility belt + per-host warp drive: bulk checkbox control, broken-image auto-repair, hover-collapse image I/O governor, Brave infinite scroll, image-host interstitial bypasses, MEGA embed redirect + autoplay, PlanetSuzy mobile skin, t.me Web button, SearXNG sticky preferences, and Gemini Answer Now — one engine, toggleable glass settings console, zero runtime dependencies.
 * This is a generated file; edit src/ and run `npm run build`.
 */

(function () {
    'use strict';
    const Ψ = {};
    /* ══ kernel/brand.js ══ */
/* ═══════════════════════════════════════════════════════════════════════════
 * kernel/brand.js — 4ndr0666tools canonical brand constants
 * ----------------------------------------------------------------------------
 * Single source of truth for the Ψ glyph, the 3lectric-Glass palette, and
 * suite-wide identity. Every dist script inlines this at build time; editing
 * it here re-brands the entire suite in one commit.
 *
 * Sources of truth:
 *   - Glyph:      glm/resources/4ndr0666_glyph.txt (Ψ hexagon + dashed rings)
 *   - Palette:    glm/resources/3lectric_6lass-spec.md §2.1 (GTK3 paradigm,
 *                 translated verbatim to web CSS custom properties)
 *   - Typography: 3lectric_6lass-spec.md §3.0
 * ═══════════════════════════════════════════════════════════════════════ */

Ψ.brand = (() => {
    'use strict';

    const SUITE = '4ndr0666tools';


    /* Ψ branding glyph — inline SVG source constant. The build-time @icon
     * data-URI (tools/build.mjs) is DERIVED from this constant, so the
     * glyph has exactly one source of truth (WO-01 round-1, 2-b F-04: the
     * previous build-local hand-pasted URI copy had already drifted in
     * attribute order, and brand.js's own GLYPH_ICON_URI export had zero
     * consumers — removed). */
    const GLYPH_SVG =
        '<svg viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" fill="none" ' +
        'stroke="#00E5FF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M 64,12 A 52,52 0 1 1 63.9,12 Z" stroke-dasharray="21.78 21.78" stroke-width="2"/>' +
        '<path d="M 64,20 A 44,44 0 1 1 63.9,20 Z" stroke-dasharray="10 10" stroke-width="1.5" opacity="0.7"/>' +
        '<path d="M64 30 L91.3 47 L91.3 81 L64 98 L36.7 81 L36.7 47 Z"/>' +
        '<text x="64" y="67" text-anchor="middle" dominant-baseline="middle" fill="#00E5FF" ' +
        'stroke="none" font-size="56" font-weight="700" font-family="Cinzel Decorative, serif">Ψ</text>' +
        '</svg>';

    /** Glyph as a live SVG Element, built purely through createElementNS.
     *
     * v1.4.2 (TT hardening): DOMParser.parseFromString is a Trusted Types
     * sink under `require-trusted-types-for 'script'` enforcement — even
     * for 'image/svg+xml' (field-proven twice: YTPM v1.4.0's 54 uncaught
     * TypeErrors on YouTube, and HostWarp/PageCraft settings consoles
     * dying at glyphEl() on TT hosts — kernel glass.js used to parse this
     * very constant). createElementNS is intercepted by no policy, so the
     * glyph is TT-immune BY CONSTRUCTION, with no policy exemption needed
     * from any host page's CSP.
     *
     * SYNC LOCK — the geometry below mirrors GLYPH_SVG above 1:1. Any edit
     * to one must be mirrored in the other (GLYPH_SVG remains the source
     * for the build-time @icon data-URI; glyphNode is the runtime source).
     *
     * @param {Document} [doc] owner document (defaults to the current one)
     * @returns {SVGElement} clonable, stylable root <svg> */
    function glyphNode(docRef) {
        const d = docRef || document;
        const NS = 'http://www.w3.org/2000/svg';
        const attr = (node, attrs) => { for (const k of Object.keys(attrs)) node.setAttribute(k, attrs[k]); };
        const svg = d.createElementNS(NS, 'svg');
        attr(svg, {
            viewBox: '0 0 128 128', fill: 'none',
            stroke: PALETTE.accentPrimary, 'stroke-width': '3',
            'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        });
        const ringOuter = d.createElementNS(NS, 'path');
        attr(ringOuter, {
            d: 'M 64,12 A 52,52 0 1 1 63.9,12 Z',
            'stroke-dasharray': '21.78 21.78', 'stroke-width': '2',
        });
        const ringInner = d.createElementNS(NS, 'path');
        attr(ringInner, {
            d: 'M 64,20 A 44,44 0 1 1 63.9,20 Z',
            'stroke-dasharray': '10 10', 'stroke-width': '1.5', opacity: '0.7',
        });
        const hex = d.createElementNS(NS, 'path');
        attr(hex, { d: 'M64 30 L91.3 47 L91.3 81 L64 98 L36.7 81 L36.7 47 Z' });
        const psi = d.createElementNS(NS, 'text');
        attr(psi, {
            x: '64', y: '67', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
            fill: PALETTE.accentPrimary, stroke: 'none', 'font-size': '56',
            'font-weight': '700', 'font-family': 'Cinzel Decorative, serif',
        });
        psi.textContent = 'Ψ';
        svg.append(ringOuter, ringInner, hex, psi);
        return svg;
    }

    /* 3lectric-Glass colorimetry matrix — 3lectric_6lass-spec.md §2.1.
     * Names mirror the spec's functional roles so audits map 1:1. */
    const PALETTE = Object.freeze({
        matrixDeepBase: 'rgba(10, 19, 26, 1.0)',
        glassL1Window: 'rgba(10, 19, 26, 0.72)',
        glassL2MenuPopup: 'rgba(10, 19, 26, 0.65)',
        glassL3PanelInput: 'rgba(10, 19, 26, 0.55)',
        solidHeader: 'rgba(10, 19, 26, 0.95)',
        accentPrimary: '#00E5FF',     // Electric Cyan
        accentSecondary: '#67E8F9',   // hover / highlights
        destructive: '#ff0055',       // Neon Pink/Red
        absoluteLight: '#ffffff',
        accentSoftBorder: 'rgba(0, 229, 255, 0.2)',
        accentMidBorder: 'rgba(0, 229, 255, 0.3)',
        accentStrongBorder: 'rgba(0, 229, 255, 0.4)',
        accentWash: 'rgba(0, 229, 255, 0.2)',
        accentWashDeep: 'rgba(0, 229, 255, 0.3)',
        glowAura: 'rgba(0, 229, 255, 0.15)',
        glowMid: 'rgba(0, 229, 255, 0.5)',
        switchTrough: '#050A0F',
        scrollbarVoid: 'rgba(0, 0, 0, 0.4)',
        textDim: 'rgba(0, 229, 255, 0.7)',
    });

    /* Typography schematics — spec §3.0. */
    const FONTS = Object.freeze({
        system: '"JetBrains Mono", "Cascadia Mono", ui-monospace, monospace',
        display: '"Orbitron", "JetBrains Mono", sans-serif',
    });

    /* Global transition contract — spec §2.2. */
    const TRANSITION = 'all 150ms ease-in-out';

    /* CSS custom properties derived from the palette. WO-01 round-2
     * (6-b F11): this is the brand layer's MACHINE-CHECK derivation surface —
     * kernel-smoke asserts palette derivation through it; it is NOT injected
     * by anyone. The operative vars glass surfaces consume live in glass.js's
     * COMPONENT_CSS, scoped under .a4-scope (glass's no-:root law — page-wide
     * :root clobbering is exactly what the scoping prevents); the :root form
     * below exists so the derivation contract stays string-comparable. */
    const cssVars = () =>
        `:root{` +
        `--a4-base-0:${PALETTE.matrixDeepBase};` +
        `--a4-glass-1:${PALETTE.glassL1Window};` +
        `--a4-glass-2:${PALETTE.glassL2MenuPopup};` +
        `--a4-glass-3:${PALETTE.glassL3PanelInput};` +
        `--a4-header:${PALETTE.solidHeader};` +
        `--a4-cyan:${PALETTE.accentPrimary};` +
        `--a4-cyan-2:${PALETTE.accentSecondary};` +
        `--a4-destructive:${PALETTE.destructive};` +
        `--a4-light:${PALETTE.absoluteLight};` +
        `--a4-brd-soft:${PALETTE.accentSoftBorder};` +
        `--a4-brd-mid:${PALETTE.accentMidBorder};` +
        `--a4-brd-strong:${PALETTE.accentStrongBorder};` +
        `--a4-wash:${PALETTE.accentWash};` +
        `--a4-wash-deep:${PALETTE.accentWashDeep};` +
        `--a4-glow-aura:${PALETTE.glowAura};` +
        `--a4-glow-mid:${PALETTE.glowMid};` +
        `--a4-text-dim:${PALETTE.textDim};` +
        `--a4-font:${FONTS.system};` +
        `--a4-font-display:${FONTS.display};` +
        `--a4-transition:${TRANSITION};` +
        `}`;

    return Object.freeze({ SUITE, GLYPH_SVG, glyphNode, PALETTE, FONTS, TRANSITION, cssVars });
})();
    /* ══ kernel/core.js ══ */
/* ═══════════════════════════════════════════════════════════════════════════
 * kernel/core.js — deterministic DOM + language primitives
 * ----------------------------------------------------------------------------
 * The canonical helper family ($, $$, $new, …) unified from the helper sets
 * that were hand-copied across Images++, LinkMaster, Confirmation Bypass,
 * MPC, and 19 other scripts. One definition, suite-wide.
 *
 * GUP B.1 compliance: O(1) registries via Set/Map; bounded polling; no
 * window pollution; every observer returns its own disconnect handle.
 * ═══════════════════════════════════════════════════════════════════════ */

Ψ.core = (() => {
    'use strict';

    const doc = () => document;

    /** querySelector — single element. */
    const $ = (sel, root) => (root || doc()).querySelector(sel);

    /** querySelectorAll → real Array (iterable, mappable). */
    const $$ = (sel, root) => Array.from((root || doc()).querySelectorAll(sel));

    /**
     * Element factory. attrs applied via direct property assignment where
     * possible (style, dataset keys via `data-*`, event handlers via `on*`).
     * Children may be Nodes or strings (text nodes).
     *
     * v1.4.4 VARIADIC REPAIR (live field report: "settings tabs do nothing,
     * console body empty"): the signature accepted exactly ONE child, but
     * glass.js and module bodies pass multiple children as EXTRA ARGUMENTS
     * (`$new('div', {style}, tabbar, content)`). JavaScript silently drops
     * surplus arguments — the 4th+ children vanished at construction time.
     * Blast radius: every glass HUD lost its title block + collapse button
     * (header: glyph, titleBlock, collapseBtn), every console lost its
     * `.a4-content` render target (bodyWrap: tabbar, content) so tab clicks
     * rendered into a DETACHED node — "nothing happens when clicked", the
     * exact operator report. Caught by live per-site integration testing,
     * missed by every static gate and the render-only smoke.
     *
     * Children now accept: any number of extra arguments, one or more
     * arrays (flattened one level deep per argument), null/undefined
     * entries skipped (conditional slots like `subtitle ? el : null`).
     */
    function $new(tag, attrs, ...rest) {
        const el = doc().createElement(tag);
        if (attrs) {
            for (const key of Object.keys(attrs)) {
                const val = attrs[key];
                if (val == null) continue;
                if (key === 'style' && typeof val === 'object') {
                    Object.assign(el.style, val);
                } else if (key.startsWith('data-')) {
                    el.setAttribute(key, String(val));
                } else if (key.startsWith('on') && typeof val === 'function') {
                    el.addEventListener(key.slice(2), val);
                } else if (key in el && typeof val !== 'string') {
                    el[key] = val;
                } else {
                    el.setAttribute(key, String(val));
                }
            }
        }
        const children = [];
        for (const c of rest) {
            if (Array.isArray(c)) children.push(...c);
            else children.push(c);
        }
        for (const child of children) {
            if (child == null) continue;
            el.append(child instanceof Node ? child : doc().createTextNode(String(child)));
        }
        return el;
    }


    /* ── Language primitives ─────────────────────────────────────────────── */

    /* WO-01 round-1 (2-b F-07): sleep, once, $dataset, $propUp and
     * trustedAppend were removed — zero consumers anywhere (canon, modules,
     * plugins, tools, kernel-internal; verified by identifier census). */

    /** Trailing-edge debounce. Returns a cancelable wrapped function. */
    function debounce(fn, wait = 150) {
        let t = null;
        const wrapped = (...args) => {
            if (t !== null) clearTimeout(t);
            t = setTimeout(() => { t = null; fn(...args); }, wait);
        };
        wrapped.cancel = () => { if (t !== null) { clearTimeout(t); t = null; } };
        return wrapped;
    }

    /** Leading-edge throttle with trailing flush. */
    function throttle(fn, wait = 150) {
        let last = 0, t = null, pending = null;
        const wrapped = (...args) => {
            const now = Date.now();
            if (now - last >= wait) {
                last = now;
                fn(...args);
            } else {
                pending = args;
                if (t === null) {
                    t = setTimeout(() => {
                        t = null;
                        last = Date.now();
                        if (pending) fn(...pending);
                        pending = null;
                    }, wait - (now - last));
                }
            }
        };
        wrapped.cancel = () => { if (t !== null) { clearTimeout(t); t = null; } pending = null; };
        return wrapped;
    }

    /** Monotonic-ish unique id: base36 timestamp + counter. */
    const uid = (() => {
        let n = 0;
        return (prefix = 'a4') => `${prefix}-${Date.now().toString(36)}-${(n++).toString(36)}`;
    })();

    /* ── Bounded caches (GUP B.1: LRU eviction via recency-refresh on get(),
       O(1) ops — WO-01 round 3, 3-b F7: the class NAME says FIFO but get()
       re-inserts to refresh recency, so eviction removes the
       least-recently-USED key; the name is kept for surface stability, the
       behavior is the more useful of the two and kernel-smoke pins the
       set-path) ───────────────────────────── */

    class FIFOCache {
        constructor(max = 512) {
            this.max = Math.max(1, Math.floor(Number(max) || 512));
            this.map = new Map();
        }
        get(key) {
            if (!this.map.has(key)) return undefined;
            const v = this.map.get(key);
            this.map.delete(key);      // refresh recency
            this.map.set(key, v);
            return v;
        }
        set(key, value) {
            if (this.map.has(key)) this.map.delete(key);
            this.map.set(key, value);
            if (this.map.size > this.max) {
                this.map.delete(this.map.keys().next().value);
            }
            return this;
        }
        has(key) { return this.map.has(key); }
        delete(key) { return this.map.delete(key); }
        get size() { return this.map.size; }
        clear() { this.map.clear(); }
    }

    /* ── Safe text ───────────────────────────────────────────────────────── */

    const ESCAPE_MAP = Object.freeze({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' });

    /** HTML-escape untrusted text for innerHTML interpolation (defense-in-depth). */
    const escapeHTML = (s) => String(s).replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch]);

    /* ── Trusted-Types-safe parsing (v1.4.2) ─────────────────────────── */

    /* DOMParser.parseFromString is a Trusted Types sink under
     * `require-trusted-types-for 'script'` enforcement — including the
     * image/svg+xml and application/xml MIME branches (field-proven:
     * YTPM v1.4.0's 54 uncaught TypeErrors on YouTube; HostWarp/PageCraft
     * settings-console deaths on TT hosts). Sites that enforce TT but do
     * NOT publish a `trusted-types` name allowlist accept any policy
     * name; sites WITH an allowlist reject ours — there the probe fails,
     * we fall back to the raw string, and the caller's existing try/catch
     * degrades the feature gracefully (parsing remote HTML on a locked
     * host is impossible by design; our own DOM building never needs it).
     *
     * Multi-name probe: co-installed suite scripts on the same page each
     * create their OWN policy (createPolicy throws on a taken name), so
     * the second and third suite instances walk down this list instead
     * of collapsing to the raw fallback. */
    const TT_POLICY_NAMES = ['4ndr0666tools#dom', '4ndr0666tools#dom.2', '4ndr0666tools#dom.3'];
    const tt = (() => {
        let policy = null, tried = false;
        const wrap = (s) => {
            if (!tried) {
                tried = true;
                try {
                    const TT = typeof trustedTypes !== 'undefined' && trustedTypes;
                    if (TT && typeof TT.createPolicy === 'function') {
                        for (const name of TT_POLICY_NAMES) {
                            try { policy = TT.createPolicy(name, { createHTML: (v) => v }); break; }
                            catch (e) { /* name taken (co-installed suite script) or CSP-blocked */ }
                        }
                    }
                } catch (e) { policy = null; }
            }
            return policy ? policy.createHTML(s) : s;
        };
        return Object.freeze({
            createHTML: wrap,
            /** Probe result: true when a TrustedHTML can be minted here. */
            available: () => { wrap(''); return policy !== null; },
        });
    })();

    /** Parse an HTML string into an inert Document — TT-safe on
     *  enforcing hosts (policy-wrapped when a policy can be minted).
     *  @param {string} str */
    function parseHTML(str) {
        return new DOMParser().parseFromString(tt.createHTML(str), 'text/html');
    }

    /** Parse an XML string (manifests, SVG sources) into a Document —
     *  TT-safe for the same reason. @param {string} str */
    function parseXML(str) {
        return new DOMParser().parseFromString(tt.createHTML(str), 'application/xml');
    }

    /* ── DOM observation (bounded, self-cleaning) ────────────────────────── */

    /**
     * Wait for an element matching `sel` via MutationObserver restricted to
     * structural changes (childList + subtree), replacing legacy 100 ms
     * polling loops (HDImgsOnly lineage). Resolves with the element, or
     * rejects with a TimeoutError after `timeout` ms.
     *
     * @param {string} sel CSS selector.
     * @param {{timeout?: number, root?: ParentNode, signal?: AbortSignal}} [opts]
     * @returns {Promise<Element>} resolves with the element; nothing to
     *          dispose on success — the observer and timer clean themselves up.
     */
    function waitFor(sel, { timeout = 10000, root, signal } = {}) {
        return new Promise((resolve, reject) => {
            /* WO-01 round-1 (F-24): a pre-aborted signal must reject BEFORE
             * the existing-element fast path resolves — the old order let a
             * caller that aborted while the element already existed win the
             * race against its own cancellation. */
            if (signal && signal.aborted) { reject(new DOMException('waitFor aborted', 'AbortError')); return; }
            const scope = root || doc();
            const existing = scope.querySelector(sel);
            if (existing) { resolve(existing); return; }

            let observer = null, timer = null;
            const cleanup = () => {
                if (timer !== null) clearTimeout(timer);
                if (observer) observer.disconnect();
                if (signal) signal.removeEventListener('abort', onAbort);
            };
            const onAbort = () => { cleanup(); reject(new DOMException('waitFor aborted', 'AbortError')); };

            observer = new MutationObserver(() => {
                const el = scope.querySelector(sel);
                if (el) { cleanup(); resolve(el); }
            });
            observer.observe(scope, { childList: true, subtree: true });
            if (signal) {
                if (signal.aborted) { onAbort(); return; }
                signal.addEventListener('abort', onAbort, { once: true });
            }
            timer = setTimeout(() => {
                cleanup();
                // WO-01 round 3 (3-b F6): TimeoutError, matching the JSDoc's
                // promise and the abort-path idiom (DOMException + name) —
                // a consumer branching on e.name === 'TimeoutError' now
                // matches instead of silently falling through.
                reject(new DOMException(`waitFor: "${sel}" not found within ${timeout}ms`, 'TimeoutError'));
            }, timeout);
        });
    }

    /**
     * Scoped, debounced structural watcher. Auto-debounces handler to prevent
     * self-triggering loops (GUP B.1 MutationObserver filtering).
     * Returns a disposer that also cancels the debounce timer.
     */
    function watchDOM(root, handler, { debounceMs = 100, subtree = true } = {}) {
        const fire = debounce(handler, debounceMs);
        const observer = new MutationObserver((muts) => {
            for (const m of muts) {
                if (m.type === 'childList' && (m.addedNodes.length || m.removedNodes.length)) {
                    fire(muts, observer);
                    return;
                }
            }
        });
        observer.observe(root || doc(), { childList: true, subtree });
        return () => { observer.disconnect(); fire.cancel(); };
    }

    return Object.freeze({
        $, $$, $new,
        debounce, throttle, uid,
        FIFOCache, escapeHTML, tt, parseHTML, parseXML,
        waitFor, watchDOM,
    });
})();
    /* ══ kernel/store.js ══ */
/* ═══════════════════════════════════════════════════════════════════════════
 * kernel/store.js — resilient, namespaced, collision-free persistence
 * ----------------------------------------------------------------------------
 * GUP B.1 "Storage Resilience" institutionalized: values are ingested into
 * an in-memory snapshot once on boot; all writes are quota-guarded; every
 * key is namespaced per script so co-installed suite members can never
 * stomp each other's settings (a real interference class found in audit —
 * three scripts all using the bare key "settings").
 * ═══════════════════════════════════════════════════════════════════════ */

Ψ.store = (() => {
    'use strict';

    const hasGM = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';

    /* In-memory snapshot — the single boot-time ingest (GUP B.1). */
    const memory = new Map();

    const fullKey = (ns, key) => `${ns}::${key}`;

    function readRaw(key) {
        if (memory.has(key)) return memory.get(key);
        let v = undefined;
        if (hasGM) {
            try { v = GM_getValue(key, undefined); } catch (e) { console.debug('[a4/store] read failed:', key, e.message); }
        }
        if (v === undefined) {
            try {
                const raw = localStorage.getItem('a4:' + key);
                if (raw !== null) v = JSON.parse(raw);
            } catch (e) { console.debug('[a4/store] localStorage read skipped:', key, e.message); /* quota/private-mode — memory store remains authoritative */ }
        }
        memory.set(key, v === undefined ? null : v);
        return v;
    }

    function writeRaw(key, value) {
        memory.set(key, value);
        if (hasGM) {
            try { GM_setValue(key, value); return; } catch (e) { console.debug('[a4/store] gm write failed:', key, e.message); }
        }
        try { localStorage.setItem('a4:' + key, JSON.stringify(value)); }
        catch (e) { console.debug('[a4/store] localStorage write failed (quota?):', key, e.message); }
    }

    /** Create a namespaced store facade.
     *
     * WO-01 round-18 (R18-F02) — facades of the SAME namespace share one
     * watcher registry + GM-listener set. The v1.3.0 watch() repair bound
     * them per FACADE, so two facades of one namespace (the module body's
     * `Ψ.store.ns('pagecraft')` and the settings console's own
     * `Ψ.store.ns(ns)` from glass.js) never heard each other's writes
     * under the storage fallback: the console's set() notified only the
     * console facade's watchers — the module body's watcher received ZERO
     * notifications (live-apply dead exactly when GM storage refuses,
     * which is when a settings console matters most). The registry is
     * keyed by namespace prefix; different namespaces remain fully
     * isolated (the collision-freedom contract is unchanged). */
    const nsRegistries = new Map();
    function ns(prefix) {
        if (!prefix || typeof prefix !== 'string') throw new Error('store.ns: prefix required');
        let reg = nsRegistries.get(prefix);
        if (!reg) {
            reg = { watchers: [], gmListenerKeys: new Set() };
            nsRegistries.set(prefix, reg);
        }
        const watchers = reg.watchers;
        const gmListenerKeys = reg.gmListenerKeys;

        /* v1.3.0 watch() repair — two defects fixed:
         *   (a) the GM cross-tab listener was registered ONCE on the literal
         *       key `${prefix}::*` — GM_addValueChangeListener matches EXACT
         *       keys, the `*` is not a wildcard, so remote changes never fired
         *       any watcher;
         *   (b) set() never notified local watchers at all, so even same-tab
         *       live-apply (PageCraft's collapse governor) was dead.
         * Listeners are now bound per exact key, and set() notifies local
         * watchers synchronously (remote=false) before returning. */
        const notifyLocal = (key, newV, oldV) => {
            for (const w of watchers) {
                if (w.key === key) {
                    try { w.cb(newV, oldV, false); }
                    catch (e) { console.debug('[a4/store] watcher failed:', key, e.message); }
                }
            }
        };
        const bindValueListener = (fullK) => {
            if (typeof GM_addValueChangeListener !== 'function' || gmListenerKeys.has(fullK)) return;
            gmListenerKeys.add(fullK);
            GM_addValueChangeListener(fullK, (name, oldV, newV, remote) => {
                memory.set(fullK, newV);
                const key = name.slice(prefix.length + 2);
                for (const w of watchers) {
                    if (w.key === key) {
                        try { w.cb(newV, oldV, remote); }
                        catch (e) { console.debug('[a4/store] watcher failed:', key, e.message); }
                    }
                }
            });
        };
        /* R15-1: cross-tab localStorage fallback sync (mirrors GM_addValueChangeListener). */
        const bindStorageSync = () => {
            if (gmListenerKeys.has('__storage_sync__') || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
            gmListenerKeys.add('__storage_sync__');
            const nsPrefix = 'a4:' + prefix + '::';
            try {
                window.addEventListener('storage', (ev) => {
                    if (!ev || typeof ev.key !== 'string' || !ev.key.startsWith(nsPrefix)) return;
                    const fullK = ev.key.slice(3);
                    const key = fullK.slice(prefix.length + 2);
                    const oldV = memory.has(fullK) ? memory.get(fullK) : null;
                    let newV = null;
                    if (ev.newValue !== null && ev.newValue !== undefined) {
                        try { newV = JSON.parse(ev.newValue); } catch (_) { newV = ev.newValue; }
                    }
                    memory.set(fullK, newV);
                    for (const w of watchers) {
                        if (w.key === key) {
                            try { w.cb(newV, oldV, true); }
                            catch (e) { console.debug('[a4/store] storage watcher failed:', key, e.message); }
                        }
                    }
                });
            } catch (_) { /* non-DOM host */ }
        };

        return {
            /** Get with default. */
            get(key, dflt = null) {
                const v = readRaw(fullKey(prefix, key));
                return v === null || v === undefined ? dflt : v;
            },
            /** Quota-guarded set. Notifies local watchers (v1.3.0). */
            set(key, value) {
                const full = fullKey(prefix, key);
                const oldV = readRaw(full);
                writeRaw(full, value);
                notifyLocal(key, value, oldV);
                return value;
            },
            /** JSON get with default (objects/arrays). */
            getJson(key, dflt) {
                const v = this.get(key, null);
                if (v === null) return dflt;
                if (typeof v === 'string') {
                    try { return JSON.parse(v); } catch (e) { return dflt; }
                }
                return v;
            },
            /** JSON set. */
            setJson(key, value) { return this.set(key, JSON.stringify(value)); },
            /** Remove key. WO-01 round-1 (F-09): removal now notifies local
             * watchers with (null, oldV, false) — set() notifies, and a
             * watched key silently reverting to "absent" on remove() was an
             * observability asymmetry (live-apply consumers kept rendering
             * the stale value after a remove).
             *
             * WO-01 round-2 (6-b F4) — the SENTINEL LAW, documented: stored
             * null ≡ absent. readRaw caches null as the absent sentinel, so
             * set(k, null) is reader-equivalent to remove(k) (get() maps
             * null/undefined → default in both cases); the ONLY observable
             * difference is watcher traffic (set notifies (null, oldV, false)
             * synchronously; remove notifies the same triple after deleting —
             * byte-identical payloads). Consumers therefore cannot and do not
             * distinguish the two (enumerated round-2: hostwarp enabled,
             * pattern and hash keys, pagecraft mod-wildcard plus collapse
             * size/watch keys, glass hud:pos). One edge stays deliberate: if GM_deleteValue throws
             * AFTER memory.delete, the next readRaw resurrects the stale GM
             * value while watchers were already told null — the debug line
             * below is the audit trail for that window. */
            remove(key) {
                const full = fullKey(prefix, key);
                const oldV = readRaw(full);
                memory.delete(full);
                if (hasGM) {
                    try { GM_deleteValue(full); } catch (e) { console.debug('[a4/store] delete failed:', key, e.message); }
                }
                try { localStorage.removeItem('a4:' + full); } catch (e) { console.debug('[a4/store] localStorage remove skipped:', key, e.message); }
                notifyLocal(key, null, oldV);
            },
            /** Subscribe to key changes (local + cross-tab when supported). */
            watch(key, cb) {
                const entry = { key, cb };
                watchers.push(entry);
                bindValueListener(fullKey(prefix, key));
                bindStorageSync();
                return () => {
                    const i = watchers.indexOf(entry);
                    if (i >= 0) watchers.splice(i, 1);
                };
            },
            /** Export entire namespace as a JSON string (settings migration). */
            export() {
                const out = {};
                const gmKeys = (hasGM && typeof GM_listValues === 'function') ? GM_listValues() : [];
                const seen = new Set();
                const scan = (keys, strip) => {
                    for (const k of keys) {
                        if (!k.startsWith(strip)) continue;
                        const shortKey = k.slice(strip.length);
                        if (shortKey.includes('::')) continue; // other namespaces
                        if (!seen.has(shortKey)) { seen.add(shortKey); out[shortKey] = readRaw(k); }
                    }
                };
                scan(gmKeys, `${prefix}::`);
                try {
                    scan(Object.keys(localStorage)
                        .filter((k) => k.startsWith('a4:'))
                        .map((k) => k.slice(3)), `${prefix}::`);
                } catch (e) { console.debug('[a4/store] localStorage export skipped:', e.message); }
                return JSON.stringify(out);
            },
            /** Import a namespace export (merge, non-destructive). */
            import(json) {
                let obj;
                try { obj = JSON.parse(json); } catch (e) { throw new Error('store.import: invalid JSON payload'); }
                if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
                    throw new Error('store.import: expected JSON object payload');
                }
                const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype']);
                const skipped = [];
                for (const k of Object.keys(obj)) {
                    if (FORBIDDEN.has(k) || k.includes('::')) { skipped.push(k); continue; }
                    this.set(k, obj[k]);
                }
                if (skipped.length) {
                    console.warn('[a4/store] import skipped invalid/namespaced key(s):', skipped.join(', '));
                }
                return true;
            },
        };
    }

    return Object.freeze({ ns });
    /* WO-01 round-1 (2-b F-07): the hasGM export was removed — zero external consumers (the internal capability flag stays); KERNEL_VERSION left brand.js the same round — its only consumer was the removed glass consolePane. */
})();
    /* ══ kernel/glass.js ══ */
/* ═══════════════════════════════════════════════════════════════════════════
 * kernel/glass.js — the 3lectric-Glass UI system (web translation)
 * ----------------------------------------------------------------------------
 * Canonical implementation of glm/resources/3lectric_6lass-spec.md for
 * userscript surfaces. Replaces the palette/style fragments that were
 * hand-copied across 29 scripts (148+ duplicated constants).
 *
 * Translation rules (GTK3 → hostile host page):
 *   - Never style bare widget names (button, menu, …): every selector is
 *     scoped under `.a4-` classes (spec §1.2 universal-selector ban, web-side).
 *   - All DOM construction uses createElement/createElementNS/textContent
 *     only — Trusted Types-immune on require-trusted-types pages (no
 *     innerHTML, no parseFromString, anywhere in the kernel).
 *   - CSS custom properties live on `.a4-scope` (each glass surface), never
 *     on :root — zero leakage into the host document.
 *   - Optional closed-Shadow-DOM mounting for maximally hostile pages.
 * ═══════════════════════════════════════════════════════════════════════ */

Ψ.glass = (() => {
    'use strict';

    const { PALETTE, FONTS, TRANSITION } = Ψ.brand;
    const { $new } = Ψ.core;

    /* v1.3.0 facade repair: Ψ.store is a namespaced-store FACTORY
     * ({ns}) — the get/set/getJson/setJson methods live on the
     * ns() facades, not on the factory. hud()/settingsConsole() previously
     * called Ψ.store.getJson(...) directly → TypeError inside hud()
     * construction → every glass settings console (HostWarp, PageCraft)
     * opened to nothing. All glass persistence now goes through one
     * glass-owned facade.
     *
     * WO-01 round-1 (F-01): the facade is resolved LAZILY on first use —
     * the previous module-eval-time const captured Ψ.store as null
     * whenever glass was inlined before store (the shipped KERNEL_ORDER
     * through v1.8.2 did exactly that), silently killing hud position
     * persistence in every module build while the smoke harness — loading
     * store first — never saw it. Lazy resolution makes the module
     * load-order-agnostic; tools/kernel-order.mjs keeps the canonical
     * store-before-glass order anyway. */
    let glassStore = null;
    const glassFacade = () => {
        if (glassStore) return glassStore;
        glassStore = (Ψ.store && typeof Ψ.store.ns === 'function') ? Ψ.store.ns('a4:glass') : null;
        return glassStore;
    };

    const STYLE_ID = 'a4-glass-stylesheet-v1';

    /* Scoped component stylesheet. Every rule nests under .a4-scope so the
     * payload can never bleed into the host page. Spec §5.0 payload mapped
     * 1:1: panels §4.2/.glass-panel, buttons §4.4–4.5, switches §4.6,
     * popovers §4.7, scrollbars §4.8, notifications §5.0. */
    const COMPONENT_CSS = `
.a4-scope{--a4-void:${PALETTE.switchTrough};--a4-glass-1:${PALETTE.glassL1Window};--a4-glass-2:${PALETTE.glassL2MenuPopup};--a4-glass-3:${PALETTE.glassL3PanelInput};--a4-header:${PALETTE.solidHeader};--a4-cyan:${PALETTE.accentPrimary};--a4-cyan-2:${PALETTE.accentSecondary};--a4-destructive:${PALETTE.destructive};--a4-light:${PALETTE.absoluteLight};--a4-brd-soft:${PALETTE.accentSoftBorder};--a4-brd-mid:${PALETTE.accentMidBorder};--a4-brd-strong:${PALETTE.accentStrongBorder};--a4-wash:${PALETTE.accentWash};--a4-wash-deep:${PALETTE.accentWashDeep};--a4-glow-aura:${PALETTE.glowAura};--a4-glow-mid:${PALETTE.glowMid};--a4-text-dim:${PALETTE.textDim};--a4-font:${FONTS.system};--a4-font-display:${FONTS.display};--a4-transition:${TRANSITION};}
.a4-scope *,.a4-scope *::before,.a4-scope *::after{box-sizing:border-box;font-family:var(--a4-font);transition:var(--a4-transition);}
/* Main window / HUD frame — spec §4.2 */
.a4-window{background:var(--a4-glass-1);border:1px solid var(--a4-brd-soft);box-shadow:0 0 40px var(--a4-glow-aura);color:var(--a4-cyan);position:fixed;z-index:2147483646;display:flex;flex-direction:column;min-width:220px;}
/* Headerbar — spec §4.3 */
.a4-header{background:var(--a4-header);border-bottom:2px solid var(--a4-cyan);padding:10px;display:flex;align-items:center;gap:10px;cursor:move;user-select:none;color:var(--a4-cyan);}
.a4-title{font-family:var(--a4-font-display);font-size:14pt;font-weight:700;color:var(--a4-cyan-2);letter-spacing:1px;margin:0;}
.a4-subtitle{font-family:var(--a4-font);font-size:9pt;color:var(--a4-text-dim);margin:0;}
/* Glass panel — spec .glass-panel */
.a4-panel{background:var(--a4-glass-3);border:1px solid var(--a4-brd-mid);border-radius:4px;margin:5px;padding:8px;color:var(--a4-cyan);}
/* Buttons — spec §4.4/4.5 (strict rectangular brutalism) */
.a4-btn{background:var(--a4-glass-2);border:1px solid var(--a4-brd-strong);color:var(--a4-cyan);border-radius:0;padding:10px 20px;font-weight:bold;font-size:12px;cursor:pointer;font-family:var(--a4-font);}
.a4-btn:hover{background:var(--a4-wash);border-color:var(--a4-cyan);box-shadow:0 0 20px var(--a4-glow-mid);color:var(--a4-cyan-2);}
.a4-btn:active{background:var(--a4-wash-deep);color:var(--a4-light);}
.a4-btn--destructive{border-color:var(--a4-destructive);color:var(--a4-destructive);}
.a4-btn--destructive:hover{background:rgba(255,0,85,0.3);box-shadow:0 0 25px var(--a4-destructive);color:var(--a4-light);}
.a4-btn--sm{padding:4px 10px;font-size:11px;}
/* Switch — spec §4.6 */
.a4-switch{display:inline-flex;align-items:center;gap:8px;cursor:pointer;}
.a4-switch input{position:absolute;opacity:0;pointer-events:none;}
.a4-switch .a4-trough{width:34px;height:18px;background:var(--a4-void,#050A0F);border:1px solid var(--a4-cyan);position:relative;flex:none;}
.a4-switch .a4-node{position:absolute;top:1px;left:1px;width:14px;height:14px;background:var(--a4-cyan);box-shadow:0 0 12px rgba(0,229,255,0.8);transition:transform 150ms ease-in-out;}
.a4-switch input:checked + .a4-trough{background:var(--a4-wash);}
.a4-switch input:checked + .a4-trough .a4-node{transform:translateX(16px);}
.a4-switch .a4-label{font-size:11px;color:var(--a4-cyan);}
/* Popover / menu — spec §4.7 */
.a4-menu{background:var(--a4-glass-2);border:1px solid var(--a4-brd-mid);box-shadow:0 0 20px var(--a4-glow-aura);color:var(--a4-cyan);padding:4px;min-width:140px;}
.a4-menuitem{color:var(--a4-cyan);padding:5px;cursor:pointer;font-size:12px;}
.a4-menuitem:hover{background:var(--a4-wash);color:var(--a4-light);}
/* Scrollbars — spec §4.8 (minimized, non-intrusive) */
.a4-scroll{overflow:auto;scrollbar-width:thin;scrollbar-color:var(--a4-cyan) rgba(0,0,0,0.4);}
.a4-scroll::-webkit-scrollbar{width:6px;height:6px;}
.a4-scroll::-webkit-scrollbar-track{background:rgba(0,0,0,0.4);}
.a4-scroll::-webkit-scrollbar-thumb{background:var(--a4-cyan);border-radius:0;}
.a4-scroll::-webkit-scrollbar-thumb:hover{background:var(--a4-cyan-2);}
/* Inputs — glass level 3 */
.a4-input{background:var(--a4-glass-3);border:1px solid var(--a4-brd-strong);color:var(--a4-cyan);padding:6px 8px;font-family:var(--a4-font);font-size:12px;border-radius:0;outline:none;}
.a4-input:focus{border-color:var(--a4-cyan);box-shadow:0 0 10px var(--a4-glow-aura);}
.a4-input::placeholder{color:var(--a4-text-dim);}
/* Notification — spec .notification-label */
.a4-toast{position:fixed;right:14px;z-index:2147483647;background:var(--a4-glass-2);border:1px solid var(--a4-brd-mid);border-left:3px solid var(--a4-cyan);color:var(--a4-cyan);padding:10px 14px;font-family:var(--a4-font);font-size:12px;max-width:340px;box-shadow:0 0 20px var(--a4-glow-aura);transition:opacity 150ms ease-in-out,transform 150ms ease-in-out;}
.a4-toast--success{border-left-color:#00E5FF;}
.a4-toast--error{border-left-color:#ff0055;}
.a4-toast--destructive{border-left-color:var(--a4-destructive);}
.a4-toast .a4-toast-text{color:var(--a4-light);font-weight:bold;}
/* Tabs */
.a4-tabs{display:flex;gap:2px;padding:6px 6px 0;background:transparent;}
.a4-tab{background:var(--a4-glass-3);border:1px solid var(--a4-brd-soft);border-bottom:none;color:var(--a4-cyan);padding:5px 12px;font-size:11px;cursor:pointer;font-family:var(--a4-font);}
.a4-tab:hover{background:var(--a4-wash);color:var(--a4-cyan-2);}
.a4-tab.a4-tab--active{background:var(--a4-wash);color:var(--a4-light);border-color:var(--a4-brd-strong);}
.a4-tabbar{border-bottom:1px solid var(--a4-brd-soft);}
.a4-content{padding:8px;overflow:auto;flex:1;}
`;

    /** Idempotent stylesheet injection. Safe at document-start (falls back
     * to documentElement when <head> is absent). Returns the <style> node. */
    function injectStyles() {
        const existing = document.getElementById(STYLE_ID);
        if (existing) return existing;
        const style = $new('style', { id: STYLE_ID });
        style.textContent = COMPONENT_CSS;
        (document.head || document.documentElement).append(style);
        return style;
    }

    /** Branding glyph as a live SVG Element (clonable, stylable).
     * v1.4.2 (TT hardening): built through Ψ.brand.glyphNode()
     * (createElementNS only). The previous DOMParser.parseFromString was a
     * Trusted Types sink — under require-trusted-types-for 'script' it
     * killed EVERY glass HUD at header construction (HostWarp/PageCraft
     * settings consoles on TT hosts surfaced it as
     * "Failed to execute 'parseFromString' on 'DOMParser'"). The kernel is
     * now zero-string-sink: no innerHTML, no parseFromString, anywhere. */
    function glyphEl(size = 20) {
        const wrap = $new('span', { class: 'a4-glyph', style: { display: 'inline-flex', width: size + 'px', height: size + 'px', flex: 'none' } });
        const svg = Ψ.brand.glyphNode();
        svg.setAttribute('width', '100%');
        svg.setAttribute('height', '100%');
        wrap.append(svg);
        return wrap;
    }

    /* ── Toasts ──────────────────────────────────────────────────────────── */

    const MAX_TOASTS = 5;
    const TOAST_BASE_BOTTOM = 14;
    const TOAST_STEP_PX = 48;
    const toastStack = [];

    function repositionToasts() {
        for (let i = 0; i < toastStack.length; i++) {
            toastStack[i].style.bottom = (TOAST_BASE_BOTTOM + i * TOAST_STEP_PX) + 'px';
        }
    }

    /**
     * Fire a 3lectric-Glass toast. Auto-stacks bottom-right with FIFO
     * eviction past MAX_TOASTS (bounded surfaces, GUP B.1).
     * @param {string} text
     * @param {{type?: 'info'|'success'|'error'|'destructive', duration?: number}} [opts]
     */
    function toast(text, { type = 'info', duration = 3500 } = {}) {
        /* R16-1: ensure stylesheet is injected even when a toast fires before any HUD opens. */
        injectStyles();
        const host = document.body || document.documentElement;
        // WO-01 round 3 (3-b F1): the toast carries a4-scope — every CSS
        // var it consumes (--a4-glass-2, --a4-brd-mid, --a4-cyan, --a4-font,
        // --a4-glow-aura, --a4-light, --a4-text-dim) is declared ONLY on
        // .a4-scope (the no-:root law), and a body-level toast is never a
        // descendant of a scoped element: headless-Chromium proof showed
        // computed background rgba(0,0,0,0) / border none / host-inherited
        // color+font — every kernel toast rendered as ghost text. The
        // element-class form matches the module-side idiom (hostwarp's
        // body-level Gemini button already does classList.add('a4-scope')).
        const el = $new('div', { class: `a4-toast a4-toast--${type} a4-scope`, role: 'status' },
            $new('span', { class: 'a4-toast-text' }, String(text)));
        el.style.opacity = '0';
        el.style.transform = 'translateX(12px)';
        host.append(el);
        toastStack.push(el);
        while (toastStack.length > MAX_TOASTS) {
            const gone = toastStack.shift();
            if (gone.isConnected) gone.remove();
        }
        repositionToasts();
        requestAnimationFrame(() => {
            el.style.opacity = '1';
            el.style.transform = 'translateX(0)';
        });
        const die = () => {
            const i = toastStack.indexOf(el);
            if (i >= 0) {
                toastStack.splice(i, 1);
                repositionToasts();
            }
            el.style.opacity = '0';
            setTimeout(() => el.remove(), 200);
        };
        if (duration > 0) setTimeout(die, duration);
        el.addEventListener('click', die, { once: true });
        return die;
    }

    /* ── HUD frame (draggable, tabbed, optionally shadow-isolated) ──────── */

    /* Live HUD registry per script instance — reopening the same console id
     * reuses the existing frame instead of stacking a duplicate window
     * (menu-click spam previously piled identical HUDs on top of each other). */
    const hudInstances = new Map();

    /**
     * Build a draggable glass HUD. Spec §4.2 window + §4.3 headerbar.
     *
     * @param {object} opts
     * @param {string} opts.id              stable id (used for position persistence key)
     * @param {string} [opts.title]         headerbar title (Orbitron display)
     * @param {string} [opts.subtitle]      headerbar subtitle
     * @param {Array<{id:string,label:string,render:(content:Element)=>void}>} [opts.tabs]
     * @param {{x:number,y:number}} [opts.position]   initial px position
     * @param {number} [opts.width]         px width (default 380)
     * @param {number} [opts.height]        content max-height px (default 420)
     * @param {boolean} [opts.shadow]       mount inside closed shadow root (hostile pages)
     * @param {(hudApi:object)=>void} [opts.onReady]
     * @returns {object} hudApi {root, frame, content, addTab, selectTab, show,
     *                           hide, toggle, toggleCollapse, isCollapsed, destroy}
     * WO-01 round-2 (6-b F9): the JSDoc promised collapse and toast members
     * that do not exist — the collapse control is toggleCollapse(), and
     * toasts fire through the module-level Ψ.glass.toast(), not the hudApi.
     */
    function hud(opts) {
        const {
            id, title = '4NDR0666', subtitle = '', tabs = [],
            position = null, width = 380, height = 420,
            shadow = false, onReady = null,
        } = opts;

        /* Reopen = show existing (dedup, v1.3.0). */
        const existing = hudInstances.get(id);
        if (existing) {
            existing.show();
            return existing;
        }

        // WO-01 round 3 (3-b F8): this light-DOM sheet is load-bearing even
        // for shadow-mounted HUDs — body-level surfaces (glass.toast) consume
        // its global rules, and the shadow root's innerStyle copy scopes only
        // the HUD's own vars. Do not "optimize" it away.
        injectStyles();

        /* Mount strategy: closed shadow root (hostile pages) or light DOM. */
        let mountRoot;
        const frame = $new('div', { class: 'a4-window a4-scope', style: { width: width + 'px' } });
        frame.dataset.a4Hud = id;
        if (shadow) {
            mountRoot = $new('div', { id: `a4-hud-host-${id}` });
            const sr = mountRoot.attachShadow({ mode: 'closed' });
            const innerStyle = document.createElement('style');
            innerStyle.textContent = COMPONENT_CSS;
            sr.append(innerStyle, frame);
        } else {
            mountRoot = frame;
        }

        /* Headerbar — spec §4.3 */
        const collapseBtn = $new('button', { class: 'a4-btn a4-btn--sm', title: 'Minimize / expand (double-click header)', 'aria-label': 'Minimize console' }, '–');
        const closeBtn = $new('button', { class: 'a4-btn a4-btn--sm', title: 'Close / hide console (Esc)', 'aria-label': 'Close console' }, '×');
        const controls = $new('div', { style: { display: 'flex', alignItems: 'center', gap: '4px' } }, collapseBtn, closeBtn);
        const header = $new('div', { class: 'a4-header' },
            glyphEl(18),
            $new('div', { style: { flex: '1', display: 'flex', flexDirection: 'column', gap: '2px' } },
                $new('h1', { class: 'a4-title' }, title),
                subtitle ? $new('p', { class: 'a4-subtitle' }, subtitle) : null),
            controls);
        header.addEventListener('dblclick', () => api.toggleCollapse());
        collapseBtn.addEventListener('click', (e) => { e.stopPropagation(); api.toggleCollapse(); });
        closeBtn.addEventListener('click', (e) => { e.stopPropagation(); api.hide(); });

        const tabbar = $new('div', { class: 'a4-tabbar' });
        const tabsRow = $new('div', { class: 'a4-tabs' });
        tabbar.append(tabsRow);
        const content = $new('div', { class: 'a4-content a4-scroll', style: { maxHeight: height + 'px' } });
        const bodyWrap = $new('div', { style: { display: 'flex', flexDirection: 'column' } }, tabbar, content);

        let collapsed = false;
        frame.append(header, bodyWrap);

        /* Tabs */
        const tabDefs = new Map();
        function selectTab(tabId) {
            for (const [tid, def] of tabDefs) {
                def.btn.classList.toggle('a4-tab--active', tid === tabId);
            }
            content.replaceChildren();
            const def = tabDefs.get(tabId);
            if (def) def.render(content);
        }
        function addTab(def) {
            if (tabDefs.has(def.id)) throw new Error(`glass.hud: duplicate tab id "${def.id}"`);
            const btn = $new('button', { class: 'a4-tab' }, def.label);
            btn.addEventListener('click', () => selectTab(def.id));
            tabsRow.append(btn);
            tabDefs.set(def.id, { ...def, btn });
            if (tabDefs.size === 1) selectTab(def.id);
        }

        /* Drag — pointer capture, viewport-clamped, position persisted. */
        let dragState = null;
        header.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 || e.target.closest('button')) return;
            dragState = { dx: e.clientX - frame.getBoundingClientRect().left, dy: e.clientY - frame.getBoundingClientRect().top };
            header.setPointerCapture(e.pointerId);
        });
        header.addEventListener('pointermove', (e) => {
            if (!dragState) return;
            const x = Math.max(0, Math.min(window.innerWidth - 60, e.clientX - dragState.dx));
            const y = Math.max(0, Math.min(window.innerHeight - 24, e.clientY - dragState.dy));
            frame.style.left = x + 'px';
            frame.style.top = y + 'px';
            frame.style.right = 'auto';
        });
        const endDrag = (e) => {
            dragState = null;
            if (e && e.target && typeof e.target.closest === 'function' && e.target.closest('button')) return;
            persistPos();
        };
        header.addEventListener('pointerup', endDrag);
        header.addEventListener('pointercancel', () => { dragState = null; });

        /* Position: persisted store or bottom-right default. innerWidth can
         * be undefined in exotic contexts (stubbed windows, some iframes) —
         * the || fallbacks keep the default position a real number instead
         * of NaN (NaNpx leaves the HUD invisible/unrecoverable).
         * R16-2: clamp restored/explicit coords to the live viewport so a
         * persisted position from a wider monitor can never strand the HUD
         * off-screen. */
        const saved = glassFacade() ? glassFacade().getJson(`hud:pos:${id}`, null) : null;
        const vw = Number(window.innerWidth) || 1024;
        const vh = Number(window.innerHeight) || 768;
        const rawPos = position || saved || { x: Math.max(8, vw - width - 16), y: 64 };
        const clampedX = Number.isFinite(Number(rawPos && rawPos.x))
            ? Math.max(0, Math.min(Math.max(0, vw - 60), Number(rawPos.x)))
            : Math.max(8, vw - width - 16);
        const clampedY = Number.isFinite(Number(rawPos && rawPos.y))
            ? Math.max(0, Math.min(Math.max(0, vh - 24), Number(rawPos.y)))
            : 64;
        frame.style.left = clampedX + 'px';
        frame.style.top = clampedY + 'px';

        const persistPos = Ψ.core.debounce(() => {
            /* WO-01 round-1 (F-11): a detached frame's getBoundingClientRect
             * is all zeros — persisting that after hide/destroy would poison
             * the saved position and park the HUD at (0,0) forever. */
            if (!frame.isConnected) return;
            const gs = glassFacade();
            if (gs) {
                const r = frame.getBoundingClientRect();
                gs.setJson(`hud:pos:${id}`, { x: r.left, y: r.top });
            }
        }, 400);

        const api = {
            root: mountRoot,
            frame,
            content,
            addTab,
            selectTab,
            show() { (document.body || document.documentElement).append(mountRoot); return api; },
            hide() { if (mountRoot.isConnected) mountRoot.remove(); return api; },
            toggle() { mountRoot.isConnected ? api.hide() : api.show(); return api; },
            toggleCollapse() {
                collapsed = !collapsed;
                bodyWrap.style.display = collapsed ? 'none' : 'flex';
                collapseBtn.textContent = collapsed ? '+' : '–';
                return api;
            },
            isCollapsed: () => collapsed,
            isOpen: () => mountRoot.isConnected,
            destroy() {
                api.hide();
                persistPos.cancel();
                if (typeof document.removeEventListener === 'function') {
                    document.removeEventListener('keydown', onEscClose);
                }
                hudInstances.delete(id);
                frame.replaceChildren();
            },
        };
        /* R16-3: fulfill the close button's documented "(Esc)" contract without
         * colliding with inner capture handlers (which call e.preventDefault()). */
        const onEscClose = (e) => {
            if (!e || e.key !== 'Escape' || e.defaultPrevented || !api.isOpen()) return;
            api.hide();
        };
        if (typeof document.addEventListener === 'function') {
            document.addEventListener('keydown', onEscClose);
        }

        hudInstances.set(id, api);
        for (const t of tabs) addTab(t);
        if (onReady) onReady(api);
        return api;
    }

    /* ── Settings console (schema-driven, switch toggles) ───────────────── */

    /**
     * Render a settings console into `rootEl`.
     * Schema: [{ key, type: 'bool'|'text'|'number'|'select', label, default,
     *            options?: [{value,label}], min?, max?, hint? }]
     * Values persist through Ψ.store under `ns`. Calls onChange(changedKey).
     */
    function settingsConsole(rootEl, ns, schema, onChange) {
        /* v1.3.0: same facade repair as hud() — keys are written through the
         * module's OWN namespace (Ψ.store.ns(ns)) so `mod:<key>` values read
         * by the module body (`store.get('mod:xyz')`) and values written by
         * this console land on the identical storage key. The previous
         * direct Ψ.store.get/set calls not only crashed — they built keys
         * in a different scheme than any reader. */
        const store = (Ψ.store && typeof Ψ.store.ns === 'function') ? Ψ.store.ns(ns) : null;
        const get = (k, d) => (store ? store.get(k, d) : d);
        const set = (k, v) => { if (store) store.set(k, v); };

        const rows = schema.map((field) => {
            const row = $new('div', { class: 'a4-panel', style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' } });

            const labelBlock = $new('div', { style: { flex: '1' } },
                $new('div', { style: { fontSize: '12px', color: 'var(--a4-cyan)' } }, field.label),
                field.hint ? $new('div', { style: { fontSize: '10px', color: 'var(--a4-text-dim)' } }, field.hint) : null);

            let control;
            if (field.type === 'bool') {
                const input = $new('input', { type: 'checkbox' });
                input.checked = Boolean(get(field.key, field.default));
                control = $new('label', { class: 'a4-switch' }, input,
                    $new('span', { class: 'a4-trough' }, $new('span', { class: 'a4-node' })));
                input.addEventListener('change', () => {
                    set(field.key, input.checked);
                    if (onChange) onChange(field.key, input.checked);
                });
            } else if (field.type === 'select') {
                control = $new('select', { class: 'a4-input' });
                for (const opt of field.options || []) {
                    control.append($new('option', { value: opt.value }, opt.label));
                }
                control.value = String(get(field.key, field.default));
                control.addEventListener('change', () => {
                    set(field.key, control.value);
                    if (onChange) onChange(field.key, control.value);
                });
            } else {
                control = $new('input', { class: 'a4-input', type: field.type === 'number' ? 'number' : 'text', style: { width: '120px' } });
                if (field.min != null) control.min = field.min;
                if (field.max != null) control.max = field.max;
                control.value = String(get(field.key, field.default));
                control.addEventListener('change', () => {
                    let v = control.value;
                    if (field.type === 'number') {
                        v = Number(v);
                        if (!Number.isFinite(v)) v = field.default;
                        if (field.min != null) v = Math.max(field.min, v);
                        if (field.max != null) v = Math.min(field.max, v);
                        control.value = String(v);
                    }
                    set(field.key, v);
                    if (onChange) onChange(field.key, v);
                });
            }
            row.append(labelBlock, control);
            return row;
        });
        rootEl.replaceChildren(...rows);
        return { refresh: () => settingsConsole(rootEl, ns, schema, onChange) };
    }


    /* WO-01 round-2 (6-a F10): glyphEl pruned from the export surface —
     * the kernel-export census proved zero external consumers (internal use
     * at the settings-console glyph only; brand.glyphNode is the live
     * clonable-glyph API). The function stays; the export does not. */
    const getHud = (id) => hudInstances.get(id) || null;
    return Object.freeze({ injectStyles, toast, hud, getHud, settingsConsole });
    /* WO-01 round-1 (2-b F-07): consolePane (~45 LOC) and the COMPONENT_CSS export were removed — zero consumers (the stylesheet constant stays internal to injectStyles/shadow mounting). */
})();
    /* ══ kernel/hotkeys.js ══ */
/* ═══════════════════════════════════════════════════════════════════════════
 * kernel/hotkeys.js — v2.3 collision-aware suite keybind broker & realm bus
 * ----------------------------------------------------------------------------
 * Audit finding (real-world interference): Maximize_Any_Media's console and
 * ModelSearchBETA's overlay BOTH bind Alt+S — co-installed, both fire. This
 * registry fixes the class of bug and provides a suite-wide keybind broker:
 *
 *   - one keydown listener per script (module-scoped, capture phase);
 *   - built-in editable-context guard (typing never triggers);
 *   - global override persistence (`a4::hotkeys::overrides`) with live
 *     rebind/reset without page reload;
 *   - cross-script realm bus (`__4NDR0_HOTKEY_BUS__` on unsafeWindow/window)
 *     publishing a frozen read/announce/subscribe surface so co-installed
 *     suite scripts pull user overrides from PageCraft at document-start and
 *     hot-reload rebinds without violating GM sandbox isolation;
 *   - build-time suite keymap catalog integration (`setCatalog` /
 *     `listSuiteBindings`) so PageCraft's KEYS tab manages all suite scripts.
 *
 * v2.1 (Round 13) — SINGLE-EMBEDDER AUTHORITY CONTRACT: the realm bus is
 * first-installer-wins and the override table persists in the EMBEDDING
 * script's per-script GM namespace, so the broker must ship in exactly ONE
 * installable: the catalog holder that owns the KEYS tab (the sole writer).
 * `tools/build.mjs` enforces this fail-closed (modular-only, authority must
 * call `Ψ.hotkeys.setCatalog`, never inlined into single-file scripts) — a
 * second embedder would silently strand KEYS-tab rebinds on any page where
 * it wins the bus. Same round: dead-export census — `getCatalog` removed
 * (zero consumers across src/, kernel/, tests/, tools/).
 *
 * v2.1 (Round 13, H-2) — EDITABLE-CONTEXT GUARANTEE ON THE BUS PATH:
 * `matchesEvent` now applies the same "typing never triggers" guard the
 * register()/dispatch path always had (`isEditable(e.target)`), with an
 * optional 5th `{ allowInEditable: true }` opt-in for bindings that
 * deliberately fire inside INPUT/TEXTAREA/SELECT/contentEditable. Without
 * this, the Alt+code fallback (070c466) made typing composed glyphs via
 * Option/Alt (e.g. 'µ' on macOS) synthesize matching combos inside text
 * fields — hotkeys fired while typing. Shadow-DOM note: the guard inspects
 * `e.target` exactly like the dispatch path (a focused input inside an open
 * shadow root retargets to its host; known limitation of both paths).
 * ═══════════════════════════════════════════════════════════════════════ */

Ψ.hotkeys = (() => {
    'use strict';

    const LEDGER_KEY = 'a4::hotkeys::ledger';
    const OVERRIDES_KEY = 'a4::hotkeys::overrides';
    const BUS_PROP = '__4NDR0_HOTKEY_BUS__';
    const BUS_EVENT = 'a4:hotkeys:changed';
    const LEDGER_MAX_AGE_MS = 45 * 24 * 3600 * 1000; // prune stale entries (uninstalled scripts)

    const bindings = new Map();       // activeCombo -> [entry]
    const registry = new Map();       // "script::id" -> entry { id, script, defaultCombo, combo, handler, opts, description }
    const catalog = new Map();        // "script::id" -> { script, id, defaultCombo, scope, note }
    const announced = new Map();      // "script::id" -> { script, id, defaultCombo, scope, note, ts }
    const subscribers = new Set();    // local/bus listeners notified on rebind/reset/import
    let listenerInstalled = false;
    let menuCommandRegistered = false;

    const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
    const MODIFIER_KEYS = new Set(['CONTROL', 'CTRL', 'ALT', 'SHIFT', 'META', 'OS']);

    const isEditable = (target) => {
        if (!target) return false;
        if (EDITABLE_TAGS.has(target.tagName)) return true;
        return !!(target.isContentEditable);
    };

    /** Resolve the real event origin through open Shadow DOM roots (composedPath()[0] fallback to e.target). */
    const eventOrigin = (e) => {
        if (!e) return null;
        if (typeof e.composedPath === 'function') {
            try {
                const p = e.composedPath();
                if (Array.isArray(p) && p.length > 0 && p[0]) return p[0];
            } catch (_) { /* synthetic or restricted event */ }
        }
        return e.target || null;
    };

    const entryKey = (script, id) => `${String(script || 'unknown')}::${String(id || 'anonymous')}`;

    const KEY_ALIASES = {
        SPACEBAR: 'SPACE',
        RETURN: 'ENTER',
        ESC: 'ESCAPE',
        DEL: 'DELETE',
        INS: 'INSERT',
        PGUP: 'PAGEUP',
        PGDN: 'PAGEDOWN',
        UP: 'ARROWUP', DOWN: 'ARROWDOWN', LEFT: 'ARROWLEFT', RIGHT: 'ARROWRIGHT',
        PLUS: '+', MINUS: '-', NUMPADENTER: 'ENTER',
    };

    const canonicalKey = (raw) => {
        const up = String(raw).toUpperCase();
        if (up === ' ') return 'SPACE';
        if (up.length === 1) return up;
        return KEY_ALIASES[up] || up;
    };

    /** Normalize a combo string: "alt+shift+s" ≡ "Shift+Alt+S" ≡ "s+alt+shift". */
    function normalizeCombo(combo) {
        const parts = String(combo).split('+').map((p) => p.trim()).filter(Boolean);
        if (parts.length === 0) throw new Error('hotkeys: empty combo');
        const mods = new Set();
        let key = '';
        for (const p of parts) {
            const up = p.toUpperCase();
            if (up === 'CTRL' || up === 'CONTROL') mods.add('Ctrl');
            else if (up === 'ALT') mods.add('Alt');
            else if (up === 'SHIFT') mods.add('Shift');
            else if (up === 'META' || up === 'CMD' || up === 'SUPER') mods.add('Meta');
            else if (key) throw new Error(`hotkeys: combo "${combo}" has multiple non-modifier keys`);
            else key = canonicalKey(p);
        }
        if (!key) throw new Error(`hotkeys: combo "${combo}" has no trigger key`);
        return [...mods].sort().join('+') + (mods.size ? '+' : '') + key;
    }

    /** Derive canonical key from physical KeyboardEvent.code when Alt/AltGr produces composed or Dead glyphs. */
    const keyFromCode = (code) => {
        const s = String(code || '');
        if (/^Key[A-Z]$/.test(s)) return s.slice(3);
        if (/^Digit[0-9]$/.test(s)) return s.slice(5);
        return '';
    };

    /** Convert a KeyboardEvent into a canonical combo string (returns '' for bare modifier presses). */
    const comboFromEvent = (e) => {
        let rawKey = canonicalKey(e.key || '');
        if (e.altKey && (!rawKey || rawKey === 'DEAD' || /[^\x20-\x7E]/.test(rawKey))) {
            const fromCode = keyFromCode(e.code);
            if (fromCode) rawKey = fromCode;
        }
        if (!rawKey || MODIFIER_KEYS.has(rawKey)) return '';
        const mods = [];
        if (e.ctrlKey) mods.push('Ctrl');
        if (e.altKey) mods.push('Alt');
        if (e.shiftKey) mods.push('Shift');
        if (e.metaKey) mods.push('Meta');
        return mods.sort().join('+') + (mods.length ? '+' : '') + rawKey;
    };

    /* ── Storage helpers (GM storage with localStorage fallback) ─────────── */

    function readJsonStore(key, fallback) {
        let raw = null;
        if (typeof GM_getValue === 'function') {
            try { raw = GM_getValue(key, null); } catch (_) { raw = null; }
        }
        if (raw === null && typeof localStorage !== 'undefined') {
            try { raw = localStorage.getItem('a4:' + key); } catch (_) { raw = null; }
        }
        if (!raw) return fallback;
        try {
            return typeof raw === 'string' ? JSON.parse(raw) : raw;
        } catch (_) {
            return fallback;
        }
    }

    function writeJsonStore(key, value) {
        const serialized = JSON.stringify(value);
        if (typeof GM_setValue === 'function') {
            try { GM_setValue(key, serialized); return; }
            catch (e) { console.debug('[a4/hotkeys] GM write failed:', e && e.message ? e.message : e); }
        }
        if (typeof localStorage !== 'undefined') {
            try { localStorage.setItem('a4:' + key, serialized); }
            catch (e) { console.debug('[a4/hotkeys] localStorage write failed:', e && e.message ? e.message : e); }
        }
    }

    function readLedger() {
        const parsed = readJsonStore(LEDGER_KEY, null);
        if (!parsed || typeof parsed !== 'object') return {};
        const now = Date.now();
        const out = {};
        for (const combo of Object.keys(parsed)) {
            out[combo] = (parsed[combo] || []).filter((entry) =>
                now - (entry.ts || 0) < LEDGER_MAX_AGE_MS);
            if (out[combo].length === 0) delete out[combo];
        }
        return out;
    }

    function writeLedger(ledger) {
        writeJsonStore(LEDGER_KEY, ledger);
    }

    function ledgerAdd(combo, script, id) {
        if (!combo) return {};
        const ledger = readLedger();
        const list = ledger[combo] || [];
        const existing = list.find((e) => e.script === script && e.id === id);
        if (existing) existing.ts = Date.now();
        else list.push({ script, id, ts: Date.now() });
        ledger[combo] = list;
        writeLedger(ledger);
        return ledger;
    }

    function ledgerRemove(combo, script, id) {
        if (!combo) return;
        const ledger = readLedger();
        if (!ledger[combo]) return;
        ledger[combo] = ledger[combo].filter((e) => !(e.script === script && e.id === id));
        if (ledger[combo].length === 0) delete ledger[combo];
        writeLedger(ledger);
    }

    function conflictReport(script, combo) {
        if (!combo) return [];
        const ledger = readLedger();
        return (ledger[combo] || []).filter((e) => e.script !== script);
    }

    /* ── Global override table (PF-005: cached in-memory to avoid hot-path GM/JSON reads) ── */

    let overridesCache = null;
    let overridesSnapshot = null;
    let cacheSyncInstalled = false;

    function installOverrideCacheSync() {
        if (cacheSyncInstalled) return;
        cacheSyncInstalled = true;
        if (typeof GM_addValueChangeListener === 'function') {
            try {
                GM_addValueChangeListener(OVERRIDES_KEY, () => {
                    overridesCache = null;
                    overridesSnapshot = null;
                });
            } catch (_) { /* optional GM API */ }
        }
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
            try {
                window.addEventListener('storage', (ev) => {
                    if (!ev || ev.key === null || ev.key === ('a4:' + OVERRIDES_KEY)) {
                        overridesCache = null;
                        overridesSnapshot = null;
                    }
                });
            } catch (_) { /* non-DOM host */ }
        }
    }

    function _readOverridesCached() {
        if (overridesCache === null) {
            installOverrideCacheSync();
            const parsed = readJsonStore(OVERRIDES_KEY, {});
            overridesCache = (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? { ...parsed } : {};
            overridesSnapshot = Object.freeze({ ...overridesCache });
        }
        return overridesCache;
    }

    function getOverrides() {
        return { ..._readOverridesCached() };
    }

    function getOverridesSnapshot() {
        _readOverridesCached();
        return overridesSnapshot;
    }

    function saveOverrides(overrides) {
        const clean = (overrides && typeof overrides === 'object' && !Array.isArray(overrides)) ? { ...overrides } : {};
        overridesCache = clean;
        overridesSnapshot = Object.freeze({ ...clean });
        writeJsonStore(OVERRIDES_KEY, clean);
    }

    function getEffectiveCombo(script, id, defaultCombo) {
        const key = entryKey(script, id);
        const overrides = _readOverridesCached();
        if (Object.prototype.hasOwnProperty.call(overrides, key)) {
            return String(overrides[key]); // '' means explicitly disabled/unbound
        }
        return defaultCombo ? normalizeCombo(defaultCombo) : '';
    }

    function matchesEvent(e, script, id, defaultCombo, opts = {}) {
        if (!e || e.repeat || e.isComposing) return false;
        /* v2.1/v2.2 (R13 H-2 + R14-4): typing never triggers — both bus and dispatch
         * paths inspect eventOrigin(e) (open Shadow DOM composedPath()[0] -> e.target)
         * unless the caller explicitly opts in with { allowInEditable: true }. */
        if (!opts.allowInEditable && isEditable(eventOrigin(e))) return false;
        const eff = getEffectiveCombo(script, id, defaultCombo);
        if (!eff) return false;
        return comboFromEvent(e) === eff;
    }

    /* ── In-memory bindings map manipulation ─────────────────────────────── */

    function attachBinding(combo, entry) {
        if (!combo) return;
        if (!bindings.has(combo)) bindings.set(combo, []);
        const list = bindings.get(combo);
        if (!list.includes(entry)) list.push(entry);
    }

    function detachBinding(combo, entry) {
        if (!combo) return;
        const list = bindings.get(combo);
        if (!list) return;
        const i = list.indexOf(entry);
        if (i >= 0) list.splice(i, 1);
        if (list.length === 0) bindings.delete(combo);
    }

    /* ── Cross-script realm bus (__4NDR0_HOTKEY_BUS__) ───────────────────── */

    function notifySubscribers(payload) {
        const frozen = Object.freeze({ ...payload, overrides: getOverridesSnapshot() });
        for (const fn of subscribers) {
            try { fn(frozen); }
            catch (err) { console.debug('[a4/hotkeys] subscriber failed:', err && err.message ? err.message : err); }
        }
        if (typeof window !== 'undefined' && typeof CustomEvent === 'function' && typeof window.dispatchEvent === 'function') {
            try {
                window.dispatchEvent(new CustomEvent(BUS_EVENT, { detail: frozen }));
            } catch (_) { /* non-DOM test host */ }
        }
    }

    function subscribe(fn) {
        if (typeof fn !== 'function') return () => {};
        subscribers.add(fn);
        return () => { subscribers.delete(fn); };
    }

    function announce(meta) {
        if (!meta || !meta.script || !meta.id) return;
        const key = entryKey(meta.script, meta.id);
        let defaultCombo = '';
        if (meta.defaultCombo) {
            try { defaultCombo = normalizeCombo(meta.defaultCombo); } catch (_) { defaultCombo = String(meta.defaultCombo); }
        }
        announced.set(key, {
            script: String(meta.script),
            id: String(meta.id),
            defaultCombo,
            scope: String(meta.scope || 'fixed'),
            note: String(meta.note || ''),
            ts: Date.now(),
        });
    }

    function installRealmBus() {
        const host = (typeof unsafeWindow !== 'undefined' && unsafeWindow)
            ? unsafeWindow
            : (typeof window !== 'undefined' ? window : null);
        if (!host) return;
        const bus = Object.freeze({
            version: 2,
            eventName: BUS_EVENT,
            getOverrides: getOverridesSnapshot,
            getEffectiveCombo,
            matchesEvent,
            normalizeCombo,
            announce,
            subscribe,
        });
        try {
            if (!host[BUS_PROP] || (host[BUS_PROP].version || 0) < bus.version) {
                Object.defineProperty(host, BUS_PROP, {
                    value: bus,
                    configurable: true,
                    enumerable: false,
                    writable: false,
                });
            }
        } catch (_) {
            try { host[BUS_PROP] = bus; } catch (__) { /* frozen realm */ }
        }
    }

    /* ── Suite catalog + conflict lookup ─────────────────────────────────── */

    function setCatalog(entries) {
        catalog.clear();
        if (!Array.isArray(entries)) return;
        for (const item of entries) {
            if (!item || !item.script) continue;
            const id = String(item.id || item.combo || 'default');
            const key = entryKey(item.script, id);
            let defaultCombo = '';
            if (item.combo) {
                try { defaultCombo = normalizeCombo(item.combo); } catch (_) { defaultCombo = String(item.combo); }
            }
            catalog.set(key, {
                script: String(item.script),
                id,
                defaultCombo,
                scope: String(item.scope || item.cls || 'fixed'),
                note: String(item.note || ''),
            });
        }
    }

    /* Round 13 dead-export census: getCatalog removed — zero consumers across
     * src/, kernel/, tests/, and tools/ (listSuiteBindings is the live merged
     * view the KEYS tab reads; setCatalog is the write side). */

    function listSuiteBindings() {
        const overrides = getOverrides();
        const merged = new Map();

        for (const [key, item] of catalog) {
            merged.set(key, {
                script: item.script,
                id: item.id,
                defaultCombo: item.defaultCombo,
                combo: Object.prototype.hasOwnProperty.call(overrides, key) ? overrides[key] : item.defaultCombo,
                activeOnPage: false,
                overridden: Object.prototype.hasOwnProperty.call(overrides, key),
                disabled: Object.prototype.hasOwnProperty.call(overrides, key) && overrides[key] === '',
                scope: item.scope,
                note: item.note,
            });
        }

        for (const [key, item] of announced) {
            const prev = merged.get(key);
            merged.set(key, {
                script: item.script,
                id: item.id,
                defaultCombo: item.defaultCombo || (prev ? prev.defaultCombo : ''),
                combo: Object.prototype.hasOwnProperty.call(overrides, key) ? overrides[key] : (item.defaultCombo || (prev ? prev.defaultCombo : '')),
                activeOnPage: true,
                overridden: Object.prototype.hasOwnProperty.call(overrides, key),
                disabled: Object.prototype.hasOwnProperty.call(overrides, key) && overrides[key] === '',
                scope: item.scope || (prev ? prev.scope : 'fixed'),
                note: item.note || (prev ? prev.note : ''),
            });
        }

        for (const [key, entry] of registry) {
            const prev = merged.get(key);
            merged.set(key, {
                script: entry.script,
                id: entry.id,
                defaultCombo: entry.defaultCombo,
                combo: entry.combo,
                activeOnPage: true,
                overridden: Object.prototype.hasOwnProperty.call(overrides, key),
                disabled: entry.combo === '',
                scope: prev ? prev.scope : 'fixed',
                note: entry.description || (prev ? prev.note : ''),
            });
        }

        return [...merged.values()].sort((a, b) =>
            a.script.localeCompare(b.script) || a.id.localeCompare(b.id));
    }

    function findConflicts(combo, excludeScript = '', excludeId = '') {
        if (!combo) return [];
        const norm = normalizeCombo(combo);
        if (norm === 'ESCAPE' || norm === 'TAB') return [];
        const exclKey = entryKey(excludeScript, excludeId);
        return listSuiteBindings().filter((b) =>
            b.combo === norm && entryKey(b.script, b.id) !== exclKey);
    }

    /* ── Live rebind / reset / export / import ───────────────────────────── */

    function applyLiveCombo(script, id, nextCombo) {
        const key = entryKey(script, id);
        const entry = registry.get(key);
        if (!entry) return;
        const oldCombo = entry.combo;
        if (oldCombo === nextCombo) return;
        detachBinding(oldCombo, entry);
        ledgerRemove(oldCombo, entry.script, entry.id);
        entry.combo = nextCombo;
        if (nextCombo) {
            attachBinding(nextCombo, entry);
            ledgerAdd(nextCombo, entry.script, entry.id);
        }
    }

    function rebind(script, id, newCombo) {
        const key = entryKey(script, id);
        const norm = newCombo === '' || newCombo === null ? '' : normalizeCombo(newCombo);
        const overrides = getOverrides();
        overrides[key] = norm;
        saveOverrides(overrides);
        applyLiveCombo(script, id, norm);
        notifySubscribers({ type: 'rebind', script, id, combo: norm });
        return norm;
    }

    function reset(script, id) {
        const key = entryKey(script, id);
        const overrides = getOverrides();
        delete overrides[key];
        saveOverrides(overrides);
        const entry = registry.get(key);
        const cat = catalog.get(key);
        const ann = announced.get(key);
        const restored = entry ? entry.defaultCombo : (cat ? cat.defaultCombo : (ann ? ann.defaultCombo : ''));
        if (entry) applyLiveCombo(script, id, entry.defaultCombo);
        notifySubscribers({ type: 'reset', script, id, combo: restored });
        return restored;
    }

    function resetAll() {
        saveOverrides({});
        for (const entry of registry.values()) {
            applyLiveCombo(entry.script, entry.id, entry.defaultCombo);
        }
        notifySubscribers({ type: 'resetAll' });
    }

    function exportOverrides() {
        return JSON.stringify({ version: 2, overrides: getOverrides() }, null, 2);
    }

    function importOverrides(raw) {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        const src = parsed && typeof parsed === 'object' && parsed.overrides && typeof parsed.overrides === 'object'
            ? parsed.overrides
            : parsed;
        if (!src || typeof src !== 'object' || Array.isArray(src)) {
            throw new Error('hotkeys: invalid overrides payload');
        }
        const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
        const rawEntries = Object.entries(src);
        const cleaned = {};
        const skipped = [];
        for (const [k, v] of rawEntries) {
            if (typeof k !== 'string' || !k.includes('::')) { skipped.push(String(k)); continue; }
            const [sPart, idPart] = k.split('::');
            if (!sPart || !idPart || FORBIDDEN_KEYS.has(k) || FORBIDDEN_KEYS.has(sPart) || FORBIDDEN_KEYS.has(idPart)) { skipped.push(k); continue; }
            if (v !== '' && v !== null && typeof v !== 'string') { skipped.push(k); continue; }
            cleaned[k] = (v === '' || v === null) ? '' : normalizeCombo(v);
        }
        if (skipped.length) {
            console.warn('[a4/hotkeys] importOverrides skipped invalid entry/entries:', skipped.join(', '));
        }
        if (rawEntries.length > 0 && Object.keys(cleaned).length === 0) {
            throw new Error('hotkeys: no valid script::id overrides found in payload');
        }
        saveOverrides(cleaned);
        for (const [k, entry] of registry) {
            const nextCombo = Object.prototype.hasOwnProperty.call(cleaned, k) ? cleaned[k] : entry.defaultCombo;
            applyLiveCombo(entry.script, entry.id, nextCombo);
        }
        notifySubscribers({ type: 'import' });
        return cleaned;
    }

    /* ── Public registration & dispatch ──────────────────────────────────── */

    function register(combo, handler, opts = {}) {
        const { id = 'anonymous', script = 'unknown', description = '',
                allowInEditable = false, preventDefault = true } = opts;
        const defaultCombo = normalizeCombo(combo);
        const effectiveCombo = getEffectiveCombo(script, id, defaultCombo);

        installListener();

        const key = entryKey(script, id);
        /* v2.2 (R14-2): idempotent re-registration — detach any prior entry for (script, id)
         * so stale handlers never remain orphaned at bindings.get(combo)[0]. */
        const prev = registry.get(key);
        if (prev) {
            detachBinding(prev.combo, prev);
            ledgerRemove(prev.combo, prev.script, prev.id);
        }
        const entry = {
            id,
            script,
            description,
            defaultCombo,
            combo: effectiveCombo,
            handler,
            opts: { allowInEditable, preventDefault },
        };
        registry.set(key, entry);
        if (effectiveCombo) {
            attachBinding(effectiveCombo, entry);
            ledgerAdd(effectiveCombo, script, id);
            const conflicts = conflictReport(script, effectiveCombo);
            if (conflicts.length > 0) {
                console.warn(
                    `[a4/hotkeys] CONFLICT: "${effectiveCombo}" is also bound by ` +
                    conflicts.map((c) => `${c.script}#${c.id}`).join(', ') +
                    ' — BOTH bound handlers will fire while the combo collides; rebind one of them.');
                registerConflictMenu();
            }
        }

        return () => {
            detachBinding(entry.combo, entry);
            ledgerRemove(entry.combo, script, id);
            if (registry.get(key) === entry) registry.delete(key);
        };
    }

    function installListener() {
        if (listenerInstalled) return;
        listenerInstalled = true;
        document.addEventListener('keydown', (e) => {
            if (e.repeat || e.isComposing) return;
            const norm = comboFromEvent(e);
            if (!norm) return;
            const list = bindings.get(norm);
            if (!list || list.length === 0) return;
            const editable = isEditable(eventOrigin(e));
            for (const entry of [...list]) {
                if (!entry.opts.allowInEditable && editable) continue;
                try {
                    if (entry.opts.preventDefault) { e.preventDefault(); e.stopPropagation(); }
                    entry.handler(e);
                } catch (err) {
                    console.debug('[a4/hotkeys] handler failed:', (err && err.message) || err);
                }
            }
        }, true);
    }

    function registerConflictMenu() {
        if (menuCommandRegistered || typeof GM_registerMenuCommand !== 'function') return;
        menuCommandRegistered = true;
        GM_registerMenuCommand('Ψ Hotkey conflicts (suite-wide)', () => {
            const ledger = readLedger();
            const lines = [];
            for (const combo of Object.keys(ledger).sort()) {
                const owners = ledger[combo].map((e) => `${e.script}#${e.id}`);
                if (owners.length > 1) lines.push(`${combo} → ${owners.join(' vs ')}`);
            }
            const report = lines.length ? lines.join('\n') : 'No suite-wide hotkey conflicts detected.';
            console.log('[a4/hotkeys]\n' + report);
            if (Ψ.glass) Ψ.glass.toast(lines.length ? `${lines.length} hotkey conflict(s) — see console` : 'No hotkey conflicts', { type: lines.length ? 'error' : 'success' });
        });
    }

    /** Introspection: current in-script bindings (backward-compatible shape). */
    function listBindings() {
        const out = [];
        for (const [combo, list] of bindings) {
            for (const e of list) out.push({ combo, id: e.id, script: e.script, defaultCombo: e.defaultCombo });
        }
        return out;
    }

    installRealmBus();

    return Object.freeze({
        register,
        listBindings,
        normalizeCombo,
        comboFromEvent,
        rebind,
        reset,
        resetAll,
        getOverrides,
        getEffectiveCombo,
        matchesEvent,
        setCatalog,
        listSuiteBindings,
        findConflicts,
        exportOverrides,
        importOverrides,
        announce,
        subscribe,
    });
})();
    /* ══ kernel/hosts.js ══ */
/* ═══════════════════════════════════════════════════════════════════════════
 * kernel/hosts.js — longest-suffix domain resolver (the HostWarp engine)
 * ----------------------------------------------------------------------------
 * Generalizes the domain-handler pattern proven in HDImgsOnly: handlers
 * registered per registrable domain, dispatched by longest-suffix match so
 * `forum.candidshiny.com` resolves to the `candidshiny.com` handler and
 * never to an unrelated suffix. Every handler executes inside an isolated
 * try/catch (GUP D6): a broken host module can never take down the page or
 * its sibling modules.
 * ═══════════════════════════════════════════════════════════════════════ */

Ψ.hosts = (() => {
    'use strict';

    const handlers = new Map();   // "candidshiny.com" -> [{ id, handler, script }, …] (arrays: several modules may share a registrable domain)
    const executed = new Set();   // idempotency: one execution per page load

    /**
     * Register a host handler.
     * @param {string|string[]} domains registrable domains, e.g. "t.me" or ["simpcity.cr", "simpcity.su"]
     * @param {function(ctx:{hostname:string, domain:string}): void} handler
     * WO-01 round-2 (6-b F10): the JSDoc promised ctx.enabled — run() passes
     * {hostname, domain} (the registrable domain that matched).
     * @param {{id?: string, script?: string}} [opts]
     * @returns {function()} unregister
     */
    function on(domains, handler, opts = {}) {
        const hasExplicitId = Boolean(opts.id);
        const id = opts.id || Ψ.core.uid('host');
        const list = Array.isArray(domains) ? domains : [domains];
        if (hasExplicitId) executed.delete(id);
        const entries = [];
        for (const d of list) {
            const key = String(d || '').trim().toLowerCase().replace(/^www\./, '').replace(/^\.+|\.+$/g, '');
            if (!key) {
                console.warn('[a4/hosts] ignoring empty domain key for handler:', id);
                continue;
            }
            const entry = { id, handler, script: opts.script || 'unknown' };
            if (!handlers.has(key)) handlers.set(key, []);
            const arr = handlers.get(key);
            if (hasExplicitId) {
                for (let i = arr.length - 1; i >= 0; i--) {
                    if (arr[i].id === id) arr.splice(i, 1);
                }
            }
            arr.push(entry);
            entries.push([key, entry]);
        }
        return () => {
            for (const [key, entry] of entries) {
                const arr = handlers.get(key);
                if (!arr) continue;
                const i = arr.indexOf(entry);
                if (i >= 0) arr.splice(i, 1);
                if (arr.length === 0) handlers.delete(key);
            }
        };
    }

    /** Longest-suffix match against location.hostname. WO-01 round-1
     * (F-08): `take >= 1` — single-label hostnames (localhost, intranet
     * names) were structurally unreachable under the old `take >= 2` floor.
     * TLD-length probes are harmless: a handler registered on "com" would
     * be an explicit registration, not an accident this resolver creates. */
    function resolve(hostname = location.hostname) {
        const host = String(hostname).toLowerCase().replace(/^www\./, '');
        const labels = host.split('.');
        for (let take = labels.length; take >= 1; take--) {
            const candidate = labels.slice(labels.length - take).join('.');
            if (handlers.has(candidate)) return { domain: candidate, entries: handlers.get(candidate) };
        }
        return null;
    }

    /**
     * Dispatch every handler whose domain matches the current hostname.
     * Idempotent per handler id (safe to call from document-start AND
     * document-idle bootstrap paths). Returns the number of handlers that
     * completed.
     *
     * WO-01 round-18 (R18-F01) — the retry-signal contract: the once-only
     * `executed` latch used to engage BEFORE the handler ran, so the
     * document-start dispatch consumed DOM-dependent handlers on pages
     * whose content only exists after the parse (every image-host
     * interstitial: run #1 found no `.pic` — nothing in the DOM yet —
     * latched the id, and the DOMContentLoaded re-run was a no-op;
     * retryHandlersRun=0, the URL stayed interstitial forever). A handler
     * may now return `false` to signal "incomplete — re-dispatch me on the
     * next run()"; a THROWN handler is equally not latched. Re-dispatch is
     * bounded by the boot contract itself (run() is only invoked from the
     * document-start + DOMContentLoaded pair in the hostwarp body, and the
     * re-entrancy guard below keeps a handler that calls hosts.run()
     * from looping). Handlers that return undefined (every handler that
     * predates the contract) keep the exact settle-on-first-dispatch
     * semantics they shipped with — the superset holds.
     */
    let dispatching = false;
    function run() {
        if (dispatching) return 0;
        const hit = resolve();
        if (!hit) return 0;
        let ran = 0;
        dispatching = true;
        try {
            for (const entry of [...hit.entries]) {
                if (executed.has(entry.id)) continue;
                let complete = true;
                try {
                    const result = entry.handler({ hostname: location.hostname, domain: hit.domain });
                    complete = result !== false;
                } catch (e) {
                    complete = false;
                    console.debug(`[a4/hosts] handler "${entry.id}" failed:`, (e && e.message) || e);
                }
                if (complete) { executed.add(entry.id); ran++; }
            }
        } finally {
            dispatching = false;
        }
        return ran;
    }

    /** Introspection for the settings console: registered domains. */
    function listDomains() {
        return [...handlers.keys()].sort();
    }

    return Object.freeze({ on, resolve, run, listDomains });
})();

    /* ══ build-time suite hotkey catalog (derived from tools/hotkey-census.mjs) ══ */
    const SUITE_HOTKEY_CATALOG = [{"script":"Akasha Silence","id":"Alt+Ctrl+Shift+K","combo":"Alt+Ctrl+Shift+K","scope":"fixed","note":"hotkey-bus"},{"script":"Blob2URL","id":"Alt+B","combo":"Alt+B","scope":"fixed","note":"hotkey-bus"},{"script":"Blob2URL","id":"Alt+J","combo":"Alt+J","scope":"fixed","note":"hotkey-bus"},{"script":"Blob2URL","id":"Alt+Shift+V","combo":"Alt+Shift+V","scope":"fixed","note":"hotkey-bus"},{"script":"Blob2URL","id":"ENTER","combo":"ENTER","scope":"fixed","note":"fixed"},{"script":"Blob2URL","id":"ESCAPE","combo":"ESCAPE","scope":"fixed","note":"fixed"},{"script":"Bunkr++","id":"A","combo":"A","scope":"fixed","note":"fixed"},{"script":"Bunkr++","id":"B","combo":"B","scope":"fixed","note":"fixed"},{"script":"Bunkr++","id":"K","combo":"K","scope":"fixed","note":"fixed"},{"script":"Bunkr++","id":"S","combo":"S","scope":"fixed","note":"fixed"},{"script":"Bunkr++","id":"U","combo":"U","scope":"fixed","note":"fixed"},{"script":"Bunkr++","id":"V","combo":"V","scope":"fixed","note":"fixed"},{"script":"GooglePhotosandDrive++","id":"Alt+C (alt-contextual (Alt on SPA hosts))","combo":"Alt+C","scope":"fixed","note":"alt-contextual (Alt on SPA hosts)"},{"script":"GooglePhotosandDrive++","id":"Alt+D (alt-contextual (Alt on SPA hosts))","combo":"Alt+D","scope":"fixed","note":"alt-contextual (Alt on SPA hosts)"},{"script":"GooglePhotosandDrive++","id":"Alt+F (alt-contextual (Alt on SPA hosts))","combo":"Alt+F","scope":"fixed","note":"alt-contextual (Alt on SPA hosts)"},{"script":"GooglePhotosandDrive++","id":"Alt+G (alt-contextual (Alt on SPA hosts))","combo":"Alt+G","scope":"fixed","note":"alt-contextual (Alt on SPA hosts)"},{"script":"GooglePhotosandDrive++","id":"Alt+O (alt-contextual (Alt on SPA hosts))","combo":"Alt+O","scope":"fixed","note":"alt-contextual (Alt on SPA hosts)"},{"script":"GooglePhotosandDrive++","id":"Alt+V (alt-contextual (Alt on SPA hosts))","combo":"Alt+V","scope":"fixed","note":"alt-contextual (Alt on SPA hosts)"},{"script":"GooglePhotosandDrive++","id":"C (alt-contextual (plain on image tabs))","combo":"C","scope":"image-tab","note":"alt-contextual (plain on image tabs)"},{"script":"GooglePhotosandDrive++","id":"D (alt-contextual (plain on image tabs))","combo":"D","scope":"image-tab","note":"alt-contextual (plain on image tabs)"},{"script":"GooglePhotosandDrive++","id":"ESCAPE","combo":"ESCAPE","scope":"fixed","note":"fixed"},{"script":"GooglePhotosandDrive++","id":"F (alt-contextual (plain on image tabs))","combo":"F","scope":"image-tab","note":"alt-contextual (plain on image tabs)"},{"script":"GooglePhotosandDrive++","id":"G (alt-contextual (plain on image tabs))","combo":"G","scope":"image-tab","note":"alt-contextual (plain on image tabs)"},{"script":"GooglePhotosandDrive++","id":"O (alt-contextual (plain on image tabs))","combo":"O","scope":"image-tab","note":"alt-contextual (plain on image tabs)"},{"script":"GooglePhotosandDrive++","id":"V (alt-contextual (plain on image tabs))","combo":"V","scope":"image-tab","note":"alt-contextual (plain on image tabs)"},{"script":"Hailuo++","id":"Alt+Ctrl+H","combo":"Alt+Ctrl+H","scope":"fixed","note":"hotkey-bus"},{"script":"Instagram++","id":"Alt+I","combo":"Alt+I","scope":"fixed","note":"hotkey-bus"},{"script":"LinkMasterΨ","id":"Alt+L","combo":"Alt+L","scope":"fixed","note":"hotkey-bus"},{"script":"Maximize_Any_Media","id":"Alt+Shift+M","combo":"Alt+Shift+M","scope":"fixed","note":"hotkey-bus"},{"script":"Maximize_Any_Media","id":"ESCAPE","combo":"ESCAPE","scope":"fixed","note":"fixed"},{"script":"Maximize_Any_Media","id":"F2","combo":"F2","scope":"fixed","note":"fixed"},{"script":"Media Player Controller","id":"Alt+M","combo":"Alt+M","scope":"media","note":"hotkey-bus"},{"script":"Media Player Controller","id":"ARROWDOWN","combo":"ARROWDOWN","scope":"media","note":"media"},{"script":"Media Player Controller","id":"ARROWLEFT","combo":"ARROWLEFT","scope":"media","note":"media"},{"script":"Media Player Controller","id":"ARROWRIGHT","combo":"ARROWRIGHT","scope":"media","note":"media"},{"script":"Media Player Controller","id":"ARROWUP","combo":"ARROWUP","scope":"media","note":"media"},{"script":"Media Player Controller","id":"C","combo":"C","scope":"media","note":"media"},{"script":"Media Player Controller","id":"D","combo":"D","scope":"media","note":"media"},{"script":"Media Player Controller","id":"ENTER","combo":"ENTER","scope":"media","note":"media"},{"script":"Media Player Controller","id":"ESCAPE","combo":"ESCAPE","scope":"media","note":"media"},{"script":"Media Player Controller","id":"F","combo":"F","scope":"media","note":"media"},{"script":"Media Player Controller","id":"I","combo":"I","scope":"media","note":"media"},{"script":"Media Player Controller","id":"M","combo":"M","scope":"media","note":"media"},{"script":"Media Player Controller","id":"N","combo":"N","scope":"media","note":"media"},{"script":"Media Player Controller","id":"P","combo":"P","scope":"media","note":"media"},{"script":"Media Player Controller","id":"SPACE","combo":"SPACE","scope":"media","note":"media"},{"script":"Media Player Controller","id":"X","combo":"X","scope":"media","note":"media"},{"script":"Media Player Controller","id":"Z","combo":"Z","scope":"media","note":"media"},{"script":"ModelSearch","id":"Alt+S","combo":"Alt+S","scope":"fixed","note":"hotkey-bus"},{"script":"ModelSearch","id":"ESCAPE","combo":"ESCAPE","scope":"fixed","note":"fixed"},{"script":"Prompt Master","id":"Alt+Ctrl+P (config:expandedMode)","combo":"Alt+Ctrl+P","scope":"fixed","note":"config:expandedMode"},{"script":"Prompt Master","id":"Alt+E (config:enhancePrompt)","combo":"Alt+E","scope":"fixed","note":"config:enhancePrompt"},{"script":"Prompt Master","id":"Alt+N (config:newPrompt)","combo":"Alt+N","scope":"fixed","note":"config:newPrompt"},{"script":"Prompt Master","id":"Alt+P (config:listPrompts)","combo":"Alt+P","scope":"fixed","note":"config:listPrompts"},{"script":"Prompt Master","id":"Alt+Shift+ENTER","combo":"Alt+Shift+ENTER","scope":"fixed","note":"fixed"},{"script":"Prompt Master","id":"Alt+T (config:mediaSlideshow)","combo":"Alt+T","scope":"fixed","note":"config:mediaSlideshow"},{"script":"Recon","id":"Alt+Shift+R","combo":"Alt+Shift+R","scope":"fixed","note":"hotkey-bus"},{"script":"Website Control Panel","id":"Alt+Shift+H","combo":"Alt+Shift+H","scope":"fixed","note":"hotkey-bus"},{"script":"YandexImageSearch++","id":"ARROWDOWN (config:CONFIG.toggleKey)","combo":"ARROWDOWN","scope":"fixed","note":"config:CONFIG.toggleKey"},{"script":"YouTube Playlist Master","id":"Alt+Shift+S (table:COMBOS)","combo":"Alt+Shift+S","scope":"fixed","note":"table:COMBOS"},{"script":"YouTube Playlist Master","id":"Alt+Shift+U (table:COMBOS)","combo":"Alt+Shift+U","scope":"fixed","note":"table:COMBOS"},{"script":"YouTube Playlist Master","id":"Alt+Shift+X (table:COMBOS)","combo":"Alt+Shift+X","scope":"fixed","note":"table:COMBOS"},{"script":"YouTube Playlist Master","id":"Shift+N","combo":"Shift+N","scope":"fixed","note":"fixed"},{"script":"YouTubeEmbedRedirectButton","id":"Ctrl+E","combo":"Ctrl+E","scope":"fixed","note":"hotkey-bus"}];

    /* ══ feature body ══ */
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
if (typeof SUITE_HOTKEY_CATALOG !== 'undefined' && Ψ.hotkeys && typeof Ψ.hotkeys.setCatalog === 'function') {
    Ψ.hotkeys.setCatalog(SUITE_HOTKEY_CATALOG);
}
const legacyHostwarpStore = Ψ.store.ns('hostwarp');
const { $, $$, $new, waitFor } = Ψ.core;

/* Delimiter-free RegExp source for SearXNG sticky preferences (merged from HostWarp). */
const SEARXNG_PATTERN_DEFAULT = '^http://192\\.168\\.1\\.1(:\\d+)?/?$';

const MODULES = [
    { key: 'checkboxes', label: 'Bulk checkbox control', dflt: true,
      hint: 'Ctrl+Alt+Click / Alt+Shift+A = select all · Shift+Click = range · Alt+Hover = paint (ARIA + Shadow DOM)' },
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

const enabled = (key) => store.get(`mod:${key}`, MODULES.find((m) => m.key === key)?.dflt ?? true);

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: checkboxes — superset of SelectAllCheckboxes v1.2 (de-jQueryed)
 * ═══════════════════════════════════════════════════════════════════════ */

(function checkboxesModule() {
    const CHECKBOX_SELECTOR = 'input[type="checkbox"], [role="checkbox"], [role="menuitemcheckbox"], .checkbox';
    const NATIVE_OR_ARIA_SELECTOR = 'input[type="checkbox"], [role="checkbox"], [role="menuitemcheckbox"]';
    const OWN_HUD_SELECTOR = '#pagecraft-settings, .a4-scope';
    let previousElement = null;
    let suppressedClickTarget = null;
    let suppressTimer = null;

    const isCheckboxInput = (el) => Boolean(el && el.tagName === 'INPUT' && el.type === 'checkbox');
    const isAriaCheckbox = (el) => {
        if (!el || typeof el.getAttribute !== 'function') return false;
        const role = (el.getAttribute('role') || '').toLowerCase();
        return role === 'checkbox' || role === 'menuitemcheckbox';
    };

    function isOwnHudElement(el) {
        if (!el || typeof el.closest !== 'function') return false;
        return Boolean(el.closest(OWN_HUD_SELECTOR));
    }

    function isDisabled(el) {
        if (!el) return true;
        if (el.disabled === true) return true;
        if (typeof el.hasAttribute === 'function' && el.hasAttribute('disabled')) return true;
        if (typeof el.getAttribute === 'function' && el.getAttribute('aria-disabled') === 'true') return true;
        if (el.classList && (el.classList.contains('disabled') || el.classList.contains('is-disabled'))) return true;
        if (typeof el.closest === 'function' && el.closest('fieldset:disabled')) return true;
        return false;
    }

    function getAssociatedLabel(inputEl) {
        if (!isCheckboxInput(inputEl)) return null;
        if (inputEl.labels && inputEl.labels.length > 0) return inputEl.labels[0];
        const parentLabel = typeof inputEl.closest === 'function' ? inputEl.closest('label') : null;
        if (parentLabel) return parentLabel;
        if (inputEl.id) {
            const root = typeof inputEl.getRootNode === 'function' ? inputEl.getRootNode() : document;
            if (root && typeof root.querySelector === 'function') {
                const escaped = typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
                    ? CSS.escape(inputEl.id)
                    : inputEl.id.replace(/["\\]/g, '\\$&');
                return root.querySelector(`label[for="${escaped}"]`);
            }
        }
        return null;
    }

    function isNodeVisible(el) {
        if (!el || !el.isConnected) return false;
        if (el.hidden === true) return false;
        if (typeof el.closest === 'function' && el.closest('[hidden], [aria-hidden="true"]')) return false;
        if (typeof window.getComputedStyle === 'function') {
            try {
                const cs = window.getComputedStyle(el);
                if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
            } catch (_) { /* non-Element or detached */ }
        }
        return true;
    }

    function isInteractable(el) {
        if (!el || isDisabled(el) || isOwnHudElement(el)) return false;
        if (isNodeVisible(el)) return true;
        /* Visually-hidden / sr-only native checkboxes controlled by a visible <label>. */
        if (isCheckboxInput(el)) {
            const lbl = getAssociatedLabel(el);
            if (lbl && isNodeVisible(lbl)) return true;
        }
        return false;
    }

    /** Resolve a clicked/hovered node or wrapper to its canonical checkbox control. */
    function canonicalizeCheckbox(node) {
        if (!node || node.nodeType !== 1) return null;
        if (isOwnHudElement(node)) return null;

        if (node.tagName === 'LABEL') {
            if (node.control && isCheckboxInput(node.control)) return node.control;
            const htmlFor = node.getAttribute('for');
            if (htmlFor) {
                const root = typeof node.getRootNode === 'function' ? node.getRootNode() : document;
                const linked = root && typeof root.getElementById === 'function'
                    ? root.getElementById(htmlFor)
                    : document.getElementById(htmlFor);
                if (linked && isCheckboxInput(linked)) return linked;
            }
            const inner = node.querySelector(NATIVE_OR_ARIA_SELECTOR);
            if (inner) return inner;
        }

        const matched = typeof node.closest === 'function' ? node.closest(CHECKBOX_SELECTOR) : null;
        if (!matched || isOwnHudElement(matched)) return null;

        /* Deduplicate wrapper `.checkbox` divs that wrap a native/ARIA checkbox. */
        if (!isCheckboxInput(matched) && !isAriaCheckbox(matched) && typeof matched.querySelector === 'function') {
            const inner = matched.querySelector(NATIVE_OR_ARIA_SELECTOR);
            if (inner) return inner;
        }
        return matched;
    }

    /** Resolve event target across Shadow DOM boundaries via composedPath(). */
    function resolveEventCheckbox(event) {
        if (typeof event.composedPath === 'function') {
            for (const node of event.composedPath()) {
                if (node && node.nodeType === 1) {
                    const resolved = canonicalizeCheckbox(node);
                    if (resolved) return resolved;
                }
            }
        }
        return canonicalizeCheckbox(event.target);
    }

    function isChecked(el) {
        if (!el) return false;
        if (isCheckboxInput(el)) return Boolean(el.checked);
        if (typeof el.getAttribute === 'function') {
            const aria = el.getAttribute('aria-checked');
            if (aria === 'true') return true;
            if (aria === 'false' || aria === 'mixed') return false;
            const dataState = el.getAttribute('data-state');
            if (dataState === 'checked') return true;
            if (dataState === 'unchecked') return false;
            const dataChecked = el.getAttribute('data-checked');
            if (dataChecked === 'true') return true;
            if (dataChecked === 'false') return false;
        }
        if (el.classList) {
            return el.classList.contains('checked') ||
                el.classList.contains('is-checked') ||
                el.classList.contains('selected');
        }
        return false;
    }

    function dispatchPointerClick(el) {
        const opts = { bubbles: true, cancelable: true, composed: true, button: 0 };
        if (typeof PointerEvent === 'function') {
            el.dispatchEvent(new PointerEvent('pointerdown', opts));
            el.dispatchEvent(new PointerEvent('pointerup', opts));
        }
        if (typeof MouseEvent === 'function') {
            el.dispatchEvent(new MouseEvent('mousedown', opts));
            el.dispatchEvent(new MouseEvent('mouseup', opts));
            el.dispatchEvent(new MouseEvent('click', opts));
        }
    }

    function forceNativeChecked(inputEl, desired) {
        try {
            const proto = window.HTMLInputElement && window.HTMLInputElement.prototype;
            const desc = proto ? Object.getOwnPropertyDescriptor(proto, 'checked') : null;
            if (desc && typeof desc.set === 'function') {
                desc.set.call(inputEl, desired);
            } else {
                inputEl.checked = desired;
            }
            inputEl.indeterminate = false;
            inputEl.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
            inputEl.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
        } catch (err) {
            console.error('[PageCraft] native checkbox setter fallback failed:', err, inputEl);
        }
    }

    /** Idempotently set a native, ARIA, or custom checkbox to `desired` (true/false). */
    function setCheckboxState(element, desired) {
        if (!element || isDisabled(element)) return false;
        try {
            const alreadyDesired = isChecked(element) === desired &&
                !(isCheckboxInput(element) && element.indeterminate);
            if (alreadyDesired) return false;

            /* Layer 1: natural click (via visible <label> if native input is visually hidden). */
            let clickTarget = element;
            if (isCheckboxInput(element) && !isNodeVisible(element)) {
                const lbl = getAssociatedLabel(element);
                if (lbl && isNodeVisible(lbl)) clickTarget = lbl;
            }
            if (typeof clickTarget.click === 'function') {
                clickTarget.click();
            }
            if (isChecked(element) === desired && !(isCheckboxInput(element) && element.indeterminate)) {
                return true;
            }

            /* Layer 2: native setter + input/change events (React/Vue/Angular controlled inputs). */
            if (isCheckboxInput(element)) {
                forceNativeChecked(element, desired);
                return isChecked(element) === desired;
            }

            /* Layer 3: pointer/mouse sequence + Space key for custom ARIA widgets. */
            dispatchPointerClick(element);
            if (isChecked(element) === desired) return true;

            if (typeof KeyboardEvent === 'function') {
                const kOpts = { key: ' ', code: 'Space', bubbles: true, cancelable: true, composed: true };
                element.dispatchEvent(new KeyboardEvent('keydown', kOpts));
                element.dispatchEvent(new KeyboardEvent('keyup', kOpts));
            }
            return isChecked(element) === desired;
        } catch (error) {
            console.error('[PageCraft] check element failed:', error, element);
            return false;
        }
    }

    /** Click/activate an element if it is unchecked (legacy API preserved). */
    function checkElementIfNeeded(element) {
        return setCheckboxState(element, true);
    }

    /** Collect all unique, interactable checkboxes across light DOM, open Shadow DOM, and same-origin iframes. */
    function collectCheckboxes(root = document) {
        const results = [];
        const seenControls = new Set();
        const visitedRoots = new Set();

        function walkRoot(currentRoot) {
            if (!currentRoot || visitedRoots.has(currentRoot)) return;
            visitedRoots.add(currentRoot);

            if (typeof currentRoot.querySelectorAll === 'function') {
                for (const raw of currentRoot.querySelectorAll(CHECKBOX_SELECTOR)) {
                    const ctrl = canonicalizeCheckbox(raw);
                    if (!ctrl || seenControls.has(ctrl)) continue;
                    seenControls.add(ctrl);
                    if (isInteractable(ctrl)) results.push(ctrl);
                }

                /* Traverse open shadow roots and same-origin iframes. */
                for (const el of currentRoot.querySelectorAll('*')) {
                    if (el.shadowRoot && !isOwnHudElement(el)) {
                        walkRoot(el.shadowRoot);
                    }
                    if (el.tagName === 'IFRAME') {
                        try {
                            if (el.contentDocument) walkRoot(el.contentDocument);
                        } catch (_) { /* cross-origin iframe — skip silently */ }
                    }
                }
            }
        }

        walkRoot(root);
        return results;
    }

    function notifyResult(changed, total, verb) {
        if (typeof Ψ === 'undefined' || !Ψ.glass || typeof Ψ.glass.toast !== 'function') return;
        try {
            if (total === 0) {
                Ψ.glass.toast('No interactable checkboxes found', { type: 'info' });
            } else if (changed === 0) {
                Ψ.glass.toast(`All ${total} checkbox(es) already ${verb}`, { type: 'info' });
            } else {
                Ψ.glass.toast(`${verb} ${changed} of ${total} checkbox(es)`, { type: 'success' });
            }
        } catch (err) {
            console.debug('[PageCraft] toast skipped:', err && err.message ? err.message : err);
        }
    }

    function selectAll(scope = document) {
        try {
            const boxes = collectCheckboxes(scope);
            let changed = 0;
            for (const el of boxes) {
                if (setCheckboxState(el, true)) changed++;
            }
            notifyResult(changed, boxes.length, 'Selected');
            return { changed, total: boxes.length };
        } catch (error) {
            console.error('[PageCraft] selectAll failed:', error);
            return { changed: 0, total: 0 };
        }
    }

    function deselectAll(scope = document) {
        try {
            const boxes = collectCheckboxes(scope);
            let changed = 0;
            for (const el of boxes) {
                if (setCheckboxState(el, false)) changed++;
            }
            notifyResult(changed, boxes.length, 'Deselected');
            return { changed, total: boxes.length };
        } catch (error) {
            console.error('[PageCraft] deselectAll failed:', error);
            return { changed: 0, total: 0 };
        }
    }

    function invertSelection(scope = document) {
        try {
            const boxes = collectCheckboxes(scope);
            let changed = 0;
            for (const el of boxes) {
                if (setCheckboxState(el, !isChecked(el))) changed++;
            }
            notifyResult(changed, boxes.length, 'Inverted');
            return { changed, total: boxes.length };
        } catch (error) {
            console.error('[PageCraft] invertSelection failed:', error);
            return { changed: 0, total: 0 };
        }
    }

    /** Nearest common ancestor of two elements (crosses Shadow DOM host boundaries). */
    function commonAncestor(a, b) {
        const parentOf = (n) => {
            if (!n) return null;
            if (n.parentElement) return n.parentElement;
            const root = typeof n.getRootNode === 'function' ? n.getRootNode() : null;
            return root && root.host ? root.host : null;
        };
        const seen = new Set();
        for (let n = a; n; n = parentOf(n)) seen.add(n);
        for (let n = b; n; n = parentOf(n)) {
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

        const inScope = collectCheckboxes(parent);
        const startIndex = inScope.indexOf(startElem);
        const endIndex = inScope.indexOf(endElem);
        if (startIndex === -1 || endIndex === -1) {
            console.warn('[PageCraft] range markers not found in common parent.');
            checkElementIfNeeded(startElem);
            checkElementIfNeeded(endElem);
            return;
        }
        const lo = Math.min(startIndex, endIndex), hi = Math.max(startIndex, endIndex);
        for (const el of inScope.slice(lo, hi + 1)) checkElementIfNeeded(el);
    }

    function armClickSuppression(target) {
        suppressedClickTarget = target;
        if (suppressTimer) clearTimeout(suppressTimer);
        suppressTimer = setTimeout(() => {
            suppressedClickTarget = null;
            suppressTimer = null;
        }, 0);
    }

    /* Prevent the browser's follow-up click from immediately unchecking the box
     * that Ctrl+Alt+mousedown or Shift+mousedown just checked. */
    document.addEventListener('click', (event) => {
        if (!suppressedClickTarget) return;
        const resolved = resolveEventCheckbox(event);
        if (resolved === suppressedClickTarget) {
            suppressedClickTarget = null;
            if (suppressTimer) { clearTimeout(suppressTimer); suppressTimer = null; }
            event.preventDefault();
            event.stopImmediatePropagation();
        }
    }, true);

    /* Delegated mousedown — capture interaction semantics across light & Shadow DOM. */
    document.addEventListener('mousedown', (event) => {
        if (!enabled('checkboxes')) return;
        if (event.button !== 0) return;
        const target = resolveEventCheckbox(event);
        if (!target || isDisabled(target)) return;

        try {
            if (event.ctrlKey && event.altKey && !event.shiftKey) {
                event.preventDefault();
                armClickSuppression(target);
                selectAll();
            } else if (event.shiftKey && !event.ctrlKey && !event.altKey && previousElement) {
                event.preventDefault();
                armClickSuppression(target);
                selectRange(previousElement, target);
            }
        } catch (error) {
            console.error('[PageCraft] mousedown handler failed:', error);
        }
        previousElement = target;
    }, true);

    /* Alt+hover paint (mouseover across light & Shadow DOM). */
    document.addEventListener('mouseover', (event) => {
        if (!enabled('checkboxes')) return;
        if (!(event.altKey && !event.shiftKey && !event.ctrlKey)) return;
        const target = resolveEventCheckbox(event);
        if (!target || isDisabled(target)) return;
        try { checkElementIfNeeded(target); }
        catch (error) { console.error('[PageCraft] hover activation failed:', error); }
    }, true);

    /* Collision-free hotkey for Select All (Alt+Shift+A). */
    Ψ.hotkeys.register('Alt+Shift+A', () => {
        if (!enabled('checkboxes')) return;
        selectAll();
    }, { id: 'checkboxes-select-all', script: 'PageCraft' });

    if (typeof GM_registerMenuCommand === 'function') {
        const isZh = (navigator.language || 'en').startsWith('zh');
        GM_registerMenuCommand(isZh ? 'Ψ PageCraft — 全选' : 'Ψ PageCraft — Select All', () => selectAll());
        GM_registerMenuCommand(isZh ? 'Ψ PageCraft — 取消全选' : 'Ψ PageCraft — Deselect All', () => deselectAll());
        GM_registerMenuCommand(isZh ? 'Ψ PageCraft — 反选' : 'Ψ PageCraft — Invert Selection', () => invertSelection());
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
                    let query = '';
                    let mode = 'all'; // 'all' | 'active' | 'modified'
                    const listWrap = $new('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '240px', overflowY: 'auto' } });
                    const summaryEl = $new('div', { style: { fontSize: '11px', opacity: '0.8', marginBottom: '6px' } });

                    const filterInput = $new('input', {
                        type: 'text',
                        placeholder: 'Filter script, action, or combo…',
                        style: {
                            flex: '1', padding: '5px 8px', fontSize: '11px',
                            background: 'rgba(10,19,26,0.75)', color: '#E2F8FF',
                            border: '1px solid rgba(0,229,255,0.28)', borderRadius: '4px',
                            fontFamily: "'JetBrains Mono', monospace",
                        },
                    });

                    const modeSelect = $new('select', {
                        style: {
                            padding: '5px 6px', fontSize: '11px',
                            background: 'rgba(10,19,26,0.9)', color: '#00E5FF',
                            border: '1px solid rgba(0,229,255,0.28)', borderRadius: '4px',
                            fontFamily: "'JetBrains Mono', monospace",
                        },
                    });
                    for (const [val, lbl] of [['all', 'All Suite'], ['active', 'Active Here'], ['modified', 'Modified']]) {
                        modeSelect.append($new('option', { value: val }, lbl));
                    }

                    const renderList = () => {
                        while (listWrap.firstChild) listWrap.removeChild(listWrap.firstChild);
                        const all = typeof Ψ.hotkeys.listSuiteBindings === 'function'
                            ? Ψ.hotkeys.listSuiteBindings()
                            : Ψ.hotkeys.listBindings();
                        const q = query.trim().toLowerCase();
                        const filtered = all.filter((b) => {
                            if (mode === 'active' && !b.activeOnPage) return false;
                            if (mode === 'modified' && !b.overridden) return false;
                            if (!q) return true;
                            return (b.script || '').toLowerCase().includes(q) ||
                                (b.id || '').toLowerCase().includes(q) ||
                                (b.combo || '').toLowerCase().includes(q) ||
                                (b.defaultCombo || '').toLowerCase().includes(q);
                        });
                        const modCount = all.filter((b) => b.overridden).length;
                        const activeCount = all.filter((b) => b.activeOnPage).length;
                        summaryEl.textContent = `Suite: ${all.length} bindings · ${activeCount} active on page · ${modCount} overridden (click combo to rebind, Esc cancels, Backspace disables)`;

                        if (!filtered.length) {
                            listWrap.append($new('div', { class: 'a4-panel', style: { fontSize: '11px', opacity: '0.75' } }, 'No matching bindings.'));
                            return;
                        }

                        for (const b of filtered) {
                            const row = $new('div', {
                                class: 'a4-panel',
                                style: {
                                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                    gap: '8px', padding: '6px 8px', fontSize: '11px',
                                },
                            });

                            const info = $new('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: '0', flex: '1' } });
                            const titleLine = $new('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } });
                            titleLine.append($new('strong', { style: { color: '#67E8F9' } }, b.script));
                            if (b.activeOnPage) {
                                titleLine.append($new('span', {
                                    style: {
                                        fontSize: '9px', padding: '1px 5px', borderRadius: '3px',
                                        border: '1px solid rgba(0,229,255,0.45)', color: '#00E5FF',
                                    },
                                }, 'LIVE'));
                            }
                            if (b.overridden) {
                                titleLine.append($new('span', {
                                    style: {
                                        fontSize: '9px', padding: '1px 5px', borderRadius: '3px',
                                        border: '1px solid rgba(52,211,153,0.5)', color: '#34D399',
                                    },
                                }, 'CUSTOM'));
                            }
                            info.append(titleLine, $new('span', { style: { fontSize: '10px', opacity: '0.72' } }, b.id));

                            const controls = $new('div', { style: { display: 'flex', alignItems: 'center', gap: '4px', flexShrink: '0' } });
                            const comboLabel = b.disabled ? 'DISABLED' : (b.combo || b.defaultCombo || 'UNSET');
                            const captureBtn = $new('button', {
                                class: 'a4-btn',
                                type: 'button',
                                title: `Default: ${b.defaultCombo || 'none'} — Click to record new shortcut`,
                                style: { padding: '3px 8px', fontSize: '10px', minWidth: '88px' },
                            }, comboLabel);

                            let capturing = false;
                            captureBtn.addEventListener('click', () => {
                                if (capturing) return;
                                capturing = true;
                                captureBtn.textContent = 'Press keys…';
                                captureBtn.focus();
                            });
                            captureBtn.addEventListener('blur', () => {
                                if (!capturing) return;
                                capturing = false;
                                captureBtn.textContent = comboLabel;
                            });
                            captureBtn.addEventListener('keydown', (e) => {
                                if (!capturing) return;
                                e.preventDefault();
                                e.stopPropagation();
                                if (e.key === 'Escape') {
                                    capturing = false;
                                    captureBtn.textContent = comboLabel;
                                    captureBtn.blur();
                                    return;
                                }
                                if (e.key === 'Backspace' || e.key === 'Delete') {
                                    capturing = false;
                                    Ψ.hotkeys.rebind(b.script, b.id, '');
                                    Ψ.glass.toast(`Disabled ${b.script} → ${b.id}`, { type: 'info' });
                                    renderList();
                                    return;
                                }
                                const next = Ψ.hotkeys.comboFromEvent(e);
                                if (!next) return; // bare modifier — wait for trigger key
                                capturing = false;
                                const conflicts = Ψ.hotkeys.findConflicts(next, b.script, b.id);
                                if (conflicts.length > 0) {
                                    const who = conflicts.map((c) => `${c.script}#${c.id}`).join(', ');
                                    Ψ.glass.toast(`Conflict: ${next} is used by ${who}`, { type: 'error' });
                                    captureBtn.textContent = comboLabel;
                                    return;
                                }
                                Ψ.hotkeys.rebind(b.script, b.id, next);
                                Ψ.glass.toast(`Bound ${b.script} → ${next}`, { type: 'success' });
                                renderList();
                            });
                            controls.append(captureBtn);

                            if (b.overridden) {
                                const resetBtn = $new('button', {
                                    class: 'a4-btn',
                                    type: 'button',
                                    title: `Reset to default (${b.defaultCombo})`,
                                    style: { padding: '3px 6px', fontSize: '10px' },
                                }, '↺');
                                resetBtn.addEventListener('click', () => {
                                    Ψ.hotkeys.reset(b.script, b.id);
                                    Ψ.glass.toast(`Reset ${b.script} → ${b.defaultCombo}`, { type: 'info' });
                                    renderList();
                                });
                                controls.append(resetBtn);
                            }

                            row.append(info, controls);
                            listWrap.append(row);
                        }
                    };

                    filterInput.addEventListener('input', () => { query = filterInput.value; renderList(); });
                    modeSelect.addEventListener('change', () => { mode = modeSelect.value; renderList(); });

                    const topBar = $new('div', { style: { display: 'flex', gap: '6px', marginBottom: '6px' } }, filterInput, modeSelect);

                    const exportBtn = $new('button', { class: 'a4-btn', type: 'button', style: { padding: '4px 8px', fontSize: '10px' } }, 'Export JSON');
                    exportBtn.addEventListener('click', () => {
                        const payload = Ψ.hotkeys.exportOverrides();
                        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                            navigator.clipboard.writeText(payload)
                                .then(() => Ψ.glass.toast('Keymap overrides copied to clipboard', { type: 'success' }))
                                .catch(() => { console.log('[PageCraft KEYS export]\n' + payload); Ψ.glass.toast('Keymap logged to console', { type: 'info' }); });
                        } else {
                            console.log('[PageCraft KEYS export]\n' + payload);
                            Ψ.glass.toast('Keymap logged to console', { type: 'info' });
                        }
                    });

                    const importBtn = $new('button', { class: 'a4-btn', type: 'button', style: { padding: '4px 8px', fontSize: '10px' } }, 'Import JSON');
                    importBtn.addEventListener('click', () => {
                        const raw = typeof prompt === 'function' ? prompt('Paste exported PageCraft keymap JSON:') : null;
                        if (!raw) return;
                        try {
                            const imported = Ψ.hotkeys.importOverrides(raw);
                            const count = imported ? Object.keys(imported).length : 0;
                            Ψ.glass.toast(`Imported ${count} keybind override(s)`, { type: 'success' });
                            renderList();
                        } catch (err) {
                            Ψ.glass.toast(`Import failed: ${err && err.message ? err.message : err}`, { type: 'error' });
                        }
                    });

                    const resetAllBtn = $new('button', { class: 'a4-btn', type: 'button', style: { padding: '4px 8px', fontSize: '10px' } }, 'Reset All');
                    resetAllBtn.addEventListener('click', () => {
                        Ψ.hotkeys.resetAll();
                        Ψ.glass.toast('All suite keybind overrides cleared', { type: 'info' });
                        renderList();
                    });

                    const footer = $new('div', { style: { display: 'flex', gap: '6px', marginTop: '8px', justifyContent: 'flex-end' } }, exportBtn, importBtn, resetAllBtn);

                    contentEl.append(topBar, summaryEl, listWrap, footer);
                    if (typeof Ψ.hotkeys.subscribe === 'function') {
                        const unsubKeys = Ψ.hotkeys.subscribe(() => {
                            if (!listWrap.isConnected) { unsubKeys(); return; }
                            renderList();
                        });
                    }
                    renderList();
                },
            },
            {
                id: 'about', label: 'Ψ',
                render: (contentEl) => {
                    contentEl.append($new('div', { class: 'a4-panel' },
                        $new('p', { style: { fontSize: '11px', lineHeight: '1.6' } },
                            'PageCraft v2.2.2 unifies PageCraft + HostWarp (10 modules + Suite Keybind Broker). ' +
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

})();
