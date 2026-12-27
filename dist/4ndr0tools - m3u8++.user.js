// ==UserScript==
// @name         4ndr0tools - m3u8++
// @namespace    https://github.com/4ndr0666/userscripts
// @version      6.0.0
// @author       4ndr0666
// @description  Stream Recorder + m3u8++: client-side HLS/m3u8 & MSE Capture Mode recorder with Quality/Audio/Subtitle selection, Boost parallel fetching (1-6), Live DVR + Save current, WebCrypto AES-128 decryption, lossless TS->fMP4 remuxing, per-domain options, thatwind fallback, and Magnet Play relays.
// @license      MIT
// @downloadURL  https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20m3u8++.user.js
// @updateURL    https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20m3u8++.user.js
// @icon           data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%20fill%3D%22none%22%20stroke%3D%22%2300E5FF%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M%2064%2C12%20A%2052%2C52%200%201%201%2063.9%2C12%20Z%22%20stroke-dasharray%3D%2221.78%2021.78%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M%2064%2C20%20A%2044%2C44%200%201%201%2063.9%2C20%20Z%22%20stroke-dasharray%3D%2210%2010%22%20stroke-width%3D%221.5%22%20opacity%3D%220.7%22%2F%3E%3Cpath%20d%3D%22M64%2030%20L91.3%2047%20L91.3%2081%20L64%2098%20L36.7%2081%20L36.7%2047%20Z%22%2F%3E%3Ctext%20x%3D%2264%22%20y%3D%2267%22%20text-anchor%3D%22middle%22%20dominant-baseline%3D%22middle%22%20fill%3D%22%2300E5FF%22%20stroke%3D%22none%22%20font-size%3D%2256%22%20font-weight%3D%22700%22%20font-family%3D%22Cinzel%20Decorative%2C%20serif%22%3E%CE%A8%3C%2Ftext%3E%3C%2Fsvg%3E
// @match        *://*/*
// @exclude      *://www.diancigaoshou.com/*
// @require      https://cdn.jsdelivr.net/npm/m3u8-parser@4.7.1/dist/m3u8-parser.min.js
// @connect      *
// @grant        unsafeWindow
// @grant        GM_openInTab
// @grant        GM.openInTab
// @grant        GM_getValue
// @grant        GM.getValue
// @grant        GM_setValue
// @grant        GM.setValue
// @grant        GM_deleteValue
// @grant        GM.deleteValue
// @grant        GM_listValues
// @grant        GM.listValues
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @grant        GM_download
// @grant        GM_registerMenuCommand
// @grant        GM.registerMenuCommand
// @run-at       document-start
// ==/UserScript==

/* ══ kernel/net.js (inlined by tools/build.mjs — edit kernel/, not here) ══ */
/* ═══════════════════════════════════════════════════════════════════════════
 * kernel/net.js — the NetHook singleton (v1.4.3 restore + hardening;
 * v1.4.5 veto semantics; v1.4.6 structured traffic + error recovery)
 * ----------------------------------------------------------------------------
 * THE co-install interference fix for the network family. Before this module,
 * every network-tapping script installed its own fetch/XHR proxy on shared
 * pages; co-installed, they stacked — Blob2URL's vault over LinkMasterΨ's
 * IG harvester on instagram.com read every response body twice, with wrap
 * chains N scripts deep (the v1.4.3 sink census measured the surface).
 * NetHook installs exactly ONE wrap set per realm and fans every captured
 * event out to isolated suite subscribers.
 *
 * v3 (suite v1.4.5) — REQUEST VETO. The hub is no longer observer-only:
 *   - onRequest(fn) — request-time defusal. fn(req) sees every outgoing
 *     fetch/XHR/sendBeacon BEFORE the network, where req is
 *     { url, method, kind: 'fetch'|'xhr'|'beacon', body }, and may return:
 *       { veto: true }    cancel — fetch rejects with a native-style
 *                        TypeError, XHR fires the readystatechange/error/
 *                        loadend surface at status 0, beacons swallow and
 *                        report success;
 *       { respond: { status, statusText, body, contentType } }
 *                        phantom response — the request never leaves the
 *                        page. fetch resolves a synthetic Response; XHR
 *                        delivers on the 40 ms D6 cadence with the full
 *                        mocked surface (readyState/status/statusText/
 *                        responseText/response/responseURL +
 *                        readystatechange/load/loadend, responseType
 *                        'json' parsed — WO-01 round 3, 3-b F12 truth:
 *                        binary responseTypes receive the body as a STRING
 *                        on the phantom path, the only live verdict surface
 *                        being text/json); beacons swallow;
 *       { body: <new> }   rewrite the outgoing body (identifier
 *                        poisoning) — later subscribers see earlier
 *                        rewrites; the last rewrite wins.
 *     Verdict order: first veto/respond wins; a throwing subscriber is
 *     isolated (scoped console.debug, GUP D6 deliberate interception) and
 *     treated as no-opinion — a broken defuser must never break the page.
 *   - propagate(target) — arm the wrap set into an additional realm
 *     (iframe propagation); idempotent, slot-aware, cross-origin safe.
 *   - Phantom bodies are fanned to onBody observers exactly like real
 *     ones (deterministic parity with the stacked-wrap ordering the
 *     per-script facades produced), under the same 4 MB cap.
 *
 * v4 (suite v1.4.6) — STRUCTURED TRAFFIC + ERROR RECOVERY:
 *   - onTraffic(fn) — the structured observer channel. fn(ev) receives
 *     { id, url, method, kind: 'fetch'|'xhr'|'beacon', phase, body?,
 *     status?, contentType?, responseType?, truncated?, source?,
 *     errorName?, errorMessage? } with phase:
 *       'request'  — after the defusal consult (blocked requests never
 *                    fire a request event: their story is the defuser's
 *                    own onRequest verdict, not a phantom exchange);
 *                    body may be null (GETs) — subscribers apply policy;
 *       'response' — EVERY fetch status (2xx through 5xx — the forensic
 *                    family needs error bodies too), XHR text/json loads,
 *                    and phantom respond-verdict bodies (source:
 *                    'respond'), bodies capped at 4 MB with a truncated
 *                    flag when the cap tripped;
 *       'error'    — real network failures (source: 'network') AND
 *                    hub-vetoed requests (source: 'veto').
 *     The id field correlates the phases of one logical exchange
 *     (monotonic per hub instance). The channel is COMPLETE: the hub
 *     reports every observable event, and policy (what to log, what to
 *     ignore) belongs to subscribers — Recon's ledger and Stream
 *     Interceptor's sniffer both subscribe here instead of stacking
 *     their own wraps (the v1.4.5 defuser migration, extended to the
 *     observer family).
 *   - onError(fn) — failure-time recovery, fetch-only. fn(ev) receives
 *     { id, url, method, kind: 'fetch', errorName, errorMessage } and
 *     may return { respond: {...} } to convert a REAL network failure
 *     into a phantom response (the reconh-lineage 204 pacification:
 *     an ad-blocker-nulled fetch resolves as a synthetic 204 instead
 *     of crashing the host app). Hub-vetoed requests are final and
 *     NEVER reach this consult — a pacifier must not un-defuse a
 *     defuser's cancel (veto-vs-pacify conflict resolution: the
 *     earlier, decisive defusal wins). XHR errors surface through
 *     onTraffic only (the reconh lineage never pacified XHR failures,
 *     and adding a mock-at-error-time surface would change host-visible
 *     semantics that no baseline guaranteed).
 *   - Transitional chaining: every arm mark now carries the hub VERSION.
 *     A newer-generation hub wraps ABOVE older-generation wraps (the old
 *     generation keeps serving its own subscribers underneath for the
 *     one update window where old and new dist co-install); a
 *     same-or-newer mark is left alone. This fixes the v2→v3 window
 *     where a newer hub's subscriptions sat unreachable behind an older
 *     generation's wraps — silently inert network features — because the
 *     version-less mark made the newer hub skip its own arm.
 *   - Bounded reads: fetch bodies are read through the clone's stream
 *     reader with early cancel at the 4 MB cap when available
 *     (clone().text() fallback for exotic realms) — the read stops
 *     feeding memory past the cap instead of materializing an
 *     unbounded string first (the v2/v3 read was full-length with a
 *     post-hoc length check; Stream Interceptor's readStreamCapped
 *     pattern, promoted into the kernel).
 *
 * Design contract (v2, preserved):
 *   - PAGE REALM FIRST: the slot + wraps live on unsafeWindow when
 *     available (that is where host page fetches live — the same realm
 *     choice the per-script wraps already made), window otherwise.
 *   - LAZY ARM: zero network wraps until the first subscriber registers
 *     (onBody, onRequest, onTraffic OR onError); the v6 DOM observer arms
 *     separately, only on the first onNode subscriber (zero observers
 *     anywhere until a defuser registers).
 *   - SINGLE BODY READ: one clone per response, dispatched to every
 *     subscriber — the two-vault double-read on instagram is the exact
 *     failure this replaces. 4 MB read cap (Blob2URL's wire limit).
 *   - FINGERPRINT MASKING: name, length AND toString() of every wrapped
 *     native report the native source (D1-grade — v2 masked toString
 *     only; the defuser facades this replaces kept all three).
 *   - ISOLATION: a throwing subscriber can never break the host page or
 *     its siblings (scoped console.debug, GUP D6 deliberate interception).
 *   - VERSIONED SLOT: `__4NDR0_NET__` on the realm — highest version
 *     wins, never overwritten; the second suite script reuses the first's
 *     wraps through the slot (cross-script memory is the documented interop
 *     exception, same class as window.jQuery/GM_info). A stale slot is
 *     replaced by a newer full-channel hub (older wraps remain chained
 *     underneath for that transitional co-install generation).
 *
 *
 * v5 (suite v1.4.8) — PRIVILEGED TRANSPORT. gmFetch joins the api: a
 *   Promise-wrapped GM_xmlhttpRequest with a hard timeout (default 15 s),
 *   transient-only bounded retry (timeouts and transport faults re-fire
 *   with linear backoff; HTTP status verdicts never do — they are logic
 *   answers, not transient faults), settle-once semantics (a manager that
 *   fires two callbacks cannot double-resolve), and the typed NetError
 *   taxonomy (kinds: timeout | http | transport | abort | gm-unavailable).
 *   Restored from the v1.0.0-era kernel, which carried it with zero
 *   consumers until the v1.4.3 dead-code sweep removed it; GooglePhotosandDrive++'s
 *   Drive true-direct resolution (suite v1.4.8) is the first v5 consumer.
 *   The transport is FEATURE-DETECTED (GM_xmlhttpRequest, then GM.xmlHttpRequest):
 *   a consumer without the grant gets a typed gm-unavailable rejection —
 *   never a ReferenceError — so the eleven existing consumers that grant
 *   nothing of the sort are unaffected. gmFetch is served by each copy's
 *   own module closure (it owns no realm state and wraps nothing), so a
 *   co-installed hub owner change never re-routes it; isFullHub grows the
 *   gmFetch surface so a v5 copy only delegates subscriptions to a v5
 *   slot owner (a v4 owner keeps serving its own subscribers through the
 *   chain while the v5 copy arms above it — the established transitional
 *   co-install progression).
 *
 * v6 (suite v1.6.0) — THE DOM DEFEASE CHANNEL (onNode). The v1.5.1
 *   observer census left the defuse class ledgered (TIMING entries:
 *   microtask races a private per-script observer was winning) because
 *   structurally bounding them meant weakening them. The hub takes the
 *   channel instead — same consolidation the network wraps got in v1.4.3:
 *   N co-installed document-level observers become ONE kernel-owned
 *   observer per realm document, fanning raw record batches to isolated
 *   subscribers.
 *   - onNode(fn) -> unsubscribe. fn(mutations) receives a per-subscriber
 *     copy of the raw MutationRecord batch — childList + subtree over
 *     documentElement, plus attributes filtered to `src` (the union of
 *     the migrated sites' observe configs) — in the SAME synchronous
 *     microtask slot a private observer would have delivered it. The
 *     defuse race is preserved exactly: the fan happens inside the
 *     observer callback, before the next task, so a hostile script
 *     inserted this batch is still neutralized before it executes.
 *   - LAZY ARM, SYMMETRIC DISARM: zero observers until the first onNode
 *     subscriber registers; the observer disconnects the moment the last
 *     subscriber unsubscribes. Armed lifetime == subscription lifetime.
 *   - ISOLATION: a throwing subscriber is scoped console.debug (GUP D6)
 *     and treated as no-opinion — a broken defuser must never break the
 *     page or its siblings. Each subscriber gets its own array copy, so
 *     a hostile subscriber cannot splice its siblings' batch.
 *   - AUTO-PROPAGATE: inserted iframes with a reachable contentWindow
 *     get the network wrap set propagated by the hub itself — the same
 *     idempotent, slot-aware, cross-origin-safe call the Akashan v5.2.0
 *     iframe observer made per-site. Realm propagation is hub
 *     infrastructure, not script surface; script-side propagators keep
 *     working (idempotent double-arm is a no-op).
 *     (WO-01 round-4, 4-b F5 — realm-coverage truth: the node channel
 *     observes the hub's HOME realm document only; propagate() arms wraps
 *     — not a node observer — in additional realms, and a MutationObserver
 *     subtree does not cross iframe document boundaries. Nested-frame
 *     defusal stays script-side, as Akasha's per-site propagators already
 *     do.)
 *   - Bounded registry (MAX_SUBS), versioned slot: isFullHub now requires
 *     the onNode surface, so a v5-or-older slot owner is wrapped above by
 *     a v6 copy (transitional chaining, as before).
 *   - The kernel observer itself is self-asserted by the smoke battery
 *     and the observer census (tools/observer-census.mjs verifies the
 *     lazy-arm/disconnect/bounded/isolation markers on this file).
 *
 * Consumed via build-time injection into the canon scripts that declare it
 * (tools/build.mjs CANON_KERNEL) — the identifier `__4NDR0_NET_API__` below
 * is script-scope visible to the consumer's IIFE.
 * ═══════════════════════════════════════════════════════════════════════════ */
const __4NDR0_NET_API__ = (function () {
    'use strict';

    const SLOT = '__4NDR0_NET__';
    const VERSION = 6;
    const MAX_SUBS = 32;            /* bounded registry (GUP B.1) */
    const MAX_BODY = 4000000;       /* 4 MB read cap (Blob2URL's wire limit) */
    const XHR_MOCK_DELAY = 40;      /* D6 cadence — mocked XHR responses deliver
                                     * on 40 ms timers so async call sites behave
                                     * exactly as they would against the real
                                     * (hostile) endpoint */

    /* ── v5: typed transport errors ─────────────────────────────────────
     * gmFetch rejects with these — never a bare string, never a generic
     * Error. `kind` is the machine-branchable axis (timeout | http |
     * transport | abort | gm-unavailable); `url` and, for http, `status`
     * ride along so a consumer can log the full verdict. */
    class NetError extends Error {
        constructor(message, meta) {
            super(message);
            this.name = 'NetError';
            try {
                this.url = meta && meta.url;
                this.status = meta && meta.status;
                this.kind = (meta && meta.kind) || 'transport';
            } catch (e) { /* exotic meta — defaults stand */ }
        }
    }
    class NetTimeoutError extends NetError {
        constructor(url, ms) {
            super('gmFetch timeout after ' + ms + 'ms: ' + url, { url: url, kind: 'timeout' });
            this.name = 'NetTimeoutError';
        }
    }
    class NetHttpError extends NetError {
        constructor(url, status, statusText) {
            super('HTTP ' + status + ' ' + (statusText || '') + ' — ' + url,
                { url: url, status: status, kind: 'http' });
            this.name = 'NetHttpError';
        }
    }

    /* The privileged transport — GM_xmlhttpRequest in managers that expose
     * the grant, GM.xmlHttpRequest in the GM.* world, null where neither
     * is granted (the typed gm-unavailable rejection answers that case). */
    function gmTransport() {
        try { if (typeof GM_xmlhttpRequest === 'function') return GM_xmlhttpRequest; }
        catch (e) { /* grant absent — ReferenceError caught, not thrown */ }
        try {
            if (typeof GM === 'object' && GM && typeof GM.xmlHttpRequest === 'function')
                return GM.xmlHttpRequest;
        } catch (e2) { /* sandbox sealed GM away */ }
        return null;
    }

    function gmSleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

    /* ── v5: gmFetch — privileged GET/POST with a hard timeout and
     * transient-only bounded retry. Settle-once: a manager firing two
     * callbacks (onload AND onerror, a known Violentmonkey-on-CORS shape)
     * resolves exactly once. checkStatus (default true) turns non-2xx
     * into NetHttpError rejections; opts.checkStatus === false hands the
     * raw response to the caller for verdict-by-status use (the Drive
     * resolver walks both a 200 interstitial and redirect-final URLs).
     * responseType is normalized to the portable set ('text' default).
     *
     * v5.1 (suite v1.4.9) — TRANSPORT OPTS EXTENSION, closure-local and
     * fully backward compatible (VERSION stays 5: gmFetch owns no realm
     * state and is never re-routed, so a co-installed v5/v5.1 pair keeps
     * the established subscription delegation and each copy serves its
     * own transport): opts.onprogress / opts.onloadstart pass the
     * manager's progress callbacks straight through (download UIs);
     * opts.signal (AbortSignal or duck-typed {aborted, addEventListener})
     * aborts the in-flight handle AND force-settles the attempt typed
     * kind 'abort' (a manager that fails to fire onabort after
     * handle.abort() can never hang the call to its hard timeout),
     * breaks the retry chain (abort is not transient), and detaches its
     * listener on settle; opts.anonymous === true is forwarded so
     * credential-free privileged requests stay credential-free. The
     * five census-surviving local gmFetch copies (Bunkr++, Gofile++,
     * Instagram++, Pixeldrain++, Blob2URL) ride this surface as thin
     * policy adapters — one transport implementation suite-wide. */
    function gmFetch(url, opts) {
        opts = opts || {};
        const method = opts.method || 'GET';
        const headers = opts.headers || {};
        const data = opts.data != null ? opts.data : null;
        const timeout = Math.max(1, opts.timeout || 15000);
        const retries = Math.max(0, Math.min(opts.retries || 0, 3));
        const responseType = (opts.responseType === 'json' || opts.responseType === 'arraybuffer' ||
            opts.responseType === 'blob') ? opts.responseType : 'text';
        const checkStatus = opts.checkStatus !== false;
        const onprogress = typeof opts.onprogress === 'function' ? opts.onprogress : null;
        const onloadstart = typeof opts.onloadstart === 'function' ? opts.onloadstart : null;
        const anonymous = opts.anonymous === true;
        const signal = (opts.signal && typeof opts.signal.addEventListener === 'function')
            ? opts.signal : null;

        const transport = gmTransport();
        if (!transport) {
            /* The grant name lives in the header comment (comment text is
             * inert); the message stays free of bare manager identifiers
             * so the inventory grant scanner sees only the two sanctioned
             * detection shapes in this module. */
            return Promise.reject(new NetError(
                'gmFetch unavailable: no privileged transport granted in this consumer',
                { url: url, kind: 'gm-unavailable' }));
        }
        if (signal && signal.aborted) {
            /* Pre-aborted signal — reject typed before any dispatch (an
             * abandoned download must never spend a request slot). */
            return Promise.reject(new NetError('aborted before dispatch', { url: url, kind: 'abort' }));
        }

        let currentHandle = null;
        let signalAborted = false;
        let forceSettle = null; /* current attempt's settle-once reject hook */
        const onSignalAbort = function () {
            signalAborted = true;
            try {
                if (currentHandle && typeof currentHandle.abort === 'function') currentHandle.abort();
            } catch (e) { /* manager handle inert — force-settle below owns the verdict */ }
            try {
                if (forceSettle) forceSettle(new NetError('aborted via signal', { url: url, kind: 'abort' }));
            } catch (e) { /* settle-once already closed — nothing to do */ }
        };
        if (signal) {
            try { signal.addEventListener('abort', onSignalAbort); }
            catch (e) { /* inert signal — proceed unabortable, hard timeout still bounds the call */ }
        }

        function attempt() {
            return new Promise(function (resolve, reject) {
                let settled = false;
                const done = function (fn, arg) { if (!settled) { settled = true; fn(arg); } };
                forceSettle = function (err) { done(reject, err); };
                const req = {
                    method: method, url: url, headers: headers, data: data,
                    timeout: timeout, responseType: responseType,
                    onload: function (r) {
                        if (checkStatus && (r.status < 200 || r.status >= 400))
                            done(reject, new NetHttpError(url, r.status, r.statusText));
                        else done(resolve, r);
                    },
                    onerror: function () { done(reject, new NetError('network error', { url: url, kind: 'transport' })); },
                    ontimeout: function () { done(reject, new NetTimeoutError(url, timeout)); },
                    onabort: function () { done(reject, new NetError('aborted', { url: url, kind: 'abort' })); },
                };
                if (onprogress) req.onprogress = onprogress;
                if (onloadstart) req.onloadstart = onloadstart;
                if (anonymous) req.anonymous = true;
                try { currentHandle = transport(req); }
                catch (e) { done(reject, new NetError('dispatch failed: ' + ((e && e.message) || e), { url: url, kind: 'transport' })); }
            });
        }

        return (async function () {
            try {
                let lastErr = null;
                for (let n = 0; n <= retries; n++) {
                    if (signalAborted) throw new NetError('aborted via signal', { url: url, kind: 'abort' });
                    try { return await attempt(); }
                    catch (e) {
                        lastErr = e;
                        const transient = e instanceof NetTimeoutError || (e && e.kind === 'transport');
                        if (!transient || n >= retries) throw e;
                        await gmSleep(300 * (n + 1));
                    }
                }
                throw lastErr;
            } finally {
                /* Listener detachment on every settle path — a reused
                 * controller must not accumulate dead gmFetch listeners
                 * (GUP D4: ruthless reclamation). */
                if (signal) {
                    try { signal.removeEventListener('abort', onSignalAbort); }
                    catch (e) { /* inert signal */ }
                }
            }
        })();
    }

    function realm() {
        try { if (typeof unsafeWindow !== 'undefined' && unsafeWindow) return unsafeWindow; } catch (e) { /* sandboxed away */ }
        try { if (typeof window !== 'undefined' && window) return window; } catch (e) { /* no DOM */ }
        return null;
    }

    const subs = new Map();         /* onBody observers: key -> fn(text) */
    const reqSubs = new Map();      /* onRequest defusers: key -> fn(req) */
    const trafficSubs = new Map();  /* onTraffic observers: key -> fn(ev) */
    const errSubs = new Map();      /* onError recoverers: key -> fn(ev) */
    const nodeSubs = new Map();     /* v6 onNode defusers: key -> fn(mutations) */
    let nseq = 0;
    let nodeObserver = null;        /* v6: the kernel-owned DOM observer */
    const served = (typeof WeakSet === 'function') ? new WeakSet() : null; /* propagate-armed realms */
    let seq = 0;
    let rseq = 0;
    let tseq = 0;
    let eseq = 0;
    let trafficSeq = 0;             /* request ids for phase correlation */

    function dispatch(text) {
        for (const [, fn] of subs) {
            try { fn(text); }
            catch (e) { console.debug('[a4/net] subscriber failed:', (e && e.message) || e); }
        }
    }

    function dispatchTraffic(ev) {
        for (const [, fn] of trafficSubs) {
            try { fn(ev); }
            catch (e) { console.debug('[a4/net] traffic subscriber failed:', (e && e.message) || e); }
        }
    }

    /* Request-time consult. Returns the first decisive verdict or null;
     * body rewrites are applied onto the req object in place so later
     * subscribers (and the wrap, afterwards) observe them. */
    function consult(req) {
        for (const [, fn] of reqSubs) {
            let v = null;
            try { v = fn(req); }
            catch (e) { console.debug('[a4/net] request subscriber failed:', (e && e.message) || e); }
            if (!v || typeof v !== 'object') continue;
            if (v.veto) return { veto: true };
            if (v.respond && typeof v.respond === 'object') return { respond: v.respond };
            if ('body' in v) req.body = v.body;
        }
        return null;
    }

    /* Failure-time consult (fetch only). A subscriber may return
     * { respond: {...} } to pacify a REAL network failure; hub vetoes
     * never reach here (final by design — see the v4 header contract). */
    function consultError(ev) {
        for (const [, fn] of errSubs) {
            let v = null;
            try { v = fn(ev); }
            catch (e) { console.debug('[a4/net] error subscriber failed:', (e && e.message) || e); }
            if (v && typeof v === 'object' && v.respond && typeof v.respond === 'object') {
                return { respond: v.respond };
            }
        }
        return null;
    }

    /* D1-grade masking: the wrapped native keeps its name, length and
     * source string (hook-detection parity with the Proxy facades this
     * module replaced). */
    function maskNative(wrapped, orig) {
        try { Object.defineProperty(wrapped, 'name', { value: orig.name, configurable: true }); } catch (e) { /* frozen */ }
        try { Object.defineProperty(wrapped, 'length', { value: orig.length, configurable: true }); } catch (e) { /* frozen */ }
        try { wrapped.toString = function () { return String(orig); }; } catch (e) { /* frozen fn */ }
    }

    /* v4 versioned arm mark. The number lets a newer hub chain ABOVE an
     * older generation's wraps (transitional co-install) while leaving
     * same-or-newer marks alone. Legacy v2/v3 marks are the boolean true,
     * which compares as older than every number — exactly the chaining
     * decision the transitional window needs. */
    function markVer(fn) {
        try { Object.defineProperty(fn, '__4ndro_net', { value: VERSION, configurable: true }); }
        catch (e) { try { fn.__4ndro_net = VERSION; } catch (e2) { /* frozen */ } }
    }

    function markOwn(obj) {
        try { Object.defineProperty(obj, '__4ndro_net', { value: VERSION, configurable: true }); }
        catch (e) { try { obj.__4ndro_net = VERSION; } catch (e2) { /* locked */ } }
    }

    function assignHook(obj, prop, val) {
        try {
            obj[prop] = val;
            if (obj[prop] === val) return true;
        } catch (e) { /* read-only property — retry via defineProperty if configurable */ }
        const desc = Object.getOwnPropertyDescriptor(obj, prop);
        if (desc && desc.configurable === false) {
            throw new TypeError("Cannot assign to non-configurable property '" + prop + "'");
        }
        Object.defineProperty(obj, prop, {
            value: val,
            writable: true,
            configurable: true,
            enumerable: desc ? !!desc.enumerable : true,
        });
        return true;
    }

    /* True when the existing arm mark belongs to a same-or-newer hub
     * generation — the one case where arming must be skipped. */
    function markIsCurrent(m) {
        return typeof m === 'number' && m >= VERSION;
    }

    function fire(xhr, type) {
        try {
            const h = xhr['on' + type];
            // WO-01 round-4 (4-b F8): the on-property phantom path now carries
            // target/currentTarget — a page handler reading e.target on an
            // on* property got undefined while addEventListener handlers got
            // the real Event surface. Duck-typed two tokens, no realm crossing.
            if (typeof h === 'function') { try { h.call(xhr, { type: type, target: xhr, currentTarget: xhr }); } catch (e) { /* page handler */ } }
        } catch (e) { /* property read locked */ }
        try {
            if (typeof xhr.dispatchEvent === 'function' && typeof Event === 'function') {
                xhr.dispatchEvent(new Event(type));
            }
        } catch (e) { /* exotic realm */ }
    }

    /* Synthetic Response builder — the phantom surface shared by the
     * respond verdict and the onError pacification path. Null-body
     * statuses (204/205/304) are constructed with a null body — the
     * browser Response constructor THROWS on a non-null body with a
     * null-body status (the live Recon smoke caught the first draft
     * passing '' for the 204 pacification and degrading to a veto).
     * Returns null when the realm has no usable Response constructor
     * (callers degrade to a hard cancel — a defused request must never
     * leak to the network). */
    function synthesize(r) {
        try {
            const status = r.status || 200;
            const nullBody = status === 204 || status === 205 || status === 304;
            const opts = { status: status, statusText: r.statusText || 'OK' };
            if (r.contentType) opts.headers = { 'Content-Type': r.contentType };
            return new Response(nullBody ? null : (r.body != null ? r.body : ''), opts);
        } catch (e) { return null; }
    }

    /* Mocked XHR delivery — D6: full response surface on the 40 ms
     * cadence, responseType 'json' parsed; readystatechange/load/loadend
     * all fire (property handlers AND events). The mocked body is fanned
     * to onBody observers under the standard cap, and to onTraffic with
     * source 'respond' (phantom parity with the real exchange surface). */
    function scheduleXhrMock(xhr, r, meta) {
        setTimeout(function () {
            try {
                const bodyStr = r.body != null ? String(r.body) : '';
                const status = r.status || 200;
                const def = function (prop, value) {
                    try { Object.defineProperty(xhr, prop, { value: value, configurable: true }); }
                    catch (e) { /* sealed instance — native getters win */ }
                };
                def('readyState', 4);
                def('status', status);
                def('statusText', r.statusText || 'OK');
                def('responseText', bodyStr);
                let resp = bodyStr;
                if (xhr.responseType === 'json' && bodyStr) {
                    try { resp = JSON.parse(bodyStr); } catch (e) { /* keep the string */ }
                }
                def('response', resp);
                def('responseURL', meta ? meta.url || '' : '');
                if (r.contentType) {
                    try { xhr.getAllResponseHeaders = function () { return 'content-type: ' + r.contentType + '\r\n'; }; }
                    catch (e) { /* locked */ }
                }
                fire(xhr, 'readystatechange');
                fire(xhr, 'load');
                fire(xhr, 'loadend');
                if (bodyStr && bodyStr.length <= MAX_BODY) dispatch(bodyStr);
                if (trafficSubs.size) {
                    dispatchTraffic({
                        id: meta ? meta.id : 0, url: meta ? meta.url || '' : '', method: meta ? meta.method || 'GET' : 'GET',
                        kind: 'xhr', phase: 'response', body: bodyStr.slice(0, MAX_BODY), status: status,
                        contentType: r.contentType || null, responseType: xhr.responseType || '',
                        truncated: bodyStr.length > MAX_BODY, source: 'respond',
                    });
                }
            } catch (e) { console.debug('[a4/net] xhr mock delivery failed:', (e && e.message) || e); }
        }, XHR_MOCK_DELAY);
    }

    /* Cancelled XHR — native network-failure surface at status 0. */
    function scheduleXhrError(xhr, meta, source) {
        setTimeout(function () {
            try {
                const def = function (prop, value) {
                    try { Object.defineProperty(xhr, prop, { value: value, configurable: true }); }
                    catch (e) { /* sealed instance */ }
                };
                def('readyState', 4);
                def('status', 0);
                def('statusText', '');
                fire(xhr, 'readystatechange');
                fire(xhr, 'error');
                fire(xhr, 'loadend');
                if (trafficSubs.size) {
                    dispatchTraffic({
                        id: meta ? meta.id : 0, url: meta ? meta.url || '' : '', method: meta ? meta.method || 'GET' : 'GET',
                        kind: 'xhr', phase: 'error', source: source || 'veto',
                        errorName: 'Error', errorMessage: 'XHR failed',
                    });
                }
            } catch (e) { console.debug('[a4/net] xhr error delivery failed:', (e && e.message) || e); }
        }, 0);
    }

    /* Bounded body read (v4). Reads the CLONE's stream incrementally with
     * early cancel at MAX_BODY when a reader is available; falls back to
     * clone().text() for exotic realms. Dispatches:
     *   - onBody (text) when the response is ok and the body is within
     *     the cap — byte-stable with the v2/v3 contract;
     *   - onTraffic (response phase) for EVERY status — the forensic
     *     channel — with a truncated flag when the cap tripped.
     * A read that fails or overflows silently degrades (the v2
     * body-unreadable contract); truncation never breaks the caller. */
    function readCapped(res, meta) {
        const finish = function (text, truncated) {
            try {
                if (!truncated && res.ok && typeof text === 'string' && text) dispatch(text);
                if (trafficSubs.size) {
                    let ct = null;
                    try {
                        if (res.headers && typeof res.headers.get === 'function') ct = res.headers.get('content-type');
                    } catch (e) { /* header read locked */ }
                    dispatchTraffic({
                        id: meta.id, url: meta.url, method: meta.method, kind: 'fetch',
                        phase: 'response', body: typeof text === 'string' ? text.slice(0, MAX_BODY) : '',
                        status: (function () { try { return res.status; } catch (e) { return 0; } })(),
                        contentType: ct, truncated: !!truncated, source: 'network',
                    });
                }
            } catch (e) { /* hostile response surface */ }
        };
        try {
            const clone = (typeof res.clone === 'function') ? res.clone() : null;
            if (!clone) return;
            if (clone.body && typeof clone.body.getReader === 'function' && typeof TextDecoder === 'function') {
                const reader = clone.body.getReader();
                const dec = new TextDecoder();
                let text = '';
                let bytes = 0;
                let truncated = false;
                const step = function () {
                    return reader.read().then(function (r) {
                        if (r.done) return null;
                        const chunk = r.value;
                        text += dec.decode(chunk, { stream: true });
                        bytes += (chunk && chunk.byteLength) || 0;
                        if (bytes > MAX_BODY) {
                            truncated = true;
                            try { return reader.cancel().then(function () { return null; }); }
                            catch (e) { return null; }
                        }
                        return step();
                    });
                };
                step().then(function () {
                    text += dec.decode();
                    finish(text, truncated || text.length > MAX_BODY);
                }).catch(function () { /* body stream failed mid-read */ });
                return;
            }
            clone.text().then(function (t) {
                finish(t, typeof t === 'string' && t.length > MAX_BODY);
            }).catch(function () { /* body unreadable */ });
        } catch (e) { /* exotic clone surface */ }
    }

    function armRealm(target) {
        /* fetch — one wrap: request consult first, body tee after */
        try {
            const origFetch = target.fetch;
            let priorMark;
            try { priorMark = origFetch ? origFetch.__4ndro_net : undefined; } catch (e) { priorMark = undefined; }
            if (typeof origFetch === 'function' && !markIsCurrent(priorMark)) {
                const wrapped = function () {
                    try {
                        if (reqSubs.size || subs.size || trafficSubs.size || errSubs.size) {
                            let url = '', method = 'GET', body = null;
                            const a0 = arguments[0];
                            if (typeof a0 === 'string') url = a0;
                            else if (a0 && typeof a0 === 'object') {
                                if (typeof a0.url === 'string') {
                                    url = a0.url;
                                    method = String(a0.method || 'GET').toUpperCase() || 'GET';
                                    if (a0.body != null) body = a0.body;
                                } else { try { url = String(a0); } catch (e) { url = ''; } }
                            } else if (a0 != null) { url = String(a0); }
                            const init = arguments[1];
                            if (init && typeof init === 'object') {
                                if (init.method) method = String(init.method).toUpperCase() || method;
                                if (init.body != null) body = init.body;
                            }
                            const meta = { id: ++trafficSeq, url: url, method: method, kind: 'fetch' };
                            const req = { url: url, method: method, kind: 'fetch', body: body };
                            const verdict = consult(req);
                            if (verdict) {
                                if (verdict.veto) {
                                    dispatchTraffic({ id: meta.id, url: url, method: method, kind: 'fetch', phase: 'error', source: 'veto', errorName: 'TypeError', errorMessage: 'Failed to fetch' });
                                    return Promise.reject(new TypeError('Failed to fetch'));
                                }
                                if (verdict.respond) {
                                    const r = verdict.respond;
                                    const res = synthesize(r);
                                    if (res) {
                                        if (subs.size && typeof res.clone === 'function') {
                                            res.clone().text().then(function (t) {
                                                if (typeof t === 'string' && t && t.length <= MAX_BODY) dispatch(t);
                                            }).catch(function () { /* synthetic body unreadable */ });
                                        }
                                        if (trafficSubs.size) {
                                            dispatchTraffic({
                                                id: meta.id, url: url, method: method, kind: 'fetch', phase: 'response',
                                                body: r.body != null ? String(r.body).slice(0, MAX_BODY) : '',
                                                status: r.status || 200, contentType: r.contentType || null,
                                                truncated: false, source: 'respond',
                                            });
                                        }
                                        return Promise.resolve(res);
                                    }
                                    /* Response unavailable in this realm — a
                                     * vetoed request must never leak to the
                                     * network; degrade to a hard cancel. */
                                    dispatchTraffic({ id: meta.id, url: url, method: method, kind: 'fetch', phase: 'error', source: 'veto', errorName: 'TypeError', errorMessage: 'Failed to fetch' });
                                    return Promise.reject(new TypeError('Failed to fetch'));
                                }
                            }
                            /* body rewrite — only the init.body path is
                             * rewritable (Request objects are immutable; the
                             * per-script facades had the same boundary). A
                             * shallow init copy keeps the caller's object
                             * untouched (the v1.4.4-and-older facades mutated
                             * it in place). */
                            /* WO-01 round-4 (4-b F7): the native call is hoisted
                             * ABOVE the request event — a fetch invoked with
                             * invalid arguments throws SYNCHRONOUSLY (WebIDL
                             * TypeError), and the old order emitted a phantom
                             * request event for an exchange that never existed
                             * before the throw reached the caller (the catch's
                             * fallback path preserves native parity). Event
                             * order is unchanged for real exchanges: the
                             * response event only fires inside the tee's
                             * promise chain, and dispatchTraffic is
                             * per-subscriber-guarded so it cannot throw. */
                            const nativeP = (init && typeof init === 'object' && init.body != null && req.body !== init.body)
                                ? origFetch.call(this, arguments[0], Object.assign({}, init, { body: req.body }))
                                : origFetch.apply(this, arguments);
                            /* No decisive verdict — the exchange is real: the
                             * complete request event fires (body may be null;
                             * subscribers apply policy), then the tee. */
                            dispatchTraffic({ id: meta.id, url: url, method: method, kind: 'fetch', phase: 'request', body: body });
                            return tee(nativeP, meta);
                        }
                    } catch (e) { /* hostile args — defusing must never break the page */ }
                    return tee(origFetch.apply(this, arguments), null);
                };
                maskNative(wrapped, origFetch);
                markVer(wrapped);
                assignHook(target, 'fetch', wrapped);
            }
        } catch (e) { console.debug('[a4/net] fetch arm skipped:', (e && e.message) || e); }

        /* XHR — open stashes method/url per instance, send consults */
        try {
            const xo = target.XMLHttpRequest && target.XMLHttpRequest.prototype;
            let xoMark;
            try { xoMark = xo ? xo.__4ndro_net : undefined; } catch (e) { xoMark = undefined; }
            if (xo && typeof xo.send === 'function' && !markIsCurrent(xoMark)) {
                const origOpen = xo.open;
                if (typeof origOpen === 'function') {
                    const wrappedOpen = function (method, url) {
                        try {
                            const stash = { m: String(method || 'GET'), u: String(url || ''), id: 0 };
                            try {
                                Object.defineProperty(this, '__4ndro_req', { value: stash, configurable: true, writable: true, enumerable: false });
                            } catch (e) { this.__4ndro_req = stash; }
                        } catch (e) { /* non-compliant XHR shim */ }
                        return origOpen.apply(this, arguments);
                    };
                    maskNative(wrappedOpen, origOpen);
                    assignHook(xo, 'open', wrappedOpen);
                }
                const origSend = xo.send;
                const wrappedSend = function () {
                    const anySubs = reqSubs.size || subs.size || trafficSubs.size || errSubs.size;
                    let meta = null;
                    try {
                        if (anySubs) {
                            const stash = this.__4ndro_req;
                            const body = arguments.length > 0 ? arguments[0] : null;
                            const rid = ++trafficSeq;
                            if (stash) { try { stash.id = rid; } catch (e) { /* frozen stash */ } }
                            meta = { id: rid, url: stash ? stash.u : '', method: stash ? stash.m : 'GET', kind: 'xhr' };
                            const req = { url: meta.url, method: meta.method, kind: 'xhr', body: body };
                            const verdict = consult(req);
                            if (verdict) {
                                if (verdict.veto) { scheduleXhrError(this, meta, 'veto'); return; }
                                if (verdict.respond) { scheduleXhrMock(this, verdict.respond, meta); return; }
                            }
                            if (arguments.length > 0 && req.body !== body) arguments[0] = req.body; /* fall through: the tee must still see rewritten sends */
                            dispatchTraffic({ id: rid, url: meta.url, method: meta.method, kind: 'xhr', phase: 'request', body: body });
                        }
                    } catch (e) { /* non-compliant XHR shim */ }
                    try {
                        if (anySubs) {
                            const xhr = this;
                            xhr.addEventListener('load', function () {
                                try {
                                    const stash = xhr.__4ndro_req;
                                    let url = '';
                                    try { url = xhr.responseURL || (stash ? stash.u : '') || ''; } catch (e) { url = stash ? stash.u : ''; }
                                    let t = '';
                                    if (xhr.responseType === '' || xhr.responseType === 'text') t = xhr.responseText;
                                    else if (xhr.responseType === 'json' && xhr.response) t = JSON.stringify(xhr.response);
                                    if (subs.size && t && t.length <= MAX_BODY) dispatch(t);
                                    if (trafficSubs.size) {
                                        let status = 0; try { const s = xhr.status; if (typeof s === 'number') status = s; } catch (e) { /* locked */ }
                                        let ct = null;
                                        try { ct = (typeof xhr.getResponseHeader === 'function') ? xhr.getResponseHeader('content-type') : null; } catch (e) { /* locked */ }
                                        dispatchTraffic({
                                            id: stash ? stash.id : 0, url: url, method: stash ? stash.m : 'GET', kind: 'xhr',
                                            phase: 'response', body: t ? String(t).slice(0, MAX_BODY) : '',
                                            status: status, contentType: ct, responseType: xhr.responseType || '',
                                            truncated: t ? String(t).length > MAX_BODY : false, source: 'network',
                                        });
                                    }
                                } catch (e) { /* responseType-locked body */ }
                            }, { once: true });
                            if (trafficSubs.size || errSubs.size) {
                                xhr.addEventListener('error', function () {
                                    const stash = xhr.__4ndro_req;
                                    dispatchTraffic({
                                        id: (stash && stash.id) || (meta ? meta.id : 0),
                                        url: (stash ? stash.u : '') || (meta ? meta.url : ''),
                                        method: (stash ? stash.m : 'GET') || (meta ? meta.method : 'GET'),
                                        kind: 'xhr', phase: 'error', source: 'network',
                                        errorName: 'Error', errorMessage: 'XHR failed',
                                    });
                                }, { once: true });
                            }
                        }
                    } catch (e) { /* non-compliant XHR shim */ }
                    return origSend.apply(this, arguments);
                };
                maskNative(wrappedSend, origSend);
                assignHook(xo, 'send', wrappedSend);
                markOwn(xo);
            }
        } catch (e) { console.debug('[a4/net] xhr arm skipped:', (e && e.message) || e); }

        /* sendBeacon — veto/respond both swallow and report success (a
         * failed beacon makes pages retry over noisier channels); body
         * rewrites pass through; passed beacons surface a request event
         * (the complete-channel contract — beacons carry forensic signal
         * the observer family opted out of before the hub existed). */
        try {
            const nav = target.navigator;
            let bMark;
            try { bMark = (nav && nav.sendBeacon) ? nav.sendBeacon.__4ndro_net : undefined; } catch (e) { bMark = undefined; }
            if (nav && typeof nav.sendBeacon === 'function' && !markIsCurrent(bMark)) {
                const origBeacon = nav.sendBeacon;
                const wrappedBeacon = function () {
                    try {
                        if (reqSubs.size || trafficSubs.size) {
                            /* WO-01 round-2 (6-b F3): the request event carries
                             * the PRE-rewrite body — the same forensic contract
                             * as fetch and XHR request events (the event shows
                             * what the page SENT; a rewrite's wire effect is
                             * the response phase's story). The round-1 form
                             * dispatched req.body AFTER the consult mutation. */
                            const origBody = arguments.length > 1 ? arguments[1] : null;
                            const req = { url: String(arguments[0] || ''), method: 'POST', kind: 'beacon', body: origBody };
                            const verdict = consult(req);
                            if (verdict) {
                                /* WO-01 round-2 (6-b F3): a respond verdict now
                                 * fans the phantom response event the v4 header
                                 * contract promises (phase 'response', source
                                 * 'respond') — fetch and the XHR mock path
                                 * already fan it; the beacon path swallowed
                                 * the verdict with no forensic trace. A veto
                                 * stays a silent drop (return true = "queued")
                                 * — the defusal contract itself. */
                                if (verdict.respond && trafficSubs.size) {
                                    const r = verdict.respond;
                                    dispatchTraffic({
                                        id: ++trafficSeq, url: req.url, method: 'POST', kind: 'beacon', phase: 'response',
                                        body: r.body != null ? String(r.body).slice(0, MAX_BODY) : '',
                                        status: r.status || 200, contentType: r.contentType || null,
                                        truncated: false, source: 'respond',
                                    });
                                }
                                return true;
                            }
                            if (trafficSubs.size) {
                                dispatchTraffic({ id: ++trafficSeq, url: req.url, method: 'POST', kind: 'beacon', phase: 'request', body: origBody });
                            }
                            /* Body rewrites reach the wire only when the caller
                             * supplied a body to rewrite (boundary documented
                             * WO-01 round-2, 6-b F3/j): a {body} verdict on a
                             * bodyless beacon call is dropped at this boundary
                             * — the same class as fetch's init.body != null
                             * guard; rewrites never INVENT wire payloads. */
                            if (arguments.length > 1 && req.body !== origBody) {
                                return origBeacon.call(this, arguments[0], req.body);
                            }
                        }
                    } catch (e) { console.debug('[a4/net] beacon consult failed:', (e && e.message) || e); }
                    return origBeacon.apply(this, arguments);
                };
                maskNative(wrappedBeacon, origBeacon);
                markVer(wrappedBeacon);
                try { nav.sendBeacon = wrappedBeacon; } catch (e) { /* read-only navigator */ }
            }
        } catch (e) { console.debug('[a4/net] beacon arm skipped:', (e && e.message) || e); }
    }

    /* Body tee — the v2 single-read contract, extended (v4): the meta
     * threads the exchange id/url/method into readCapped, and a REAL
     * network failure consults the error recoverers — a pacifying
     * { respond } verdict replaces the rejection with a synthetic
     * response for the caller; hub vetoes never reach this path. */
    function tee(p, meta) {
        try {
            if (subs.size || trafficSubs.size || errSubs.size) {
                return p.then(function (res) {
                    if (res) readCapped(res, meta || { id: 0, url: '', method: 'GET', kind: 'fetch' });
                    return res;
                }, function (err) {
                    const name = (err && err.name) || 'Error';
                    const msg = (err && err.message) || String(err);
                    const m = meta || { id: 0, url: '', method: 'GET', kind: 'fetch' };
                    dispatchTraffic({ id: m.id, url: m.url, method: m.method, kind: 'fetch', phase: 'error', source: 'network', errorName: name, errorMessage: msg });
                    const fix = consultError({ id: m.id, url: m.url, method: m.method, kind: 'fetch', errorName: name, errorMessage: msg });
                    if (fix && fix.respond) {
                        const res = synthesize(fix.respond);
                        if (res) return res;
                    }
                    throw err;
                });
            }
        } catch (e) { /* exotic thenable */ }
        return p;
    }

    /* Full-channel surface check — a hub this copy may delegate to (or
     * leave owning the slot) must expose every v4 channel AND the v5
     * privileged transport (gmFetch). */
    function isFullHub(h) {
        return !!(h && typeof h.onBody === 'function' && typeof h.onRequest === 'function' &&
            typeof h.onTraffic === 'function' && typeof h.onError === 'function' &&
            typeof h.gmFetch === 'function' && typeof h.onNode === 'function');
    }

    /* Slot install — a strictly newer full-channel hub replaces the
     * slot; a same-version full hub is left alone (the caller already
     * delegated to it). */
    function installSlot(target) {
        try {
            const existing = target[SLOT];
            if (existing === api) return;
            if (existing && existing.version >= VERSION && isFullHub(existing)) return;
            Object.defineProperty(target, SLOT, {
                value: api, writable: false, enumerable: false, configurable: true,
            });
        } catch (e) { /* slot collision with a foreign script — local hub only */ }
    }

    /* ── v6: the DOM defuse channel ────────────────────────────────────
     * ONE kernel-owned MutationObserver per realm document; lazy arm on
     * the first onNode subscriber, disconnect when the last one leaves.
     * The fan is synchronous inside the callback — subscribers observe
     * in the SAME microtask a private observer would have delivered (the
     * defuse race is preserved, not debounced). The observer census
     * self-asserts the lazy-arm / disconnect / bounded / isolation
     * markers below; the smoke battery executes them. */
    function fanNode(mutations) {
        try {
            /* auto-propagate: inserted iframes receive the network wrap
             * set (idempotent, slot-aware; script-side propagators keep
             * working — double-arm is a no-op) */
            for (let i = 0; i < mutations.length; i++) {
                const added = mutations[i] && mutations[i].addedNodes;
                if (!added || !added.length) continue;
                for (let j = 0; j < added.length; j++) {
                    const n = added[j];
                    if (n && n.tagName === 'IFRAME' && n.contentWindow) {
                        try { api.propagate(n.contentWindow); } catch (e) { /* cross-origin or dead frame */ }
                    }
                }
            }
        } catch (e) { /* propagation must never break the fan */ }
        for (const [, fn] of nodeSubs) {
            try { fn(mutations.slice()); }
            catch (e) { console.debug('[a4/net] node subscriber failed:', (e && e.message) || e); }
        }
    }
    function armNodeObserver(target) {
        if (nodeObserver || !target || !target.document) return;
        try {
            const root = target.document.documentElement;
            if (!root || typeof MutationObserver !== 'function') return;
            nodeObserver = new MutationObserver(fanNode);
            nodeObserver.observe(root, {
                childList: true, subtree: true, attributes: true, attributeFilter: ['src'],
            });
        } catch (e) { console.debug('[a4/net] node observer arm skipped:', (e && e.message) || e); nodeObserver = null; }
    }
    function disarmNodeObserver() {
        if (!nodeObserver) return;
        try { nodeObserver.disconnect(); } catch (e) { /* already dead */ }
        nodeObserver = null;
    }

    const api = {
        version: VERSION,
        /* gmFetch(url, opts) -> Promise<{status, statusText, responseText,
         * responseHeaders, finalUrl, ...}>. Privileged GM transport with
         * hard timeout + transient-only bounded retry — see the v5 block
         * in the file header. Rejects with the typed NetError taxonomy
         * below (branch on .kind: timeout | http | transport | abort |
         * gm-unavailable). Served by this copy's own closure: never
         * re-routed to a co-installed hub owner (no realm state). */
        gmFetch: gmFetch,
        NetError: NetError,
        NetTimeoutError: NetTimeoutError,
        NetHttpError: NetHttpError,
        /* onBody(fn) -> unsubscribe. fn(text) receives every textual
         * response body captured in the page realm (ok fetch responses +
         * XHR text/json loads, real AND phantom), read once per response,
         * capped at 4 MB. A throwing subscriber is isolated — never
         * page-fatal.
         *
         * HUB DELEGATION: every script inlines its own copy of this
         * module, so module-local state would double-wrap the realm when
         * two consumers co-install. The first consumer to register
         * installs its api into the realm slot and therefore OWNS the
         * wraps; every later copy sees the slot here and delegates its
         * subscriptions to that hub — exactly one wrap set per realm,
         * no matter how many suite scripts carry the module. */
        onBody: function (fn) {
            if (typeof fn !== 'function') return function () {};
            const target = realm();
            if (target) {
                try {
                    const hub = target[SLOT];
                    if (hub && hub !== api && hub.version >= VERSION && isFullHub(hub)) {
                        return hub.onBody(fn);
                    }
                } catch (e) { /* unreadable slot — fall through to local hub */ }
            }
            if (subs.size >= MAX_SUBS) { console.warn('[a4/net] onBody registry full (' + MAX_SUBS + ') — subscription ignored (WO-01 F-14: silent no-op subscriptions concealed registry exhaustion)'); return function () {}; }
            const key = 'nb' + (++seq);
            subs.set(key, fn);
            if (target) {
                armRealm(target);
                installSlot(target);
            }
            return function () { subs.delete(key); };
        },
        /* onRequest(fn) -> unsubscribe. Request-time defusal — see the
         * v3 contract in the file header. Same hub-delegation rule as
         * onBody: the realm-slot owner serves every co-installed copy. */
        onRequest: function (fn) {
            if (typeof fn !== 'function') return function () {};
            const target = realm();
            if (target) {
                try {
                    const hub = target[SLOT];
                    if (hub && hub !== api && hub.version >= VERSION && isFullHub(hub)) {
                        return hub.onRequest(fn);
                    }
                } catch (e) { /* unreadable slot — fall through to local hub */ }
            }
            if (reqSubs.size >= MAX_SUBS) { console.warn('[a4/net] onRequest registry full (' + MAX_SUBS + ') — subscription ignored (WO-01 F-14)'); return function () {}; }
            const key = 'rq' + (++rseq);
            reqSubs.set(key, fn);
            if (target) {
                armRealm(target);
                installSlot(target);
            }
            return function () { reqSubs.delete(key); };
        },
        /* onTraffic(fn) -> unsubscribe. The structured observer channel —
         * see the v4 contract in the file header: complete request/
         * response/error events with phase-correlating ids, every fetch
         * status, phantom parity, truncated bodies flagged. Policy
         * belongs to subscribers; the hub reports what happened. */
        onTraffic: function (fn) {
            if (typeof fn !== 'function') return function () {};
            const target = realm();
            if (target) {
                try {
                    const hub = target[SLOT];
                    if (hub && hub !== api && hub.version >= VERSION && isFullHub(hub)) {
                        return hub.onTraffic(fn);
                    }
                } catch (e) { /* unreadable slot — fall through to local hub */ }
            }
            if (trafficSubs.size >= MAX_SUBS) { console.warn('[a4/net] onTraffic registry full (' + MAX_SUBS + ') — subscription ignored (WO-01 F-14)'); return function () {}; }
            const key = 'tf' + (++tseq);
            trafficSubs.set(key, fn);
            if (target) {
                armRealm(target);
                installSlot(target);
            }
            return function () { trafficSubs.delete(key); };
        },
        /* onError(fn) -> unsubscribe. Failure-time recovery, fetch-only —
         * see the v4 contract in the file header. fn(ev) may return
         * { respond: {...} } to pacify a REAL network failure into a
         * phantom response; hub vetoes are final and never consult
         * recoverers. */
        onError: function (fn) {
            if (typeof fn !== 'function') return function () {};
            const target = realm();
            if (target) {
                try {
                    const hub = target[SLOT];
                    if (hub && hub !== api && hub.version >= VERSION && isFullHub(hub)) {
                        return hub.onError(fn);
                    }
                } catch (e) { /* unreadable slot — fall through to local hub */ }
            }
            if (errSubs.size >= MAX_SUBS) { console.warn('[a4/net] onError registry full (' + MAX_SUBS + ') — subscription ignored (WO-01 F-14)'); return function () {}; }
            const key = 'er' + (++eseq);
            errSubs.set(key, fn);
            if (target) {
                armRealm(target);
                installSlot(target);
            }
            return function () { errSubs.delete(key); };
        },
        /* onNode(fn) -> unsubscribe. The DOM defuse channel — see the v6
         * contract in the file header: one kernel-owned observer per realm
         * document, lazy arm, synchronous fan in the insertion microtask,
         * per-subscriber record copies, throwing subscribers isolated.
         * The callback IS the script's defuse policy (the hub is plumbing);
         * observe-config widening is the hub's union, not the script's. */
        onNode: function (fn) {
            if (typeof fn !== 'function') return function () {};
            const target = realm();
            if (target) {
                try {
                    const hub = target[SLOT];
                    if (hub && hub !== api && hub.version >= VERSION && isFullHub(hub)) {
                        return hub.onNode(fn);
                    }
                } catch (e) { /* unreadable slot — fall through to local hub */ }
            }
            if (nodeSubs.size >= MAX_SUBS) { console.warn('[a4/net] onNode registry full (' + MAX_SUBS + ') — subscription ignored (WO-01 F-14)'); return function () {}; }
            const key = 'nd' + (++nseq);
            nodeSubs.set(key, fn);
            if (target) {
                armNodeObserver(target);
                installSlot(target);
            }
            return function () {
                nodeSubs.delete(key);
                if (nodeSubs.size === 0) disarmNodeObserver();
            };
        },
        /* propagate(target) -> armed. Arm the wrap set into an additional
         * realm (iframe propagation, or the userscript sandbox realm for
         * scripts that historically hooked both contexts). Idempotent
         * per target; a realm whose slot is owned by an equal-or-newer
         * full hub is left to that owner. Cross-origin targets are
         * safely inert (every step is guarded). Subscriptions are shared
         * across every realm this module's hub armed. */
        propagate: function (target) {
            try {
                if (!target || typeof target !== 'object') return false;
                /* Defer to the owner of OUR realm when we delegated our
                 * subscriptions to it: the owner's registries (which carry
                 * our subscriber) must serve the new realm, and the owner's
                 * propagate installs its own api as the target's slot so
                 * later copies delegate correctly. */
                const home = realm();
                if (home && home !== target) {
                    try {
                        const owner = home[SLOT];
                        if (owner && owner !== api && owner.version >= VERSION && isFullHub(owner) &&
                            typeof owner.propagate === 'function') {
                            return owner.propagate(target);
                        }
                    } catch (e) { /* unreadable — arm ourselves */ }
                }
                try {
                    const existing = target[SLOT];
                    if (existing && existing !== api && existing.version >= VERSION && isFullHub(existing)) return false;
                } catch (e) { /* unreadable — continue to arm */ }
                if (served && served.has(target)) return false; /* this hub already armed it */
                armRealm(target);
                installSlot(target);
                if (served) served.add(target);
                return true;
            } catch (e) { console.debug('[a4/net] propagate skipped:', (e && e.message) || e); return false; }
        },
        get subscriberCount() { return subs.size; },
        get requestSubscriberCount() { return reqSubs.size; },
        get trafficSubscriberCount() { return trafficSubs.size; },
        get errorSubscriberCount() { return errSubs.size; },
        get nodeSubscriberCount() { return nodeSubs.size; },
    };
    return api;
})();

// 6.0.0 (Stream Recorder Architecture): Absorbed hlsloader.com architecture
// natively inside m3u8++ (zero external server required): Dual-mode Normal
// HLS + Capture Mode (MSE MediaSource/SourceBuffer interception), Master
// playlist Quality/Audio/Subtitle picker, Boost parallel fetcher (1-6,
// default 3), Pause/Resume, Live DVR polling + Save current, WebCrypto
// AES-128-CBC decryption, lossless MPEG-TS->fMP4 ISO BMFF remuxer (with
// raw TS fallback), per-domain (Ignore discontinuity, Block live index) &
// global options, Suppress adding toggle, Retry without master, frozen
// __m3u8PlusApi bridge, while preserving thatwind proxy & Magnet Play.
// 5.1.3 (WO-01 round 13): storage round-trip riders. (1) The title
// handshake's orphan sweep — every timed-out or late-answered handshake
// leaked one top-title-* key into GM storage forever (the child deletes
// the key only on a correlated answer inside its 2 s bound; the writer
// in the top frame has no such bound). The top frame now sweeps
// top-title-* keys older than a minute, once per boot (13a-F07).
// (2) The panel's 'shown' toggle reads through a toBool — on a
// string-coercing manager the stored "false" is a truthy string, so
// !shown evaluated false and a hidden panel could never be shown again
// (13a-F08).
// 5.1.2 (suite v1.18.0, WO-01 round 10): the handshake + proxy hardening
// batch. (1) getTopTitle gains request-id correlation and a 2 s bound
// (10b F06/F07 — the cross-frame handshake resolved on ANY matching
// message, so two rapid [Download] clicks let item B carry item A's
// title, and a top frame that never answers hung the download() await
// forever while leaking one message listener per click; the responder
// echoes the request id, and mixed-version update windows degrade to an
// empty title, never a hang). (2) The duplicate shownUrls push retired
// (10b F08 — showVideo's url.href registration covers it). (3) The
// thatwind fetch proxy no longer re-proxies legitimate 204/206 responses
// and rethrows on Request-object invocations the GM transport cannot
// carry (10b F09).
// 5.1.1 (suite v1.12.0, WO-01 round 4): truth batch — the escapeHtml
// helper removed as dead code (zero call sites: showVideo renders through
// createElement/textContent since the TT migration; the G8 mitigation had
// no consumer left; 4-c F06, reconciled in RECONCILED_NAMES).
// 5.0.1 (suite v1.4.0): 3lectric-Glass universality pass — spec palette (rgba(10,19,26,α) · #00E5FF · #67E8F9 · #ff0055) · JetBrains Mono / Orbitron · 150ms ease-in-out · Ψ branding.


/* ═══ SUITE PROMOTION 5.0.0 ═══════════════════════════════════════════
 * m3u8++BETA v4.5 promoted: G1–G10 GUP gap-mitigation set + magnet-play relays are a strict superset of stable v4.4 (verified by diff + embedded changelog).
 * Retired duplicate: 4ndr0tools - m3u8++.user.js (uninstall it; this script is its superset).
 * Built by the 4ndr0666tools consolidation (canon assembly, GUP v5.3).
 * ═══════════════════════════════════════════════════════════════════════ */

/*
 * CHANGELOG v4.5 (GUP v5.3 audit — stepwise gap mitigation, superset over v4.4):
 *  G1  doM3U: resolve XHR-supplied relative and root-relative playlist URLs against
 *      location.href — previously threw "Invalid URL" (unhandled rejection) and silently
 *      dropped those playlists from the aggregator.
 *  G2  doM3U: fire-and-forget async capture now resolves internally (scoped console.debug)
 *      and the content-fetch fallback carries a 15s AbortController timeout.
 *  G3  doM3U: explicit typeof guard + one-time console.warn when the m3u8-parser @require
 *      failed to load, instead of a silent ReferenceError per capture.
 *  G4  thatwind proxy: GM_xmlhttpRequest transport now carries a hard 300s timeout plus
 *      ontimeout/onabort rejection handlers — the proxied fetch() promise can no longer
 *      hang forever.
 *  G5  thatwind proxy: synthetic Response gains .ok and .json() (fetch-compat surface).
 *  G6  mgmapi.message: optional type parameter ("success"/"error" accent border) — the
 *      "Link copied" call site already passed 'success', which was silently discarded.
 *  G7  mgmapi.download: openInTab fallback branch now returns the tab handle.
 *  G8  showVideo: all runtime interpolations into the item template are HTML-escaped
 *      (defense-in-depth; display byte-identical for normal URLs).
 *  G9  mgmapi.copyText: guarded host (document.body may be null at document-start).
 *  G10 XHR sniff interceptor: empty catch replaced with scoped console.debug logging.
 */

(function () {
    'use strict';

    /* [R3 createElement migration — suite v1.4.4] The Ψ glyph is built
     * through createElementNS (was a string SVG inside the bar template and
     * the play button). TT-immune by construction. */
    function buildPsiGlyph() {
        const NS = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", "0 0 128 128");
        svg.setAttribute("xmlns", NS);
        svg.setAttribute("style", "width: 100%; height: 100%;");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "var(--accent-cyan, #00E5FF)");
        svg.setAttribute("stroke-width", "3");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        const ring1 = document.createElementNS(NS, "path");
        ring1.setAttribute("class", "glyph-ring-1");
        ring1.setAttribute("d", "M 64,12 A 52,52 0 1 1 63.9,12 Z");
        ring1.setAttribute("stroke-dasharray", "21.78 21.78");
        ring1.setAttribute("stroke-width", "2");
        const ring2 = document.createElementNS(NS, "path");
        ring2.setAttribute("class", "glyph-ring-2");
        ring2.setAttribute("d", "M 64,20 A 44,44 0 1 1 63.9,20 Z");
        ring2.setAttribute("stroke-dasharray", "10 10");
        ring2.setAttribute("stroke-width", "1.5");
        ring2.setAttribute("opacity", "0.7");
        const hex = document.createElementNS(NS, "path");
        hex.setAttribute("class", "glyph-hex");
        hex.setAttribute("d", "M64 30 L91.3 47 L91.3 81 L64 98 L36.7 81 L36.7 47 Z");
        const psi = document.createElementNS(NS, "text");
        psi.setAttribute("x", "64");
        psi.setAttribute("y", "67");
        psi.setAttribute("text-anchor", "middle");
        psi.setAttribute("dominant-baseline", "middle");
        psi.setAttribute("fill", "var(--accent-cyan, #00E5FF)");
        psi.setAttribute("stroke", "none");
        psi.setAttribute("font-size", "56");
        psi.setAttribute("font-weight", "700");
        psi.setAttribute("font-family", "'Cinzel Decorative', serif");
        psi.textContent = "Ψ";
        svg.append(ring1, ring2, hex, psi);
        return svg;
    }

    const mgmapi = {
        addStyle(s) {
            let style = document.createElement("style");
            style.textContent = s;
            document.documentElement.appendChild(style);
        },
        async getValue(name, defaultVal) {
            return await ((typeof GM_getValue === "function") ? GM_getValue : GM.getValue)(name, defaultVal);
        },
        async setValue(name, value) {
            return await ((typeof GM_setValue === "function") ? GM_setValue : GM.setValue)(name, value);
        },
        async deleteValue(name) {
            return await ((typeof GM_deleteValue === "function") ? GM_deleteValue : GM.deleteValue)(name);
        },
        /* 5.1.3 (13a-F07): listValues — the orphan sweep's iterator; managers
         * without any list API keep the old behavior via the catch at the
         * sweep site. */
        async listValues() {
            if (typeof GM_listValues === "function") return GM_listValues();
            if (typeof GM !== "undefined" && GM && typeof GM.listValues === "function") return await GM.listValues();
            return [];
        },
        openInTab(url, open_in_background = false) {
            return ((typeof GM_openInTab === "function") ? GM_openInTab : GM.openInTab)(url, open_in_background);
        },
        xmlHttpRequest(details) {
            return ((typeof GM_xmlhttpRequest === "function") ? GM_xmlhttpRequest : GM.xmlHttpRequest)(details);
        },
        download(details) {

            if (typeof GM_download === "function") {
                this.message("\nDownloading, pay attention to the browser's download pop-up.", 3000);
                return GM_download(details);
            } else {
                // G7 (audit v4.5): return the fallback result — the GM_download branch returns its
                // control object, so the openInTab branch must not silently swallow its handle.
                return this.openInTab(details.url);
            }
        },
        copyText(text) {
            copyTextToClipboard(text);
            function copyTextToClipboard(text) {
                var copyFrom = document.createElement("textarea");
                copyFrom.textContent = text;
                // G9 (audit v4.5): the script runs at document-start where document.body may be
                // null — mirror message()'s guarded host so clipboard fallback never throws on boot.
                const host = document.body || document.documentElement;
                host.appendChild(copyFrom);
                copyFrom.select();
                document.execCommand('copy');
                copyFrom.blur();
                host.removeChild(copyFrom);
            }
        },
        message(text, disappearTime = 5000, type = "info") {
            const id = "f8243rd238-gm-message-panel";
            let p = document.querySelector(`#${id}`);
            if (!p) {
                p = document.createElement("div");
                p.id = id;
                p.style = `
                    position: fixed;
                    bottom: 20px;
                    right: 20px;
                    display: flex;
                    flex-direction: column;
                    align-items: end;
                    z-index: 999999999999999;
                `;
                (document.body || document.documentElement).appendChild(p);
            }
            let mdiv = document.createElement("div");
            mdiv.innerText = text;
            mdiv.style = `
                padding: 3px 8px;
                border-radius: 5px;
                background: black;
                box-shadow: #000 1px 2px 5px;
                margin-top: 10px;
                font-size: small;
                color: #fff;
                text-align: right;
            `;
            // G6 (audit v4.5): the "Link copied" call site already passed a 'success' type that the
            // old signature silently discarded. Type is now consumed: success/error get an accent
            // border; every pre-existing 2-arg call renders byte-identically (default "info").
            if (type === "success") {
                mdiv.style.borderLeft = "3px solid #00E5FF";
            } else if (type === "error") {
                mdiv.style.borderLeft = "3px solid #ff0055";
            }
            p.appendChild(mdiv);
            setTimeout(() => {
                p.removeChild(mdiv);
            }, disappearTime);
        }
    };

    if (location.host === "tools.thatwind.com" || location.host === "localhost:3000") {
        mgmapi.addStyle("#userscript-tip{display:none !important;}");

        const _fetch = unsafeWindow.fetch;
        unsafeWindow.fetch = async function (...args) {
            try {
                let response = await _fetch(...args);
                /* 5.1.2 (10b F09): 204 (empty) and 206 (range) are SUCCESS
                 * for the webapp's segment traffic — re-proxying them via
                 * GM dropped the Range headers and refetched whole bodies. */
                if (!(response.ok || response.status === 204 || response.status === 206)) throw new Error(response.status);
                return response;
            } catch (e) {
                /* 5.1.2 (10b F09): a Request-object invocation cannot be
                 * proxied — the GM transport takes a URL string; rethrow
                 * instead of handing it an object it would mangle. */
                if (args[0] && typeof args[0] === "object") throw e;
                if (args.length == 1) {
                    console.log(`Proxy request: ${args[0]}`);
                    return await new Promise((resolve, reject) => {
                        let referer = new URLSearchParams(location.hash.slice(1)).get("referer");
                        let headers = {};
                        if (referer) {
                            referer = new URL(referer);
                            headers = {
                                "origin": referer.origin,
                                "referer": referer.href
                            };
                        }
                        mgmapi.xmlHttpRequest({
                            method: "GET",
                            url: args[0],
                            responseType: 'arraybuffer',
                            headers,
                            // G4 (audit v4.5): hard timeout (D2/4.2) + terminal handlers for every
                            // transport outcome — previously a timed-out or aborted request left the
                            // proxied fetch() promise pending forever. 300s is deliberately generous
                            // because the webapp streams large media segments through this channel.
                            timeout: 300000,
                            onload(r) {
                                /* v5.1.4 (r18 R18-F16): text()/json() decode the
                                 * response BYTES. The request is issued with
                                 * responseType:'arraybuffer', so script
                                 * managers populate r.response and leave
                                 * r.responseText undefined — text() returned
                                 * undefined and json() threw SyntaxError on
                                 * every JSON-parsing webapp call (the G5
                                 * comment claimed json() worked; the bytes
                                 * say otherwise). TextDecoder decodes the
                                 * buffer (with a graceful fallback for the
                                 * streaming edge where a manager DOES
                                 * populate responseText), and blob() joins
                                 * the facade for parity with fetch's
                                 * Response surface. */
                                const decodeText = () => {
                                    if (typeof r.responseText === 'string') return r.responseText;
                                    if (r.response instanceof ArrayBuffer) return new TextDecoder().decode(r.response);
                                    if (r.response && r.response.byteLength != null) return new TextDecoder().decode(r.response);
                                    return '';
                                };
                                resolve({
                                    status: r.status,
                                    // G5 (audit v4.5): fetch-compat surface — .ok and .json() were
                                    // absent from the synthetic response, breaking webapp code that
                                    // branches on response.ok or parses JSON bodies.
                                    ok: r.status >= 200 && r.status < 300,
                                    headers: new Headers(r.responseHeaders.split("\n").filter(n => n).map(s => s.split(/:\s*/)).reduce((all, [a, b]) => { all[a] = b; return all; }, {})),
                                    async text() {
                                        return decodeText();
                                    },
                                    async json() {
                                        return JSON.parse(decodeText());
                                    },
                                    async arrayBuffer() {
                                        return r.response;
                                    },
                                    async blob() {
                                        return new Blob([r.response]);
                                    }
                                });
                            },
                            onerror() {
                                reject(new Error());
                            },
                            ontimeout() {
                                reject(new Error("proxy request timed out"));
                            },
                            onabort() {
                                reject(new Error("proxy request aborted"));
                            }
                        });
                    });
                } else {
                    throw e;
                }
            }
        }

        return;
    }


    window.addEventListener("message", async (e) => {
        if (e.data === "3j4t9uj349-gm-get-title" || (typeof e.data === "string" && e.data.startsWith("3j4t9uj349-gm-get-title:"))) {
            /* 5.1.2 (10b F07): the response echoes the request id when the
             * caller sent one — concurrent handshakes correlate. The legacy
             * exact-match shape still answers (a mixed-version window
             * degrades to an empty title at the caller's 2 s bound, never
             * a hang). */
            const reqId = (typeof e.data === "string" && e.data.startsWith("3j4t9uj349-gm-get-title:"))
                ? e.data.slice("3j4t9uj349-gm-get-title:".length) : "";
            let name = `top-title-${Date.now()}${reqId ? "-" + reqId : ""}`;
            await mgmapi.setValue(name, document.title);
            e.source.postMessage(reqId
                ? `3j4t9uj349-gm-top-title-name:${reqId}:${name}`
                : `3j4t9uj349-gm-top-title-name:${name}`, "*");
        }
    });

    /* 5.1.3 (13a-F07): the orphan sweep — see the changelog. Top frame only:
     * the writer that mints the keys lives there, and one sweeper per
     * window is enough (GM storage is shared across the script's frames). */
    if (window.top === window) {
        (async function sweepStaleTitleKeys() {
            try {
                const keys = await mgmapi.listValues();
                const cutoff = Date.now() - 60000;
                for (const k of keys) {
                    const m = String(k).match(/^top-title-(\d+)/);
                    if (m && Number(m[1]) < cutoff) {
                        try { await mgmapi.deleteValue(k); } catch (e) { console.debug("m3u8 interceptor: orphan sweep delete rejected:", e && e.message); /* best-effort */ }
                    }
                }
            } catch (e) { console.debug("m3u8 interceptor: orphan sweep unavailable (no listValues?):", e && e.message); /* managers without listValues keep the old behavior */ }
        })();
    }

    function getTopTitle() {
        /* 5.1.2 (10b F06/F07): request-id correlation + the 2 s bound. The
         * old handshake resolved on ANY matching message — two rapid
         * [Download] clicks registered two listeners and BOTH resolved on
         * the FIRST response (item B carried item A's title, or undefined
         * after the first deleteValue), and a top frame that never answers
         * (script not injected there / CSP) hung the await inside
         * download() forever, leaking one message listener per click. */
        const reqId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const PREFIX = "3j4t9uj349-gm-top-title-name:";
        let onMsg = null;
        const handshake = new Promise(resolve => {
            onMsg = async (e) => {
                if (typeof e.data !== "string" || !e.data.startsWith(PREFIX)) return;
                const body = e.data.slice(PREFIX.length);
                const sep = body.indexOf(":");
                if (sep === -1 || body.slice(0, sep) !== reqId) return; // not this request's answer
                window.removeEventListener("message", onMsg);
                const name = body.slice(sep + 1);
                await new Promise(r => setTimeout(r, 5));
                resolve(await mgmapi.getValue(name));
                mgmapi.deleteValue(name);
            };
            window.addEventListener("message", onMsg);
            window.top.postMessage(`3j4t9uj349-gm-get-title:${reqId}`, "*");
        });
        const bounded = Promise.race([
            handshake,
            new Promise(r => setTimeout(r, 2000)).then(() => ""),
        ]);
        /* the timeout arm must not strand the listener on a late answer —
         * removeEventListener is idempotent when onMsg already removed
         * itself on match. */
        bounded.finally(() => { if (onMsg) window.removeEventListener("message", onMsg); });
        return bounded;
    }


    {
        // v5.1.0 (suite v1.4.7): the bespoke Response.prototype.text wrap and
        // the XHR open/send taps are retired; the m3u8 sniffer rides
        // kernel/net.js onTraffic response events — one shared page-realm
        // wrap per co-install, instead of a universal script patching
        // Response.text + XMLHttpRequest on every page it meets (the exact
        // stacking surface the v1.4.3 sink census measured).
        //
        // Superset notes (GUP):
        // · The baseline text-wrap only saw bodies the page READ via
        //   .text() — playlists consumed through arrayBuffer()/stream()
        //   (hls.js does exactly this) were invisible. The hub's response
        //   phase sees every settled fetch regardless of how (or whether)
        //   the page reads the body.
        // · XHR response events keep the baseline's open-time URL shape
        //   (ev.url), which doM3U's own G1 base resolution (new URL(url,
        //   location.href)) has always handled — the fetch path's given-URL
        //   shape is symmetric with it (the baseline XHR path was always
        //   pre-redirect too, and the thatwind downloader refetches
        //   server-side).
        // · responseType-locked XHRs (arraybuffer/blob) yield empty hub
        //   bodies and are skipped — the G10 deliberate-interception
        //   outcome, minus the throwing responseText read.
        // · Phantom (defuser-responded) bodies arrive with source 'respond'
        //   — the baseline text-wrap saw those same bodies whenever the
        //   page read them, so sniffing them is parity, not new surface.
        // · The dev-proxy fetch path above (tools.thatwind.com /
        //   localhost:3000) stays the script's own: it is a GM transport
        //   re-dispatcher (custom origin/referer headers, non-200
        //   re-proxy), not an observer — outside the hub's veto/phantom/
        //   observe scope, same adjudication as Recon's WebSocket bridge.
        function checkContent(content) {
            if (content.trim().startsWith("#EXTM3U")) {
                return true;
            }
        }

        if (typeof __4NDR0_NET_API__ !== "undefined") __4NDR0_NET_API__.onTraffic((ev) => {
            if (ev.phase !== "response") return;
            try {
                const content = ev.body;
                if (content && checkContent(content)) {
                    doM3U({ url: ev.url || location.href, content });
                }
            } catch (e) {
                // G10 (audit v4.5): D6 deliberate-interception pattern — sniffing
                // failures must never break the host page, but they are logged for
                // diagnosis instead of being silently swallowed.
                console.debug("[m3u8++] traffic sniff skipped:", (e && e.message) || e);
            }
        });

        // v1.5.0 (suite, B.1): the media sweep is idle-parked — 1 h with no
        // new media URL parks it; media events (capture-phase) re-arm it,
        // so a video appearing after a long quiet stretch is still captured.
        let videoSweepTimer = null;
        let videoSweepIdle = 0;
        const armVideoSweep = () => {
            if (videoSweepTimer) return;
            videoSweepIdle = 0;
            videoSweepTimer = setInterval(() => {
                const before = shownUrls.length;
                doVideos();
                videoSweepIdle = shownUrls.length > before ? 0 : videoSweepIdle + 1;
                if (videoSweepIdle > 3600) {
                    clearInterval(videoSweepTimer);
                    videoSweepTimer = null;
                }
            }, 1000);
        };
        ["play", "playing", "loadeddata", "durationchange"].forEach((ev) =>
            document.addEventListener(ev, armVideoSweep, true));
        armVideoSweep();

    }

    // ========================================================================
    // STREAM RECORDER ARCHITECTURE (v6.0.0 — absorbed from hlsloader.com)
    // Client-side HLS/fMP4/TS recorder + MSE Capture Mode, zero external server
    // ========================================================================
    const PAGE_WIN = (typeof unsafeWindow !== "undefined") ? unsafeWindow : window;

    const DEFAULT_GLOBAL_OPTS = Object.freeze({ boost: 3, exportMode: "mp4" });
    const DEFAULT_DOMAIN_OPTS = Object.freeze({ ignoreDiscontinuity: false, blockLiveIndex: false });

    const RecSettings = (() => {
        const domainKey = `m3u8_domain_opts_${location.hostname || "default"}`;
        let globalOpts = { ...DEFAULT_GLOBAL_OPTS };
        let domainOpts = { ...DEFAULT_DOMAIN_OPTS };

        const clampBoost = (v) => {
            const n = Number(v);
            if (!Number.isFinite(n)) return 3;
            return Math.max(1, Math.min(6, Math.round(n)));
        };

        const load = async () => {
            try {
                const rawG = await mgmapi.getValue("m3u8_global_opts", null);
                if (rawG) {
                    const parsed = typeof rawG === "string" ? JSON.parse(rawG) : rawG;
                    globalOpts = {
                        boost: clampBoost(parsed.boost ?? DEFAULT_GLOBAL_OPTS.boost),
                        exportMode: parsed.exportMode === "ts" ? "ts" : "mp4"
                    };
                }
            } catch (e) { console.debug("[m3u8++] global opts load skipped:", e); }
            try {
                const rawD = await mgmapi.getValue(domainKey, null);
                if (rawD) {
                    const parsed = typeof rawD === "string" ? JSON.parse(rawD) : rawD;
                    domainOpts = {
                        ignoreDiscontinuity: !!parsed.ignoreDiscontinuity,
                        blockLiveIndex: !!parsed.blockLiveIndex
                    };
                }
            } catch (e) { console.debug("[m3u8++] domain opts load skipped:", e); }
        };

        const setGlobal = async (patch) => {
            globalOpts = {
                boost: clampBoost(patch.boost !== undefined ? patch.boost : globalOpts.boost),
                exportMode: (patch.exportMode !== undefined ? patch.exportMode : globalOpts.exportMode) === "ts" ? "ts" : "mp4"
            };
            await mgmapi.setValue("m3u8_global_opts", JSON.stringify(globalOpts));
            return { ...globalOpts };
        };

        const setDomain = async (patch) => {
            domainOpts = {
                ignoreDiscontinuity: patch.ignoreDiscontinuity !== undefined ? !!patch.ignoreDiscontinuity : domainOpts.ignoreDiscontinuity,
                blockLiveIndex: patch.blockLiveIndex !== undefined ? !!patch.blockLiveIndex : domainOpts.blockLiveIndex
            };
            await mgmapi.setValue(domainKey, JSON.stringify(domainOpts));
            return { ...domainOpts };
        };

        const resetGlobal = async () => setGlobal({ ...DEFAULT_GLOBAL_OPTS });
        const resetDomain = async () => setDomain({ ...DEFAULT_DOMAIN_OPTS });

        return {
            load,
            getGlobal: () => ({ ...globalOpts }),
            getDomain: () => ({ ...domainOpts }),
            setGlobal,
            setDomain,
            resetGlobal,
            resetDomain
        };
    })();

    // --- RFC 8216 Attribute List Parser ---
    function parseAttrList(str) {
        const out = {};
        const re = /([A-Z0-9-]+)=("([^"]*)"|[^,]*)/g;
        let m;
        while ((m = re.exec(str)) !== null) {
            out[m[1]] = m[3] !== undefined ? m[3] : m[2].trim();
        }
        return out;
    }

    function resolveUri(uri, baseUrl) {
        try { return new URL(uri, baseUrl).href; }
        catch (_) { return uri; }
    }

    function formatDuration(sec) {
        if (!Number.isFinite(sec) || sec <= 0) return "00:00";
        const s = Math.floor(sec);
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        const r = s % 60;
        const pad = (n) => String(n).padStart(2, "0");
        return h > 0 ? `${h}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
    }

    function formatMB(bytes) {
        return `${(Math.max(0, bytes || 0) / (1024 * 1024)).toFixed(1)}MB`;
    }

    function sanitizeFilename(name, ext) {
        const clean = String(name || "stream")
            .replace(/[\\/:*?"<>|\x00-\x1f]+/g, "_")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 120) || `stream_${Date.now()}`;
        return clean.toLowerCase().endsWith("." + ext) ? clean : `${clean}.${ext}`;
    }

    // --- Extended RFC 8216 Master & Media Playlist Parser ---
    function parseM3U8(text, baseUrl) {
        const lines = String(text || "").split(/\r?\n/);
        const variants = [];
        const audioTracks = [];
        const subtitleTracks = [];
        const segments = [];
        let isMaster = false;
        let isLive = true;
        let mediaSequence = 0;
        let targetDuration = 6;
        let initMap = null;
        let currentKey = null;
        let pendingStreamInf = null;
        let pendingDuration = null;
        let pendingByteRange = null;
        let pendingDiscontinuity = false;
        let lastByteEnd = 0;
        let totalDuration = 0;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            if (line.startsWith("#EXT-X-STREAM-INF:")) {
                isMaster = true;
                pendingStreamInf = parseAttrList(line.slice("#EXT-X-STREAM-INF:".length));
            } else if (line.startsWith("#EXT-X-MEDIA:")) {
                isMaster = true;
                const attrs = parseAttrList(line.slice("#EXT-X-MEDIA:".length));
                const entry = {
                    type: attrs.TYPE || "",
                    groupId: attrs["GROUP-ID"] || "",
                    name: attrs.NAME || attrs.LANGUAGE || "Track",
                    language: attrs.LANGUAGE || "",
                    isDefault: attrs.DEFAULT === "YES" || attrs.AUTOSELECT === "YES",
                    url: attrs.URI ? resolveUri(attrs.URI, baseUrl) : null
                };
                if (entry.type === "AUDIO") audioTracks.push(entry);
                else if (entry.type === "SUBTITLES") subtitleTracks.push(entry);
            } else if (line.startsWith("#EXT-X-TARGETDURATION:")) {
                const td = parseFloat(line.slice("#EXT-X-TARGETDURATION:".length));
                if (Number.isFinite(td) && td > 0) targetDuration = td;
            } else if (line.startsWith("#EXT-X-MEDIA-SEQUENCE:")) {
                const ms = parseInt(line.slice("#EXT-X-MEDIA-SEQUENCE:".length), 10);
                if (Number.isFinite(ms)) mediaSequence = ms;
            } else if (line.startsWith("#EXT-X-MAP:")) {
                const attrs = parseAttrList(line.slice("#EXT-X-MAP:".length));
                if (attrs.URI) {
                    initMap = {
                        url: resolveUri(attrs.URI, baseUrl),
                        byteRange: attrs.BYTERANGE || null
                    };
                }
            } else if (line.startsWith("#EXT-X-KEY:")) {
                const attrs = parseAttrList(line.slice("#EXT-X-KEY:".length));
                if (attrs.METHOD === "NONE") {
                    currentKey = null;
                } else if (attrs.METHOD) {
                    currentKey = {
                        method: attrs.METHOD,
                        url: attrs.URI ? resolveUri(attrs.URI, baseUrl) : null,
                        iv: attrs.IV || null
                    };
                }
            } else if (line.startsWith("#EXT-X-BYTERANGE:")) {
                const raw = line.slice("#EXT-X-BYTERANGE:".length).trim();
                const parts = raw.split("@");
                const len = parseInt(parts[0], 10);
                const offset = parts[1] !== undefined ? parseInt(parts[1], 10) : lastByteEnd;
                if (Number.isFinite(len) && Number.isFinite(offset)) {
                    pendingByteRange = { start: offset, end: offset + len - 1 };
                    lastByteEnd = offset + len;
                }
            } else if (line === "#EXT-X-DISCONTINUITY") {
                pendingDiscontinuity = true;
            } else if (line === "#EXT-X-ENDLIST") {
                isLive = false;
            } else if (line.startsWith("#EXTINF:")) {
                const durStr = line.slice("#EXTINF:".length).split(",")[0];
                const d = parseFloat(durStr);
                pendingDuration = Number.isFinite(d) ? d : 0;
            } else if (!line.startsWith("#")) {
                if (pendingStreamInf) {
                    const bw = parseInt(pendingStreamInf.BANDWIDTH || "0", 10) || 0;
                    const res = pendingStreamInf.RESOLUTION || "";
                    const height = res.includes("x") ? parseInt(res.split("x")[1], 10) || 0 : 0;
                    const labelParts = [];
                    if (height) labelParts.push(`${height}p`);
                    else if (res) labelParts.push(res);
                    if (bw) labelParts.push(`${(bw / 1000000).toFixed(2)} Mbps`);
                    variants.push({
                        url: resolveUri(line, baseUrl),
                        bandwidth: bw,
                        resolution: res,
                        height,
                        codecs: pendingStreamInf.CODECS || "",
                        audioGroup: pendingStreamInf.AUDIO || "",
                        subtitlesGroup: pendingStreamInf.SUBTITLES || "",
                        label: labelParts.join(" · ") || line.split("/").pop() || "Variant"
                    });
                    pendingStreamInf = null;
                } else if (pendingDuration !== null) {
                    const seq = mediaSequence + segments.length;
                    segments.push({
                        url: resolveUri(line, baseUrl),
                        duration: pendingDuration,
                        seq,
                        key: currentKey ? { ...currentKey } : null,
                        byteRange: pendingByteRange,
                        discontinuity: pendingDiscontinuity
                    });
                    totalDuration += pendingDuration;
                    pendingDuration = null;
                    pendingByteRange = null;
                    pendingDiscontinuity = false;
                }
            }
        }

        // Sort variants highest quality/bandwidth first (High = index 0, Low = last)
        variants.sort((a, b) => (b.height - a.height) || (b.bandwidth - a.bandwidth));

        return {
            baseUrl,
            isMaster,
            isLive: isMaster ? false : isLive,
            mediaSequence,
            targetDuration,
            duration: totalDuration,
            initMap,
            variants,
            audioTracks,
            subtitleTracks,
            segments
        };
    }

    // --- WebCrypto AES-128-CBC Segment Decryption (RFC 8216 §5.2) ---
    function deriveAesIv(ivHex, mediaSeq) {
        const iv = new Uint8Array(16);
        if (ivHex) {
            const hex = String(ivHex).replace(/^0x/i, "").padStart(32, "0").slice(-32);
            for (let i = 0; i < 16; i++) {
                iv[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16) || 0;
            }
            return iv;
        }
        const dv = new DataView(iv.buffer);
        const hi = Math.floor(mediaSeq / 0x100000000);
        const lo = mediaSeq >>> 0;
        dv.setUint32(8, hi, false);
        dv.setUint32(12, lo, false);
        return iv;
    }

    async function decryptSegment(cipherBytes, keyBytes, ivHex, mediaSeq) {
        const subtle = (typeof crypto !== "undefined" && crypto.subtle) ? crypto.subtle : null;
        if (!subtle) throw new Error("WebCrypto subtle API unavailable for AES-128 decryption");
        const keyBuf = keyBytes instanceof Uint8Array ? keyBytes : new Uint8Array(keyBytes);
        const dataBuf = cipherBytes instanceof Uint8Array ? cipherBytes : new Uint8Array(cipherBytes);
        const iv = deriveAesIv(ivHex, mediaSeq || 0);
        const cryptoKey = await subtle.importKey("raw", keyBuf, { name: "AES-CBC" }, false, ["decrypt"]);
        const plain = await subtle.decrypt({ name: "AES-CBC", iv }, cryptoKey, dataBuf);
        return new Uint8Array(plain);
    }

    // --- GM Transport with Origin/Referer + Exponential Retry ---
    function gmFetchBuffer(url, opts = {}) {
        const retries = opts.retries ?? 3;
        const timeout = opts.timeout ?? 45000;
        const headers = {
            origin: location.origin,
            referer: location.href,
            ...(opts.headers || {})
        };
        if (opts.byteRange) {
            headers.Range = `bytes=${opts.byteRange.start}-${opts.byteRange.end}`;
        }

        const attempt = (n) => new Promise((resolve, reject) => {
            mgmapi.xmlHttpRequest({
                method: "GET",
                url,
                responseType: "arraybuffer",
                headers,
                timeout,
                onload(r) {
                    if (r.status >= 200 && r.status < 300) {
                        const buf = r.response instanceof ArrayBuffer
                            ? new Uint8Array(r.response)
                            : new TextEncoder().encode(String(r.responseText || ""));
                        resolve(buf);
                    } else if (n > 0 && (r.status >= 500 || r.status === 429 || r.status === 0)) {
                        setTimeout(() => attempt(n - 1).then(resolve, reject), (retries - n + 1) * 500);
                    } else {
                        reject(new Error(`HTTP ${r.status} fetching ${url}`));
                    }
                },
                onerror() {
                    if (n > 0) setTimeout(() => attempt(n - 1).then(resolve, reject), (retries - n + 1) * 500);
                    else reject(new Error(`Network error fetching ${url}`));
                },
                ontimeout() {
                    if (n > 0) setTimeout(() => attempt(n - 1).then(resolve, reject), (retries - n + 1) * 500);
                    else reject(new Error(`Timeout fetching ${url}`));
                },
                onabort() {
                    reject(new Error("Request aborted"));
                }
            });
        });

        return attempt(retries);
    }

    async function gmFetchText(url) {
        const bytes = await gmFetchBuffer(url, { retries: 2, timeout: 20000 });
        return new TextDecoder("utf-8").decode(bytes);
    }

    // --- Lossless MPEG-TS -> fMP4 (ISO BMFF) Remuxer (Zero-Dependency) ---
    // Parses PAT/PMT/PES H.264 (AVC 0x1B) + AAC-ADTS (0x0F) into valid
    // ftyp + moov + moof + mdat without re-encoding. Returns { ok: false } on
    // unsupported codecs or non-TS input so callers fall back cleanly to .ts.
    const TsToMp4 = (() => {
        const concat = (arrays) => {
            let total = 0;
            for (const a of arrays) total += a.byteLength;
            const out = new Uint8Array(total);
            let off = 0;
            for (const a of arrays) { out.set(a, off); off += a.byteLength; }
            return out;
        };

        const u32 = (v) => new Uint8Array([(v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff]);
        const u16 = (v) => new Uint8Array([(v >>> 8) & 0xff, v & 0xff]);

        const box = (type, ...payloads) => {
            const body = concat(payloads);
            const size = 8 + body.byteLength;
            const out = new Uint8Array(size);
            out.set(u32(size), 0);
            for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
            out.set(body, 8);
            return out;
        };

        const fullBox = (type, version, flags, ...payloads) => {
            const vf = new Uint8Array([version & 0xff, (flags >>> 16) & 0xff, (flags >>> 8) & 0xff, flags & 0xff]);
            return box(type, vf, ...payloads);
        };

        const parsePts = (buf, off) => {
            if (off + 5 > buf.length) return 0;
            const p0 = (buf[off] & 0x0e) * 536870912; // << 29
            const p1 = (buf[off + 1] & 0xff) * 4194304; // << 22
            const p2 = (buf[off + 2] & 0xfe) * 16384; // << 14
            const p3 = (buf[off + 3] & 0xff) * 128; // << 7
            const p4 = (buf[off + 4] & 0xfe) >>> 1;
            return p0 + p1 + p2 + p3 + p4;
        };

        const splitAnnexB = (es) => {
            const nals = [];
            let i = 0;
            const n = es.length;
            const findStart = (pos) => {
                while (pos + 2 < n) {
                    if (es[pos] === 0 && es[pos + 1] === 0) {
                        if (es[pos + 2] === 1) return { idx: pos, len: 3 };
                        if (pos + 3 < n && es[pos + 2] === 0 && es[pos + 3] === 1) return { idx: pos, len: 4 };
                    }
                    pos++;
                }
                return null;
            };
            let cur = findStart(0);
            while (cur) {
                const start = cur.idx + cur.len;
                const next = findStart(start);
                const end = next ? next.idx : n;
                if (end > start) nals.push(es.subarray(start, end));
                cur = next;
            }
            return nals;
        };

        const parseAdtsFrames = (es) => {
            const frames = [];
            let i = 0;
            let config = null;
            let sampleRate = 44100;
            const RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
            while (i + 7 <= es.length) {
                if (es[i] !== 0xff || (es[i + 1] & 0xf0) !== 0xf0) { i++; continue; }
                const protectionAbsent = es[i + 1] & 0x01;
                const hdrLen = protectionAbsent ? 7 : 9;
                const profile = ((es[i + 2] >>> 6) & 0x03) + 1;
                const freqIdx = (es[i + 2] >>> 2) & 0x0f;
                const chanCfg = ((es[i + 2] & 0x01) << 2) | ((es[i + 3] >>> 6) & 0x03);
                const frameLen = ((es[i + 3] & 0x03) << 11) | (es[i + 4] << 3) | ((es[i + 5] >>> 5) & 0x07);
                if (frameLen < hdrLen || i + frameLen > es.length) break;
                if (!config) {
                    sampleRate = RATES[freqIdx] || 44100;
                    config = new Uint8Array([
                        ((profile << 3) | (freqIdx >>> 1)) & 0xff,
                        (((freqIdx & 1) << 7) | (chanCfg << 3)) & 0xff
                    ]);
                }
                frames.push(es.subarray(i + hdrLen, i + frameLen));
                i += frameLen;
            }
            return { frames, config, sampleRate };
        };

        function remuxTsToMp4(tsBytes) {
            try {
                const buf = tsBytes instanceof Uint8Array ? tsBytes : new Uint8Array(tsBytes);
                if (buf.length < 188) return { ok: false, reason: "too-short" };

                // Find first 0x47 sync byte
                let sync = -1;
                for (let i = 0; i < Math.min(buf.length, 376); i++) {
                    if (buf[i] === 0x47 && (i + 188 >= buf.length || buf[i + 188] === 0x47)) {
                        sync = i;
                        break;
                    }
                }
                if (sync < 0) return { ok: false, reason: "not-ts" };

                let pmtPid = -1;
                let videoPid = -1;
                let audioPid = -1;
                const videoPesList = [];
                const audioPesList = [];
                let curVideoChunks = [];
                let curAudioChunks = [];

                const flushPes = (chunks, outList) => {
                    if (!chunks.length) return;
                    const pes = concat(chunks);
                    chunks.length = 0;
                    if (pes.length < 9 || pes[0] !== 0 || pes[1] !== 0 || pes[2] !== 1) return;
                    const flags = pes[7];
                    const hdrLen = pes[8];
                    const payloadOff = 9 + hdrLen;
                    if (payloadOff >= pes.length) return;
                    const pts = (flags & 0x80) ? parsePts(pes, 9) : 0;
                    outList.push({ pts, data: pes.subarray(payloadOff) });
                };

                for (let pos = sync; pos + 188 <= buf.length; pos += 188) {
                    if (buf[pos] !== 0x47) continue;
                    const pusi = (buf[pos + 1] & 0x40) !== 0;
                    const pid = ((buf[pos + 1] & 0x1f) << 8) | buf[pos + 2];
                    const afc = (buf[pos + 3] >>> 4) & 0x03;
                    if (afc === 0 || afc === 2) continue;
                    let off = pos + 4;
                    if (afc === 3) {
                        const afLen = buf[off];
                        off += 1 + afLen;
                    }
                    if (off >= pos + 188) continue;
                    const payload = buf.subarray(off, pos + 188);

                    if (pid === 0x0000 && pusi) {
                        const ptr = payload[0];
                        const sec = payload.subarray(1 + ptr);
                        if (sec.length >= 12 && sec[0] === 0x00) {
                            const secLen = ((sec[1] & 0x0f) << 8) | sec[2];
                            const end = Math.min(sec.length, 3 + secLen - 4);
                            for (let k = 8; k + 4 <= end; k += 4) {
                                const progNum = (sec[k] << 8) | sec[k + 1];
                                if (progNum !== 0) {
                                    pmtPid = ((sec[k + 2] & 0x1f) << 8) | sec[k + 3];
                                    break;
                                }
                            }
                        }
                    } else if (pid === pmtPid && pusi) {
                        const ptr = payload[0];
                        const sec = payload.subarray(1 + ptr);
                        if (sec.length >= 12 && sec[0] === 0x02) {
                            const secLen = ((sec[1] & 0x0f) << 8) | sec[2];
                            const progInfoLen = ((sec[10] & 0x0f) << 8) | sec[11];
                            const end = Math.min(sec.length, 3 + secLen - 4);
                            let k = 12 + progInfoLen;
                            while (k + 5 <= end) {
                                const st = sec[k];
                                const ep = ((sec[k + 1] & 0x1f) << 8) | sec[k + 2];
                                const esInfoLen = ((sec[k + 3] & 0x0f) << 8) | sec[k + 4];
                                if (st === 0x1b && videoPid < 0) videoPid = ep; // H.264 / AVC
                                else if (st === 0x0f && audioPid < 0) audioPid = ep; // AAC ADTS
                                k += 5 + esInfoLen;
                            }
                        }
                    } else if (pid === videoPid) {
                        if (pusi) flushPes(curVideoChunks, videoPesList);
                        curVideoChunks.push(payload);
                    } else if (pid === audioPid) {
                        if (pusi) flushPes(curAudioChunks, audioPesList);
                        curAudioChunks.push(payload);
                    }
                }
                flushPes(curVideoChunks, videoPesList);
                flushPes(curAudioChunks, audioPesList);

                // Extract SPS, PPS, and AVCC length-prefixed samples
                let sps = null;
                let pps = null;
                const videoSamples = [];
                for (const pes of videoPesList) {
                    const nals = splitAnnexB(pes.data);
                    const sampleParts = [];
                    let isKeyframe = false;
                    for (const nal of nals) {
                        const nt = nal[0] & 0x1f;
                        if (nt === 7 && !sps) sps = nal;
                        else if (nt === 8 && !pps) pps = nal;
                        else if (nt === 5 || nt === 1) {
                            if (nt === 5) isKeyframe = true;
                            sampleParts.push(u32(nal.byteLength), nal);
                        }
                    }
                    if (sampleParts.length) {
                        videoSamples.push({ pts: pes.pts, key: isKeyframe, data: concat(sampleParts) });
                    }
                }

                // Extract AAC frames if present
                const audioSamples = [];
                let audioConfig = null;
                let audioSampleRate = 44100;
                for (const pes of audioPesList) {
                    const parsed = parseAdtsFrames(pes.data);
                    if (parsed.config && !audioConfig) {
                        audioConfig = parsed.config;
                        audioSampleRate = parsed.sampleRate;
                    }
                    for (const f of parsed.frames) {
                        audioSamples.push({ data: f });
                    }
                }

                if (!sps || !pps || !videoSamples.length) {
                    return { ok: false, reason: "no-avc-samples" };
                }

                // Build ISO BMFF ftyp + moov + moof + mdat
                const ftyp = box("ftyp",
                    new TextEncoder().encode("isom"),
                    u32(0x00000200),
                    new TextEncoder().encode("isomiso2avc1mp41")
                );

                const avcC = box("avcC", new Uint8Array([
                    1, sps[1] || 0x42, sps[2] || 0xc0, sps[3] || 0x1e, 0xff,
                    0xe1, (sps.length >>> 8) & 0xff, sps.length & 0xff, ...sps,
                    1, (pps.length >>> 8) & 0xff, pps.length & 0xff, ...pps
                ]));

                const avc1Body = new Uint8Array(78);
                avc1Body[7] = 1; // data_reference_index
                avc1Body[24] = 0x05; avc1Body[25] = 0x00; // width 1280 fallback
                avc1Body[26] = 0x02; avc1Body[27] = 0xd0; // height 720 fallback
                avc1Body[29] = 0x48; avc1Body[33] = 0x48; // 72 dpi
                avc1Body[41] = 1; avc1Body[75] = 0x18; avc1Body[76] = 0xff; avc1Body[77] = 0xff;
                const avc1 = box("avc1", avc1Body, avcC);

                const vStsd = fullBox("stsd", 0, 0, u32(1), avc1);
                const emptySt = (t) => fullBox(t, 0, 0, u32(0));
                const vStbl = box("stbl", vStsd, emptySt("stts"), emptySt("stsc"), fullBox("stsz", 0, 0, u32(0), u32(0)), emptySt("stco"));
                const urlBox = fullBox("url ", 0, 1);
                const dref = fullBox("dref", 0, 0, u32(1), urlBox);
                const dinf = box("dinf", dref);
                const vmhd = fullBox("vmhd", 0, 1, new Uint8Array(8));
                const vMinf = box("minf", vmhd, dinf, vStbl);
                const vHdlr = fullBox("hdlr", 0, 0, u32(0), new TextEncoder().encode("vide"), new Uint8Array(12), new TextEncoder().encode("VideoHandler\0"));
                const vMdhd = fullBox("mdhd", 0, 0, u32(0), u32(0), u32(90000), u32(0), u16(0x55c4), u16(0));
                const vMdia = box("mdia", vMdhd, vHdlr, vMinf);

                const tkhdBody = new Uint8Array(80);
                tkhdBody[11] = 1; // track_id = 1
                tkhdBody[36] = 0x00; tkhdBody[37] = 0x01; // unity matrix
                tkhdBody[52] = 0x00; tkhdBody[53] = 0x01;
                tkhdBody[68] = 0x40;
                tkhdBody[72] = 0x05; tkhdBody[76] = 0x02; tkhdBody[77] = 0xd0;
                const vTkhd = fullBox("tkhd", 0, 3, tkhdBody);
                const vTrak = box("trak", vTkhd, vMdia);

                const trexV = fullBox("trex", 0, 0, u32(1), u32(1), u32(3000), u32(0), u32(0));
                const traks = [vTrak];
                const trexs = [trexV];

                if (audioConfig && audioSamples.length) {
                    const esds = fullBox("esds", 0, 0, new Uint8Array([
                        0x03, 0x19, 0x00, 0x02, 0x00,
                        0x04, 0x11, 0x40, 0x15, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
                        0x05, 0x02, audioConfig[0], audioConfig[1],
                        0x06, 0x01, 0x02
                    ]));
                    const mp4aBody = new Uint8Array(28);
                    mp4aBody[7] = 1; mp4aBody[17] = 2; mp4aBody[19] = 16;
                    mp4aBody[24] = (audioSampleRate >>> 8) & 0xff; mp4aBody[25] = audioSampleRate & 0xff;
                    const mp4a = box("mp4a", mp4aBody, esds);
                    const aStsd = fullBox("stsd", 0, 0, u32(1), mp4a);
                    const aStbl = box("stbl", aStsd, emptySt("stts"), emptySt("stsc"), fullBox("stsz", 0, 0, u32(0), u32(0)), emptySt("stco"));
                    const smhd = fullBox("smhd", 0, 0, new Uint8Array(4));
                    const aMinf = box("minf", smhd, dinf, aStbl);
                    const aHdlr = fullBox("hdlr", 0, 0, u32(0), new TextEncoder().encode("soun"), new Uint8Array(12), new TextEncoder().encode("SoundHandler\0"));
                    const aMdhd = fullBox("mdhd", 0, 0, u32(0), u32(0), u32(audioSampleRate), u32(0), u16(0x55c4), u16(0));
                    const aMdia = box("mdia", aMdhd, aHdlr, aMinf);
                    const aTkhdBody = new Uint8Array(80);
                    aTkhdBody[11] = 2; aTkhdBody[32] = 0x01; // volume 1.0
                    aTkhdBody[37] = 0x01; aTkhdBody[53] = 0x01; aTkhdBody[68] = 0x40;
                    const aTkhd = fullBox("tkhd", 0, 3, aTkhdBody);
                    traks.push(box("trak", aTkhd, aMdia));
                    trexs.push(fullBox("trex", 0, 0, u32(2), u32(1), u32(1024), u32(0), u32(0)));
                }

                const mvhdBody = new Uint8Array(96);
                mvhdBody[10] = 0x03; mvhdBody[11] = 0xe8; // timescale 1000
                mvhdBody[17] = 0x01; // rate 1.0
                mvhdBody[20] = 0x01; // volume 1.0
                mvhdBody[33] = 0x01; mvhdBody[49] = 0x01; mvhdBody[64] = 0x40;
                mvhdBody[95] = traks.length + 1; // next_track_id
                const mvhd = fullBox("mvhd", 0, 0, mvhdBody);
                const mvex = box("mvex", ...trexs);
                const moov = box("moov", mvhd, ...traks, mvex);

                // Build video moof + mdat
                const vPayload = concat(videoSamples.map(s => s.data));
                const trunEntries = [];
                for (let i = 0; i < videoSamples.length; i++) {
                    const dur = (i + 1 < videoSamples.length && videoSamples[i + 1].pts > videoSamples[i].pts)
                        ? (videoSamples[i + 1].pts - videoSamples[i].pts)
                        : 3000;
                    trunEntries.push(u32(dur), u32(videoSamples[i].data.byteLength), u32(videoSamples[i].key ? 0x02000000 : 0x01010000));
                }
                const mfhd = fullBox("mfhd", 0, 0, u32(1));
                const tfhdV = fullBox("tfhd", 0, 0x020000, u32(1));
                const tfdtV = fullBox("tfdt", 0, 0, u32(0));
                const trunHeaderStub = fullBox("trun", 0, 0x000701, u32(videoSamples.length), u32(0), ...trunEntries);
                const trafV = box("traf", tfhdV, tfdtV, trunHeaderStub);
                const moofV = box("moof", mfhd, trafV);
                // Patch data_offset inside trun (moofV.byteLength + 8)
                const dataOff = moofV.byteLength + 8;
                const trunPos = moofV.byteLength - trunHeaderStub.byteLength;
                moofV[trunPos + 16] = (dataOff >>> 24) & 0xff;
                moofV[trunPos + 17] = (dataOff >>> 16) & 0xff;
                moofV[trunPos + 18] = (dataOff >>> 8) & 0xff;
                moofV[trunPos + 19] = dataOff & 0xff;
                const mdatV = box("mdat", vPayload);

                const parts = [ftyp, moov, moofV, mdatV];

                if (audioConfig && audioSamples.length) {
                    const aPayload = concat(audioSamples.map(s => s.data));
                    const aEntries = audioSamples.map(s => u32(s.data.byteLength));
                    const mfhdA = fullBox("mfhd", 0, 0, u32(2));
                    const tfhdA = fullBox("tfhd", 0, 0x020000, u32(2));
                    const tfdtA = fullBox("tfdt", 0, 0, u32(0));
                    const trunAStub = fullBox("trun", 0, 0x000201, u32(audioSamples.length), u32(0), ...aEntries);
                    const trafA = box("traf", tfhdA, tfdtA, trunAStub);
                    const moofA = box("moof", mfhdA, trafA);
                    const aDataOff = moofA.byteLength + 8;
                    const aTrunPos = moofA.byteLength - trunAStub.byteLength;
                    moofA[aTrunPos + 16] = (aDataOff >>> 24) & 0xff;
                    moofA[aTrunPos + 17] = (aDataOff >>> 16) & 0xff;
                    moofA[aTrunPos + 18] = (aDataOff >>> 8) & 0xff;
                    moofA[aTrunPos + 19] = aDataOff & 0xff;
                    parts.push(moofA, box("mdat", aPayload));
                }

                return { ok: true, bytes: concat(parts) };
            } catch (e) {
                console.debug("[m3u8++] TS->MP4 remux fallback to .ts:", e);
                return { ok: false, reason: (e && e.message) || "remux-error" };
            }
        }

        return { remuxTsToMp4, concat };
    })();

    // --- Trigger Browser Blob Download ---
    function saveBlobToDisk(bytes, mime, filename) {
        const blob = bytes instanceof Blob ? bytes : new Blob([bytes], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.style.display = "none";
        (document.body || document.documentElement).appendChild(a);
        a.click();
        setTimeout(() => {
            try { a.remove(); } catch (_) {}
            try { URL.revokeObjectURL(url); } catch (_) {}
        }, 5000);
        return { url, size: blob.size, filename, mime };
    }

    // --- Recording Job Controller (VOD Parallel Boost + Live DVR) ---
    const activeLiveJobs = new Set();

    function createJob(cfg) {
        let status = "idle"; // idle | running | paused | done | cancelled | error
        let paused = false;
        let cancelled = false;
        let pauseResolvers = [];
        let liveTimer = null;
        let initBytes = null;
        const collectedChunks = [];
        const seenSeqs = new Set();
        const keyCache = new Map();
        let totalBytes = 0;
        let totalDuration = 0;
        let doneCount = 0;
        let totalCount = 0;
        let isLive = false;

        const notify = (extra = {}) => {
            if (typeof cfg.onProgress === "function") {
                cfg.onProgress({
                    status,
                    done: doneCount,
                    total: totalCount,
                    bytes: totalBytes,
                    duration: totalDuration,
                    isLive,
                    ...extra
                });
            }
        };

        const waitIfPaused = () => {
            if (!paused) return Promise.resolve();
            return new Promise((r) => pauseResolvers.push(r));
        };

        const fetchKey = async (keyUrl) => {
            if (keyCache.has(keyUrl)) return keyCache.get(keyUrl);
            const kb = await gmFetchBuffer(keyUrl, { retries: 3, timeout: 20000 });
            keyCache.set(keyUrl, kb);
            return kb;
        };

        const fetchAndDecrypt = async (seg) => {
            let data = await gmFetchBuffer(seg.url, { byteRange: seg.byteRange });
            if (seg.key && seg.key.method === "AES-128" && seg.key.url) {
                const kb = await fetchKey(seg.key.url);
                data = await decryptSegment(data, kb, seg.key.iv, seg.seq);
            }
            return data;
        };

        const assembleOutput = () => {
            const ordered = collectedChunks.filter(Boolean);
            const combined = initBytes
                ? TsToMp4.concat([initBytes, ...ordered])
                : TsToMp4.concat(ordered);
            const exportMode = cfg.exportMode || RecSettings.getGlobal().exportMode;

            // Detect ISO BMFF / fMP4 (initMap or ftyp/styp/moov/moof box)
            const isFmp4 = !!initBytes || (
                combined.length >= 8 &&
                ["ftyp", "styp", "moov", "moof"].includes(
                    String.fromCharCode(combined[4], combined[5], combined[6], combined[7])
                )
            );
            if (isFmp4) {
                return { bytes: combined, ext: "mp4", mime: "video/mp4" };
            }

            // Detect MPEG-TS (0x47 sync byte)
            if (exportMode === "mp4" && combined.length >= 188 && combined[0] === 0x47) {
                const remuxed = TsToMp4.remuxTsToMp4(combined);
                if (remuxed.ok) {
                    return { bytes: remuxed.bytes, ext: "mp4", mime: "video/mp4" };
                }
            }
            return { bytes: combined, ext: "ts", mime: "video/mp2t" };
        };

        const saveCurrent = (baseName) => {
            const out = assembleOutput();
            if (!out.bytes.byteLength) return null;
            const filename = sanitizeFilename(baseName || cfg.filename || document.title, out.ext);
            saveBlobToDisk(out.bytes, out.mime, filename);
            return { ...out, filename };
        };

        const pause = () => {
            if (status !== "running") return;
            paused = true;
            status = "paused";
            notify();
        };

        const resume = () => {
            if (!paused) return;
            paused = false;
            status = "running";
            const rs = pauseResolvers.splice(0, pauseResolvers.length);
            rs.forEach((r) => r());
            notify();
        };

        const cancel = () => {
            cancelled = true;
            paused = false;
            if (liveTimer) { clearTimeout(liveTimer); liveTimer = null; }
            activeLiveJobs.delete(job);
            const rs = pauseResolvers.splice(0, pauseResolvers.length);
            rs.forEach((r) => r());
            status = "cancelled";
            notify();
        };

        const start = async () => {
            status = "running";
            cancelled = false;
            notify();

            let targetUrl = cfg.url;
            let text = cfg.initialContent || await gmFetchText(targetUrl);
            let parsed = parseM3U8(text, targetUrl);

            if (parsed.isMaster && parsed.variants.length) {
                const chosen = cfg.variantUrl
                    ? (parsed.variants.find(v => v.url === cfg.variantUrl) || parsed.variants[0])
                    : parsed.variants[0];
                targetUrl = chosen.url;
                text = await gmFetchText(targetUrl);
                parsed = parseM3U8(text, targetUrl);
            }

            const domainOpts = RecSettings.getDomain();
            if (parsed.isLive && domainOpts.blockLiveIndex) {
                status = "cancelled";
                notify({ message: "Blocked live index (domain setting)" });
                return { blocked: true, bytes: new Uint8Array(0), ext: "mp4", mime: "video/mp4" };
            }

            if (parsed.initMap && parsed.initMap.url) {
                initBytes = await gmFetchBuffer(parsed.initMap.url, { byteRange: parsed.initMap.byteRange });
                totalBytes += initBytes.byteLength;
            }

            isLive = parsed.isLive;
            const boost = Math.max(1, Math.min(6, Number(cfg.boost || RecSettings.getGlobal().boost || 3)));

            if (!isLive) {
                // VOD: parallel Boost worker pool
                const segs = domainOpts.ignoreDiscontinuity
                    ? parsed.segments.map(s => ({ ...s, discontinuity: false }))
                    : parsed.segments;
                totalCount = segs.length;
                collectedChunks.length = segs.length;
                let cursor = 0;

                const worker = async () => {
                    while (!cancelled) {
                        await waitIfPaused();
                        if (cancelled) return;
                        const idx = cursor++;
                        if (idx >= segs.length) return;
                        const seg = segs[idx];
                        const data = await fetchAndDecrypt(seg);
                        if (cancelled) return;
                        collectedChunks[idx] = data;
                        totalBytes += data.byteLength;
                        totalDuration += seg.duration || 0;
                        doneCount++;
                        notify();
                    }
                };

                await Promise.all(Array.from({ length: Math.min(boost, Math.max(1, segs.length)) }, worker));
                if (cancelled) return { cancelled: true, bytes: new Uint8Array(0), ext: "mp4", mime: "video/mp4" };

                // Optional subtitle sidecar download
                if (cfg.subtitleUrl) {
                    try {
                        const subText = await gmFetchText(cfg.subtitleUrl);
                        const subParsed = parseM3U8(subText, cfg.subtitleUrl);
                        const vttParts = [];
                        for (const s of subParsed.segments) {
                            vttParts.push(await gmFetchText(s.url));
                        }
                        if (vttParts.length) {
                            saveBlobToDisk(new TextEncoder().encode(vttParts.join("\n\n")), "text/vtt", sanitizeFilename(cfg.filename || document.title, "vtt"));
                        }
                    } catch (e) { console.debug("[m3u8++] subtitle download skipped:", e); }
                }

                status = "done";
                const out = assembleOutput();
                notify();
                return out;
            } else {
                // LIVE DVR: continuous poll loop until cancelled or #EXT-X-ENDLIST arrives
                activeLiveJobs.add(job);
                const ingest = async (pl) => {
                    for (const seg of pl.segments) {
                        if (cancelled) return;
                        await waitIfPaused();
                        if (cancelled) return;
                        if (seenSeqs.has(seg.seq)) continue;
                        seenSeqs.add(seg.seq);
                        totalCount++;
                        try {
                            const data = await fetchAndDecrypt(seg);
                            if (cancelled) return;
                            collectedChunks.push(data);
                            totalBytes += data.byteLength;
                            totalDuration += seg.duration || 0;
                            doneCount++;
                            notify();
                        } catch (e) {
                            console.debug("[m3u8++] live segment skipped:", e);
                        }
                    }
                };

                await ingest(parsed);
                while (!cancelled && parsed.isLive) {
                    const waitMs = Math.max(1500, Math.min(10000, Math.round((parsed.targetDuration || 4) * 1000)));
                    await new Promise((r) => { liveTimer = setTimeout(r, waitMs); });
                    liveTimer = null;
                    if (cancelled) break;
                    await waitIfPaused();
                    if (cancelled) break;
                    try {
                        const nextText = await gmFetchText(targetUrl);
                        parsed = parseM3U8(nextText, targetUrl);
                        await ingest(parsed);
                    } catch (e) {
                        console.debug("[m3u8++] live poll retry:", e);
                    }
                }
                activeLiveJobs.delete(job);
                status = cancelled ? "cancelled" : "done";
                const out = assembleOutput();
                notify();
                return out;
            }
        };

        const job = {
            start,
            pause,
            resume,
            cancel,
            saveCurrent,
            getStatus: () => ({ status, done: doneCount, total: totalCount, bytes: totalBytes, duration: totalDuration, isLive })
        };
        return job;
    }

    // --- Capture Mode: MSE MediaSource / SourceBuffer Interception ---
    const MseCaptureEngine = (() => {
        let enabled = false;
        let hooked = false;
        let nextTrackId = 1;
        const sbToTrack = new WeakMap();
        const tracks = [];
        const listeners = new Set();

        const emit = () => { listeners.forEach((fn) => { try { fn(getTracks()); } catch (_) {} }); };

        const ensureHooked = () => {
            if (hooked) return;
            const MS = PAGE_WIN.MediaSource;
            const SB = PAGE_WIN.SourceBuffer;
            if (!MS || !MS.prototype || !SB || !SB.prototype) return;
            hooked = true;

            const origAddSB = MS.prototype.addSourceBuffer;
            const origAppend = SB.prototype.appendBuffer;

            if (typeof origAddSB === "function") {
                MS.prototype.addSourceBuffer = function (mime) {
                    const sb = origAddSB.apply(this, arguments);
                    try {
                        const track = {
                            id: nextTrackId++,
                            mime: String(mime || "application/octet-stream"),
                            chunks: [],
                            totalBytes: 0,
                            createdAt: Date.now()
                        };
                        sbToTrack.set(sb, track);
                        if (enabled) {
                            tracks.push(track);
                            emit();
                        }
                    } catch (_) {}
                    return sb;
                };
            }

            if (typeof origAppend === "function") {
                SB.prototype.appendBuffer = function (data) {
                    if (enabled && data) {
                        try {
                            let track = sbToTrack.get(this);
                            if (!track) {
                                track = { id: nextTrackId++, mime: "video/mp4", chunks: [], totalBytes: 0, createdAt: Date.now() };
                                sbToTrack.set(this, track);
                                tracks.push(track);
                            } else if (!tracks.includes(track)) {
                                tracks.push(track);
                            }
                            const view = data instanceof ArrayBuffer
                                ? new Uint8Array(data).slice()
                                : (ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength).slice() : null);
                            if (view && view.byteLength) {
                                track.chunks.push(view);
                                track.totalBytes += view.byteLength;
                                emit();
                            }
                        } catch (_) {}
                    }
                    return origAppend.apply(this, arguments);
                };
            }
        };

        const setEnabled = (on) => {
            enabled = !!on;
            if (enabled) ensureHooked();
            emit();
        };

        const getTracks = () => tracks.map(t => ({
            id: t.id,
            mime: t.mime,
            chunks: t.chunks.length,
            totalBytes: t.totalBytes
        }));

        const saveTrack = (trackId, baseName) => {
            const t = tracks.find(x => x.id === trackId);
            if (!t || !t.chunks.length) return null;
            const isWebm = /webm/i.test(t.mime);
            const isAudio = /^audio\//i.test(t.mime);
            const ext = isWebm ? (isAudio ? "weba" : "webm") : (isAudio ? "m4a" : "mp4");
            const mime = t.mime.split(";")[0] || (isWebm ? "video/webm" : "video/mp4");
            const combined = TsToMp4.concat(t.chunks);
            const suffix = isAudio ? "_audio" : "_video";
            const filename = sanitizeFilename((baseName || document.title) + suffix, ext);
            return saveBlobToDisk(combined, mime, filename);
        };

        const clear = () => {
            tracks.length = 0;
            emit();
        };

        const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

        return {
            setEnabled,
            isEnabled: () => enabled,
            getTracks,
            saveTrack,
            clear,
            onChange
        };
    })();

    // ========================================================================
    // 3LECTRIC-GLASS STREAM RECORDER UI (100% createElement / TT-IMMUNE)
    // ========================================================================
    let suppressAdding = false;
    let optionsOpen = false;

    const rootDiv = document.createElement("div");
    rootDiv.style = `
        position: fixed;
        z-index: 9999999999999999;
        opacity: 0.96;
    `;
    rootDiv.style.display = "none";
    function ensureRootMounted() {
        const host = document.documentElement || document.body;
        if (host && !rootDiv.isConnected) host.appendChild(rootDiv);
    }
    ensureRootMounted();
    if (!rootDiv.isConnected) {
        window.addEventListener("DOMContentLoaded", ensureRootMounted, { once: true });
    }

    const shadowDOM = rootDiv.attachShadow({ mode: 'open' });
    const wrapper = document.createElement("div");
    wrapper.className = "m3u8-wrap";
    shadowDOM.appendChild(wrapper);

    const bar = document.createElement("div");
    bar.style = `
        text-align: right;
    `;
    const barSpan = document.createElement("span");
    barSpan.className = "number-indicator";
    barSpan.dataset.number = "0";
    barSpan.style.cssText = "display:inline-flex;width:50px;height:50px;background:transparent;padding:0;border-radius:100px;margin-bottom:5px;cursor:pointer;border:none;";
    barSpan.appendChild(buildPsiGlyph());
    bar.appendChild(barSpan);
    wrapper.appendChild(bar);

    // Drawer panel (holds Mode Switch, Options, Capture Tracks, HLS Items)
    const drawer = document.createElement("div");
    drawer.className = "sr-drawer";

    // Header bar: Normal | Capture switch, Suppress checkbox, Close LIVEs, Options
    const hdr = document.createElement("div");
    hdr.className = "sr-hdr";

    const modeBox = document.createElement("div");
    modeBox.className = "sr-mode";
    const normalBtn = document.createElement("button");
    normalBtn.className = "sr-pill active";
    normalBtn.textContent = "Normal";
    const captureBtn = document.createElement("button");
    captureBtn.className = "sr-pill";
    captureBtn.textContent = "Capture";
    modeBox.append(normalBtn, captureBtn);

    const suppressLbl = document.createElement("label");
    suppressLbl.className = "sr-chk";
    const suppressChk = document.createElement("input");
    suppressChk.type = "checkbox";
    const suppressTxt = document.createElement("span");
    suppressTxt.textContent = "Suppress";
    suppressLbl.append(suppressChk, suppressTxt);

    const closeLivesBtn = document.createElement("button");
    closeLivesBtn.className = "sr-btn sr-btn-danger";
    closeLivesBtn.textContent = "Close LIVEs";
    closeLivesBtn.style.display = "none";

    const optsBtn = document.createElement("button");
    optsBtn.className = "sr-btn";
    optsBtn.textContent = "Options";

    hdr.append(modeBox, suppressLbl, closeLivesBtn, optsBtn);
    drawer.appendChild(hdr);

    // Collapsible Options Pane (Domain + Global, mirroring hlsloader.com #option)
    const optsPane = document.createElement("div");
    optsPane.className = "sr-opts";
    optsPane.style.display = "none";

    const domRow = document.createElement("div");
    domRow.className = "sr-opt-group";
    const domTitle = document.createElement("div");
    domTitle.className = "sr-opt-title";
    domTitle.textContent = `Domain (${location.hostname || "local"})`;

    const ignDiscLbl = document.createElement("label");
    ignDiscLbl.className = "sr-chk";
    const ignDiscChk = document.createElement("input");
    ignDiscChk.type = "checkbox";
    const ignDiscTxt = document.createElement("span");
    ignDiscTxt.textContent = "Ignore discontinuity";
    ignDiscLbl.append(ignDiscChk, ignDiscTxt);

    const blkLiveLbl = document.createElement("label");
    blkLiveLbl.className = "sr-chk";
    const blkLiveChk = document.createElement("input");
    blkLiveChk.type = "checkbox";
    const blkLiveTxt = document.createElement("span");
    blkLiveTxt.textContent = "Block live index";
    blkLiveLbl.append(blkLiveChk, blkLiveTxt);

    const resetDomBtn = document.createElement("button");
    resetDomBtn.className = "sr-btn";
    resetDomBtn.textContent = "Reset Domain";
    domRow.append(domTitle, ignDiscLbl, blkLiveLbl, resetDomBtn);

    const globRow = document.createElement("div");
    globRow.className = "sr-opt-group";
    const globTitle = document.createElement("div");
    globTitle.className = "sr-opt-title";
    globTitle.textContent = "Global Export & Boost";

    const boostSel = document.createElement("select");
    boostSel.className = "sr-sel";
    for (let b = 1; b <= 6; b++) {
        const o = document.createElement("option");
        o.value = String(b);
        o.textContent = `Boost ${b}x`;
        boostSel.appendChild(o);
    }

    const expSel = document.createElement("select");
    expSel.className = "sr-sel";
    [["mp4", "MP4 (lossless remux)"], ["ts", "Raw TS (compat)"]].forEach(([val, lbl]) => {
        const o = document.createElement("option");
        o.value = val;
        o.textContent = lbl;
        expSel.appendChild(o);
    });

    const resetGlobBtn = document.createElement("button");
    resetGlobBtn.className = "sr-btn";
    resetGlobBtn.textContent = "Reset Global";
    globRow.append(globTitle, boostSel, expSel, resetGlobBtn);

    optsPane.append(domRow, globRow);
    drawer.appendChild(optsPane);

    // Capture Mode Track List
    const captureList = document.createElement("div");
    captureList.className = "sr-cap-list";
    captureList.style.display = "none";
    drawer.appendChild(captureList);

    // Detected HLS / Video Items List
    const itemsList = document.createElement("div");
    itemsList.className = "sr-items";
    drawer.appendChild(itemsList);

    wrapper.appendChild(drawer);

    const style = document.createElement("style");
    style.textContent = `
        .m3u8-wrap {
            font-family: 'JetBrains Mono', monospace;
            color: #e6f7ff;
        }
        .number-indicator {
            position: relative;
        }
        .number-indicator::after {
            content: attr(data-number);
            position: absolute;
            bottom: 0;
            right: 0;
            color: #00E5FF;
            font-size: 14px;
            font-weight: bold;
            background: rgba(10, 19, 26, 0.95);
            border: 1px solid rgba(0, 229, 255, 0.45);
            border-radius: 10px;
            padding: 2px 6px;
        }
        .sr-drawer {
            min-width: 390px;
            max-width: 560px;
            max-height: 70vh;
            overflow-y: auto;
            background: rgba(10, 19, 26, 0.95);
            border: 1px solid rgba(0, 229, 255, 0.35);
            border-radius: 8px;
            box-shadow: 0 8px 28px rgba(0, 0, 0, 0.72), 0 0 12px rgba(0, 229, 255, 0.16);
            padding: 8px;
            transition: opacity 150ms ease-in-out, transform 150ms ease-in-out;
        }
        .sr-hdr {
            display: flex;
            align-items: center;
            gap: 6px;
            padding-bottom: 6px;
            margin-bottom: 6px;
            border-bottom: 1px solid rgba(0, 229, 255, 0.2);
            flex-wrap: wrap;
        }
        .sr-mode {
            display: inline-flex;
            border: 1px solid rgba(0, 229, 255, 0.35);
            border-radius: 5px;
            overflow: hidden;
        }
        .sr-pill {
            background: transparent;
            color: #9bc7d4;
            border: none;
            padding: 3px 8px;
            font-size: 11px;
            font-family: 'JetBrains Mono', monospace;
            cursor: pointer;
            transition: background 150ms ease-in-out, color 150ms ease-in-out;
        }
        .sr-pill.active {
            background: rgba(0, 229, 255, 0.22);
            color: #00E5FF;
            font-weight: 700;
        }
        .sr-chk {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 11px;
            color: #bfefff;
            cursor: pointer;
        }
        .sr-btn {
            background: rgba(0, 229, 255, 0.12);
            color: #00E5FF;
            border: 1px solid rgba(0, 229, 255, 0.35);
            border-radius: 4px;
            padding: 2px 7px;
            font-size: 11px;
            font-family: 'JetBrains Mono', monospace;
            cursor: pointer;
            transition: background 150ms ease-in-out, color 150ms ease-in-out;
        }
        .sr-btn:hover {
            background: rgba(103, 232, 249, 0.28);
            color: #67E8F9;
        }
        .sr-btn-danger {
            color: #ff0055;
            border-color: rgba(255, 0, 85, 0.5);
            background: rgba(255, 0, 85, 0.12);
        }
        .sr-btn-danger:hover {
            background: rgba(255, 0, 85, 0.28);
            color: #ff4d88;
        }
        .sr-sel {
            background: rgba(10, 19, 26, 0.95);
            color: #e6f7ff;
            border: 1px solid rgba(0, 229, 255, 0.35);
            border-radius: 4px;
            padding: 2px 5px;
            font-size: 11px;
            font-family: 'JetBrains Mono', monospace;
        }
        .sr-opts {
            padding: 6px;
            margin-bottom: 6px;
            border: 1px solid rgba(0, 229, 255, 0.2);
            border-radius: 6px;
            background: rgba(6, 12, 18, 0.85);
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        .sr-opt-group {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 8px;
        }
        .sr-opt-title {
            width: 100%;
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: #67E8F9;
        }
        .m3u8-item {
            color: #e6f7ff;
            margin-bottom: 6px;
            display: flex;
            flex-direction: column;
            gap: 5px;
            background: rgba(14, 26, 36, 0.92);
            border: 1px solid rgba(0, 229, 255, 0.22);
            padding: 6px 8px;
            border-radius: 6px;
            font-size: 12px;
            user-select: none;
            transition: border-color 150ms ease-in-out;
        }
        .m3u8-item:hover {
            border-color: rgba(0, 229, 255, 0.55);
        }
        .sr-row {
            display: flex;
            align-items: center;
            gap: 6px;
            flex-wrap: wrap;
        }
        .sr-badge {
            font-size: 10px;
            font-weight: 700;
            padding: 1px 5px;
            border-radius: 3px;
            background: rgba(0, 229, 255, 0.2);
            color: #00E5FF;
        }
        .sr-badge-live {
            background: rgba(255, 0, 85, 0.25);
            color: #ff0055;
        }
        .copy-link {
            cursor: pointer;
            max-width: 210px;
            text-overflow: ellipsis;
            white-space: nowrap;
            overflow: hidden;
            color: #bfefff;
        }
        .copy-link:active {
            color: #67E8F9;
        }
        .download-btn:hover {
            text-decoration: underline;
        }
        .download-btn:active {
            opacity: 0.9;
        }
        .sr-meta {
            margin-left: auto;
            font-size: 11px;
            color: #8cc2d4;
        }
        .sr-bar-track {
            width: 100%;
            height: 4px;
            background: rgba(255, 255, 255, 0.08);
            border-radius: 2px;
            overflow: hidden;
        }
        .sr-bar-fill {
            height: 100%;
            width: 0%;
            background: linear-gradient(90deg, #00E5FF, #67E8F9);
            transition: width 150ms ease-in-out;
        }
        .sr-empty {
            font-size: 11px;
            color: #8cc2d4;
            text-align: center;
            padding: 10px 6px;
        }
        [data-shown="false"] {
            opacity: 0.85;
            zoom: 0.85;
        }
        [data-shown="false"]:hover {
            opacity: 1;
        }
        [data-shown="false"] .sr-drawer {
            display: none;
        }
    `;
    wrapper.appendChild(style);

    // Wire Header & Options Controls
    const syncOptionsUI = () => {
        const g = RecSettings.getGlobal();
        const d = RecSettings.getDomain();
        boostSel.value = String(g.boost);
        expSel.value = g.exportMode;
        ignDiscChk.checked = d.ignoreDiscontinuity;
        blkLiveChk.checked = d.blockLiveIndex;
    };

    const renderCaptureList = () => {
        while (captureList.firstChild) captureList.removeChild(captureList.firstChild);
        const tracks = MseCaptureEngine.getTracks();
        if (!tracks.length) {
            const empty = document.createElement("div");
            empty.className = "sr-empty";
            empty.textContent = "Capture Mode active — play the video to intercept MSE buffers.";
            captureList.appendChild(empty);
            return;
        }
        const topBar = document.createElement("div");
        topBar.className = "sr-row";
        const clearBtn = document.createElement("button");
        clearBtn.className = "sr-btn sr-btn-danger";
        clearBtn.textContent = "Clear Capture";
        clearBtn.addEventListener("click", () => MseCaptureEngine.clear());
        topBar.appendChild(clearBtn);
        captureList.appendChild(topBar);

        for (const t of tracks) {
            const card = document.createElement("div");
            card.className = "m3u8-item";
            const row = document.createElement("div");
            row.className = "sr-row";
            const badge = document.createElement("span");
            badge.className = "sr-badge";
            badge.textContent = "CAP";
            const label = document.createElement("span");
            label.className = "copy-link";
            label.textContent = t.mime;
            label.title = t.mime;
            const meta = document.createElement("span");
            meta.className = "sr-meta";
            meta.textContent = `${formatMB(t.totalBytes)} · ${t.chunks} chunks`;
            const saveBtn = document.createElement("button");
            saveBtn.className = "sr-btn";
            saveBtn.textContent = "Save";
            saveBtn.addEventListener("click", async () => {
                const title = (await getTopTitle()) || document.title;
                const saved = MseCaptureEngine.saveTrack(t.id, title);
                if (saved) mgmapi.message(`Saved ${saved.filename}`, 3000, "success");
            });
            row.append(badge, label, meta, saveBtn);
            card.appendChild(row);
            captureList.appendChild(card);
        }
    };

    MseCaptureEngine.onChange(() => {
        if (MseCaptureEngine.isEnabled()) {
            rootDiv.style.display = "block";
            renderCaptureList();
        }
    });

    let userDisabledCapture = false;

    function tryAutoEnableCapture(reason) {
        if (userDisabledCapture || MseCaptureEngine.isEnabled()) return;
        if (typeof PAGE_WIN.MediaSource !== "function") return;
        MseCaptureEngine.setEnabled(true);
        captureBtn.classList.add("active");
        normalBtn.classList.remove("active");
        captureList.style.display = "block";
        ensureRootMounted();
        rootDiv.style.display = "block";
        wrapper.setAttribute("data-shown", "true");
        renderCaptureList();
        mgmapi.message("Capture Mode ON (" + (reason || "MSE detected") + ")", 3000, "success");
    }

    // Hook URL.createObjectURL(MediaSource) early so MseCaptureEngine arms BEFORE
    // the first addSourceBuffer/appendBuffer init segment is pushed (e.g. mega.nz).
    try {
        const PageURL = PAGE_WIN.URL;
        if (PageURL && typeof PageURL.createObjectURL === "function" && !PageURL.createObjectURL.__m3u8MseHooked) {
            const origCreateObjectURL = PageURL.createObjectURL;
            const wrappedCreateObjectURL = function (obj) {
                try {
                    if (obj && typeof PAGE_WIN.MediaSource === "function" && obj instanceof PAGE_WIN.MediaSource) {
                        tryAutoEnableCapture("MSE stream detected");
                    }
                } catch (_) {}
                return origCreateObjectURL.apply(this, arguments);
            };
            try { Object.defineProperty(wrappedCreateObjectURL, "__m3u8MseHooked", { value: true }); } catch (_) {}
            try {
                PageURL.createObjectURL = wrappedCreateObjectURL;
            } catch (_) {
                Object.defineProperty(PageURL, "createObjectURL", {
                    value: wrappedCreateObjectURL,
                    writable: true,
                    configurable: true,
                });
            }
        }
    } catch (_) { /* non-configurable URL.createObjectURL — fall back to doVideos() */ }

    normalBtn.addEventListener("click", () => {
        userDisabledCapture = true;
        MseCaptureEngine.setEnabled(false);
        normalBtn.classList.add("active");
        captureBtn.classList.remove("active");
        captureList.style.display = "none";
        itemsList.style.display = "block";
    });

    captureBtn.addEventListener("click", () => {
        userDisabledCapture = false;
        MseCaptureEngine.setEnabled(true);
        captureBtn.classList.add("active");
        normalBtn.classList.remove("active");
        captureList.style.display = "block";
        renderCaptureList();
        mgmapi.message("Capture Mode ON — play video to record MSE buffers", 3000, "success");
    });

    suppressChk.addEventListener("change", () => { suppressAdding = !!suppressChk.checked; });

    closeLivesBtn.addEventListener("click", () => {
        for (const j of [...activeLiveJobs]) j.cancel();
        closeLivesBtn.style.display = "none";
        mgmapi.message("Closed all active LIVE recordings", 2500, "info");
    });

    optsBtn.addEventListener("click", () => {
        optionsOpen = !optionsOpen;
        optsPane.style.display = optionsOpen ? "flex" : "none";
    });

    ignDiscChk.addEventListener("change", () => RecSettings.setDomain({ ignoreDiscontinuity: ignDiscChk.checked }));
    blkLiveChk.addEventListener("change", () => RecSettings.setDomain({ blockLiveIndex: blkLiveChk.checked }));
    boostSel.addEventListener("change", () => RecSettings.setGlobal({ boost: Number(boostSel.value) }));
    expSel.addEventListener("change", () => RecSettings.setGlobal({ exportMode: expSel.value }));
    resetDomBtn.addEventListener("click", async () => { await RecSettings.resetDomain(); syncOptionsUI(); mgmapi.message("Domain defaults restored", 2000, "success"); });
    resetGlobBtn.addEventListener("click", async () => { await RecSettings.resetGlobal(); syncOptionsUI(); mgmapi.message("Global defaults restored", 2000, "success"); });

    const barBtn = bar.querySelector(".number-indicator");
    rootDiv.style.top = "10px";
    rootDiv.style.right = "10px";

    function forceShowUI() {
        ensureRootMounted();
        rootDiv.style.display = "block";
        wrapper.setAttribute("data-shown", "true");
    }

    (async function () {
        await RecSettings.load();
        syncOptionsUI();

        /* 5.1.3 (13a-F08): toBool at the read — on a string-coercing manager
         * the stored "false" is a truthy string, so !shown evaluated false
         * and a hidden panel could never be shown again. */
        let shown = await mgmapi.getValue("shown", true);
        shown = (shown === true || shown === 1 || shown === "1" || shown === "true");
        wrapper.setAttribute("data-shown", shown);

        let x = await mgmapi.getValue("x", 10);
        let y = await mgmapi.getValue("y", 10);

        x = Math.min(innerWidth - 50, x);
        y = Math.min(innerHeight - 50, y);

        if (x < 0) x = 0;
        if (y < 0) y = 0;

        rootDiv.style.top = `${y}px`;
        rootDiv.style.right = `${x}px`;

        barBtn.addEventListener("mousedown", e => {
            let startX = e.pageX;
            let startY = e.pageY;
            let moved = false;

            let mousemove = e => {
                let offsetX = e.pageX - startX;
                let offsetY = e.pageY - startY;
                if (moved || (Math.abs(offsetX) + Math.abs(offsetY)) > 5) {
                    moved = true;
                    rootDiv.style.top = `${y + offsetY}px`;
                    rootDiv.style.right = `${x - offsetX}px`;
                }
            };
            let mouseup = e => {
                let offsetX = e.pageX - startX;
                let offsetY = e.pageY - startY;

                if (moved) {
                    x -= offsetX;
                    y += offsetY;
                    mgmapi.setValue("x", x);
                    mgmapi.setValue("y", y);
                } else {
                    shown = !shown;
                    mgmapi.setValue("shown", shown);
                    wrapper.setAttribute("data-shown", shown);
                }
                removeEventListener("mousemove", mousemove);
                removeEventListener("mouseup", mouseup);
            };
            addEventListener("mousemove", mousemove);
            addEventListener("mouseup", mouseup);
        });
    })();

    try {
        const _regMenu = (typeof GM_registerMenuCommand === "function")
            ? GM_registerMenuCommand
            : (typeof GM !== "undefined" && GM && typeof GM.registerMenuCommand === "function")
                ? GM.registerMenuCommand.bind(GM)
                : null;
        if (_regMenu) {
            _regMenu("Show m3u8++ UI", forceShowUI);
            _regMenu("Scan current page for media", () => {
                forceShowUI();
                doVideos();
                if (!shownUrls.length) mgmapi.message("No media found on this page", 2500, "info");
                else mgmapi.message(`Showing ${shownUrls.length} media item(s)`, 2500, "success");
            });
        }
    } catch (e) { /* menu registration failed — non-critical */ }

    let count = 0;
    let shownUrls = [];

    function collectVideoElements(root = document, out = []) {
        if (!root || typeof root.querySelectorAll !== "function") return out;
        for (const v of root.querySelectorAll("video")) out.push(v);
        for (const el of root.querySelectorAll("*")) {
            if (el.shadowRoot && el !== rootDiv) collectVideoElements(el.shadowRoot, out);
        }
        return out;
    }

    function resolveVideoSrc(v) {
        const candidates = [
            v.currentSrc,
            v.src,
            v.getAttribute && v.getAttribute("src"),
        ];
        if (v.querySelectorAll) {
            for (const s of Array.from(v.querySelectorAll("source[src]"))) {
                candidates.push(s.src, s.getAttribute && s.getAttribute("src"));
            }
        }
        for (const raw of candidates) {
            if (!raw || typeof raw !== "string") continue;
            const trimmed = raw.trim();
            if (!trimmed || trimmed.startsWith("blob:") || trimmed.startsWith("data:")) continue;
            try {
                const abs = new URL(trimmed, location.href).href;
                if (abs.startsWith("http://") || abs.startsWith("https://")) return abs;
            } catch (_) {}
        }
        return "";
    }

    function addBlobVideoItem(v, rawBlob) {
        const dur = (Number.isFinite(v.duration) && v.duration > 0)
            ? formatDuration(v.duration)
            : "VIDEO";
        showVideo({
            type: "BLOB",
            url: new URL(rawBlob, location.href),
            duration: dur,
            async download() {
                try {
                    const res = await PAGE_WIN.fetch(rawBlob);
                    const blob = await res.blob();
                    const btype = String(blob.type || "");
                    const ext = btype.includes("webm") ? "webm"
                        : btype.includes("ogg") ? "ogg" : "mp4";
                    const title = (await getTopTitle()) || document.title;
                    const filename = sanitizeFilename(title, ext);
                    saveBlobToDisk(new Uint8Array(await blob.arrayBuffer()), btype || "video/mp4", filename);
                    mgmapi.message("Saved " + filename, 3000, "success");
                } catch (e) {
                    tryAutoEnableCapture("MSE blob fallback");
                    mgmapi.message("MSE blob — Capture Mode enabled; replay from 0:00 and Save track", 4500, "info");
                }
            }
        });
    }

    function doVideos() {
        if (suppressAdding) return;
        for (let v of collectVideoElements(document)) {
            const rawBlob = v.currentSrc || v.src || "";
            if (typeof rawBlob === "string" && rawBlob.startsWith("blob:")) {
                tryAutoEnableCapture("blob video detected");
                if (!shownUrls.includes(rawBlob)) {
                    addBlobVideoItem(v, rawBlob);
                }
                continue;
            }
            const src = resolveVideoSrc(v);
            if (src && !shownUrls.includes(src)) {
                const dur = (Number.isFinite(v.duration) && v.duration > 0)
                    ? formatDuration(v.duration)
                    : "VIDEO";

                showVideo({
                    type: "VIDEO",
                    url: new URL(src),
                    duration: dur,
                    download() {
                        const details = {
                            url: src,
                            name: (() => {
                                let name = new URL(src).pathname.split("/").slice(-1)[0];
                                if (!/\.\w+$/.test(name)) {
                                    if (name.match(/^\s*$/)) name = Date.now();
                                    name = name + ".mp4";
                                }
                                return name;
                            })(),
                            headers: { origin: location.origin },
                            onerror() { mgmapi.openInTab(src); }
                        };
                        mgmapi.download(details);
                    }
                });
            }
        }
    }

    ["loadedmetadata", "loadeddata", "canplay", "play", "playing"].forEach((ev) =>
        document.addEventListener(ev, () => doVideos(), true));
    setTimeout(doVideos, 500);
    if (window.top === window && typeof console !== "undefined" && typeof console.log === "function") {
        console.log("[💀Ψ•-⦑4NDR0666OS⦒-•Ψ💀]: 4ndr0tools - m3u8++ v6.0.0 — 3LECTRIC-GLASS Ψ online");
    }

    async function doM3U({ url, content }) {
        if (suppressAdding) return;

        try {
            url = new URL(url, location.href);
            if (shownUrls.includes(url.href)) return;

            if (!content) {
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), 15000);
                try {
                    const response = await fetch(url, { signal: controller.signal });
                    content = await response.text();
                } finally {
                    clearTimeout(timer);
                }
            }

            const parsed = parseM3U8(content, url.href);
            if (parsed.isLive && RecSettings.getDomain().blockLiveIndex) {
                return;
            }

            // Preserve m3u8Parser duration fallback if available
            let durLabel = parsed.isLive
                ? "LIVE"
                : (parsed.duration > 0
                    ? formatDuration(parsed.duration)
                    : (parsed.variants.length ? `Master (${parsed.variants.length})` : "HLS"));

            showVideo({
                type: parsed.isLive ? "LIVE" : "HLS",
                url,
                duration: durLabel,
                parsed,
                rawContent: content,
                async download() {
                    mgmapi.openInTab(
                        `https://tools.thatwind.com/tool/m3u8downloader#${new URLSearchParams({
                            m3u8: url.href,
                            referer: location.href,
                            filename: (await getTopTitle()) || ""
                        })}`
                    );
                }
            });
        } catch (e) {
            console.debug("[m3u8++] m3u8 capture skipped:", (e && e.message) || e);
        }
    }

    async function showVideo({ type, url, duration, download, parsed, rawContent }) {
        let div = document.createElement("div");
        div.className = "m3u8-item";

        const topRow = document.createElement("div");
        topRow.className = "sr-row";

        const badge = document.createElement("span");
        badge.className = type === "LIVE" ? "sr-badge sr-badge-live" : "sr-badge";
        badge.textContent = type;

        const copySpan = document.createElement("span");
        copySpan.className = "copy-link";
        copySpan.title = url.href;
        copySpan.textContent = url.pathname || url.href;
        copySpan.addEventListener("click", () => {
            mgmapi.copyText(url.href);
            mgmapi.message("Link copied", 2000, "success");
        });

        const metaSpan = document.createElement("span");
        metaSpan.className = "sr-meta";
        metaSpan.textContent = duration;

        topRow.append(badge, copySpan, metaSpan);
        div.appendChild(topRow);

        if (parsed) {
            // Track selectors row (Quality / Audio / Subtitles / Boost)
            const ctrlRow = document.createElement("div");
            ctrlRow.className = "sr-row";

            let variantSel = null;
            if (parsed.isMaster && parsed.variants.length) {
                variantSel = document.createElement("select");
                variantSel.className = "sr-sel";
                parsed.variants.forEach((v, idx) => {
                    const o = document.createElement("option");
                    o.value = v.url;
                    o.textContent = idx === 0 ? `High: ${v.label}` : (idx === parsed.variants.length - 1 ? `Low: ${v.label}` : v.label);
                    variantSel.appendChild(o);
                });
                ctrlRow.appendChild(variantSel);
            }

            let subSel = null;
            if (parsed.subtitleTracks && parsed.subtitleTracks.length) {
                subSel = document.createElement("select");
                subSel.className = "sr-sel";
                const noneOpt = document.createElement("option");
                noneOpt.value = "";
                noneOpt.textContent = "Subs: Off";
                subSel.appendChild(noneOpt);
                parsed.subtitleTracks.forEach((st) => {
                    if (!st.url) return;
                    const o = document.createElement("option");
                    o.value = st.url;
                    o.textContent = `Sub: ${st.name}`;
                    subSel.appendChild(o);
                });
                ctrlRow.appendChild(subSel);
            }

            const itemBoost = document.createElement("select");
            itemBoost.className = "sr-sel";
            const defBoost = RecSettings.getGlobal().boost;
            for (let b = 1; b <= 6; b++) {
                const o = document.createElement("option");
                o.value = String(b);
                o.textContent = `${b}x`;
                if (b === defBoost) o.selected = true;
                itemBoost.appendChild(o);
            }

            const recBtn = document.createElement("button");
            recBtn.className = "sr-btn";
            recBtn.textContent = parsed.isLive ? "Record LIVE" : "Save MP4";

            const pauseBtn = document.createElement("button");
            pauseBtn.className = "sr-btn";
            pauseBtn.textContent = "Pause";
            pauseBtn.style.display = "none";

            const saveCurBtn = document.createElement("button");
            saveCurBtn.className = "sr-btn";
            saveCurBtn.textContent = "Save current";
            saveCurBtn.style.display = "none";

            const cancelBtn = document.createElement("button");
            cancelBtn.className = "sr-btn sr-btn-danger";
            cancelBtn.textContent = "Stop";
            cancelBtn.style.display = "none";

            const extBtn = document.createElement("span");
            extBtn.className = "download-btn";
            extBtn.style.cssText = "margin-left:auto;cursor:pointer;font-size:11px;color:#8cc2d4;";
            extBtn.textContent = "[thatwind]";
            extBtn.addEventListener("click", download);

            ctrlRow.append(itemBoost, recBtn, pauseBtn, saveCurBtn, cancelBtn, extBtn);
            div.appendChild(ctrlRow);

            const barTrack = document.createElement("div");
            barTrack.className = "sr-bar-track";
            barTrack.style.display = "none";
            const barFill = document.createElement("div");
            barFill.className = "sr-bar-fill";
            barTrack.appendChild(barFill);
            div.appendChild(barTrack);

            let job = null;
            let isPaused = false;

            recBtn.addEventListener("click", async () => {
                if (job) return;
                const title = (await getTopTitle()) || document.title;
                recBtn.disabled = true;
                pauseBtn.style.display = "inline-block";
                cancelBtn.style.display = "inline-block";
                barTrack.style.display = "block";

                job = createJob({
                    url: variantSel ? variantSel.value : url.href,
                    initialContent: variantSel ? null : rawContent,
                    subtitleUrl: subSel ? subSel.value : "",
                    boost: Number(itemBoost.value),
                    filename: title,
                    onProgress(p) {
                        metaSpan.textContent = `${formatMB(p.bytes)} · ${formatDuration(p.duration)} · ${p.done}/${p.total}`;
                        if (p.total > 0) barFill.style.width = `${Math.min(100, Math.round((p.done / p.total) * 100))}%`;
                        if (p.isLive) {
                            saveCurBtn.style.display = "inline-block";
                            closeLivesBtn.style.display = "inline-block";
                        }
                    }
                });

                try {
                    const res = await job.start();
                    if (res && !res.cancelled && !res.blocked && res.bytes && res.bytes.byteLength) {
                        const filename = sanitizeFilename(title, res.ext);
                        saveBlobToDisk(res.bytes, res.mime, filename);
                        mgmapi.message(`Saved ${filename} (${formatMB(res.bytes.byteLength)})`, 3500, "success");
                    }
                } catch (err) {
                    mgmapi.message(`Record error: ${(err && err.message) || err}`, 4000, "error");
                } finally {
                    job = null;
                    isPaused = false;
                    recBtn.disabled = false;
                    pauseBtn.style.display = "none";
                    pauseBtn.textContent = "Pause";
                    saveCurBtn.style.display = "none";
                    cancelBtn.style.display = "none";
                    if (!activeLiveJobs.size) closeLivesBtn.style.display = "none";
                }
            });

            pauseBtn.addEventListener("click", () => {
                if (!job) return;
                if (!isPaused) { job.pause(); isPaused = true; pauseBtn.textContent = "Resume"; }
                else { job.resume(); isPaused = false; pauseBtn.textContent = "Pause"; }
            });

            saveCurBtn.addEventListener("click", async () => {
                if (!job) return;
                const title = (await getTopTitle()) || document.title;
                const saved = job.saveCurrent(title);
                if (saved) mgmapi.message(`Saved snapshot ${saved.filename}`, 3000, "success");
            });

            cancelBtn.addEventListener("click", () => {
                if (job) job.cancel();
            });
        } else {
            // Direct <video src="http..."> item
            const dlSpan = document.createElement("span");
            dlSpan.className = "download-btn";
            dlSpan.style.cssText = "margin-left:10px;cursor:pointer;color:#00E5FF;";
            dlSpan.textContent = "[Download]";
            dlSpan.addEventListener("click", download);
            topRow.appendChild(dlSpan);
        }

        ensureRootMounted();
        if (!rootDiv.style.display || rootDiv.style.display === "none") {
            wrapper.setAttribute("data-shown", "true");
        }
        rootDiv.style.display = "block";
        count++;
        shownUrls.push(url.href);
        bar.querySelector(".number-indicator").setAttribute("data-number", count);
        itemsList.appendChild(div);
    }

    // Frozen non-enumerable diagnostic & test bridge
    try {
        Object.defineProperty(PAGE_WIN, "__m3u8PlusApi", {
            value: Object.freeze({
                version: "6.0.0",
                parseM3U8,
                decryptSegment,
                remuxTsToMp4: TsToMp4.remuxTsToMp4,
                createJob,
                capture: Object.freeze({
                    setEnabled: MseCaptureEngine.setEnabled,
                    isEnabled: MseCaptureEngine.isEnabled,
                    getTracks: MseCaptureEngine.getTracks,
                    saveTrack: MseCaptureEngine.saveTrack,
                    clear: MseCaptureEngine.clear
                }),
                settings: Object.freeze({
                    getGlobal: RecSettings.getGlobal,
                    getDomain: RecSettings.getDomain,
                    setGlobal: RecSettings.setGlobal,
                    setDomain: RecSettings.setDomain,
                    resetGlobal: RecSettings.resetGlobal,
                    resetDomain: RecSettings.resetDomain
                })
            }),
            enumerable: false,
            configurable: true,
            writable: false
        });
    } catch (_) {}

})();


(function () {
    'use strict';

    const reg = /magnet:\?xt=urn:btih:\w{10,}([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/;

    let l = "en";

    const T = {
        "en": {
            play: "Play"
        }
    }[l];

    whenDOMReady(() => {
        addStyle(`
            button[data-wtmzjk-mag-url]{
                all: initial;
                border: none;
                outline: none;
                background: none;
                background: #67E8F9;
                background: #00E5FF;
                margin: 2px 8px;
                border-radius: 3px;
                font-family: 'JetBrains Mono', monospace;
                color: white;
                cursor: pointer;
                display: inline-flex;
                height: 1.6em;
                padding: 0 .8em;
                align-items: center;
                justify-content: center;
                transition: background 150ms ease-in-out;
                text-decoration: none;
                border-radius: 0.8em;
                font-size: small;
            }
            button[data-wtmzjk-mag-url]>svg{
                height: 60%;
                fill: white;
                pointer-events: none;
            }
            button[data-wtmzjk-mag-url]:hover{
                background: #67E8F9;
                background: #67E8F9;
            }
            button[data-wtmzjk-mag-url]:active{
                background: #67E8F9;
                background: #67E8F9;
            }
            button[data-wtmzjk-mag-url]>span{
                pointer-events: none;
                font-size: small;margin-right: .5em;font-weight:bold;color:white !important;
            }
        `);
        window.addEventListener("click", onEvents, true);
        window.addEventListener("mousedown", onEvents, true);
        window.addEventListener("mouseup", onEvents, true);

        watchBodyChange(work);
    });

    function onEvents(e) {
        if (e.target.hasAttribute('data-wtmzjk-mag-url')) {
            e.preventDefault();
            e.stopPropagation();
            if (e.type == "click") {
                let a = document.createElement('a');
                a.href = 'https://www.diancigaoshou.com/#' + new URLSearchParams({ url: e.target.getAttribute('data-wtmzjk-mag-url') });
                a.target = "_blank";
                a.click();
            }
        }
    }



    function createWatchButton(url, isForPlain = false) {
        let button = document.createElement("button");
        button.setAttribute('data-wtmzjk-mag-url', url);
        if (isForPlain) button.setAttribute('data-wtmzjk-button-for-plain', '');
        const playLabel = document.createElement("span");
        playLabel.textContent = T.play;
        const faNS = "http://www.w3.org/2000/svg";
        const playIcon = document.createElementNS(faNS, "svg");
        playIcon.setAttribute("xmlns", faNS);
        playIcon.setAttribute("viewBox", "0 0 384 512");
        const playPath = document.createElementNS(faNS, "path");
        playPath.setAttribute("d", "M73 39c-14.8-9.1-33.4-9.4-48.5-.9S0 62.6 0 80V432c0 17.4 9.4 33.4 24.5 41.9s33.7 8.1 48.5-.9L361 297c14.3-8.7 23-24.2 23-41s-8.7-32.2-23-41L73 39z");
        playIcon.appendChild(playPath);
        button.append(playLabel, playIcon);
        return button;
    }

    function hasPlainMagUrlThatNotHandled() {
        let m = document.body.textContent.match(new RegExp(reg, 'g'));
        return document.querySelectorAll(`[data-wtmzjk-button-for-plain]`).length != (m ? m.length : 0);
    }

    function work() {
        if (!document.body) return;
        if (hasPlainMagUrlThatNotHandled()) {
            for (let node of getAllTextNodes(document.body)) {
                if (node.nextSibling && node.nextSibling.hasAttribute && node.nextSibling.hasAttribute('data-wtmzjk-mag-url')) continue;
                let text = node.nodeValue;
                if (!reg.test(text)) continue;
                let match = text.match(reg);
                if (match) {
                    let url = match[0];
                    let p = node.parentNode;
                    p.insertBefore(document.createTextNode(text.slice(0, match.index + url.length)), node);
                    p.insertBefore(createWatchButton(url, true), node);
                    p.insertBefore(document.createTextNode(text.slice(match.index + url.length)), node);
                    p.removeChild(node);
                }
            }
        }
        for (let a of Array.from(document.querySelectorAll(
            ['href', 'value', 'data-clipboard-text', 'data-value', 'title', 'alt', 'data-url', 'data-magnet', 'data-copy'].map(n => `[${n}*="magnet:?xt=urn:btih:"]`).join(',')
        ))) {
            if (a.nextSibling && a.nextSibling.hasAttribute && a.nextSibling.hasAttribute('data-wtmzjk-mag-url')) continue;
            if (reg.test(a.textContent)) continue;
            for (let attr of a.getAttributeNames()) {
                let val = a.getAttribute(attr);
                if (!reg.test(val)) continue;
                let url = val.match(reg)[0];
                a.parentNode.insertBefore(createWatchButton(url), a.nextSibling);
            }
        }
    }


    function watchBodyChange(onchange) {
        let timeout;
        let observer = new MutationObserver(() => {
            if (!timeout) {
                timeout = setTimeout(() => {
                    timeout = null;
                    onchange();
                }, 200);
            }
        });
        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            characterData: true
        });

    }

    function getAllTextNodes(parent) {
        var re = [];
        if (["STYLE", "SCRIPT", "BASE", "COMMAND", "LINK", "META", "TITLE", "XTRANS-TXT", "XTRANS-TXT-GROUP", "XTRANS-POPUP"].includes(parent.tagName)) return re;
        for (let node of parent.childNodes) {
            if (node.childNodes.length) re = re.concat(getAllTextNodes(node));
            else if (Text.prototype.isPrototypeOf(node) && (!node.nodeValue.match(/^\s*$/))) re.push(node);
        }
        return re;
    }

    function whenDOMReady(f) {
        if (document.body) f();
        else window.addEventListener("DOMContentLoaded", f);
    }

    function addStyle(s) {
        let style = document.createElement("style");
        style.textContent = s;
        document.documentElement.appendChild(style);
    }

})();
