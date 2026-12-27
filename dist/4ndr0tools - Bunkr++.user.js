// ==UserScript==
// @name         4ndr0tools - Bunkr++
// @namespace    https://github.com/4ndr0666/userscripts
// @version      7.8.2
// @author       4ndr0666
// @description  Direct URL routing, auto-sort, hide visited, bypass dl gateway, bulk download, m3u8/CDN URL aggregation (page-context net-hook + per-item stream glyphs + album-wide STREAMS aggregation), broken-link repair, power-user hotkeys, LinkMaster-grade m3u8 stream resolution with gateway fallback, MPV dispatch (URI/bridge), web-archive dead-CDN resurrection (archive.org / archive.is), captcha-aware transport retry
// @icon         data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%20fill%3D%22none%22%20stroke%3D%22%2300E5FF%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M%2064%2C12%20A%2052%2C52%200%201%201%2063.9%2C12%20Z%22%20stroke-dasharray%3D%2221.78%2021.78%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M%2064%2C20%20A%2044%2C44%200%201%201%2063.9%2C20%20Z%22%20stroke-dasharray%3D%2210%2010%22%20stroke-width%3D%221.5%22%20opacity%3D%220.7%22%2F%3E%3Cpath%20d%3D%22M64%2030%20L91.3%2047%20L91.3%2081%20L64%2098%20L36.7%2081%20L36.7%2047%20Z%22%2F%3E%3Ctext%20x%3D%2264%22%20y%3D%2267%22%20text-anchor%3D%22middle%22%20dominant-baseline%3D%22middle%22%20fill%3D%22%2300E5FF%22%20stroke%3D%22none%22%20font-size%3D%2256%22%20font-weight%3D%22700%22%20font-family%3D%22Cinzel%20Decorative%2C%20serif%22%3E%CE%A8%3C%2Ftext%3E%3C%2Fsvg%3E
// v7.1.0 [LM-B3]: bunkr{1,3} host family (bunkr / bunkrr / bunkrrr) — the
// baseline pair-wise @include set could never match live bunkrrr.org hosts.
// @include      /^[^:]*?:\/\/bunkr{1,3}\.[^/]*?\/.*?$/
// @include      /^[^:]*?:\/\/[^/]*?\.bunkr{1,3}\.[^/]*?\/.*?$/
// @include      /^[^:]*?:\/\/bunker\.[^/]*?\/.*?$/
// @include      /^[^:]*?:\/\/[^/]*?\.bunker\.[^/]*?\/.*?$/
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @grant        GM_setClipboard
// @grant        GM_download
// @grant        unsafeWindow
// @connect      *
// @connect      127.0.0.1
// @noframes
// @run-at       document-start
// @downloadURL  https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20Bunkr++.user.js
// @updateURL    https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20Bunkr++.user.js
// @license      MIT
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

// v7.7.4: Bunkr advanced-view (?advanced=1) vs pagination-view DOM/API
// update: (1) activateAdvancedView now detects active ?advanced=1 /
// #resultsCounter / window.albumFiles state, targets .mode-toggle-btn
// and a[href*="advanced=1"] while excluding #advToggle/.adv-btn (the
// filter drawer), preserves sort=size&order=desc, and falls back to
// ?advanced=1 when .pagination is present; (2) forceLargestFirst waits
// for #galleryGrid .theItem hydration in advanced view before clicking
// .btnSize; (3) ITEM_SEL, importVisited, and diagnostic gridItemsCount
// scope to #galleryGrid/.grid-images/.theItem so <main class="grid">
// children are never matched as cards; (4) extractGridItemName reads
// .theName / .grid-images_box-txt p / title instead of empty overlay <a>;
// (5) scanFiles reads full window.albumFiles in advanced view (respecting
// #advFilterInput) so items beyond the initial 100 lazy-rendered cards
// are included in bulk download and stream aggregation.
// v7.7.2 (WO-01 round 17): THE PRISTINE-SNAPSHOT GUARD — the broken-link
// fixer stored psiOrigSrc UNCONDITIONALLY on every error event, so the
// second error (whose src is already the REWRITTEN canonical-domain
// retry — the rewritten form still carries the legacy subdomain and
// re-enters the same handler) OVERWROTE the pristine original URL the
// Wayback last-chance tier exists to probe: a dead bunkrrr.is image
// archived only under its original host probed with the rewritten
// bunkr.cr URL, missed, and was marked .psi-img-dead even though the
// archive held it. The snapshot is now write-once per element — the
// FIRST error's src is the pristine one, by definition.
// v7.7.1 (suite v1.19.0, WO-01 round 11): the seven 'BUNKR interceptor:
// unbound' catch messages are NAMED (11b-F15 — the 10c-F10 idiom the r10
// Pixeldrain fix established, never propagated here): every visited-cache
// read/write/persist/purge rejection now says WHICH store rejected and
// carries the error — a silent-storage diagnosis no longer requires
// guessing which of the seven sites fired.
// v7.0.0-Ψ superset revision (GUP v5.3 audited).
// GAP 17 fix: the baseline @require of jquery-3.6.0.min.js is removed — a
// repository-wide scan found zero jQuery/$ references, making it a dead
// declared dependency (alignment: declaration with no observed consumer).
// GAP 16 fix: console banner now reports the true header version (baseline
// banner was frozen at v5.9.0-Ψ while @version read 6.0.1).
//
// v7.1.0-Ψ superset revision (GUP v5.3 audited).
// MIGRATION — LinkMasterBETA v5.1.1 (the operator's documented fallback
// whenever this script fails to acquire the m3u8/CDN URL):
// resolveBunkrStreamLink's hardened engine is folded into
// resolveDomStreamUrl —
//   [LM-B3] every extracted candidate resolves against the page it was
//           scraped from (DOMParser documents resolve against about:blank;
//           relative CDN paths were mangled into pseudo-URLs).
//   [LM-G8] CDN anchor selectors accept token/query-string links
//           (href*='.mp4?' variants) — real bunkr CDN links carry signed
//           query strings, which href$='.mp4' can never match. This was
//           the exact failure mode that forced the LinkMaster fallback.
//   [LM-G6] onabort handlers settle both resolver hops — an aborted GM
//           transport can no longer leave the calling glyph spinning.
// GAP 21 fix: the 3-hop signed pipeline (getNumericId → callMainAPI →
//   getSignedToken) lived inside initBulkEngine's album-only guard, so
//   resolveBulkFile stayed null on the /v/ /f/ /d/ single-asset pages
//   where the DL/Stream glyphs live — Tier B was structurally dead code
//   there. The pipeline is hoisted to module scope (Module 6.5) with a
//   shared abort registry; every page now resolves signed URLs.
// GAP 22 fix: copyUrlLedger read rec.url off ledger records whose URL
//   lives in the Map key — every ledger export copied "undefined" N times.
// GAP 23 fix: cross-origin <a download> clicks have the download attribute
//   ignored by the browser; the single-file DL vector now prefers
//   GM_download (hard 60s bound, abort-registered) with the anchor path
//   retained as the unconditional fallback.
//
// v7.2.0-Ψ superset revision (GUP v5.3 audited).
// Ψ-ARCHIVE (Module 6.9) — vision item "broken url cdn resolution to
// archive.org, archive.is, etc.": bunkr assets die (host rotation, DMCA
// purges, deletions) while their page/CDN artifacts live on in the public
// web archives. When every live resolution tier fails, the glyphs now
// fall through to an archive tier —
//   [A1] archive.org Wayback availability API, then the authoritative CDX
//        index (statuscode:200 captures only).
//   [A2] the archive.today family (archive.ph → archive.is →
//        archive.today) via the /newest/<url> redirect probe with mirror
//        rotation on transport failure only.
//   [A3] the snapshot PAGE URL is fed back through resolveDomStreamUrl,
//        so the battle-tested DOM extraction chain runs against the
//        archived copy — wayback-rewired hrefs classify through the
//        unwrapWebArchiveUrl gateway.
//   [A4] dead-image repair gains a budgeted last-chance wayback swap.
//   [A5] the bulk engine retries ERR items once through the archive tier.
//   [A6] 'A' hotkey + menu audit command probe the whole URL ledger
//        against the archives and copy every snapshot URL found.
// Every probe is GM-privileged, hard-bounded at 12s (parity with the DOM
// resolver hops), settles on abort [LM-G6], registers in the shared abort
// registry (GAP 9), and degrades to null — the archive tier can never
// hang a glyph spinner or throw into the live path.
//
// v7.3.0-Ψ superset revision (GUP v5.3 audited).
// CAPTCHA-AWARE RETRY (Module 6.55) — bunkr's dl-gateway and sign API
// intermittently gate automated transports behind captcha interstitials
// (hCaptcha / Cloudflare / DDoS-Guard family). The baseline treated a
// challenge page as an opaque parse failure and then burned its generic
// retries against a gate that only time — and the operator solving it in
// a tab — can clear. Response classification (responseLooksLikeCaptcha:
// structural widget markers — data-sitekey, cf-challenge, challenge-
// platform, ddos-guard, hcaptcha.com, google.com/recaptcha — challenge
// titles, and JSON error fields, with a deliberate __NEXT_DATA__ negative
// guard so a file merely NAMED "captcha*.mp4" can never false-positive its
// own page) now wraps every signed-pipeline hop (gmFetchCaptchaAware),
// both resolveDomStreamUrl transports (fetchPageHop), and the archive.today
// mirror probe (challenge → rotate mirror, never a family-final "not
// archived" verdict). Retries are bounded (2 extra hops, 4s/12s captcha-
// paced backoff — consecutive bulk items each earn fresh grace, so the
// queue self-recovers once the operator solves the wall), deduped to one
// branded toast per 30s episode, and terminal at pipeline level (the GAP 6
// backoff no longer re-drives a gated endpoint; the bulk [A5] archive
// retry no longer consults snapshots for a merely-gated live asset).
// GAP 24 fix: setSetting now mutates the module-scope settings snapshot —
//   the archive-fallback toggle previously wrote GM storage while
//   ARCHIVE_ENABLED() kept reading the stale boot-time object, so its
//   "armed/off" toast lied until the next page load.
// GAP 25 fix: toasts stack in a dedicated flex column (#psi-toast-stack)
//   — the baseline parked every toast at identical fixed coordinates, so
//   concurrent notifications (bulk engine + glyphs) overlapped into an
//   unreadable smear. showToast also degrades to console when the body
//   is not yet available (document-start callers).
// GAP 26 fix: the M3 sniffer fast-path (_lastCdnMedia) is epoch-gated —
//   an SPA route to a different asset could previously be handed the
//   PREVIOUS asset's sniffed URL (the ledger epoch guarded playlists
//   only; _lastCdnMedia had no guard at all).
// GAP 27 fix: the grid glyph's cached resolution honors the signed URL's
//   embedded `ex` expiry — clicks after token lapse re-resolve instead of
//   downloading the CDN's 403 page.
//
// v7.5.0 (suite v1.3.0): SESSION-SURFACE EXEMPTION in Module 1 canonical
// routing. Bunkr sessions are cookie-scoped per domain — an operator who
// authenticates / uploads on bunk.cr while the canonical domain is bunkr.ws
// was thrown onto bunkr.ws on every page, where no session exists (dead
// uploader, login loop, unusable dashboard). The canonical-domain redirect
// now fires ONLY on asset surfaces (/a/, /v/, /d/, /e/ — where the fetch,
// probe and stream features want the canonical host) and never on CDN /
// gateway hosts (unchanged); every front-of-house surface (uploader root,
// /login, /dashboard, /settings, static pages) stays on whichever bunkr
// domain the operator authenticated on.
//
// v7.4.0-Ψ superset revision (GUP v5.3 audited against the v7.3.0 golden
// unit at repo commit 3ed7e98; LinkMasterBETA v5.1.1 cross-referenced).
// THE M3U8 AGGREGATION FIX — the operator's documented failure: "bunkr
// .user.js will not always aggregate the correct m3u8 but linkmasterbeta
// .user.js always will." Cross-referencing the two scripts' aggregation
// methods isolated the diff, and every element of it is now folded in:
//
//   [LM-C1] PAGE-CONTEXT NET-HOOK (Module 3): the baseline wrapped
//           window.fetch and the sandbox's XMLHttpRequest — on sandboxed
//           managers (Tampermonkey default) page code (hls.js!) runs
//           against unsafeWindow transports the sandbox wraps never see,
//           so the m3u8 sniffer was structurally blind exactly where HLS
//           playlists surface; LinkMaster's net-hook installs into the
//           page context and therefore always catches it. The sniffer now
//           installs into BOTH contexts (mark-guarded against double
//           wraps, fingerprint-masked toString) and additionally sweeps
//           textual response BODIES for embedded media URLs (LinkMaster's
//           IG-harvester technique) — request-URL capture alone cannot see
//           URLs carried inside API/JSON responses. Content-type gating
//           keeps media streams out of the tee; scans are 256KB-bounded.
//   [LM-M1] PER-ITEM STREAM GLYPHS (Module 7, Context 2): LinkMaster
//           resolves the m3u8/CDN URL for ANY listed bunkr link without
//           navigation; the baseline's stream surface existed only on
//           single-asset pages. Every grid item now carries a stream
//           glyph (cached → signed pipeline → playlist refinement →
//           playlist-preferring DOM resolver → Ψ-ARCHIVE; Shift+Click
//           dispatches MPV).
//   [LM-M1] ALBUM-WIDE STREAMS AGGREGATION (Module 11): a STREAMS bulk
//           action resolves every grid item's m3u8/CDN URL en masse
//           (pipeline concurrency/delay/PAUSE/STOP discipline, m3u8-first
//           output copied to clipboard, every hit fed to the ledger).
//           Hotkey S. This is the vision's "m3u8 URL aggregation" as a
//           first-class bulk surface — what the operator used LinkMaster
//           for, now native.
//   [LM-M3] TIER E GATEWAY FALLBACK (Module 6.4): LinkMaster copies the
//           download anchor href unconditionally — that semantic is why
//           it "always resolves". resolveDomStreamUrl gained an opt-in
//           allowGateway tier: when every strict tier fails, stream
//           glyphs surface the gateway vector itself (never ledger-
//           recorded; a gateway URL is a vector, not media).
//   [LM-M4] MPV DISPATCH (Module 6.7): LinkMaster's signature consumption
//           vector, ported — mpv:// URI protocol (hidden iframe, page
//           never navigates) + local bridge (127.0.0.1:19999, 5s bound,
//           abort-aware). Menu commands, hotkey M, Shift+Click on any
//           stream glyph.
//   [m3u8 CORRECTNESS] a non-playlist pipeline hit no longer settles the
//           stream glyph: a playlist-preferring DOM pass runs afterward
//           and a real m3u8 wins (single-asset glyph, grid glyphs, and
//           bulk aggregation alike).
//
// GAP 28 fix: the single-asset stream glyph left style.color='#fff' (its
//   spinner tint) on the glyph permanently after a copy — robustCopy
//   captured '#fff' as the "original" and faithfully restored it.
// GAP 29 fix: albumMatch was frozen at document-start, so an in-app SPA
//   route into an album left the page with NO bulk panel and NO sort
//   enforcement (and the probe reported the wrong topology). Runtime
//   consumers now re-derive the match from the live URL; Module 1's
//   one-time redirect decision is untouched.
// GAP 30 fix: the signed pipeline hardcoded dl.bunkr.cr — the Set
//   Canonical Domain menu had no effect on it. The dl-gateway base now
//   derives from the canonical domain (dl.<canonical>, pinned-override
//   key dlApiBase) and the /file/<id> regex accepts any bunkr-family TLD.
//   The default domain reproduces the baseline URLs byte-for-byte.
// GAP 31 fix: fetchPageHop never registered its GM handle in the shared
//   abort registry — the bulk STOP surface could not abort in-flight
//   resolver hops. (GAP 9 parity.)
// GAP 32 fix: the bulk log grew unboundedly for the page lifetime on
//   large albums — capped at 400 spans, oldest dropped.
// HARDENING: duplicate-injection sentinel ([LM-A1] parity — a re-executed
//   copy previously stacked prototype patches, observers and menus);
//   og:video:url / og:video:secure_url / twitter:player:stream meta
//   variants honored (accept()-gated); the inline-script m3u8 sweep and
//   body sweep accept protocol-relative URLs; the PAUSE button's stale
//   'RESUME' label is reset at run completion; opt-in spec typography
//   (Orbitron / JetBrains Mono / Cinzel Decorative via lazy Google-Fonts
//   load, OFF by default to preserve the baseline's OPSEC-quiet posture,
//   immediate eviction on toggle-off [LM-G2 parity]); unified version
//   surface (SCRIPT_VERSION drives banner + diagnostic probe).

(function () {
    'use strict';

    // v7.4.0 [LM-A1 parity]: duplicate-injection sentinel — a re-executed
    // copy (manager quirk, manual re-inject) previously stacked prototype
    // patches, MutationObservers and menu commands on every pass. The
    // DOM-based marker is sandbox-agnostic and shared across contexts.
    try {
        const _sentinelRoot = document.documentElement;
        const _SENTINEL_ATTR = 'data-psi-bunkr-instance';
        if (!_sentinelRoot || (_sentinelRoot.hasAttribute && _sentinelRoot.hasAttribute(_SENTINEL_ATTR))) return;
        _sentinelRoot.setAttribute(_SENTINEL_ATTR, String(Date.now()));
    } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP — proceed; guards below absorb re-runs */ }

    const SCRIPT_VERSION = '7.8.2';
    console.log(`%c[4NDR0tools] Bunkr++ v${SCRIPT_VERSION}-Ψ`, 'color:#00E5FF; font-family:monospace; font-weight:bold;');

    // =========================================================================
    // MODULE 0.1: SYNCHRONOUS ENVIRONMENT MOCKING (Sandbox Escape)
    // =========================================================================
    try {
        unsafeWindow.aclib = {
            runAutoTag: function(){},
            runBanner:  function(){},
            runPop:     function(){},
            runVideo:   function(){}
        };
        unsafeWindow.kxysy    = function(){};
        unsafeWindow.ggihyqfb = function(){};

        // v7.6.0 (suite v1.4.7): the fake-stats fetch wrap rides the NetHook
        // shared hub's request-time verdict channel (__4NDR0_NET_API__
        // .onRequest, kernel-owned wraps) instead of a bespoke
        // unsafeWindow.fetch proxy — one wrap set per realm shared with the
        // rest of the suite.
        //
        // Superset notes (GUP): the hub's consult covers fetch AND XHR AND
        // beacons — the baseline wrap only ever saw page fetches, so stats
        // calls issued over XHR now defuse too (same doctrine, broader
        // transport cover). The phantom body/status/headers are the exact
        // baseline Response shape; the hub's synthetic statusText is 'OK'
        // where the bare constructor default was '' — stats JSON consumers
        // read the body, not the status line.
        if (typeof __4NDR0_NET_API__ !== 'undefined') __4NDR0_NET_API__.onRequest((req) => {
            try {
                const reqUrl = req.url || '';
                if (
                    reqUrl.includes('/api/album/stats/') ||
                    reqUrl.includes('/api/file/stats/')  ||
                    reqUrl.includes('s.bunkr.ru')        ||
                    reqUrl.includes('/api/lv')
                ) {
                    return {
                        respond: {
                            status: 200,
                            contentType: 'application/json',
                            body: JSON.stringify({ status: 'success', viewCount: 0, downloadCount: 0, live: 1 }),
                        },
                    };
                }
            } catch (e) { console.debug('BUNKR interceptor:', e); /* EAFP */ }
            return undefined;
        });
        console.log('[Ψ-4NDR0666] Synchronous environment isolation deployed.');
    } catch (e) {
        console.warn('[Ψ-4NDR0666] unsafeWindow context inaccessible.', e);
    }

    if (!document.getElementById('lunchGallery')) {
        const dummy = document.createElement('div');
        dummy.id = 'lunchGallery';
        dummy.style.display = 'none';
        (document.body || document.documentElement).appendChild(dummy);
    }

    // =========================================================================
    // MODULE 0.2: ANTI-TAMPER & SCRIPT DEFUSION LAYER
    // =========================================================================
    const textKeywords = [
        'DisableDevtool', 'DevtoolsDetector', 'adblock',
        'devtool', 'contextmenu', '_ads', 'kxysy', 'ggihyqfb',
    ];
    const srcKeywords = [
        'disable-devtool', 'devtools-detector', 'detect2', 'on.js', 'bn.js',
    ];

    function defuseScript(script) {
        const text = script.innerHTML || '';
        const src  = script.src || '';
        if (
            textKeywords.some(w => text.includes(w)) ||
            srcKeywords.some(w  => src.includes(w))
        ) {
            script.type = 'javascript/blocked';
            script.remove();
            console.log('[Ψ-4NDR0666] Aborted anti-analysis script safely.');
            return true;
        }
        return false;
    }

    window.addEventListener('beforescriptexecute', (e) => {
        if (defuseScript(e.target)) { e.preventDefault(); e.stopPropagation(); }
    }, true);

    const originalAppendChild = Element.prototype.appendChild;
    Element.prototype.appendChild = function () {
        if (arguments[0] && arguments[0].tagName === 'SCRIPT') {
            if (defuseScript(arguments[0])) return arguments[0];
        }
        return originalAppendChild.apply(this, arguments);
    };

    const originalInsertBefore = Element.prototype.insertBefore;
    Element.prototype.insertBefore = function () {
        if (arguments[0] && arguments[0].tagName === 'SCRIPT') {
            if (defuseScript(arguments[0])) return arguments[0];
        }
        return originalInsertBefore.apply(this, arguments);
    };

    /* v1.6.0: the defuse observer rides the NetHook DOM channel — one
     * kernel-owned observer per realm fans the raw batch in the SAME
     * insertion microtask (the anti-obfuscation race contract is
     * unchanged); the defuse policy stays here. */
    if (typeof __4NDR0_NET_API__ !== 'undefined') __4NDR0_NET_API__.onNode((mutations) => {
        for (const mutation of mutations) {
            for (const node of mutation.addedNodes) {
                if (node.tagName === 'SCRIPT') defuseScript(node);
                if (node.querySelectorAll) node.querySelectorAll('script').forEach(defuseScript);
            }
        }
    });

    // =========================================================================
    // MODULE 0.3: PERSISTED POWER-USER SETTINGS
    // =========================================================================
    // Vision item "power user control": canonical domain, bulk concurrency
    // and inter-item delay survive page loads via GM storage. GM_getValue is
    // synchronous, so TARGET_DOMAIN resolves before the Module 1 routing
    // decision even at document-start.
    const SETTINGS_KEY = 'psi_settings';

    function getSettings() {
        try {
            const raw = GM_getValue(SETTINGS_KEY, null);
            if (!raw) return {};
            const parsed = JSON.parse(raw);
            return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
        } catch (e) {
            console.warn('[Ψ-4NDR0666] Settings store unreadable — defaults engaged.', e);
            return {};
        }
    }

    function setSetting(key, value) {
        const settings = getSettings();
        settings[key] = value;
        try { GM_setValue(SETTINGS_KEY, JSON.stringify(settings)); }
        catch (e) { console.warn('[Ψ-4NDR0666] Settings write failed.', e); }
        // GAP 24 fix: keep the module-scope snapshot coherent with the
        // persisted store — runtime readers (ARCHIVE_ENABLED, clamped bulk
        // settings on next engine init) previously kept seeing the
        // boot-time value, so the archive-fallback toggle's "armed/off"
        // toast lied until the next page load.
        _settings[key] = value;
    }

    function clampSetting(value, lo, hi, fallback) {
        const n = parseInt(value, 10);
        if (!Number.isFinite(n)) return fallback;
        return Math.min(hi, Math.max(lo, n));
    }

    const _settings = getSettings();
    const TARGET_DOMAIN = (
        typeof _settings.canonicalDomain === 'string' &&
        /^[a-z0-9][a-z0-9.-]{1,252}$/i.test(_settings.canonicalDomain)
    ) ? _settings.canonicalDomain.toLowerCase() : 'bunkr.cr';

    GM_registerMenuCommand('🌐 Set Canonical Domain', () => {
        const input = window.prompt(
            `[Ψ-4NDR0666OS] Canonical Bunkr domain (current: ${TARGET_DOMAIN}):`,
            TARGET_DOMAIN
        );
        if (input === null) return;
        const domain = input.trim().toLowerCase();
        if (!/^[a-z0-9][a-z0-9.-]{1,252}$/.test(domain)) {
            showToast('⚠ Invalid hostname — canonical domain unchanged.', 4000);
            return;
        }
        setSetting('canonicalDomain', domain);
        showToast(`🌐 Canonical domain set: ${domain}. Reloading…`, 3000, true);
        setTimeout(() => window.location.reload(), 600);
    });

    GM_registerMenuCommand('⚙ Bulk Concurrency (1-6)', () => {
        const input = window.prompt(
            'Max concurrent bulk downloads (1-6):',
            String(clampSetting(_settings.bulkConcurrency, 1, 6, 2))
        );
        if (input === null) return;
        const n = clampSetting(input, 1, 6, 2);
        setSetting('bulkConcurrency', n);
        showToast(`⚙ Concurrency = ${n} — applied on next engine init.`, 4000);
    });

    GM_registerMenuCommand('⏱ Bulk Inter-Item Delay (ms)', () => {
        const input = window.prompt(
            'Delay between bulk downloads in ms (200-10000):',
            String(clampSetting(_settings.bulkDelayMs, 200, 10000, 1200))
        );
        if (input === null) return;
        const n = clampSetting(input, 200, 10000, 1200);
        setSetting('bulkDelayMs', n);
        showToast(`⏱ Delay = ${n}ms — applied on next engine init.`, 4000);
    });

    // v7.2.0: web-archive fallback master switch. Gates the glyph Tier D,
    // bulk [A5] retry and dead-image [A4] last-chance probes; the explicit
    // ledger audit command (Module 6.9) is always allowed — a direct user
    // invocation must never be silenced by a default.
    const ARCHIVE_ENABLED = () => _settings.archiveFallback !== false;

    GM_registerMenuCommand('🗄 Web-Archive Fallback: ON/OFF', () => {
        const next = !ARCHIVE_ENABLED();
        setSetting('archiveFallback', next);
        showToast(`🗄 Web-archive fallback ${next ? 'ENABLED' : 'DISABLED'} — dead-link tier ${next ? 'armed' : 'off'}.`, 4000, true);
    });

    // v7.4.0: spec typography (Orbitron display / JetBrains Mono body /
    // Cinzel Decorative Ψ glyph per the 3lectric-Glass spec) as an OPT-IN
    // remote-font load. The baseline is OPSEC-quiet — local font stacks only,
    // zero third-party requests — and that default is preserved (the
    // operator's counter-surveillance posture forbids a silent font-CDN
    // beacon on every bunkr page; LinkMaster [A4] reached the same
    // conclusion for its own HUD). Enabling injects the Google Fonts
    // stylesheet lazily; disabling evicts it immediately ([G2]-parity
    // symmetry — OFF means local stacks NOW, not next load).
    const REMOTE_FONTS_ENABLED = () => _settings.remoteFonts === true;
    let _fontsInjected = false;
    function ensureRemoteFonts() {
        if (_fontsInjected || !REMOTE_FONTS_ENABLED()) return;
        _fontsInjected = true;
        try {
            if (!document.getElementById('psi-remote-fonts')) {
                const link       = document.createElement('link');
                link.id          = 'psi-remote-fonts';
                link.rel         = 'stylesheet';
                link.href        = 'https://fonts.googleapis.com/css2?family=Cinzel+Decorative:wght@700&family=JetBrains+Mono:wght@500;700&family=Orbitron:wght@500;700&display=swap';
                (document.head || document.documentElement).appendChild(link);
            }
        } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP */ }
    }
    function unloadRemoteFonts() {
        _fontsInjected = false;
        try { const el = document.getElementById('psi-remote-fonts'); if (el) el.remove(); } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP */ }
    }
    GM_registerMenuCommand('🔤 Typography: Remote Fonts ON/OFF', () => {
        const next = !REMOTE_FONTS_ENABLED();
        setSetting('remoteFonts', next);
        if (next) ensureRemoteFonts(); else unloadRemoteFonts();
        showToast(`🔤 Remote fonts ${next ? 'ON — Orbitron / JetBrains Mono / Cinzel Decorative (font CDN visible to network)' : 'OFF — local font stacks only (OPSEC-quiet)'}.`, 5000, true);
    });

    // =========================================================================
    // INTERNAL STATE & CONSTANTS
    // =========================================================================
    let _visitedCache   = null;
    let _visitedDirty   = false;
    let _visitedMode    = 'DIM';
    let _sortExecuted   = false;
    let _debounceTimer  = null;

    // Module-scope reference, populated by Module 6.5 at eval time (GAP 21:
    // was populated only inside initBulkEngine's album guard, which left
    // Tier B of both single-asset glyphs dead on /v//f//d/ pages). M7 grid
    // glyphs and both single-asset glyph tiers now call it on every page.
    let resolveBulkFile = null;

    const VISITED_KEY   = 'psi_visited_assets';
    const MODE_KEY      = 'psi_visited_mode';
    const MODES         = ['DIM', 'HIDE', 'SHOW'];
    const MAX_VISITED   = 10_000;

    // URL ledger (Module 3.5) — insertion-ordered Map, FIFO-capped
    const URL_LEDGER_MAX = 500;
    const _urlLedger     = new Map();

    // v7.1.0: page-epoch watermark — playlist lookups for the CURRENT asset
    // only consider captures at/after this timestamp, so an SPA route to a
    // different video can never be handed the previous video's playlist.
    // Reset by onSpaNav (Module 10).
    let _ledgerEpoch = Date.now();

    function ensureRelative(el) {
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    }

    // =========================================================================
    // MODULE 1: CANONICAL ROUTING & PARAMETRIC SORT
    // =========================================================================
    const u = new URL(window.location.href);
    let redirectNeeded = false;

    // v7.5.0: session-surface exemption. Bunkr operator sessions are
    // cookie-scoped PER DOMAIN: authenticating / uploading on bunk.cr while
    // the canonical domain is bunkr.ws made this module throw the operator
    // onto bunkr.ws on every page — where no session exists (upload widget
    // dead, login loop, dashboard unusable). Canonical routing now applies
    // ONLY to asset surfaces (/a/ albums, /v/ videos, /d/ download pages —
    // where the fetch/probe features need the canonical host) and still
    // never to CDN/gateway hosts; every front-of-house surface (uploader
    // root, /login, /dashboard, /settings, static pages) stays on whichever
    // bunkr domain the operator chose to authenticate on.
    if (u.hostname !== TARGET_DOMAIN) {
        const isAssetEndpoint = /cdn|get|media/i.test(u.hostname);
        if (!isAssetEndpoint && /^\/(?:a|v|d|e)\//.test(u.pathname)) {
            const pat = /(?:^|\.)(bunkr|bunker|bunkrr)\.[a-z0-9-]{2,}$/i;
            if (pat.test(u.hostname)) {
                u.hostname = TARGET_DOMAIN;
                redirectNeeded = true;
            }
        }
    }

    const albumMatch = u.pathname.match(/^\/a\/([^/]+)\/?$/);
    // v7.4.0 (SPA fix): the boot-time albumMatch is frozen at document-start;
    // after an in-app route (Module 10.7 pushState patch) the frozen flag no
    // longer describes the current page, so sort enforcement, the bulk engine
    // and the probe topology silently mis-armed (loading a /v/ page and
    // routing into an album left the album with NO bulk panel and NO sort).
    // Runtime consumers re-derive the match from the live URL; Module 1's
    // one-time redirect decision keeps using the boot-time value exactly as
    // before, so initial-load behavior is byte-identical.
    const currentAlbumMatch = () => {
        try { return window.location.pathname.match(/^\/a\/([^/]+)\/?$/); }
        catch (_) { return albumMatch; }
    };
    if (albumMatch) {
        if (u.searchParams.get('sort') !== 'size' || u.searchParams.get('order') !== 'desc') {
            u.searchParams.set('sort', 'size');
            u.searchParams.set('order', 'desc');
            redirectNeeded = true;
            console.log('[Ψ-4NDR0666] Enforcing parametric size descent via URL.');
        }
    }

    if (redirectNeeded) {
        window.location.replace(u.href);
        return;
    }

    // =========================================================================
    // MODULE 2: SYSTEM STYLING — 3LECTRIC-GLASS PARADIGM
    // =========================================================================
    // v7 spec realignment (3lectric-Glass GTK spec): JetBrains Mono body /
    // Orbitron display typography, glass levels L1(0.72 window)/L2(0.65
    // button+popover)/L3(0.55 nested panel) off the RGB(10,19,26) base,
    // 0px-radius brutalist buttons, 150ms ease-in-out state transitions,
    // spec scrollbar + notification tokens, destructive STOP surface, and a
    // 4px radius on glass panels per the .glass-panel topology. Dead
    // palette entries from the baseline (--bg-dark-base, --font-glyph,
    // --yellow, and the never-read --accent-cyan-border-hover) are removed —
    // zero dead declarations survive.
    GM_addStyle(`
        :root {
            --bg-glass-l1: rgba(10, 19, 26, 0.72);
            --bg-glass-l2: rgba(10, 19, 26, 0.65);
            --bg-glass-l3: rgba(10, 19, 26, 0.55);
            --accent-cyan: #00E5FF;
            --text-cyan-active: #67E8F9;
            --accent-cyan-border-idle: rgba(0, 229, 255, 0.2);
            --accent-cyan-border-btn: rgba(0, 229, 255, 0.4);
            --accent-cyan-bg-hover: rgba(0, 229, 255, 0.2);
            --accent-cyan-bg-active: rgba(0, 229, 255, 0.3);
            --glow-cyan-active: rgba(0, 229, 255, 0.4);
            --glow-cyan-strong: rgba(0, 229, 255, 0.5);
            --aura-window: 0 0 40px rgba(0, 229, 255, 0.15);
            --aura-popover: 0 0 20px rgba(0, 229, 255, 0.15);
            --shadow-glass-base: -4px 8px 32px 0 rgba(0, 0, 0, 0.37);
            --edge-light-top: rgba(255, 255, 255, 0.1);
            --edge-light-left: rgba(255, 255, 255, 0.1);
            --text-primary: #00E5FF;
            --text-secondary: rgba(0, 229, 255, 0.7);
            --text-light: #ffffff;
            --font-body: 'JetBrains Mono', monospace;
            --font-display: 'Orbitron', sans-serif;
            --red: #FF0055;
        }

        .psi-glass-panel {
            background: var(--bg-glass-l2);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid rgba(0, 229, 255, 0.3);
            border-top: 1px solid var(--edge-light-top);
            border-left: 1px solid var(--edge-light-left);
            border-radius: 4px;
            box-shadow: var(--shadow-glass-base), var(--aura-popover);
        }
        @supports not (backdrop-filter: blur(1px)) {
            .psi-glass-panel, #psi-bulk-panel { background: rgba(10, 19, 26, 0.95) !important; }
        }

        .psi-btn {
            text-transform: uppercase;
            letter-spacing: 0.05em;
            font-size: 0.875rem;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 10px 20px;
            color: var(--text-primary);
            background: var(--bg-glass-l2);
            border: 1px solid var(--accent-cyan-border-btn);
            border-radius: 0px;
            transition: all 150ms ease-in-out;
            cursor: pointer;
            font-family: var(--font-body);
        }
        .psi-btn:hover:not(:disabled) {
            color: var(--text-cyan-active);
            background: var(--accent-cyan-bg-hover);
            border-color: var(--accent-cyan);
            box-shadow: 0 0 20px var(--glow-cyan-strong);
        }
        .psi-btn:active:not(:disabled) {
            color: var(--text-light);
            background: var(--accent-cyan-bg-active);
            border-color: var(--accent-cyan);
            box-shadow: inset 0 0 10px var(--glow-cyan-active);
        }
        .psi-btn:focus-visible {
            outline: 2px solid var(--accent-cyan);
            outline-offset: 2px;
        }
        .psi-btn:disabled {
            opacity: 0.3;
            cursor: not-allowed;
            border-color: rgba(0, 229, 255, 0.3);
            color: var(--text-secondary);
        }
        .psi-btn.psi-destructive {
            border-color: var(--red);
            color: var(--red);
        }
        .psi-btn.psi-destructive:hover:not(:disabled) {
            background: rgba(255, 0, 85, 0.3);
            border-color: var(--red);
            box-shadow: 0 0 25px var(--red);
            color: var(--text-light);
        }

        .psi-dl-glyph, .psi-stream-glyph {
            position: absolute;
            bottom: 8px;
            width: 32px;
            height: 32px;
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 9999;
            color: var(--accent-cyan);
            text-decoration: none !important;
            padding: 0;
            border-radius: 0px;
        }
        .psi-dl-glyph    { right: 8px; }
        .psi-stream-glyph { right: 48px; }
        .psi-dl-glyph svg,
        .psi-stream-glyph svg {
            width: 18px;
            height: 18px;
            stroke-width: 2.5;
            pointer-events: none;
            fill: currentColor;
        }

        .psi-main-dl-glyph     { top: 42px !important; bottom: auto !important; right: 8px  !important; z-index: 99999 !important; }
        .psi-main-stream-glyph { top: 42px !important; bottom: auto !important; right: 48px !important; z-index: 99999 !important; }

        #psi-visited-toggle {
            position: fixed;
            bottom: 8px;
            left: 8px;
            z-index: 999999;
            padding: 6px 12px;
            font: 700 11px var(--font-body);
            color: var(--text-secondary);
            user-select: none;
            border-radius: 0px;
            transition: all 150ms ease-in-out;
        }
        #psi-visited-toggle:hover { color: var(--accent-cyan); }

        body[data-psi-visited-mode="DIM"]  .psi-visited { opacity: 0.3 !important; filter: grayscale(100%); transition: opacity 150ms ease-in-out, filter 150ms ease-in-out; }
        body[data-psi-visited-mode="DIM"]  .psi-visited:hover { opacity: 0.9 !important; filter: none; }
        body[data-psi-visited-mode="HIDE"] .psi-visited { display: none !important; }

        .psi-img-dead { opacity: 0.25; filter: grayscale(1); }

        header, .bg-mute, .live-indicator-container, #liveCount, footer, [data-cl-spot],
        iframe[src*="ads"], iframe[src*="pop"], .banner, .ad-container, .ad-box,
        .adsbygoogle, .popup-ad, .ad-wrap { display: none !important; }

        .truncate.theName {
            white-space: normal !important;
            overflow: visible !important;
            text-overflow: unset !important;
        }

        @keyframes psi-slide-in {
            from { opacity: 0; transform: translateX(40px) scale(0.96); }
            to   { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes psi-fade-out {
            from { opacity: 1; transform: scale(1); }
            to   { opacity: 0; transform: translateX(20px) scale(0.94); }
        }
        @keyframes psi-fadeIn { to { opacity: 1; } }

        /* GAP 25 fix: dedicated toast column — the baseline parked every
           toast at identical fixed coordinates, so concurrent notifications
           (bulk engine + glyphs + menu feedback) overlapped into an
           unreadable smear. The stack owns the viewport anchor; each toast
           is a static flex row inside it. */
        #psi-toast-stack {
            position: fixed;
            top: 16px;
            right: 16px;
            z-index: 9999999;
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 8px;
            pointer-events: none;
            max-width: 420px;
        }
        .psi-toast {
            padding: 10px 16px;
            font: 700 11px/1.4 var(--font-body);
            color: var(--text-light);
            pointer-events: none;
            max-width: 420px;
            animation: psi-slide-in 0.15s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .psi-toast--dying { animation: psi-fade-out 0.15s ease forwards; }
        .psi-toast--glyph {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 8px 14px 8px 10px;
            border-color: rgba(0, 229, 255, 0.55);
        }
        .psi-toast-icon  { flex-shrink: 0; width: 36px; height: 36px; color: var(--accent-cyan); filter: drop-shadow(0 0 4px var(--glow-cyan-active)); }
        .psi-toast-label { color: var(--text-light); font: 700 11px/1.4 var(--font-body); letter-spacing: 0.05em; }

        /* Bulk Acquisition Panel */
        #psi-bulk-panel {
            position: fixed;
            bottom: 85px;
            right: 0;
            z-index: 2147483646;
            display: flex;
            border-radius: 4px 0 0 4px;
            overflow: hidden;
            background: var(--bg-glass-l1);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid var(--accent-cyan-border-idle);
            border-right: none;
            border-top: 1px solid var(--edge-light-top);
            border-left: 1px solid var(--edge-light-left);
            box-shadow: var(--shadow-glass-base), var(--aura-window);
            transition: transform 150ms ease-in-out, background 150ms ease-in-out;
            transform: translateX(calc(100% - 32px));
        }
        #psi-bulk-panel:hover,
        #psi-bulk-panel.psi-open { transform: translateX(0); }

        #psi-bulk-peek {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            width: 32px;
            flex-shrink: 0;
            background: var(--bg-glass-l3);
            border-right: 1px solid var(--accent-cyan-border-btn);
            color: var(--accent-cyan);
            cursor: pointer;
        }
        #psi-bulk-peek svg {
            width: 20px;
            height: 20px;
            filter: drop-shadow(0 0 8px var(--glow-cyan-active));
            transition: filter 150ms ease-in-out, transform 150ms ease-in-out;
        }
        #psi-bulk-panel:hover #psi-bulk-peek svg,
        #psi-bulk-panel.psi-open #psi-bulk-peek svg {
            filter: drop-shadow(0 0 12px var(--accent-cyan));
        }

        #psi-bulk-content {
            width: 320px;
            max-height: 80vh;
            overflow-y: hidden;
            padding: 12px;
            color: var(--text-cyan-active);
            font: 11px var(--font-body);
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        #psi-bulk-content h3 {
            margin: 0;
            font-family: var(--font-display);
            font-size: 14px;
            text-transform: uppercase;
            color: var(--text-cyan-active);
            text-shadow: 0 0 8px var(--glow-cyan-active);
            font-weight: 700;
            letter-spacing: 0.05em;
        }
        #psi-bulk-content .controls { display: flex; gap: 6px; margin-top: 4px; }

        #psi-bulk-progress {
            width: 100%;
            height: 6px;
            background: rgba(0, 0, 0, 0.4);
            border-radius: 0px;
            overflow: hidden;
            border: 1px solid rgba(0, 0, 0, 0.4);
        }
        #psi-bulk-bar {
            width: 0%;
            height: 100%;
            background: var(--accent-cyan);
            box-shadow: 0 0 8px var(--glow-cyan-active);
            transition: width 150ms ease-in-out;
        }

        #psi-bulk-log {
            max-height: 180px;
            overflow-y: auto;
            background: transparent;
            padding: 4px 0 0 0;
            display: none;
            margin-top: 4px;
        }
        #psi-bulk-log span {
            display: block;
            margin-bottom: 4px;
            border-left: 2px solid var(--accent-cyan);
            padding-left: 8px;
            opacity: 0;
            animation: psi-fadeIn 0.15s forwards;
            color: var(--text-cyan-active);
            font-size: 11px;
            word-break: break-all;
        }
        #psi-bulk-log::-webkit-scrollbar { width: 6px; height: 6px; }
        #psi-bulk-log::-webkit-scrollbar-track { background: rgba(0, 0, 0, 0.4); }
        #psi-bulk-log::-webkit-scrollbar-thumb { background: var(--accent-cyan); border-radius: 0px; }
        #psi-bulk-log::-webkit-scrollbar-thumb:hover { background: var(--text-cyan-active); }
        .psi-log-inf { color: var(--text-cyan-active); }
        .psi-log-ok  { color: #00E5FF !important; border-left-color: #00E5FF !important; }
        .psi-log-err { color: var(--red)   !important; border-left-color: var(--red)   !important; }
        .psi-log-dbg { color: rgba(103,232,249,0.5) !important; border-left-color: rgba(103,232,249,0.5) !important; display: none; }
    `);

    // =========================================================================
    // MODULE 3: NETWORK SNIFFING — CDN URL CLASSIFICATION
    // =========================================================================
    // Passively intercepts outgoing fetch/XHR to capture CDN media URLs in
    // transit. Stored in _lastCdnMedia for use as a fast-path fallback when
    // video.currentSrc is not yet populated (race condition on page load).
    // v7: every capture is also folded into the Module 3.5 URL ledger so
    // m3u8 playlists (hls.js traffic) and file CDN URLs aggregate uniformly.
    //
    // v7.4.0 [LM-C1 parity — THE aggregation fix]: the baseline wrapped
    // window.fetch and the SANDBOX's XMLHttpRequest — on sandboxed managers
    // (Tampermonkey default) page code (hls.js!) runs against unsafeWindow
    // transports the sandbox wraps never see, so the m3u8 sniffer was
    // structurally blind in exactly the context HLS playlists surface. That
    // is the root cause of "does not always aggregate the correct m3u8" —
    // LinkMasterBETA's net-hook installs into the PAGE context and therefore
    // always catches it. The sniffer now installs into BOTH contexts
    // (unsafeWindow first — the page context — then window), with a shared
    // mark so a shared object is never double-wrapped and a fingerprint-
    // masked toString so the wraps stay invisible to anti-tamper sweeps.
    // Additionally, response bodies of textual payloads (HTML / JSON /
    // playlist manifests) are swept for embedded media URLs — request-URL
    // capture alone cannot see URLs carried INSIDE API responses (the
    // LinkMaster IG harvester's proven technique, applied to the bunkr
    // domain). Request-URL classification, _lastCdnMedia semantics and the
    // GAP 26 epoch gate are byte-identical to the baseline.
    let _lastCdnMedia   = null;
    let _lastCdnMediaTs = 0; // v7.3.0 (GAP 26): capture epoch — gates the resolver fast-path

    function classifyRequestUrl(reqUrl) {
        if (!reqUrl || typeof reqUrl !== 'string') return;
        if (isCdnUrl(reqUrl)) {
            _lastCdnMedia   = reqUrl;
            _lastCdnMediaTs = Date.now();
            recordUrl(reqUrl, 'sniffer');
            console.log(`[Ψ-4NDR0666] M3: CDN URL captured: ${reqUrl.slice(0, 80)}`);
        } else if (isMediaPlaylist(reqUrl)) {
            recordUrl(reqUrl, 'sniffer');
        }
    }

    // Bounded textual sweep for media URLs embedded in response bodies
    // (absolute or protocol-relative). Binary and large media bodies are
    // rejected at the content-type gate BEFORE any clone()/text() call so
    // media streams are never teed into memory just to look for strings.
    const _MEDIA_URL_RE = /(?:(?:https?:)?\/\/)[^\s"'<>\\]+?\.(?:m3u8|mp4|webm|mkv|mov|zip|rar|7z)(?:\?[^\s"'<>\\]*)?/gi;
    function normalizeSniffText(text) {
        return text.replace(/\\\//g, '/').replace(/\\u0026/gi, '&').replace(/&amp;/g, '&');
    }
    function sniffResponseBodyText(text, baseUrl) {
        try {
            if (!text || typeof text !== 'string') return;
            const scan = normalizeSniffText(text.slice(0, 262144)); // 256 KB bound, JSON-escape aware
            for (const raw of scan.match(_MEDIA_URL_RE) || []) {
                let url = raw.replace(/[.,;]+$/, '');
                if (url.startsWith('//')) {
                    try { url = new URL(url, baseUrl || 'https://bunkr.invalid').href; }
                    catch (_) { continue; }
                }
                if (isCdnUrl(url) || isMediaPlaylist(url)) recordUrl(url, 'sniffer-body');
            }
        } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP */ }
    }

    function _sniffableContentType(ct) {
        if (!ct || typeof ct !== 'string') return true; // unknown → allow (scan is bounded)
        const c = ct.toLowerCase();
        if ((/^(video|image|audio)\//.test(c)) && !/mpegurl/.test(c)) return false;
        if (c.includes('octet-stream')) return false;
        return /text|json|xml|javascript|mpegurl/.test(c);
    }

    // v7.6.0 (suite v1.4.7): installFetchSniff/installXhrSniff are retired;
    // the request-URL classifier and the response-body sweeper ride the
    // NetHook shared hub's structured traffic channel
    // (__4NDR0_NET_API__.onTraffic, kernel-owned wraps) — request-phase
    // events carry the URL exactly as the baseline's wrap arguments did,
    // response-phase events carry the single bounded body read (the
    // baseline's per-wrap clone() calls are gone).
    //
    // Dual-context coverage (the v7.4.0 LM-C1 fix above) is preserved
    // structurally: the hub arms the PAGE realm (unsafeWindow — where
    // hls.js lives) on subscription, and propagate(window) additionally
    // arms the userscript sandbox realm when it is a distinct object —
    // one shared wrap set per realm instead of two stacked per-script
    // wraps per realm. A no-sandbox manager has window === unsafeWindow
    // and the propagate is skipped.
    //
    // Superset notes (GUP): beacon request URLs are now classified too
    // (baseline saw fetch/XHR only) — strictly more capture, same ledger.
    // The fetch-path gates (ok, non-204, sniffable content-type) are kept
    // for fetch-kind events; XHR-kind events keep the baseline XHR gate
    // (content-type only, any load status) — the asymmetry is the
    // baseline's own. Phantom respond bodies (source 'respond', including
    // this script's own stats verdicts) are swept exactly as the baseline
    // sniffer saw the defuser's synthetic Responses pass through its
    // wrap. json-XHR bodies arrive pre-stringified and are swept — the
    // baseline XHR tap threw on those and skipped.
    if (typeof __4NDR0_NET_API__ !== 'undefined') __4NDR0_NET_API__.onTraffic((ev) => {
        try {
            if (ev.phase === 'request') {
                classifyRequestUrl(ev.url);
                return;
            }
            if (ev.phase !== 'response') return;
            if (ev.kind === 'fetch') {
                if (typeof ev.status !== 'number' || ev.status < 200 || ev.status >= 300 || ev.status === 204) return;
            }
            if (!ev.body || !_sniffableContentType(ev.contentType || '')) return;
            // fetch response events carry the request URL as given; the
            // body sweep's relative-URL base must be absolute (the baseline
            // used res.url / this.responseURL, both absolute) — resolve
            // against the page location when the event URL is relative.
            let baseUrl = ev.url || '';
            if (baseUrl && !/^https?:/i.test(baseUrl)) {
                try { baseUrl = new URL(baseUrl, location.href).href; } catch (_) { baseUrl = location.href; }
            }
            sniffResponseBodyText(ev.body, baseUrl);
        } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP */ }
    });
    try {
        const _sandboxRealm = (typeof window !== 'undefined') ? window : null;
        if (_sandboxRealm && _sandboxRealm !== unsafeWindow && typeof __4NDR0_NET_API__ !== 'undefined') {
            __4NDR0_NET_API__.propagate(_sandboxRealm);
            console.log('[Ψ-4NDR0666] M3: sandbox-realm propagation armed (NetHook).');
        }
    } catch (e) {
        console.warn('[Ψ-4NDR0666] M3: sandbox-realm propagation skipped.', e);
    }

    // =========================================================================
    // MODULE 3.5: URL LEDGER — m3u8 / CDN AGGREGATION
    // =========================================================================
    // Vision item "m3u8 URL aggregation": every media URL observed anywhere
    // (passive sniffer, DOM resolvers, signed-API pipeline, download
    // vector) is recorded here exactly once, FIFO-capped, and exportable to
    // the clipboard as a newline-delimited list with m3u8 playlists first.
    function isMediaPlaylist(url) {
        if (!url || typeof url !== 'string') return false;
        return /\.m3u8(\?|#|$)/i.test(url);
    }

    // v7.2.0 [A3]: wayback URL unwrapper — the gateway through which every
    // archived artifact is classified. Wayback rewrites every href it
    // serves into https://web.archive.org/web/<timestamp>/<original>, so a
    // dead CDN file inside a snapshot page is still recognisably a CDN
    // file once the wrapper is stripped. Accepts the timestamp/modifier
    // segment in any of its legal shapes (14-digit, shorthand digits,
    // id_/if_ flags, trailing-* wildcard forms).
    function unwrapWebArchiveUrl(url) {
        if (!url || typeof url !== 'string') return null;
        const m = url.match(
            /^https?:\/\/(?:web\.)?archive\.org\/web\/(?:[^\/?#]+\/)?(https?:\/\/.+)$/i
        );
        return m ? m[1] : null;
    }

    function recordUrl(url, source) {
        if (!url || typeof url !== 'string') return;
        // v7.2.0 [A3]: archived URLs classify by their EMBEDDED original —
        // an archived CDN file is still a CDN file for ledger/export
        // purposes, and the wayback wrapper stays the Map key because it
        // is the URL that actually serves bytes.
        const classify = unwrapWebArchiveUrl(url) || url;
        const kind = isMediaPlaylist(classify) ? 'm3u8' : (isCdnUrl(classify) ? 'file' : null);
        if (!kind) return;
        if (_urlLedger.has(url)) {
            const rec = _urlLedger.get(url);
            rec.ts = Date.now();
            rec.sources.add(source);
            _urlLedger.delete(url);
            _urlLedger.set(url, rec); // re-insert to refresh LRU position
            return;
        }
        _urlLedger.set(url, { kind, ts: Date.now(), sources: new Set([source]) });
        if (_urlLedger.size > URL_LEDGER_MAX) {
            const oldest = _urlLedger.keys().next().value; // FIFO eviction
            _urlLedger.delete(oldest);
        }
    }

    function copyUrlLedger() {
        if (!_urlLedger.size) {
            showToast('Ledger empty — no CDN/m3u8 URLs captured yet.');
            return;
        }
        const playlists = [];
        const files = [];
        // GAP 22 fix: the URL lives in the Map key, not the record — the
        // baseline iterated .values() and read rec.url, exporting the
        // string "undefined" N times instead of the captured URLs.
        for (const [url, rec] of _urlLedger) {
            if (rec.kind === 'm3u8') playlists.push(url); else files.push(url);
        }
        robustCopy(playlists.concat(files).join('\n'), null);
        showToast(`📋 Ledger copied: ${playlists.length} m3u8 / ${files.length} CDN URLs.`, 4000, true);
    }

    // v7.1.0: freshest playlist at/after a timestamp — the STREAM glyph's
    // HLS fast-path. hls.js surfaces the m3u8 only through network traffic,
    // which the Module 3 sniffer records here as it loads.
    function latestPlaylistFromLedger(sinceTs = 0) {
        let bestUrl = null;
        let bestTs  = 0;
        for (const [url, rec] of _urlLedger) {
            if (rec.kind !== 'm3u8' || rec.ts < sinceTs) continue;
            if (rec.ts >= bestTs) { bestTs = rec.ts; bestUrl = url; }
        }
        return bestUrl;
    }

    // v7.9.0: freshest non-expired direct CDN media URL at/after a timestamp —
    // complements latestPlaylistFromLedger so direct-MP4/media pages (e.g.
    // c2rm-b.cdn.cr/storage/media/....mp4?token=...&ex=...) surface from the
    // Module 3 passive sniffer instead of falling through to Tier E gateway links.
    function latestCdnFromLedger(sinceTs = 0) {
        let bestUrl = null;
        let bestTs  = 0;
        for (const [url, rec] of _urlLedger) {
            if (rec.kind !== 'file' || rec.ts < sinceTs) continue;
            if (typeof isSignedUrlExpired === 'function' && isSignedUrlExpired(url)) continue;
            if (rec.ts >= bestTs) { bestTs = rec.ts; bestUrl = url; }
        }
        return bestUrl;
    }

    // v7.9.0: comprehensive live-DOM media extractor — scans all <video> and
    // <source> elements (including open shadow roots) for currentSrc, src, and
    // data-src attributes before falling back to direct CDN anchors. Prevents
    // single-asset pages whose <video> uses child <source src="..."> or lazy
    // currentSrc from falling through to dl.bunkr.*/file/<id> gateway URLs.
    function extractLiveDomMediaUrl({ preferPlaylist = false } = {}) {
        const resolveCandidate = (raw) => {
            if (!raw || typeof raw !== 'string') return null;
            const trimmed = raw.trim();
            if (!trimmed || trimmed.startsWith('blob:') || trimmed.startsWith('data:')) return null;
            let abs;
            try { abs = new URL(trimmed, location.href).href; } catch (_) { return null; }
            if (typeof isSignedUrlExpired === 'function' && isSignedUrlExpired(abs)) return null;
            if (isMediaPlaylist(abs) || isCdnUrl(abs)) return abs;
            const unwrapped = unwrapWebArchiveUrl(abs);
            if (unwrapped && (isMediaPlaylist(unwrapped) || isCdnUrl(unwrapped))) return abs;
            return null;
        };

        let firstCdn = null;
        let firstPlaylist = null;
        const consider = (raw) => {
            const abs = resolveCandidate(raw);
            if (!abs) return false;
            if (isMediaPlaylist(abs)) {
                if (!firstPlaylist) firstPlaylist = abs;
                return preferPlaylist;
            }
            if (!firstCdn) firstCdn = abs;
            return !preferPlaylist;
        };

        const roots = [document];
        const seenRoots = new Set(roots);
        const collectOpenShadowRoots = (root) => {
            try {
                for (const el of root.querySelectorAll('*')) {
                    if (el.shadowRoot && !seenRoots.has(el.shadowRoot)) {
                        seenRoots.add(el.shadowRoot);
                        roots.push(el.shadowRoot);
                        collectOpenShadowRoots(el.shadowRoot);
                    }
                }
            } catch (_) { /* EAFP */ }
        };
        collectOpenShadowRoots(document);

        for (const root of roots) {
            let videos;
            try { videos = root.querySelectorAll('video'); } catch (_) { continue; }
            for (const v of videos) {
                if (consider(v.currentSrc)) return firstPlaylist || firstCdn;
                if (consider(v.src)) return firstPlaylist || firstCdn;
                if (consider(v.getAttribute('src'))) return firstPlaylist || firstCdn;
                if (consider(v.getAttribute('data-src'))) return firstPlaylist || firstCdn;
                for (const s of v.querySelectorAll('source')) {
                    if (consider(s.src)) return firstPlaylist || firstCdn;
                    if (consider(s.getAttribute('src'))) return firstPlaylist || firstCdn;
                    if (consider(s.getAttribute('data-src'))) return firstPlaylist || firstCdn;
                }
            }
            let sources;
            try { sources = root.querySelectorAll('source[src], source[data-src]'); } catch (_) { continue; }
            for (const s of sources) {
                if (consider(s.src)) return firstPlaylist || firstCdn;
                if (consider(s.getAttribute('src'))) return firstPlaylist || firstCdn;
                if (consider(s.getAttribute('data-src'))) return firstPlaylist || firstCdn;
            }
        }

        if (!firstPlaylist && !firstCdn) {
            for (const root of roots) {
                let anchors;
                try { anchors = root.querySelectorAll("a[href*='cdn'], a[download][href]"); } catch (_) { continue; }
                for (const a of anchors) {
                    if (consider(a.getAttribute('href'))) return firstPlaylist || firstCdn;
                }
            }
        }

        return preferPlaylist ? (firstPlaylist || firstCdn) : (firstCdn || firstPlaylist);
    }

    GM_registerMenuCommand('📋 Copy URL Ledger (m3u8 + CDN)', copyUrlLedger);

    // v7.1.0: the vision's "copying of the m3u8 url" as a first-class export,
    // not a mixed-list byproduct.
    GM_registerMenuCommand('📋 Copy m3u8 URLs Only', () => {
        const playlists = [];
        for (const [url, rec] of _urlLedger) {
            if (rec.kind === 'm3u8') playlists.push(url);
        }
        if (!playlists.length) {
            showToast('No m3u8 playlists captured yet — play or resolve a video first.', 4000);
            return;
        }
        robustCopy(playlists.join('\n'), null);
        showToast(`📋 ${playlists.length} m3u8 URL(s) copied.`, 4000, true);
    });

    // =========================================================================
    // MODULE 4: STATE-AWARE SORT HIJACK (Polled)
    // =========================================================================
    const GRID_ITEM_SEL = '#galleryGrid > .theItem, .grid-images > .theItem, .theItem, .grid-images_box';

    function getAlbumFilesData() {
        try {
            if (typeof unsafeWindow !== 'undefined' && Array.isArray(unsafeWindow.albumFiles) && unsafeWindow.albumFiles.length > 0) {
                return unsafeWindow.albumFiles;
            }
        } catch (_) { /* EAFP: cross-compartment sandbox */ }
        try {
            if (Array.isArray(window.albumFiles) && window.albumFiles.length > 0) {
                return window.albumFiles;
            }
        } catch (_) { /* EAFP */ }
        return null;
    }

    function isAdvancedViewActive() {
        try {
            if (new URLSearchParams(window.location.search).get('advanced') === '1') return true;
        } catch (_) { /* EAFP */ }
        return !!(document.getElementById('resultsCounter') || getAlbumFilesData());
    }

    function extractGridItemName(el, link) {
        if (el) {
            const nameEl = el.querySelector('.theName, .grid-images_box-txt p');
            if (nameEl && nameEl.textContent.trim()) return nameEl.textContent.trim();
            const elTitle = el.getAttribute('title');
            if (elTitle && elTitle.trim()) return elTitle.trim();
        }
        if (link) {
            const linkTitle = link.getAttribute('title');
            if (linkTitle && linkTitle.trim()) return linkTitle.trim();
            const img = link.querySelector('img');
            const alt = img ? (img.alt || '').trim() : '';
            if (alt && !/^(image|thumbnail|icon)$/i.test(alt)) return alt;
            const sp = link.querySelector('p, span');
            if (sp && sp.textContent.trim()) return sp.textContent.trim();
        }
        if (el) {
            const fallbackP = el.querySelector('p:not(.theSize):not(.theDate)');
            if (fallbackP && fallbackP.textContent.trim()) return fallbackP.textContent.trim();
        }
        return '';
    }

    function forceLargestFirst() {
        if (!currentAlbumMatch()) return;
        if (_sortExecuted) return;
        let attempts = 0;
        const sortInterval = setInterval(() => {
            attempts++;
            // In ?advanced=1 mode, #galleryGrid starts empty in HTML until
            // Bunkr's inline script hydrates window.albumFiles into .theItem
            // cards; wait for hydration before clicking .btnSize.
            if (isAdvancedViewActive() && attempts < 10) {
                const gridEl = document.getElementById('galleryGrid') || document.querySelector('.grid-images');
                if (gridEl && !gridEl.querySelector('.theItem')) return;
            }
            const sizeBtn =
                document.querySelector('.btnSize, button[title*="size"], a[href*="sort=size"]') ||
                Array.from(document.querySelectorAll('a, button')).find(
                    e => e.textContent.trim().toLowerCase() === 'size'
                );
            if (sizeBtn) {
                clearInterval(sortInterval);
                _sortExecuted = true;
                console.log('[Ψ-4NDR0666] Size sort node acquired. Initiating descent (click 1/2).');
                sizeBtn.click();
                setTimeout(() => {
                    console.log('[Ψ-4NDR0666] Secondary descent strike (click 2/2).');
                    if (sizeBtn.tagName === 'A' && sizeBtn.href) {
                        const descUrl = new URL(sizeBtn.href);
                        descUrl.searchParams.set('order', 'desc');
                        window.location.href = descUrl.href;
                    } else {
                        sizeBtn.click();
                    }
                }, 400);
            } else if (attempts > 15) {
                clearInterval(sortInterval);
                console.log('[Ψ-4NDR0666] Size sort node not found after 15 cycles. Aborting.');
            }
        }, 400);
        window.addEventListener('beforeunload', () => clearInterval(sortInterval), { once: true });
        activateAdvancedView();
    }

    function activateAdvancedView() {
        if (!currentAlbumMatch()) return;
        if (isAdvancedViewActive()) return;
        let avAttempts = 0;
        const avInterval = setInterval(() => {
            avAttempts++;
            if (isAdvancedViewActive()) { clearInterval(avInterval); return; }
            const hasPagination = document.querySelector(
                '.pagination, [aria-label="Pagination"], nav.pagination, .album-toolbar .pagination'
            );
            if (!hasPagination) { clearInterval(avInterval); return; }

            let advBtn = document.querySelector(
                '.album-toolbar a.mode-toggle-btn[href*="advanced=1"], ' +
                '.album-toolbar a[href*="advanced=1"], ' +
                'a.mode-toggle-btn[href*="advanced"], ' +
                'a[href*="advanced=1"], ' +
                'body > main > div.album-toolbar > div > a[href*="advanced"]'
            );
            if (!advBtn) {
                advBtn = Array.from(
                    document.querySelectorAll('.album-toolbar a, .album-toolbar .mode-toggle-btn, [class*="toolbar"] a')
                ).find(el =>
                    el.id !== 'advToggle' &&
                    !el.classList.contains('adv-btn') &&
                    /advanced\s*view|all\s*files|infinite|load\s*all|full\s*view/i.test(el.textContent)
                );
            }
            if (advBtn) {
                clearInterval(avInterval);
                console.log('[Ψ-4NDR0666] Advanced view anchor found. Activating infinite scroll.');
                if (advBtn.tagName === 'A' && advBtn.href) {
                    const advUrl = new URL(advBtn.href, window.location.href);
                    advUrl.searchParams.set('advanced', '1');
                    advUrl.searchParams.set('sort', 'size');
                    advUrl.searchParams.set('order', 'desc');
                    window.location.replace(advUrl.href);
                } else {
                    advBtn.click();
                }
            } else if (avAttempts > 20) {
                clearInterval(avInterval);
                console.log('[Ψ-4NDR0666] Advanced view anchor not found on paginated album; routing directly to ?advanced=1.');
                const advUrl = new URL(window.location.href);
                advUrl.searchParams.delete('page');
                advUrl.searchParams.set('advanced', '1');
                advUrl.searchParams.set('sort', 'size');
                advUrl.searchParams.set('order', 'desc');
                window.location.replace(advUrl.href);
            }
        }, 500);
        window.addEventListener('beforeunload', () => clearInterval(avInterval), { once: true });
    }

    // =========================================================================
    // MODULE 5: FORENSIC STATE TRACKER
    // =========================================================================
    function _loadVisitedFromStorage() {
        try {
            const raw = localStorage.getItem(VISITED_KEY);
            if (raw) return new Set(JSON.parse(raw));
        } catch (e) { console.debug('BUNKR visited-cache localStorage read rejected — falling through:', e && e.message); }
        try {
            const raw = GM_getValue(VISITED_KEY, null);
            if (raw) return new Set(JSON.parse(raw));
        } catch (e) { console.debug('BUNKR visited-cache GM read rejected — falling through:', e && e.message); }
        return new Set();
    }

    function getVisitedCache() {
        if (_visitedCache === null) _visitedCache = _loadVisitedFromStorage();
        return _visitedCache;
    }

    function addVisited(id) {
        if (!id) return;
        const cache = getVisitedCache();
        if (cache.has(id)) return;
        cache.add(id);
        _visitedDirty = true;
        if (cache.size > MAX_VISITED) {
            const [oldest] = cache;   // FIFO eviction
            cache.delete(oldest);
        }
    }

    window.addEventListener('beforeunload', () => {
        if (_visitedDirty && _visitedCache) {
            try { localStorage.setItem(VISITED_KEY, JSON.stringify([..._visitedCache])); } catch (e) { console.debug('BUNKR visited-cache localStorage write rejected at unload:', e && e.message); }
            try { GM_setValue(VISITED_KEY, JSON.stringify([..._visitedCache])); } catch (e) { console.debug('BUNKR visited-cache GM write rejected at unload:', e && e.message); }
        }
    });

    function initVisitedTracker() {
        const pathParts = window.location.pathname.split('/');
        if (['v', 'f', 'd'].includes(pathParts[1]) && pathParts[2]) {
            addVisited(pathParts[2]);
        }
        if (document.getElementById('psi-visited-toggle')) return;
        _visitedMode = localStorage.getItem(MODE_KEY) || 'DIM';
        document.body.setAttribute('data-psi-visited-mode', _visitedMode);

        const toggleBtn       = document.createElement('button');
        toggleBtn.id          = 'psi-visited-toggle';
        toggleBtn.className   = 'psi-glass-panel psi-btn';
        toggleBtn.setAttribute('aria-label', 'Toggle visited assets visibility');
        toggleBtn.textContent = `👁 VISITED: ${_visitedMode}`;
        toggleBtn.title       =
            'Left-Click: Cycle Mode (DIM/HIDE/SHOW)\n' +
            'Right-Click: Purge Registry\n' +
            'Hotkey V: Cycle Mode\n' +
            'Buffer: 10,000 items max (FIFO)';
        toggleBtn.onclick = (e) => {
            e.preventDefault();
            const idx    = MODES.indexOf(_visitedMode);
            _visitedMode = MODES[(idx + 1) % MODES.length];
            localStorage.setItem(MODE_KEY, _visitedMode);
            document.body.setAttribute('data-psi-visited-mode', _visitedMode);
            toggleBtn.textContent = `👁 VISITED: ${_visitedMode}`;
        };
        toggleBtn.oncontextmenu = (e) => {
            e.preventDefault();
            if (window.confirm(
                '[Ψ-4NDR0666OS] PURGE WARNING:\nClear the local storage of all visited assets?'
            )) {
                localStorage.removeItem(VISITED_KEY);
                _visitedCache = new Set();
                _visitedDirty = false;
                location.reload();
            }
        };
        document.body.appendChild(toggleBtn);

        GM_registerMenuCommand('💾 Save History',  exportVisitedRegistry);
        GM_registerMenuCommand('📂 Load History',  importVisitedRegistry);
        GM_registerMenuCommand('☠ Purge History', () => {
            localStorage.removeItem(VISITED_KEY);
            try { GM_setValue(VISITED_KEY, null); } catch (e) { console.debug('BUNKR visited-cache GM purge rejected:', e && e.message); }
            _visitedCache = new Set();
            _visitedDirty = false;
            location.reload();
        });
    }

    function exportVisitedRegistry() {
        const cache   = getVisitedCache();
        const fname   = 'bunkr_visited.json';
        const payload = JSON.stringify({
            version:  '1.0',
            exported: new Date().toISOString(),
            count:    cache.size,
            domain:   TARGET_DOMAIN,
            assets:   [...cache],
        }, null, 2);

        const blob = new Blob([payload], { type: 'application/json' });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a');
        a.href     = url;
        a.download = fname;
        a.click();
        URL.revokeObjectURL(url);
        showToast(`💾 ${cache.size} assets exported → ${fname}`);
    }

    // Persists the live cache through both storage backends. Mirrors the
    // dual-write already used by the beforeunload handler — kept identical
    // rather than factored into a shared helper, so this unit stays a
    // faithful drop-in twin of the existing save path (no new abstraction
    // layer introduced for a two-line write).
    function _persistVisitedNow(cache) {
        try { localStorage.setItem(VISITED_KEY, JSON.stringify([...cache])); } catch (e) { console.debug('BUNKR visited-cache localStorage persist rejected:', e && e.message); }
        try { GM_setValue(VISITED_KEY, JSON.stringify([...cache])); } catch (e) { console.debug('BUNKR visited-cache GM persist rejected:', e && e.message); }
    }

    function importVisitedRegistry() {
        const input       = document.createElement('input');
        input.type        = 'file';
        input.accept       = 'application/json,.json';
        input.style.display = 'none';

        input.addEventListener('change', () => {
            const file = input.files && input.files[0];
            input.remove();
            if (!file) return;

            const reader = new FileReader();
            reader.onerror = () => showToast('⚠ Import failed: could not read file.', 4000);
            reader.onload = () => {
                let parsed;
                try {
                    parsed = JSON.parse(reader.result);
                } catch (e) {
                    showToast('⚠ Import failed: not valid JSON.', 4000);
                    return;
                }

                // Accept both the exportVisitedRegistry() envelope
                // ({assets:[...]}) and a bare array, for portability with
                // hand-edited or externally generated registries.
                const assets = Array.isArray(parsed) ? parsed : parsed?.assets;
                if (!Array.isArray(assets)) {
                    showToast('⚠ Import failed: no assets[] array found.', 4000);
                    return;
                }

                const cache = getVisitedCache();
                let added   = 0;
                for (const id of assets) {
                    if (typeof id !== 'string' || !id || cache.has(id)) continue;
                    cache.add(id);
                    added++;
                }
                // Same FIFO eviction policy as addVisited() — a bulk import
                // must not silently blow past the cap it would otherwise
                // respect one addVisited() call at a time.
                while (cache.size > MAX_VISITED) {
                    const [oldest] = cache;
                    cache.delete(oldest);
                }

                _visitedDirty = false; // just wrote it below; beforeunload has nothing further to do
                _persistVisitedNow(cache);

                // Re-tag any grid items already rendered on the current page
                // so the imported registry takes visible effect immediately,
                // without requiring a reload.
                document.querySelectorAll(GRID_ITEM_SEL).forEach(el => {
                    const links = el.querySelectorAll('a[href^="/f/"], a[href^="/v/"], a[href*="/d/"]');
                    if (!links.length) return;
                    const hrefs = new Set([...links].map(a => a.getAttribute('href')));
                    if (hrefs.size > 1) return;
                    const alphaId = links[0].getAttribute('href').split('/').pop();
                    if (cache.has(alphaId)) el.classList.add('psi-visited');
                });

                showToast(`📂 Imported ${added} new / ${cache.size} total assets.`, 4000, true);
            };
            reader.readAsText(file);
        }, { once: true });

        // v7 GAP 20 fix: browsers fire 'cancel' when the file dialog is
        // dismissed without a selection — remove the orphaned hidden input
        // instead of leaving it parked in the DOM for the page lifetime.
        input.addEventListener('cancel', () => input.remove());

        document.body.appendChild(input);
        input.click();
    }

    // =========================================================================
    // MODULE 6: ACQUISITION UTILITIES
    // =========================================================================
    /* [R3 createElement migration — suite v1.4.4] The four module-scope SVG
     * STRING constants are retired: every glyph mount/swap below uses these
     * createElementNS builders instead (TT-immune by construction — no
     * TrustedHTML assignment anywhere). Each call returns a FRESH element
     * so swap/restore cycles never share mounted nodes. */
    const SVG_NS = 'http://www.w3.org/2000/svg';
    function svgEl(tag, attrs, parent) {
        const n = document.createElementNS(SVG_NS, tag);
        if (attrs) for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
        if (parent) parent.appendChild(n);
        return n;
    }
    function psiDownloadGlyph() {
        const svg = svgEl('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
        svgEl('path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }, svg);
        svgEl('polyline', { points: '7 10 12 15 17 10' }, svg);
        svgEl('line', { x1: '12', y1: '15', x2: '12', y2: '3' }, svg);
        return svg;
    }
    function psiStreamGlyph() {
        const svg = svgEl('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
        svgEl('polygon', { points: '5 3 19 12 5 21 5 3' }, svg);
        return svg;
    }
    function psiSpinnerGlyph() {
        const s = document.createElement('span');
        s.style.cssText = 'font-size:8px;font-family:var(--font-body);';
        s.textContent = '...';
        return s;
    }
    function psiSpecGlyph() {
        const svg = svgEl('svg', { viewBox: '0 0 128 128', xmlns: SVG_NS, class: 'psi-toast-icon', fill: 'none', stroke: 'currentColor', 'stroke-width': '3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
        svgEl('path', { class: 'glyph-ring-1', d: 'M 64,12 A 52,52 0 1 1 63.9,12 Z', 'stroke-dasharray': '21.78 21.78', 'stroke-width': '2' }, svg);
        svgEl('path', { class: 'glyph-ring-2', d: 'M 64,20 A 44,44 0 1 1 63.9,20 Z', 'stroke-dasharray': '10 10', 'stroke-width': '1.5', opacity: '0.7' }, svg);
        svgEl('path', { class: 'glyph-hex', d: 'M64 30 L91.3 47 L91.3 81 L64 98 L36.7 81 L36.7 47 Z' }, svg);
        const t = svgEl('text', { x: '64', y: '67', 'text-anchor': 'middle', 'dominant-baseline': 'middle', fill: 'currentColor', stroke: 'none', 'font-size': '56', 'font-weight': '700', 'font-family': "'Cinzel Decorative', serif", class: 'glyph-core-psi' }, svg);
        t.textContent = 'Ψ';
        return svg;
    }
    /* General element builder — same contract as the kernel's Ψ.core.$new
     * (variadic children, null-skipped, style string-or-object; data-dash,
     * aria-dash and role attrs via setAttribute, on-prefixed keys as
     * listeners). */
    function mkEl(tag, attrs, ...rest) {
        const el = document.createElement(tag);
        if (attrs) {
            for (const key of Object.keys(attrs)) {
                const val = attrs[key];
                if (val == null) continue;
                if (key === 'style' && typeof val === 'object') Object.assign(el.style, val);
                else if (key.startsWith('data-') || key.startsWith('aria-') || key === 'role' || key === 'class') el.setAttribute(key, String(val));
                else if (key.startsWith('on') && typeof val === 'function') el.addEventListener(key.slice(2), val);
                else if (key in el && typeof val !== 'string') el[key] = val;
                else el.setAttribute(key, String(val));
            }
        }
        const kids = [];
        for (const c of rest) { if (Array.isArray(c)) kids.push(...c); else kids.push(c); }
        for (const c of kids) {
            if (c == null) continue;
            el.append(c instanceof Node ? c : document.createTextNode(String(c)));
        }
        return el;
    }

    function isCdnUrl(url) {
        if (!url || typeof url !== 'string') return false;
        // v7.1.0 [LM-B3]: bunkr{1,3} makes the bunkr/bunkrr/bunkrrr family
        // explicit (the old 'bunkr|bunkrr' pair substring-matched bunkrrr
        // anyway; coverage is unchanged, intent is now declared).
        return /(cdn\.cr|bunkr{1,3}|scdn\.st|media-)/i.test(url) &&
               /\.(mp4|webm|mkv|mov|avi|zip|rar|7z|jpg|jpeg|png|gif|webp|m3u8)(\?|#|$)/i.test(url);
    }

    // v7.3.0 (GAP 27): signed CDN URLs embed their own expiry epoch in the
    // `ex` query parameter. The grid glyph's dataset cache previously
    // reused the first successful resolution forever — a click after token
    // lapse downloaded the CDN's 403 page instead of the file. Non-signed
    // URLs (archive snapshots, plain links) return false and stay cached,
    // preserving the baseline fast path exactly. A 30s clock-skew margin
    // treats "about to expire" as expired so the download never races the
    // token's death.
    function isSignedUrlExpired(url) {
        try {
            const ex = parseInt(new URL(url).searchParams.get('ex'), 10);
            return Number.isFinite(ex) && ex > 0 && (ex * 1000) <= (Date.now() + 30000);
        } catch (_) { return false; } // non-URL / unsigned → cached path stays (baseline)
    }

    function nativeDownload(url, hint) {
        const name = (hint ||
            url.split('/').pop().split('?')[0].split('#')[0] ||
            'bunkr_download')
            .replace(/[\\/:*?"<>|]/g, '_')  // parity with downloadBulkFile sanitization
            .substring(0, 200);
        console.log(`[Ψ-4NDR0666] Initiating native download: ${name}`);
        recordUrl(url, 'download'); // v7: every download vector feeds the ledger
        showToast(`⦒ █▓░ Download initiated: ${name}`, 3000, true);

        // Baseline path — retained unconditionally as the fallback.
        // (Cross-origin <a download> clicks have the download attribute
        // ignored by the browser's same-origin policy, but the CDN's
        // Content-Disposition usually settles it.)
        const anchorFallback = () => {
            const a = document.createElement('a');
            a.href     = url;
            a.download = name;
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => a.remove(), 1000);
        };

        // GAP 23 fix: prefer the privileged manager download channel when
        // available — hard-bounded (Gate 4.2, 60s like the bulk engine) and
        // registered in the shared abort registry so the bulk STOP surface
        // can abort it. Any failure falls back to the anchor path above.
        if (typeof GM_download !== 'function') { anchorFallback(); return; }

        let settled = false;
        let hardTimeout = null;
        const control = GM_download({
            url,
            name,
            saveAs: false,
            headers: { 'Referer': `${DL_API_BASE}/` },
            onerror(e) {
                if (settled) return;
                settled = true;
                if (hardTimeout) clearTimeout(hardTimeout);
                _activeRequests.delete(control);
                const reason = (e && (e.error || e.message)) ? (e.error || e.message) : 'unknown GM_download error';
                console.warn(`[Ψ-4NDR0666] GM_download failed (${String(reason)}) — anchor fallback engaging.`);
                anchorFallback();
            },
            onload() {
                if (settled) return;
                settled = true;
                if (hardTimeout) clearTimeout(hardTimeout);
                _activeRequests.delete(control);
                console.log(`[Ψ-4NDR0666] GM_download complete: ${name}`);
            },
        });
        _activeRequests.add(control);
        hardTimeout = setTimeout(() => {
            if (settled) return;
            settled = true;
            try { control && typeof control.abort === 'function' && control.abort(); } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP */ }
            _activeRequests.delete(control);
            console.warn('[Ψ-4NDR0666] GM_download hard-bounded at 60s — anchor fallback engaging.');
            anchorFallback();
        }, 60000);
    }

    function robustCopy(text, overlay) {
        const isGlyph     = overlay && (
            overlay.classList.contains('psi-dl-glyph') ||
            overlay.classList.contains('psi-stream-glyph')
        );
        const origNodes   = isGlyph ? [...overlay.childNodes]  : [];
        const origColor   = isGlyph ? overlay.style.color  : '';
        const origBorder  = isGlyph ? overlay.style.borderColor : '';

        const onCopied = () => {
            if (!isGlyph) return;
            overlay.replaceChildren(mkEl('span', { style: 'font-size:14px;font-family:var(--font-body);font-weight:bold;' }, '✓'));
            overlay.style.color       = 'var(--accent-cyan)';
            overlay.style.borderColor = 'var(--accent-cyan)';
            setTimeout(() => {
                overlay.replaceChildren(...origNodes.map(n => n.cloneNode(true)));
                overlay.style.color       = origColor;
                overlay.style.borderColor = origBorder;
            }, 1400);
        };
        const onFailed = () => {
            if (!isGlyph) return;
            overlay.replaceChildren(mkEl('span', { style: 'font-size:14px;font-family:var(--font-body);font-weight:bold;' }, 'X'));
            overlay.style.color       = 'var(--red)';
            overlay.style.borderColor = 'var(--red)';
            setTimeout(() => {
                overlay.replaceChildren(...origNodes.map(n => n.cloneNode(true)));
                overlay.style.color       = origColor;
                overlay.style.borderColor = origBorder;
            }, 2200);
        };

        try {
            if (typeof GM_setClipboard !== 'undefined') {
                GM_setClipboard(text, 'text');
                onCopied();
            } else {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.setAttribute('readonly', '');
                Object.assign(ta.style, { position: 'absolute', left: '-9999px' });
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                ta.remove();
                onCopied();
            }
        } catch (e) {
            onFailed();
        }
    }

    // =========================================================================
    // MODULE 6.4: DOM-DRIVEN CDN EXTRACTOR
    // =========================================================================
    /**
     * resolveDomStreamUrl — DOM-first single-asset CDN/m3u8 URL resolver.
     *
     * v7.1.0 MIGRATION: the resolver core is the hardened engine from
     * LinkMasterBETA v5.1.1's resolveBunkrStreamLink — the operator's
     * documented fallback whenever this script fails to acquire the
     * m3u8/CDN URL. Three of its fixes are load-bearing here:
     *   [LM-B3] every extracted candidate is resolved against the page it
     *           was scraped from (new URL(raw, pageUrl)) — DOMParser
     *           documents resolve against about:blank, so relative CDN
     *           paths were mangled into unusable pseudo-URLs (the baseline
     *           read .href/.content directly off the parsed document).
     *   [LM-G8] CDN anchor selectors accept token/query-string links
     *           (href*='.mp4?' variants) — real bunkr CDN links carry
     *           signed query strings which href$='.mp4' can NEVER match.
     *           Both hops of the baseline chain had exactly this defect;
     *           it is the failure mode that forced the LinkMaster fallback.
     *   [LM-G6] onabort handlers settle both hops — an aborted GM
     *           transport can no longer leave the calling glyph spinner
     *           stuck forever.
     * v7.1.0 additions: m3u8 playlists are accepted regardless of host
     * family (bunkr rotates HLS CDN hosts); source[type='application/
     * x-mpegURL'] is honored; inline <script> text is swept for .m3u8 URLs
     * (hls.js embeds / JSON blobs); preferPlaylist reorders the chain so
     * the STREAM glyph receives the HLS playlist while the DL glyph still
     * receives the file URL.
     *
     * Used ONLY for single-asset view pages (/v/, /f/, /d/) where
     * video.currentSrc may not yet be populated. Falls back through:
     *   0. targetUrl already CDN/playlist · sniffer fast-path · (playlist
     *      preference) freshest sniffed playlist for this page epoch
     *   1. OG video meta tag
     *   2. <source type='application/x-mpegURL'>
     *   3. <source src> / <video src> (blob: rejected)
     *   4. inline-script .m3u8 sweep
     *   5. Direct CDN anchor in fetched HTML (query-tolerant)
     *   6. Gateway page #download-btn (second GM_xmlhttpRequest hop)
     *
     * For signed/authenticated resolution prefer resolveBulkFile() (the
     * module-scope 3-hop pipeline, armed on every page as of v7.1.0),
     * which remains the most reliable source.
     *
     * v7: every successful resolution is folded into the Module 3.5 URL
     * ledger so DOM-sourced URLs aggregate with sniffed/API-sourced ones.
     */
    async function resolveDomStreamUrl(targetUrl, { preferPlaylist = false, allowGateway = false } = {}) {
        if (!targetUrl) return null;
        if (isCdnUrl(targetUrl) || isMediaPlaylist(targetUrl)) return targetUrl;

        // v7.2.0 [A3]: a wayback-wrapped media URL IS the media (wayback
        // serves the bytes at the wrapper URL) — settle immediately
        // instead of re-fetching the whole chain for it.
        const targetUnwrapped = unwrapWebArchiveUrl(targetUrl);
        if (targetUnwrapped && (isCdnUrl(targetUnwrapped) || isMediaPlaylist(targetUnwrapped))) {
            recordUrl(targetUrl, 'archive');
            return targetUrl;
        }

        // v7.8.0: passive sniffer fast-paths belong strictly to the CURRENT
        // page — album grid glyphs and STREAMS bulk runs resolve foreign
        // targetUrls and must never inherit the album page's _lastCdnMedia
        // or ledger playlist. When preferPlaylist is true, check the ledger's
        // m3u8 BEFORE _lastCdnMedia and never short-circuit on a non-playlist.
        const isCurrentPageTarget = (() => {
            try {
                const a = new URL(String(targetUrl), location.href);
                const b = new URL(location.href);
                return a.origin === b.origin && a.pathname === b.pathname;
            } catch (_) { return false; }
        })();

        if (isCurrentPageTarget && preferPlaylist) {
            const live = latestPlaylistFromLedger(_ledgerEpoch);
            if (live) {
                console.log('[Ψ-4NDR0666] Ledger m3u8 fast-path hit.');
                return live;
            }
        }

        let currentPageCdnFallback = null;
        if (isCurrentPageTarget) {
            const liveDom = extractLiveDomMediaUrl({ preferPlaylist });
            if (liveDom) {
                if (!preferPlaylist || isMediaPlaylist(liveDom)) {
                    console.log('[Ψ-4NDR0666] Live DOM media fast-path hit.');
                    recordUrl(liveDom, 'dom');
                    return liveDom;
                }
                currentPageCdnFallback = liveDom;
            }
        }

        if (
            isCurrentPageTarget &&
            _lastCdnMedia &&
            _lastCdnMediaTs >= _ledgerEpoch &&
            !isSignedUrlExpired(_lastCdnMedia) &&
            (preferPlaylist
                ? isMediaPlaylist(_lastCdnMedia)
                : (isCdnUrl(_lastCdnMedia) || isMediaPlaylist(_lastCdnMedia)))
        ) {
            console.log('[Ψ-4NDR0666] M3 passive intercept fast-path hit.');
            recordUrl(_lastCdnMedia, 'dom');
            return _lastCdnMedia;
        }
        if (isCurrentPageTarget && !currentPageCdnFallback) {
            const ledgerCdn = latestCdnFromLedger(_ledgerEpoch);
            if (ledgerCdn) currentPageCdnFallback = ledgerCdn;
            else if (_lastCdnMedia && _lastCdnMediaTs >= _ledgerEpoch && !isSignedUrlExpired(_lastCdnMedia) && isCdnUrl(_lastCdnMedia)) {
                currentPageCdnFallback = _lastCdnMedia;
            }
        }

        // [LM-B3] resolve every raw candidate against the page it came from
        const absResolve = (raw, base) => {
            try { return new URL(String(raw), base).href; } catch { return null; }
        };
        // v7.1.0: acceptance widened — m3u8 playlists qualify on ANY host;
        // file URLs keep the isCdnUrl gate. blob: never qualifies.
        // v7.2.0 [A3]: acceptance additionally sees THROUGH the wayback
        // wrapper — archived pages serve every href as
        // web.archive.org/web/<ts>/<original>, so the gate classifies the
        // embedded original while returning the wrapper (the URL that
        // actually serves bytes).
        const accept = (raw, base) => {
            const abs = absResolve(raw, base);
            if (!abs || abs.startsWith('blob:')) return null;
            if (isMediaPlaylist(abs) || isCdnUrl(abs)) return abs;
            const unwrapped = unwrapWebArchiveUrl(abs);
            if (unwrapped && (isMediaPlaylist(unwrapped) || isCdnUrl(unwrapped))) return abs;
            return null;
        };

        // v7.5.2 (suite v1.4.2 TT class fix): parseFromString is a Trusted
        // Types sink under require-trusted-types-for 'script'. Mint an
        // identity policy where the host allows it; raw fallback otherwise
        // (the surrounding fetch guards degrade gracefully either way).
        const TTwrap = (() => {
            let policy = null, tried = false;
            return (s) => {
                if (!tried) {
                    tried = true;
                    try {
                        const TT = window.trustedTypes;
                        if (TT && typeof TT.createPolicy === 'function')
                            policy = TT.createPolicy('4ndr0666tools#bkr', { createHTML: (v) => v });
                    } catch (e) { policy = null; }
                }
                return policy ? policy.createHTML(s) : s;
            };
        })();
        const parsePage = (html) => new DOMParser().parseFromString(TTwrap(html), 'text/html');

        // [LM-G8] query-string-tolerant CDN anchor chain
        const CDN_ANCHOR_SEL = [
            "a[href*='cdn'][href$='.mp4']",
            "a[href*='cdn'][href$='.zip']",
            "a[href*='cdn'][href$='.m3u8']",
            "a[href*='cdn'][href*='.mp4?']",  // [LM-G8] token/query CDN links
            "a[href*='cdn'][href*='.zip?']",  // [LM-G8]
            "a[href*='cdn'][href*='.m3u8?']", // [LM-G8]
            "a[download][href]",
        ].join(', ');

        // v7.1.0: inline-script .m3u8 sweep. Structural HTML parsing stays
        // with DOMParser (D8); this is a bounded text scan over script
        // bodies — the only place hls sources / JSON embeds survive parsing.
        // v7.4.0: the pattern additionally accepts protocol-relative URLs
        // (//cdn…/file.m3u8 — resolved against the page via absResolve).
        const sweepScriptTextForPlaylist = (doc, base) => {
            for (const s of doc.querySelectorAll('script:not([src])')) {
                const text = normalizeSniffText(s.textContent || '');
                const matches = text.match(/(?:https?:)?\/\/[^\s"'<>\\]+\.m3u8[^\s"'<>\\]*/gi) || [];
                for (const raw of matches) {
                    const cleaned = raw.replace(/[.,;]+$/, '');
                    const abs = absResolve(cleaned, base);
                    if (abs && isMediaPlaylist(abs)) return abs;
                }
            }
            return null;
        };

        // v7.9.0: inline-script direct CDN media sweep — catches signed CDN URLs
        // embedded in player config / Next.js hydration scripts (e.g.
        // https://c2rm-b.cdn.cr/storage/media/<uuid>.mp4?token=...&ex=...).
        const sweepScriptTextForCdn = (doc, base) => {
            for (const s of doc.querySelectorAll('script:not([src])')) {
                const text = normalizeSniffText(s.textContent || '');
                const matches = text.match(/(?:https?:)?\/\/[^\s"'<>\\]+\.(?:mp4|m4v|webm|mov|mkv|avi|flv|ts|mp3|flac|wav|m4a|zip|rar|7z)(?:\?[^\s"'<>\\]*)?/gi) || [];
                for (const raw of matches) {
                    const cleaned = raw.replace(/[.,;]+$/, '');
                    const abs = accept(cleaned, base);
                    if (abs && !isSignedUrlExpired(abs)) return abs;
                }
            }
            return null;
        };

        let gatewayUrl    = null;
        const initialReferer = targetUrl;

        if (targetUrl.includes('get.bunk') || targetUrl.includes('/file/')) {
            gatewayUrl = targetUrl;
        } else {
            // v7.3.0: the inline transport hop is consolidated into
            // fetchPageHop (Module 6.55) — response-shape contract is
            // byte-identical to the baseline stubs, plus one superset: a
            // captcha-classified response gains bounded, captcha-paced
            // retries before the parser ever sees it.
            let res = null;
            try {
                res = await fetchPageHop(targetUrl, targetUrl);
            } catch (e) {
                console.warn(`[Ψ-4NDR0666] Initial DOM fetch failed: ${e.message}`);
            }

            if (res && res.status >= 200 && res.status < 300) {
                const doc = parsePage(res.responseText);

                const ogVideo = doc.querySelector(
                    "meta[property='og:video'], meta[property='og:video:url'], " +
                    "meta[property='og:video:secure_url'], meta[name='twitter:player:stream']"
                );
                const ogAbs   = ogVideo ? accept(ogVideo.getAttribute('content'), targetUrl) : null;
                const hlsSrc  = doc.querySelector("source[type*='mpegurl' i][src]");
                const hlsAbs  = hlsSrc ? accept(hlsSrc.getAttribute('src'), targetUrl) : null;
                let vidAbs = null;
                let playlistVidAbs = null;
                for (const el of doc.querySelectorAll('source[src], source[data-src], video[src], video[data-src]')) {
                    const raw = el.getAttribute('src') || el.getAttribute('data-src');
                    const abs = accept(raw, targetUrl);
                    if (!abs) continue;
                    if (!vidAbs) vidAbs = abs;
                    if (!playlistVidAbs && isMediaPlaylist(abs)) playlistVidAbs = abs;
                }
                let firstAnchorAbs = null;
                let playlistAnchorAbs = null;
                for (const anchor of doc.querySelectorAll(CDN_ANCHOR_SEL)) {
                    const abs = accept(anchor.getAttribute('href'), targetUrl);
                    if (!abs) continue;
                    if (!firstAnchorAbs) firstAnchorAbs = abs;
                    if (!playlistAnchorAbs && isMediaPlaylist(abs)) playlistAnchorAbs = abs;
                }

                // v7.8.0: when preferPlaylist is true, exhaust EVERY m3u8 tier
                // (HLS <source>, JSON-unescaped inline scripts, m3u8 meta/video/anchor)
                // BEFORE settling on a non-playlist file URL.
                if (preferPlaylist) {
                    const m3u8Hit =
                        (hlsAbs && isMediaPlaylist(hlsAbs) ? hlsAbs : null) ||
                        sweepScriptTextForPlaylist(doc, targetUrl) ||
                        (ogAbs && isMediaPlaylist(ogAbs) ? ogAbs : null) ||
                        playlistVidAbs ||
                        playlistAnchorAbs ||
                        hlsAbs;
                    if (m3u8Hit) {
                        recordUrl(m3u8Hit, 'dom');
                        return m3u8Hit;
                    }
                }

                const fileHit = ogAbs || hlsAbs || vidAbs || firstAnchorAbs || sweepScriptTextForCdn(doc, targetUrl) || currentPageCdnFallback;
                if (fileHit) {
                    recordUrl(fileHit, 'dom');
                    return fileHit;
                }

                if (!preferPlaylist) {
                    const embedded = sweepScriptTextForPlaylist(doc, targetUrl);
                    if (embedded) {
                        recordUrl(embedded, 'dom');
                        return embedded;
                    }
                }

                // Tier 6: gateway anchor → second hop
                const gw = doc.querySelector(
                    'a[href*="get.bunkr"], a.ic-download-01, a[href*="/file/"]'
                );
                if (gw) gatewayUrl = absResolve(gw.getAttribute('href'), targetUrl);
            } else if (res) {
                console.warn(`[Ψ-4NDR0666] Initial DOM fetch failed: HTTP ${res.status}`);
            }
        }

        if (!gatewayUrl) {
            if (currentPageCdnFallback) {
                recordUrl(currentPageCdnFallback, 'dom');
                return currentPageCdnFallback;
            }
            return null; // nothing deeper exists to surface
        }

        console.log(`[Ψ-4NDR0666] Extracting from gateway: ${gatewayUrl}`);
        // v7.3.0: gateway hop consolidated into fetchPageHop (Module 6.55).
        // Baseline semantics preserved exactly — transport stubs resolve
        // null via the status gate; the inline onload parse chain is now a
        // flat await + return — plus the captcha-aware retry superset.
        const resp = await fetchPageHop(gatewayUrl, initialReferer);
        if (!resp || resp.status < 200 || resp.status >= 300) return null;
        const doc = parsePage(resp.responseText);
        // v7.8.0: sweep gateway DOM for m3u8 playlists (HLS <source>,
        // JSON-unescaped inline scripts, og:video) before falling back to
        // non-playlist file anchors.
        if (preferPlaylist) {
            const gwHls = doc.querySelector("source[type*='mpegurl' i][src]");
            const gwHlsAbs = gwHls ? accept(gwHls.getAttribute('src'), gatewayUrl) : null;
            const gwEmbedded = sweepScriptTextForPlaylist(doc, gatewayUrl);
            const gwPl = (gwHlsAbs && isMediaPlaylist(gwHlsAbs) ? gwHlsAbs : null) || gwEmbedded;
            if (gwPl) {
                console.log(`[Ψ-4NDR0666] Gateway m3u8 resolved: ${gwPl}`);
                recordUrl(gwPl, 'gateway');
                return gwPl;
            }
        }
        // [LM-G8] query-tolerant gateway extraction — signed CDN
        // links (?token=…) can never match href$='.ext' alone.
        const GW_ANCHOR_SEL = [
            '#download-btn[href]',
            "a[href*='cdn'][href$='.mp4']",
            "a[href*='cdn'][href$='.zip']",
            "a[href*='cdn'][href$='.m3u8']",
            "a[href*='cdn'][href*='.mp4?']",  // [LM-G8]
            "a[href*='cdn'][href*='.zip?']",   // [LM-G8]
            "a[href*='cdn'][href*='.m3u8?']",  // [LM-G8]
            'a.ic-download-01[href]',
        ].join(', ');
        for (const dlAnchor of doc.querySelectorAll(GW_ANCHOR_SEL)) {
            const finalUrl = accept(dlAnchor.getAttribute('href'), gatewayUrl);
            if (finalUrl) {
                console.log(`[Ψ-4NDR0666] Direct CDN resolved: ${finalUrl}`);
                recordUrl(finalUrl, 'gateway');
                return finalUrl;
            }
        }
        for (const el of doc.querySelectorAll('source[src], source[data-src], video[src], video[data-src]')) {
            const finalUrl = accept(el.getAttribute('src') || el.getAttribute('data-src'), gatewayUrl);
            if (finalUrl) {
                console.log(`[Ψ-4NDR0666] Gateway media element resolved: ${finalUrl}`);
                recordUrl(finalUrl, 'gateway');
                return finalUrl;
            }
        }
        const gwScriptCdn = sweepScriptTextForCdn(doc, gatewayUrl) || currentPageCdnFallback;
        if (gwScriptCdn) {
            console.log(`[Ψ-4NDR0666] Gateway script/live CDN resolved: ${gwScriptCdn}`);
            recordUrl(gwScriptCdn, 'gateway');
            return gwScriptCdn;
        }

        // v7.4.0 [LM-parity Tier E]: LinkMaster-grade terminal fallback — when
        // the strict chain yields nothing, surface the download vector ITSELF.
        // LinkMaster's resolver copies the first download-ish anchor href
        // unconditionally; that semantic is exactly why it "always resolves".
        // Here it is the LAST resort (validated tiers first), returned only
        // when the caller opted in (stream glyphs), and never recorded into
        // the ledger — a gateway URL is a vector, not media.
        if (allowGateway) {
            console.log(`[Ψ-4NDR0666] Tier E: surfacing gateway vector: ${gatewayUrl}`);
            return gatewayUrl;
        }
        return null;
    }

    // =========================================================================
    // MODULE 6.5: SIGNED ACQUISITION PIPELINE (module scope — every page)
    // =========================================================================
    // GAP 21 fix: the 3-hop authenticated pipeline (getNumericId →
    // callMainAPI → getSignedToken) lived inside initBulkEngine, which
    // returns early unless albumMatch — so resolveBulkFile stayed null on
    // exactly the /v/ /f/ /d/ single-asset pages where the DL/Stream glyphs
    // live, and Tier B of both glyph resolvers was structurally dead code
    // there. The pipeline is hoisted to module scope here: shared abort
    // registry, panel-independent logging, armed at eval time. The bulk
    // engine (Module 11) consumes it unchanged.
    const _API_TIMEOUT_MS = 20000;
    // v7.7.0 (suite v1.4.9): the registry holds AbortController instances
    // for kernel-routed transports (gmFetch below) alongside the raw GM
    // handles of the adjudicated one-off sites (download handles, MPV
    // bridge, archive probes, page hops) — bulk STOP calls .abort() on
    // every entry, and both shapes abort identically (GAP 9 preserved).
    const _activeRequests = new Set(); // live abort controls — bulk STOP aborts them (GAP 9)

    // v7.4.0: the dl-gateway host derives from the operator's canonical
    // domain (dl.<canonical>) instead of the frozen bunkr.cr literal — the
    // Set Canonical Domain menu previously had no effect on the signed
    // pipeline's host. A pinned override (settings key dlApiBase, an
    // https://… literal) wins when present; the default domain reproduces
    // the baseline URL byte-for-byte. The sign API host (glb-apisign.cdn.cr)
    // is a CDN-family constant and stays pinned.
    const DL_API_BASE = (
        typeof _settings.dlApiBase === 'string' &&
        /^https:\/\/[a-z0-9][a-z0-9.-]{1,252}\/*$/i.test(_settings.dlApiBase)
    ) ? _settings.dlApiBase.replace(/\/+$/, '') : `https://dl.${TARGET_DOMAIN}`;

    const sleep = ms => new Promise(r => setTimeout(r, ms));

    // Panel-independent pipeline logging: renders into the bulk panel log
    // when it is mounted (album pages — byte-identical sink to the baseline
    // logBulk), else mirrors to the console so single-asset resolutions
    // remain observable on /v//f//d/ pages.
    function logBulk(msg, level = 'inf') {
        const logEl = document.getElementById('psi-bulk-log');
        if (logEl && logEl.isConnected) {
            const span       = document.createElement('span');
            span.className   = `psi-log-${level}`;
            span.textContent = `[Ψ] ${msg}`;
            logEl.appendChild(span);
            logEl.scrollTop = logEl.scrollHeight;
            // v7.4.0: bounded log — a 1000-item album at ~4 spans per item
            // previously grew the (hidden) log unboundedly for the page
            // lifetime; the oldest spans are dropped past 400.
            while (logEl.childElementCount > 400 && logEl.firstElementChild) {
                logEl.firstElementChild.remove();
            }
            if (level === 'dbg') return;
        }
        console.log(`[Ψ-BULK] ${msg}`);
    }

    // ── GM transport (kernel-routed since v7.7.0, suite v1.4.9) ──────────
    // The transport MECHANICS live in the kernel now: this is a thin policy
    // adapter over __4NDR0_NET_API__.gmFetch (kernel/net.js v5.1) — one
    // suite-wide implementation of settle-once, the hard timeout, grant
    // feature-detection, and the typed NetError taxonomy (branch on .kind:
    // timeout | http | transport | abort | gm-unavailable; the old
    // 'Network error: '/'Timeout: '/'Aborted: ' string rejections were
    // untyped — typed rejections are the superset, and no caller ever
    // branched on those strings, verified by census).
    // Local policy kept verbatim: every status resolves RAW (callers gate
    // on res.status — checkStatus:false), opts.timeout may override the
    // 20 s default, and the GAP 9 abort surface is preserved — one
    // AbortController per request, registered in the shared set, aborted
    // by the bulk STOP surface, deregistered on every terminal path
    // (finally-equivalent; the kernel detaches its listener on settle).
    function bkrKernelLessGmFetch(url, opts) {
        if (typeof GM_xmlhttpRequest !== 'function') {
            return Promise.reject(Object.assign(new Error('kernel-less transport unavailable: no privileged grant'), { kind: 'gm-unavailable' }));
        }
        opts = opts || {};
        return new Promise((resolve, reject) => {
            let settled = false;
            const done = (fn, val) => { if (!settled) { settled = true; fn(val); } };
            const ctl = GM_xmlhttpRequest({
                method: opts.method || 'GET',
                url,
                headers: opts.headers || {},
                data: opts.data != null ? opts.data : null,
                timeout: Math.max(1, opts.timeout || 15000),
                responseType: opts.responseType || 'text',
                onload: (res) => done(resolve, res),
                onerror: () => done(reject, Object.assign(new Error('network error'), { kind: 'transport' })),
                ontimeout: () => done(reject, Object.assign(new Error('gmFetch timeout'), { kind: 'timeout' })),
                onabort: () => done(reject, Object.assign(new Error('aborted'), { kind: 'abort' })),
            });
            if (opts.signal && typeof opts.signal.addEventListener === 'function') {
                opts.signal.addEventListener('abort', () => {
                    try { if (ctl && typeof ctl.abort === 'function') ctl.abort(); } catch (e) { console.debug('BUNKR interceptor:', e); }
                    done(reject, Object.assign(new Error('aborted'), { kind: 'abort' }));
                }, { once: true });
            }
        });
    }
    function gmFetch(opts) {
        const ctl = (typeof AbortController === 'function') ? new AbortController() : null;
        if (ctl) _activeRequests.add(ctl);
        const cleanup = () => { if (ctl) _activeRequests.delete(ctl); };
        return (typeof __4NDR0_NET_API__ === 'undefined' ? bkrKernelLessGmFetch : __4NDR0_NET_API__.gmFetch)(opts.url, {
            method:       opts.method,
            headers:      opts.headers,
            data:         opts.data != null ? opts.data : null,
            responseType: opts.responseType,
            timeout:      opts.timeout != null ? opts.timeout : _API_TIMEOUT_MS,
            checkStatus:  false,
            signal:       ctl ? ctl.signal : undefined,
        }).then(
            (r) => { cleanup(); return r; },
            (e) => { cleanup(); throw e; }
        );
    }

    // ── findFileObj (deep __NEXT_DATA__ traversal) ────────────────────────
    function findFileObj(obj, depth = 0) {
        if (depth > 12 || !obj || typeof obj !== 'object') return null;
        if (Array.isArray(obj)) {
            for (const v of obj) { const r = findFileObj(v, depth + 1); if (r) return r; }
            return null;
        }
        const hasNumId = obj.id && /^\d{5,12}$/.test(String(obj.id));
        const hasName  = obj.name || obj.filename || obj.original;
        if (hasNumId && hasName) {
            return { id: String(obj.id), name: obj.name || obj.filename || obj.original };
        }
        for (const v of Object.values(obj)) {
            const r = findFileObj(v, depth + 1);
            if (r) return r;
        }
        return null;
    }

    // ── getNumericId ──────────────────────────────────────────────────────
    async function getNumericId(item) {
        const res  = await gmFetchCaptchaAware({
            method:  'GET',
            url:     item.filePageURL,
            headers: { 'User-Agent': navigator.userAgent, 'Referer': window.location.href },
        }, { label: 'file page' });
        const html = res.responseText;

        // 1. __NEXT_DATA__ JSON — most reliable
        const ndm = html.match(
            /<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i
        );
        if (ndm) {
            try {
                const nd   = JSON.parse(ndm[1]);
                const pp   = nd?.props?.pageProps || {};
                const keys = ['file', 'media', 'item', 'data', 'video', 'image'];
                for (const k of keys) {
                    if (pp[k]?.id) {
                        const numId = String(pp[k].id);
                        const fname = pp[k].name || pp[k].filename || pp[k].original || item.name;
                        logBulk(`  [ND] ${k}.id=${numId}`, 'dbg');
                        return { numId, fname };
                    }
                }
                if (pp.id) return { numId: String(pp.id), fname: pp.name || item.name };

                const found = findFileObj(nd);
                if (found) {
                    logBulk(`  [ND-deep] id=${found.id}`, 'dbg');
                    return { numId: found.id, fname: found.name || item.name };
                }
            } catch (e) {
                logBulk(`  ND err: ${e.message}`, 'dbg');
            }
        }

        // 2. dl.bunkr{1,3}.<tld>/file/<id> href in raw HTML — host-agnostic
        //    match (v7.4.0: any bunkr-family TLD, not just bunkr.cr, since
        //    the canonical domain is operator-configurable).
        const dlm = html.match(/dl\.bunkr{1,3}\.[a-z0-9.-]+\/file\/(\d+)/i);
        if (dlm) return { numId: dlm[1], fname: item.name };

        // 3. Generic numeric id regex fallback
        const idMatches = [...html.matchAll(/"id"\s*:\s*(\d{5,12})/g)];
        if (idMatches.length) {
            const numId = idMatches[idMatches.length - 1][1];
            logBulk(`  [regex] id=${numId}`, 'dbg');
            return { numId, fname: item.name };
        }

        throw new Error('Numeric ID resolution failure.');
    }

    // ── callMainAPI ───────────────────────────────────────────────────────
    async function callMainAPI(numId) {
        logBulk(`  POST _001_v2 {id:"${numId}"}`, 'dbg');
        const res = await gmFetchCaptchaAware({
            method: 'POST',
            url:    `${DL_API_BASE}/api/_001_v2`,
            headers: {
                'Content-Type': 'application/json',
                'Origin':       DL_API_BASE,
                'Referer':      `${DL_API_BASE}/`,
                'User-Agent':   navigator.userAgent,
            },
            data: JSON.stringify({ id: numId }),
        }, { label: 'dl.bunkr.cr API' });
        logBulk(`  API ${res.status}: ${res.responseText.slice(0, 120)}`, 'dbg');

        if (res.status < 200 || res.status >= 300)
            throw new Error(`API ${res.status}: ${res.responseText.slice(0, 80)}`);

        let json;
        try { json = JSON.parse(res.responseText); }
        catch (_) { throw new Error('JSON parse error: ' + res.responseText.slice(0, 80)); }

        if (!json?.mediafiles || !json?.path)
            throw new Error('API routing payload empty: ' + res.responseText.slice(0, 80));

        return {
            cdnBase:  json.mediafiles.replace(/\/$/, ''),
            filePath: json.path,
            original: json.original || '',
        };
    }

    // ── getSignedToken ────────────────────────────────────────────────────
    async function getSignedToken(filePath) {
        const signURL = `https://glb-apisign.cdn.cr/sign?path=${encodeURIComponent(filePath)}`;
        logBulk(`  SIGN ${signURL}`, 'dbg');
        const res = await gmFetchCaptchaAware({
            method:  'GET',
            url:     signURL,
            headers: {
                'Origin':     DL_API_BASE,
                'Referer':    `${DL_API_BASE}/`,
                'User-Agent': navigator.userAgent,
            },
        }, { label: 'sign API' });
        logBulk(`  SIGN ${res.status}: ${res.responseText.slice(0, 120)}`, 'dbg');

        if (res.status < 200 || res.status >= 300)
            throw new Error(`Sign API ${res.status}: ${res.responseText.slice(0, 80)}`);

        let json;
        try { json = JSON.parse(res.responseText); }
        catch (_) { throw new Error('Sign JSON parse error: ' + res.responseText.slice(0, 80)); }

        if (!json?.token || !json?.ex)
            throw new Error('Sign response payload empty: ' + res.responseText.slice(0, 80));

        return { token: json.token, ex: json.ex };
    }

    // ── resolveBulkFile (module-scope export) ─────────────────────────────
    // GAP 13 fix (retained): removed the albumGalleryCache "fast-path" (GAP
    // 2, prior revision). `/api/album/gallery`'s `image_url` is a
    // preview/thumbnail asset — it is never the signed, authenticated
    // original-file CDN URL that dl.bunkr.cr's sign pipeline produces.
    // Every bulk (and per-item grid glyph) download that hit this cache was
    // handed a thumbnail URL to download as if it were the file; the CDN
    // correctly rejected the request, surfacing as a uniform
    // SERVER_BAD_CONTENT across every item. There is no valid fast-path
    // around the signed-URL requirement — every file must go through
    // getNumericId → callMainAPI → getSignedToken.
    // GAP 6 fix (retained): 3-retry exponential backoff on API failures.
    //
    // Resolution order:
    //   1. getNumericId (fetch /f/<slug> page, parse __NEXT_DATA__)
    //   2. callMainAPI  (POST dl.bunkr.cr/api/_001_v2 → CDN base + file path)
    //   3. getSignedToken (GET glb-apisign.cdn.cr/sign → token + ex)
    //   4. Assemble signed CDN URL
    resolveBulkFile = async function _resolveBulkFile(item, attempt = 0) {
        const MAX_RETRIES = 3;

        try {
            const { numId, fname }                = await getNumericId(item);

            const { cdnBase, filePath, original } = await callMainAPI(numId);
            const { token, ex }                   = await getSignedToken(filePath);
            const n      = original || fname || item.name;
            const cdnURL = `${cdnBase}${filePath}?n=${encodeURIComponent(n)}&token=${token}&ex=${ex}`;
            logBulk(`  CDN: ${cdnURL.slice(0, 80)}…`, 'dbg');
            recordUrl(cdnURL, 'api'); // v7: signed resolutions feed the ledger
            return { cdnURL, fname: n };

        } catch (e) {
            // v7.3.0: a captcha verdict is terminal at pipeline level — the
            // hops already ran their bounded captcha-aware retries, and
            // re-driving the pipeline while the wall stands only hammers a
            // gated endpoint. Transient failures (429, network errors) keep
            // the baseline GAP 6 exponential backoff below.
            if (e && e.isCaptcha) throw e;
            // Exponential backoff retry for transient failures (429, network errors)
            if (attempt < MAX_RETRIES) {
                const backoff = Math.pow(2, attempt) * 1000;
                logBulk(
                    `  Retry ${attempt + 1}/${MAX_RETRIES} for ${item.name} in ${backoff}ms: ${e.message}`,
                    'dbg'
                );
                await sleep(backoff);
                return _resolveBulkFile(item, attempt + 1);
            }
            throw e;
        }
    };

    // =========================================================================
    // MODULE 6.55: CAPTCHA-AWARE TRANSPORT LAYER
    // =========================================================================
    // v7.3.0: bunkr's dl-gateway and sign API intermittently gate automated
    // transports behind captcha interstitials (hCaptcha / Cloudflare /
    // DDoS-Guard family). The baseline treated a challenge page as an
    // opaque parse failure, then burned its generic retries against a gate
    // that only time — and the operator solving it in a tab — can clear.
    // This layer classifies responses through responseLooksLikeCaptcha()
    // and retries them on a captcha-paced backoff before the failure is
    // allowed to surface. It wraps:
    //   • the three signed-pipeline hops (getNumericId / callMainAPI /
    //     getSignedToken) via gmFetchCaptchaAware(),
    //   • both resolver hops of resolveDomStreamUrl via fetchPageHop(),
    //   • the archive.today mirror probe (challenge → rotate mirror, never
    //     a family-final "not archived" verdict).
    // Captcha verdicts are terminal at the pipeline level: the outer GAP 6
    // backoff deliberately does NOT re-drive the pipeline while a challenge
    // stands — hammering a gated endpoint is impolite and useless.

    const CAPTCHA_RETRY_MAX  = 2;      // extra captcha-paced hops per transport
    const CAPTCHA_BACKOFF_MS = [4000, 12000];
    const CAPTCHA_STATUSES   = new Set([200, 403, 429, 503]);
    let   _captchaToastUntil = 0;      // one operator toast per 30s episode window
    let   _captchaEpisodes   = 0;      // diagnostic-probe observable

    // Structural markers that appear in real captcha interstitials but can
    // never occur in a legitimate bunkr file/album/gateway page. Deliberately
    // EXCLUDES a bare "captcha" substring — files literally named
    // "captcha-tutorial.mp4" surface in page titles and __NEXT_DATA__
    // payloads, and would false-positive the exact pages this pipeline
    // fetches.
    const CAPTCHA_HTML_MARKERS = [
        'cf-challenge',          // Cloudflare challenge scaffold
        'challenge-platform',    // Cloudflare Turnstile scaffold
        'challenge-error-title', // Cloudflare block page
        'ddos-guard',            // DDoS-Guard interstitial family
        'hcaptcha.com',          // hCaptcha widget loader
        'google.com/recaptcha',  // reCAPTCHA widget loader
        'g-recaptcha',           // reCAPTCHA widget container class
        'data-sitekey',          // any challenge widget embedding its site key
    ];
    const CAPTCHA_TITLE_RE = /just a moment|attention required/i;

    // Classification is deliberately conservative: a genuine bunkr page is
    // a Next.js SSR document (it embeds __NEXT_DATA__); an interstitial
    // never is. The negative guard prevents a challenge widget embedded in
    // a real page (e.g. a report-form recaptcha) from misclassifying the
    // whole page. Scan windows are bounded (20 KB HTML / 4 KB JSON).
    function responseLooksLikeCaptcha(res) {
        if (!res || !CAPTCHA_STATUSES.has(res.status | 0)) return false;
        const body = typeof res.responseText === 'string' ? res.responseText : '';
        if (!body) return false;
        const scan = body.slice(0, 20000);   // bounded scan window
        if (/id=["']__NEXT_DATA__["']/i.test(scan)) return false; // genuine SSR page
        const hay = scan.toLowerCase();
        if (CAPTCHA_HTML_MARKERS.some(m => hay.includes(m))) return true;
        const titleMatch = hay.match(/<title[^>]*>([\s\S]{0,200}?)<\/title>/);
        if (titleMatch && CAPTCHA_TITLE_RE.test(titleMatch[1])) return true;
        // JSON transport: only a structured error field mentioning captcha
        return /["']error["']\s*:\s*["'][^"']*captcha[^"']*["']/i.test(body.slice(0, 4000));
    }

    class CaptchaRequiredError extends Error {
        constructor(label) {
            super(`Captcha challenge served by ${label}`);
            this.name = 'CaptchaRequiredError';
            this.isCaptcha = true;
        }
    }

    // One branded toast per 30s episode window — concurrent bulk workers
    // hitting the same wall must not machine-gun the operator.
    function notifyCaptchaEpisode(label) {
        const now = Date.now();
        if (now < _captchaToastUntil) return;
        _captchaToastUntil = now + 30000;
        _captchaEpisodes++;
        showToast(
            `🛡 CAPTCHA wall (${label}) — open the site in a tab and solve it; transports keep auto-retrying.`,
            8000,
            true
        );
    }

    // gmFetch + captcha classification. Transport faults (network error /
    // timeout / abort) still reject straight through — the GAP 6 pipeline
    // backoff owns those. Only captcha-classified responses earn the
    // captcha-paced retries; after the last retry the hop throws
    // CaptchaRequiredError so callers can treat the wall distinctly.
    async function gmFetchCaptchaAware(opts, { label = 'transport' } = {}) {
        for (let attempt = 0; ; attempt++) {
            const res = await gmFetch(opts);
            if (!responseLooksLikeCaptcha(res)) return res;
            notifyCaptchaEpisode(label);
            if (attempt >= CAPTCHA_RETRY_MAX) throw new CaptchaRequiredError(label);
            const backoff = CAPTCHA_BACKOFF_MS[Math.min(attempt, CAPTCHA_BACKOFF_MS.length - 1)];
            logBulk(`  CAPTCHA at ${label} — retry ${attempt + 1}/${CAPTCHA_RETRY_MAX} in ${backoff}ms`, 'dbg');
            await sleep(backoff);
        }
    }

    // Shared page hop for resolveDomStreamUrl's two transports. The
    // response-shape contract is byte-identical to the baseline inline
    // hops — onload resolves the raw response; transport failures resolve
    // the {status:500}/{status:408}/{status:0} stubs ([LM-G6] settle,
    // never hang) — plus the captcha superset: a challenge-classified
    // response is retried (bounded) before the parser sees it. A wall that
    // survives the retries returns the challenge page itself; the parser
    // then concludes null exactly as it did in the baseline.
    async function fetchPageHop(url, referer) {
        for (let attempt = 0; ; attempt++) {
            const res = await new Promise((resolve) => {
                // v7.4.0 (GAP 9 parity): the hop handle registers in the
                // shared abort registry — the bulk STOP surface can now
                // abort in-flight resolver hops too, not just pipeline and
                // download handles.
                const control = GM_xmlhttpRequest({
                    method:    'GET',
                    url,
                    headers:   {
                        'Referer':         referer,
                        'Accept':          'text/html,application/xhtml+xml',
                        'Accept-Language': 'en-US,en;q=0.9', // [LM] transport parity
                    },
                    timeout:   12000,
                    onload:    (r)  => { _activeRequests.delete(control); resolve(r);    },
                    onerror:   () => { _activeRequests.delete(control); resolve({ status: 500 }); },
                    ontimeout: () => { _activeRequests.delete(control); resolve({ status: 408 }); },
                    onabort:   () => { _activeRequests.delete(control); resolve({ status: 0 }); }, // [LM-G6] settle, never hang
                });
                _activeRequests.add(control);
            });
            if (!responseLooksLikeCaptcha(res)) return res;
            notifyCaptchaEpisode((url.split('/')[2] || url).slice(0, 60));
            if (attempt >= CAPTCHA_RETRY_MAX) return res;
            const backoff = CAPTCHA_BACKOFF_MS[Math.min(attempt, CAPTCHA_BACKOFF_MS.length - 1)];
            logBulk(`  CAPTCHA at hop — retry ${attempt + 1}/${CAPTCHA_RETRY_MAX} in ${backoff}ms`, 'dbg');
            await sleep(backoff);
        }
    }

    // =========================================================================
    // MODULE 6.9: Ψ-ARCHIVE — WEB-ARCHIVE RESOLVER (broken-CDN resurrection)
    // =========================================================================
    // Vision item "broken url cdn resolution to archive.org, archive.is,
    // etc.": the file is dead on the live web, but the public web archives
    // still hold the page, the gateway hop, and sometimes the bytes
    // themselves. Probe order per URL:
    //   [A1] archive.org Wayback availability API (fast cached lookup),
    //        then the authoritative CDX index (statuscode:200 captures).
    //   [A2] archive.today family (archive.ph / archive.is / archive.today)
    //        via the /newest/<url> redirect probe — mirrors rotate on
    //        transport failure (403/429/network) ONLY; a "no snapshot"
    //        verdict from any mirror is final for the whole family.
    // All probes: GM-privileged (CORS-free), 12s hard bound ([LM] parity),
    // settled on abort [LM-G6], registered in the shared abort registry
    // (GAP 9), promise-memoised per URL for this page epoch.
    const ARCHIVE_PROBE_TIMEOUT  = 12000;
    const ARCHIVE_TODAY_HOSTS    = ['archive.ph', 'archive.is', 'archive.today'];
    const ARCHIVE_RATE_DELAY_MS  = 350;   // ledger-audit pacing — polite client
    const ARCHIVE_AUDIT_CAP      = 40;    // audit bound: ledger can hold 500
    let   _archiveImgBudget      = 12;    // [A4] dead-thumb probes per page
    const _archiveCache          = new Map(); // url → Promise<snapshot|null>

    function archiveFetchText(url) {
        return new Promise((resolve) => {
            const control = GM_xmlhttpRequest({
                method:  'GET',
                url,
                headers: {
                    'Accept':          'application/json,text/html,*/*',
                    'Accept-Language': 'en-US,en;q=0.9', // [LM] transport parity
                },
                timeout:   ARCHIVE_PROBE_TIMEOUT,
                onload:    (r)  => { _activeRequests.delete(control); resolve(r);    },
                onerror:   ()   => { _activeRequests.delete(control); resolve(null); },
                ontimeout: ()   => { _activeRequests.delete(control); resolve(null); },
                onabort:   ()   => { _activeRequests.delete(control); resolve(null); },
            });
            _activeRequests.add(control);
        });
    }

    // [A1a] Wayback availability API — the fast cached shortcut.
    // Shape: { archived_snapshots: { closest: { url, timestamp, status } } }
    async function waybackAvailable(url) {
        const r = await archiveFetchText(
            `https://archive.org/wayback/available?url=${encodeURIComponent(url)}`
        );
        if (!r || r.status < 200 || r.status >= 300) return null;
        try {
            const data = JSON.parse(r.responseText);
            const snap = data && data.archived_snapshots && data.archived_snapshots.closest;
            if (snap && snap.url && /^https?:\/\//i.test(snap.url)) {
                return { via: 'archive.org', url: snap.url, ts: snap.timestamp || '' };
            }
        } catch (e) { console.debug('BUNKR interceptor:', e); /* malformed body → not archived, degrade to null */ }
        return null;
    }

    // [A1b] CDX index — the authoritative capture list. Wayback archives
    // plenty of 30x gateway hops; the statuscode:200 filter is what makes
    // a CDX hit actually serve media bytes. JSON rows: [header, data…];
    // empty array / empty body / non-JSON all mean "no usable capture".
    async function waybackCdx(url) {
        const r = await archiveFetchText(
            'https://web.archive.org/cdx/search/cdx' +
            `?url=${encodeURIComponent(url)}` +
            '&output=json&limit=1&filter=statuscode:200' +
            '&fl=timestamp,original,statuscode'
        );
        if (!r || r.status < 200 || r.status >= 300) return null;
        try {
            const rows = JSON.parse(r.responseText);
            if (Array.isArray(rows) && rows.length > 1 && Array.isArray(rows[1])) {
                const [ts, original] = rows[1];
                if (ts && original) {
                    return {
                        via: 'archive.org',
                        url: `https://web.archive.org/web/${ts}/${original}`,
                        ts:  String(ts),
                    };
                }
            }
        } catch (e) { console.debug('BUNKR interceptor:', e); /* empty body ("[]"/"") → not archived */ }
        return null;
    }

    // [A2] archive.today /newest/ — follows to the snapshot when one exists
    // and to the submit/wip surface when none does. Detection is final-URL
    // shape only; rate-limit verdicts (403/429) and transport failures
    // rotate mirrors. The snapshot-id path segment distinguishes a real
    // capture from the 'newest'/'submit' service routes.
    async function archiveTodayNewest(url) {
        for (const host of ARCHIVE_TODAY_HOSTS) {
            const r = await archiveFetchText(`https://${host}/newest/${url}`);
            if (!r) continue;                                  // transport failure → next mirror
            if (r.status === 403 || r.status === 429) continue; // rate-limited → next mirror
            // v7.3.0: archive.today serves HTML captcha interstitials under
            // automated pressure — rotate mirrors on a challenge page just
            // like a rate-limit verdict; a "no snapshot" verdict must never
            // be inferred from a captcha.
            if (responseLooksLikeCaptcha(r)) continue;
            if (r.status < 200 || r.status >= 300) return null; // definitive verdict → family-final
            const finalUrl = r.finalUrl || '';
            if (
                /\/(submit|wip)(\/|$|\?)/i.test(finalUrl) ||
                finalUrl === `https://${host}/newest/${url}`
            ) {
                return null; // "not archived" verdict is family-final
            }
            const snapMatch = finalUrl.match(/^https?:\/\/([^\/]+)\/([^\/]+)\/(.+)$/i);
            if (
                snapMatch &&
                /^archive\.(ph|is|today)$/i.test(snapMatch[1]) &&
                snapMatch[2] !== 'newest'
            ) {
                return { via: 'archive.today', url: finalUrl, ts: snapMatch[2] };
            }
            // any other landing shape on this host → not a snapshot; keep
            // trying mirrors only if this one was inconclusive.
        }
        return null;
    }

    // Orchestrator — promise-memoised per URL (concurrent glyph/bulk/audit
    // calls for the same URL probe exactly once). Rejections are flattened
    // to null: the archive tier is a courtesy, never a fault source.
    function resolveWebArchive(url) {
        if (!url || typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
            return Promise.resolve(null);
        }
        if (_archiveCache.has(url)) return _archiveCache.get(url);
        const probe = (async () => {
            const avail = await waybackAvailable(url);
            if (avail) return avail;
            const cdx = await waybackCdx(url);
            if (cdx) return cdx;
            return archiveTodayNewest(url);
        })().catch(() => null);
        _archiveCache.set(url, probe);
        return probe;
    }

    // The glyph/bulk archive tier ([A3]): probe candidates in order. A
    // snapshot of a media URL IS the media; a snapshot of a page/gateway is
    // fed through resolveDomStreamUrl so the full DOM extraction chain runs
    // against the archived copy. Every hit feeds the ledger as an
    // 'archive'-sourced URL.
    async function resolveViaWebArchive(candidates, { preferPlaylist = false } = {}) {
        for (const cand of candidates) {
            if (!cand || typeof cand !== 'string') continue;
            const snap = await resolveWebArchive(cand);
            if (!snap) continue;
            const probedOriginal = unwrapWebArchiveUrl(cand) || cand;
            if (isCdnUrl(probedOriginal) || isMediaPlaylist(probedOriginal)) {
                recordUrl(snap.url, 'archive');
                return snap.url;
            }
            const extracted = await resolveDomStreamUrl(snap.url, { preferPlaylist });
            if (extracted) {
                recordUrl(extracted, 'archive');
                return extracted;
            }
        }
        return null;
    }

    // [A6] Ledger audit — probe every captured URL against the archives,
    // rate-limited, and copy the resolvable snapshot list. The dead live
    // web is exactly what this vision item is FOR: the operator keeps a
    // ledger of links that once worked; the audit tells them which ones
    // still have an afterlife. Bound: ARCHIVE_AUDIT_CAP entries (the
    // ledger is FIFO-ordered, so the cap takes the freshest first).
    let _archiveAuditBusy = false;
    async function auditLedgerAgainstArchive() {
        if (_archiveAuditBusy) {
            showToast('🗄 Archive audit already running — one moment.', 4000);
            return;
        }
        const total = _urlLedger.size;
        if (!total) {
            showToast('Ledger empty — no CDN/m3u8 URLs captured yet.');
            return;
        }
        const urls = Array.from(_urlLedger.keys()).slice(0, ARCHIVE_AUDIT_CAP);
        _archiveAuditBusy = true;
        showToast(`🗄 Auditing ${urls.length}/${total} ledger URL(s) against archive.org / archive.is…`, 4000, true);
        const archived = [];
        const missing  = [];
        try {
            for (const url of urls) {
                const snap = await resolveWebArchive(url);
                if (snap) archived.push(snap.url); else missing.push(url);
                await sleep(ARCHIVE_RATE_DELAY_MS);
            }
        } finally {
            _archiveAuditBusy = false;
        }
        if (archived.length) {
            robustCopy(archived.join('\n'), null);
            showToast(`🗄 ${archived.length}/${urls.length} URLs have snapshots — archived list copied.`, 5000, true);
        } else {
            showToast(`🗄 0/${urls.length} ledger URLs exist in the web archives.`, 5000);
        }
        if (missing.length) {
            console.warn(`[Ψ-4NDR0666] Archive audit — no snapshot for:\n${missing.join('\n')}`);
        }
    }
    GM_registerMenuCommand('🗄 Audit Ledger vs Web Archive', auditLedgerAgainstArchive);

    // =========================================================================
    // MODULE 6.7: MPV DISPATCH — URI PROTOCOL + LOCAL BRIDGE [LM M4 parity]
    // =========================================================================
    // v7.4.0: LinkMasterBETA's signature consumption vector, ported for the
    // bunkr domain. A resolved m3u8/CDN URL is only useful if it can be
    // PLAYED — both dispatch channels send the most recent stream URL
    // straight to the operator's player:
    //   • URI protocol (mpv://<url>) via a hidden iframe so the host page is
    //     never navigated ([LM-A5] parity — location.href is the last-resort
    //     transport only).
    //   • Local bridge (POST http://127.0.0.1:19999, 5s hard bound, abort-
    //     aware [LM-G6] parity) for the mpv-webm bridge listener.
    // _lastStreamUrl is refreshed by every successful stream resolution
    // (single-asset glyph, grid glyphs, bulk stream aggregation).
    let _lastStreamUrl = null;

    function launchMpvProtocol(url) {
        const uri = `mpv://${encodeURIComponent(url)}`;
        try {
            const f = document.createElement('iframe');
            f.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden;';
            f.src = uri;
            (document.body || document.documentElement).appendChild(f);
            setTimeout(() => { try { f.remove(); } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP */ } }, 4000);
        } catch (_) {
            try { window.location.href = uri; } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP */ } // last-resort transport
        }
    }

    function streamToLocalMpv(url) {
        if (typeof GM_xmlhttpRequest !== 'function') {
            showToast('MPV bridge unavailable (no GM transport).', 4000);
            return;
        }
        const control = GM_xmlhttpRequest({
            method:  'POST',
            url:     'http://127.0.0.1:19999',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            data:    `url=${encodeURIComponent(url)}`,
            timeout: 5000,
            onload: (resp) => {
                _activeRequests.delete(control);
                if (resp.status === 200) showToast('⦒ █▓░ Stream dispatched to MPV bridge.', 4000, true);
                else showToast(`MPV bridge error: HTTP ${resp.status}`, 4000);
            },
            onerror: () => { _activeRequests.delete(control); showToast('MPV bridge unavailable (127.0.0.1:19999).', 4000); },
            ontimeout: () => { _activeRequests.delete(control); showToast('MPV bridge timed out.', 4000); },
            onabort: () => { _activeRequests.delete(control); showToast('MPV bridge aborted.', 4000); },
        });
        _activeRequests.add(control);
    }

    GM_registerMenuCommand('🎬 MPV: Send Last Stream (URI protocol)', () => {
        if (!_lastStreamUrl) { showToast('No stream resolved yet — use a stream glyph first.', 4000); return; }
        launchMpvProtocol(_lastStreamUrl);
        showToast('⦒ █▓░ Stream dispatched to MPV (URI protocol).', 4000, true);
    });

    GM_registerMenuCommand('🎬 MPV: Send Last Stream (local bridge)', () => {
        if (!_lastStreamUrl) { showToast('No stream resolved yet — use a stream glyph first.', 4000); return; }
        streamToLocalMpv(_lastStreamUrl);
    });

    // =========================================================================
    // MODULE 7: UNIFIED DIRECT ACQUISITION
    // =========================================================================
    function makeAccessible(glyph, label, activateFn) {
        glyph.setAttribute('role', 'button');
        glyph.setAttribute('tabindex', '0');
        glyph.setAttribute('aria-label', label);
        glyph.onkeydown = (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateFn(e); }
        };
    }

    const NATIVE_DL_SEL = [
        'a.ic-download-01',
        'a[href*="get.bunkr"]',
        'a[href*="/file/"]',
        'a[download][href]',
        'a.btn-main[href]',
        '#download-btn',
    ].join(', ');

    function injectCaptureVector() {
        const visited = getVisitedCache();

        const urlSlugMatch = window.location.pathname.match(/\/[vfd]\/([\w-]+)/);
        const pageSlug     = (typeof window.jsSlug !== 'undefined' && window.jsSlug)
            ? window.jsSlug
            : (urlSlugMatch ? urlSlugMatch[1] : null);

        // ── Context 1: Single-Asset View ─────────────────────────────────────
        const mediaContainer = document.querySelector(
            '.video-container, .lightgallery, img.w-full, video, #video-container'
        );
        if (mediaContainer) {
            const wrapper = mediaContainer.parentElement;
            ensureRelative(wrapper);

            if (!document.querySelector('.psi-main-dl-glyph')) {
                const dlGlyph     = document.createElement('a');
                dlGlyph.className = 'psi-dl-glyph psi-main-dl-glyph psi-glass-panel psi-btn';
                dlGlyph.replaceChildren(psiDownloadGlyph());
                dlGlyph.title     = 'Direct Download';
                const activateDl  = async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    dlGlyph.replaceChildren(psiSpinnerGlyph());

                    // Tier A: live DOM <video>/<source> or passive sniffer CDN hit
                    const liveDlUrl = extractLiveDomMediaUrl({ preferPlaylist: false }) ||
                        latestCdnFromLedger(_ledgerEpoch) ||
                        (_lastCdnMedia && _lastCdnMediaTs >= _ledgerEpoch && !isSignedUrlExpired(_lastCdnMedia) && isCdnUrl(_lastCdnMedia)
                            ? _lastCdnMedia : null);
                    if (liveDlUrl && isCdnUrl(liveDlUrl)) {
                        dlGlyph.replaceChildren(psiDownloadGlyph());
                        nativeDownload(liveDlUrl);
                        return;
                    }

                    // Tier B: 3-hop authenticated API pipeline (dl.bunkr.cr)
                    // v7.1.0 (GAP 21): armed at eval time by Module 6.5 — no
                    // longer dependent on initBulkEngine's album-only guard.
                    if (resolveBulkFile && pageSlug) {
                        try {
                            const item = {
                                filePageURL: window.location.href,
                                slug:        pageSlug,
                                name:        document.title || pageSlug,
                            };
                            const { cdnURL, fname } = await resolveBulkFile(item);
                            if (cdnURL) {
                                dlGlyph.replaceChildren(psiDownloadGlyph());
                                nativeDownload(cdnURL, fname);
                                return;
                            }
                        } catch (e) {
                            console.warn(`[Ψ-4NDR0666] Single-asset API pipeline failed: ${e.message}`);
                        }
                    }

                    // Tier C: DOM gateway parse (last resort)
                    const gatewayAnchor = document.querySelector(NATIVE_DL_SEL);
                    const targetUrl     = (gatewayAnchor?.href && gatewayAnchor.href !== window.location.href)
                        ? gatewayAnchor.href
                        : window.location.href;

                    const cdnUrl = await resolveDomStreamUrl(targetUrl);
                    dlGlyph.replaceChildren(psiDownloadGlyph());
                    if (cdnUrl) {
                        nativeDownload(cdnUrl);
                    } else if (ARCHIVE_ENABLED()) {
                        // v7.2.0 Tier D: Ψ-ARCHIVE — the asset is dead on the
                        // live web; dig it out of the public archives
                        // ([A1]/[A2]) before conceding. Candidates in
                        // liveness order: the gateway hop, then this page.
                        const resurrected = await resolveViaWebArchive(
                            [targetUrl, window.location.href],
                            { preferPlaylist: false }
                        );
                        if (resurrected) {
                            showToast('🗄 ARCHIVED copy resolved (web archive) — downloading.', 5000, true);
                            nativeDownload(resurrected);
                        } else {
                            showToast('Download failed. No resolvable CDN URL found (live or archived).', 3000);
                            if (targetUrl !== window.location.href) window.open(targetUrl, '_blank', 'noopener,noreferrer');
                        }
                    } else {
                        showToast('Download failed. No resolvable CDN URL found.', 3000);
                        if (targetUrl !== window.location.href) window.open(targetUrl, '_blank', 'noopener,noreferrer');
                    }
                };
                dlGlyph.onclick = activateDl;
                makeAccessible(dlGlyph, 'Download file', activateDl);
                wrapper.appendChild(dlGlyph);
            }

            if (!document.querySelector('.psi-main-stream-glyph')) {
                const streamGlyph     = document.createElement('a');
                streamGlyph.className = 'psi-stream-glyph psi-main-stream-glyph psi-glass-panel psi-btn';
                streamGlyph.replaceChildren(psiStreamGlyph());
                streamGlyph.title     = 'Copy Stream URL (Shift+Click: MPV dispatch)';
                const activateStream  = async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const savedNodes               = [...streamGlyph.childNodes];
                    streamGlyph.replaceChildren(psiSpinnerGlyph());
                    streamGlyph.style.color       = '#fff';
                    streamGlyph.style.borderColor = '';

                    // Tier A: live DOM <video>/<source>/CDN anchor scan
                    let streamUrl = extractLiveDomMediaUrl({ preferPlaylist: true });

                    // v7.1.0 / v7.9.0 Tier A2: passive sniffer URL ledger —
                    // prefer an m3u8 playlist for this page epoch if captured,
                    // otherwise surface the freshest non-expired CDN media URL
                    // captured for this page before falling back to remote hops.
                    const livePlaylist = latestPlaylistFromLedger(_ledgerEpoch);
                    if (livePlaylist) {
                        streamUrl = livePlaylist;
                    } else if (!streamUrl) {
                        streamUrl = latestCdnFromLedger(_ledgerEpoch) ||
                            (_lastCdnMedia && _lastCdnMediaTs >= _ledgerEpoch && !isSignedUrlExpired(_lastCdnMedia) &&
                             (isCdnUrl(_lastCdnMedia) || isMediaPlaylist(_lastCdnMedia))
                                ? _lastCdnMedia : null);
                    }

                    // Tier B: 3-hop API pipeline
                    if (!streamUrl && resolveBulkFile && pageSlug) {
                        try {
                            const item = {
                                filePageURL: window.location.href,
                                slug:        pageSlug,
                                name:        document.title || pageSlug,
                            };
                            const result = await resolveBulkFile(item);
                            if (result?.cdnURL) streamUrl = result.cdnURL;
                        } catch (e) {
                            console.warn(`[Ψ-4NDR0666] Single-asset stream API failed: ${e.message}`);
                        }
                    }

                    // v7.4.0 [m3u8 correctness]: a pipeline hit that is NOT a
                    // playlist does not satisfy "the m3u8" — before settling
                    // for the file URL, run the playlist-preferring DOM chain
                    // (embedded-sweep first) and prefer a real m3u8 if one
                    // exists. This is the refinement the operator's
                    // LinkMaster fallback existed to provide.
                    const resolveTargetUrl = () => {
                        const gatewayAnchor = document.querySelector(NATIVE_DL_SEL);
                        return (gatewayAnchor?.href && gatewayAnchor.href !== window.location.href)
                            ? gatewayAnchor.href
                            : window.location.href;
                    };
                    if (streamUrl && !isMediaPlaylist(streamUrl)) {
                        try {
                            const playlist = await resolveDomStreamUrl(window.location.href, { preferPlaylist: true });
                            if (playlist && isMediaPlaylist(playlist)) streamUrl = playlist;
                        } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP — keep the pipeline URL */ }
                    }

                    // Tier C: DOM resolver — always scan the current file page
                    // first (without gateway fallback) so embedded <video>,
                    // <source>, and script CDN URLs resolve before touching
                    // dl.bunkr.*/file/<id>. Only fall back to Tier E gateway
                    // vector if every strict tier fails.
                    if (!streamUrl) {
                        const targetUrl = resolveTargetUrl();
                        if (targetUrl !== window.location.href) {
                            streamUrl = await resolveDomStreamUrl(window.location.href, { preferPlaylist: true, allowGateway: false });
                        }
                        if (!streamUrl) {
                            streamUrl = await resolveDomStreamUrl(targetUrl, { preferPlaylist: true, allowGateway: true });
                        }

                        // v7.2.0 Tier D: Ψ-ARCHIVE — the page is dead live;
                        // pull the m3u8/CDN URL out of the archived copy.
                        // v7.4.0: probed only when the resolver yielded
                        // nothing — a gateway URL means the page is alive.
                        if (!streamUrl && ARCHIVE_ENABLED()) {
                            streamUrl = await resolveViaWebArchive(
                                [targetUrl, window.location.href],
                                { preferPlaylist: true }
                            );
                        }
                    }

                    // v7.4.0 GAP 28 fix: the baseline left style.color='#fff'
                    // (set for the spinner) on the glyph forever after a copy
                    // — robustCopy captured '#fff' as the "original" color and
                    // faithfully restored it. Clear it before the feedback
                    // path so the restore returns the themed default.
                    streamGlyph.replaceChildren(...savedNodes);
                    streamGlyph.style.color = '';
                    if (streamUrl) {
                        _lastStreamUrl = streamUrl; // v7.4.0: MPV dispatch surface
                        if (e.shiftKey) {
                            launchMpvProtocol(streamUrl);
                            showToast('⦒ █▓░ Stream dispatched to MPV (URI protocol).', 4000, true);
                            return;
                        }
                        recordUrl(streamUrl, 'stream'); // v7: ledger aggregation
                        robustCopy(streamUrl, streamGlyph);
                        // v7.2.0: archived sources get explicit labeling —
                        // the operator must know the link is a snapshot of
                        // a dead asset, not the live CDN.
                        const archivedCopy = !!unwrapWebArchiveUrl(streamUrl) ||
                            /^https?:\/\/archive\.(ph|is|today)\//i.test(streamUrl);
                        const gatewayCopy = !archivedCopy &&
                            !isMediaPlaylist(streamUrl) && !isCdnUrl(streamUrl);
                        if (isMediaPlaylist(streamUrl)) {
                            showToast(archivedCopy
                                ? '🗄 ARCHIVED HLS playlist (m3u8) copied — live source is dead.'
                                : '⦒ █▓░ HLS playlist (m3u8) copied for streaming.', 5000, true);
                        } else if (gatewayCopy) {
                            showToast('⦒ █▓░ Gateway link copied — direct CDN gated (open it to pass through).', 5000, true);
                        } else if (streamUrl.includes('token=') && streamUrl.includes('ex=')) {
                            showToast('⦒ █▓░URL copied for IP streaming.', 6000, true);
                        } else if (archivedCopy) {
                            showToast('🗄 ARCHIVED media URL copied — live source is dead.', 5000, true);
                        }
                    } else {
                        streamGlyph.style.color       = 'var(--red)';
                        streamGlyph.style.borderColor = 'var(--red)';
                        setTimeout(() => {
                            streamGlyph.style.color       = '';
                            streamGlyph.style.borderColor = '';
                        }, 2500);
                    }
                };
                streamGlyph.onclick = activateStream;
                makeAccessible(streamGlyph, 'Copy stream URL', activateStream);
                wrapper.appendChild(streamGlyph);
            }
        }

        // ── Context 2: Grid View — Visited Tracking + Per-Item DL Glyphs ─────
        // GAP 11 fix: was container-first — querySelectorAll a broad, OR'd
        // list of container-level selectors, then find the first link
        // inside each match and treat that whole match as "one item." If any
        // one of those OR'd selectors (e.g. `main[class*="grid"] > div`)
        // matched an *outer* wrapper spanning the whole grid rather than a
        // single card, that wrapper was iterated as one more "item," its
        // first descendant link received a second click listener bound to
        // the wrapper, and clicking that one link added .psi-visited to the
        // whole-grid wrapper — hiding every item at once in HIDE mode, not
        // just the one clicked. Link-first + closest() structurally cannot
        // make that mistake: closest() always returns the *smallest*
        // enclosing ancestor, and the distinct-href guard below refuses to
        // treat any candidate as a single item's wrapper if it encloses
        // links to more than one distinct file (while still tolerating a
        // thumbnail+title anchor pair that both point at the *same* file,
        // which is normal markup).
        const LINK_SEL = 'a[href^="/f/"], a[href^="/v/"], a[href*="/d/"]';
        const ITEM_SEL = `${GRID_ITEM_SEL}, #galleryGrid > div, .grid-images > div`;
        const seenEls  = new Set();

        document.querySelectorAll(LINK_SEL).forEach(link => {
            // GAP 12 fix: injectCaptureVector re-runs on every debounced
            // MutationObserver pass; without this guard, an already-bound
            // link accumulated one more pair of click/auxclick listeners
            // on every pass instead of being skipped.
            if (link.dataset.psiVisitedBound) return;

            let el = link.closest(ITEM_SEL);
            if (el) {
                const hrefs = new Set(
                    [...el.querySelectorAll(LINK_SEL)].map(a => a.getAttribute('href'))
                );
                if (hrefs.size > 1) el = null; // spans distinct files — reject, too broad
            }
            if (!el) el = link.parentElement; // conservative single-link fallback scope
            if (!el || seenEls.has(el)) return;
            seenEls.add(el);
            link.dataset.psiVisitedBound = '1';

            const alphaId = link.getAttribute('href').split('/').pop();

            if (visited.has(alphaId)) el.classList.add('psi-visited');
            const markVisited = () => {
                addVisited(alphaId);
                el.classList.add('psi-visited');
            };
            link.addEventListener('click',    markVisited, { passive: true });
            link.addEventListener('auxclick', markVisited, { passive: true }); // middle-click / new-tab

            // Per-item DL glyph — uses resolveBulkFile 3-hop pipeline when available
            if (!el.querySelector('.psi-dl-glyph') && resolveBulkFile) {
                const dlGlyph     = document.createElement('a');
                dlGlyph.className = 'psi-dl-glyph psi-glass-panel psi-btn';
                dlGlyph.replaceChildren(psiDownloadGlyph());
                dlGlyph.title     = 'Direct Download';
                ensureRelative(el);
                el.appendChild(dlGlyph);

                const activateDl = async (e) => {
                    if (e.type === 'mousedown' && e.button !== 0) return;
                    e.preventDefault();
                    e.stopPropagation();
                    addVisited(alphaId);
                    el.classList.add('psi-visited');

                    // Use cached resolution if available — and if its
                    // signed token has not lapsed (GAP 27: an expired `ex`
                    // token would download the CDN's 403 page instead of the
                    // file; non-signed URLs stay cached as before).
                    if (dlGlyph.dataset.resolvedUrl && !isSignedUrlExpired(dlGlyph.dataset.resolvedUrl)) {
                        nativeDownload(dlGlyph.dataset.resolvedUrl);
                        return;
                    }

                    // v7: in-progress glyph state remapped from the off-spec
                    // --yellow token to the spec highlight #67E8F9.
                    dlGlyph.style.color       = 'var(--text-cyan-active)';
                    dlGlyph.style.borderColor = 'var(--text-cyan-active)';
                    dlGlyph.replaceChildren(psiSpinnerGlyph());

                    try {
                        // Name extraction mirrors scanFiles() logic
                        const name = extractGridItemName(el, link);

                        const item   = { filePageURL: link.href, slug: alphaId, name: name || alphaId };
                        const { cdnURL, fname } = await resolveBulkFile(item);
                        dlGlyph.dataset.resolvedUrl = cdnURL;
                        dlGlyph.replaceChildren(psiDownloadGlyph());
                        dlGlyph.style.color         = '';
                        dlGlyph.style.borderColor   = '';
                        nativeDownload(cdnURL, fname);
                    } catch (err) {
                        dlGlyph.replaceChildren(psiDownloadGlyph());
                        dlGlyph.style.color       = 'var(--red)';
                        dlGlyph.style.borderColor = 'var(--red)';
                        console.warn(`[Ψ-4NDR0666] Grid DL failed for ${alphaId}: ${err.message}`);
                        setTimeout(() => {
                            dlGlyph.style.color       = '';
                            dlGlyph.style.borderColor = '';
                        }, 2500);
                    }
                };
                dlGlyph.onmousedown = activateDl;
                makeAccessible(dlGlyph, 'Download file', activateDl);
            }

            // v7.4.0 [LM M1 parity]: per-item STREAM glyph — LinkMasterBETA
            // resolves the m3u8/CDN URL for ANY listed bunkr link without
            // navigation; the baseline's stream surface existed only on
            // single-asset pages, so an album's m3u8s could not be
            // aggregated at all without opening every item. Resolution
            // order mirrors the single-asset glyph: cached (GAP 27
            // expiry-honored) → signed 3-hop pipeline (with the m3u8
            // refinement pass) → playlist-preferring DOM resolver (Tier E
            // gateway fallback) → Ψ-ARCHIVE. Shift+Click dispatches MPV.
            if (!el.querySelector('.psi-stream-glyph') && resolveBulkFile) {
                const streamGlyph     = document.createElement('a');
                streamGlyph.className = 'psi-stream-glyph psi-glass-panel psi-btn';
                streamGlyph.replaceChildren(psiStreamGlyph());
                streamGlyph.title     = 'Copy Stream URL (Shift+Click: MPV dispatch)';
                ensureRelative(el);
                el.appendChild(streamGlyph);

                const activateStream = async (e) => {
                    if (e.type === 'mousedown' && e.button !== 0) return;
                    e.preventDefault();
                    e.stopPropagation();

                    // Cached resolution — honored unless its signed token
                    // has lapsed (GAP 27 parity with the DL glyph).
                    let streamUrl = (streamGlyph.dataset.resolvedStreamUrl &&
                                     !isSignedUrlExpired(streamGlyph.dataset.resolvedStreamUrl))
                        ? streamGlyph.dataset.resolvedStreamUrl
                        : null;

                    if (!streamUrl) {
                        const savedNodes       = [...streamGlyph.childNodes];
                        streamGlyph.replaceChildren(psiSpinnerGlyph());
                        streamGlyph.style.color       = 'var(--text-cyan-active)';
                        streamGlyph.style.borderColor = 'var(--text-cyan-active)';

                        // Tier B: signed 3-hop pipeline
                        try {
                            // Name extraction mirrors scanFiles() logic
                            const name = extractGridItemName(el, link);

                            const item   = { filePageURL: link.href, slug: alphaId, name: name || alphaId };
                            const result = await resolveBulkFile(item);
                            if (result?.cdnURL) streamUrl = result.cdnURL;
                        } catch (err) {
                            console.warn(`[Ψ-4NDR0666] Grid stream pipeline failed for ${alphaId}: ${err.message}`);
                        }

                        // [m3u8 correctness]: prefer a real playlist over a
                        // pipeline file-URL hit — the DOM chain's embedded
                        // sweep runs playlist-first (single-asset parity).
                        if (streamUrl && !isMediaPlaylist(streamUrl)) {
                            try {
                                const playlist = await resolveDomStreamUrl(link.href, { preferPlaylist: true });
                                if (playlist && isMediaPlaylist(playlist)) streamUrl = playlist;
                            } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP — keep the pipeline URL */ }
                        }

                        // Tier C: playlist-preferring DOM resolver with the
                        // Tier E gateway fallback (LinkMaster semantics).
                        if (!streamUrl) {
                            streamUrl = await resolveDomStreamUrl(link.href, { preferPlaylist: true, allowGateway: true });
                        }

                        // Tier D: Ψ-ARCHIVE — the item's page is dead live.
                        if (!streamUrl && ARCHIVE_ENABLED()) {
                            try {
                                streamUrl = await resolveViaWebArchive([link.href], { preferPlaylist: true });
                            } catch (_) { streamUrl = null; }
                        }

                        streamGlyph.replaceChildren(...savedNodes);
                        streamGlyph.style.color       = '';
                        streamGlyph.style.borderColor = '';
                        if (streamUrl) streamGlyph.dataset.resolvedStreamUrl = streamUrl;
                    }

                    if (streamUrl) {
                        _lastStreamUrl = streamUrl; // v7.4.0: MPV dispatch surface
                        if (e.shiftKey) {
                            launchMpvProtocol(streamUrl);
                            showToast('⦒ █▓░ Stream dispatched to MPV (URI protocol).', 4000, true);
                            return;
                        }
                        recordUrl(streamUrl, 'stream'); // ledger aggregation
                        robustCopy(streamUrl, streamGlyph);
                        const archivedCopy = !!unwrapWebArchiveUrl(streamUrl) ||
                            /^https?:\/\/archive\.(ph|is|today)\//i.test(streamUrl);
                        const gatewayCopy = !archivedCopy &&
                            !isMediaPlaylist(streamUrl) && !isCdnUrl(streamUrl);
                        if (isMediaPlaylist(streamUrl)) {
                            showToast(archivedCopy
                                ? '🗄 ARCHIVED HLS playlist (m3u8) copied — live source is dead.'
                                : '⦒ █▓░ HLS playlist (m3u8) copied for streaming.', 5000, true);
                        } else if (gatewayCopy) {
                            showToast('⦒ █▓░ Gateway link copied — direct CDN gated (open it to pass through).', 5000, true);
                        } else if (archivedCopy) {
                            showToast('🗄 ARCHIVED media URL copied — live source is dead.', 5000, true);
                        }
                    } else {
                        streamGlyph.style.color       = 'var(--red)';
                        streamGlyph.style.borderColor = 'var(--red)';
                        setTimeout(() => {
                            streamGlyph.style.color       = '';
                            streamGlyph.style.borderColor = '';
                        }, 2500);
                    }
                };
                streamGlyph.onmousedown = activateStream;
                makeAccessible(streamGlyph, 'Copy stream URL', activateStream);
            }
        });
    }

    // =========================================================================
    // MODULE 8: DIAGNOSTIC PROBE & TOAST
    // =========================================================================
    function showToast(msg, durationMs = 4000, isPsi = false) {
        // GAP 25 fix: toasts stack in a dedicated flex column — the baseline
        // parked every toast at identical fixed coordinates, so concurrent
        // notifications (bulk engine + glyphs) overlapped into an
        // unreadable smear. Also degrades to console when the body is not
        // yet available (document-start callers can no longer throw on
        // appendChild).
        if (!document.body || !document.body.isConnected) {
            console.log(`[Ψ-4NDR0666] ${msg}`);
            return;
        }
        let stack = document.getElementById('psi-toast-stack');
        if (!stack) {
            stack           = document.createElement('div');
            stack.id        = 'psi-toast-stack';
            document.body.appendChild(stack);
        }
        const toast     = document.createElement('div');
        toast.className = isPsi
            ? 'psi-toast psi-toast--glyph psi-glass-panel'
            : 'psi-toast psi-glass-panel';
        if (isPsi) {
            // GAP 14 fix (CodeQL js/xss-through-dom): `msg` is not always a
            // literal — several call sites (e.g. nativeDownload's `hint`)
            // build it from a resolved filename, which traces back to
            // whoever uploaded the file to bunkr.cr, not to us. The old code
            // interpolated `msg` directly into an innerHTML template, so a
            // filename like `<img src=x onerror=...>` would execute as
            // markup the instant the toast rendered. specPsiSvg is a static
            // constant defined once in this script (never derived from page,
            // API, or DOM data), so it's still safe to inject as markup; the
            // label is now a real text node, which cannot be reinterpreted
            // as HTML no matter what it contains.
            toast.replaceChildren(psiSpecGlyph());
            const label       = document.createElement('span');
            label.className   = 'psi-toast-label';
            label.textContent = msg;
            toast.appendChild(label);
        } else {
            toast.textContent = msg;
        }
        stack.appendChild(toast);
        setTimeout(() => toast.classList.add('psi-toast--dying'), Math.max(0, durationMs - 400));
        setTimeout(() => toast.remove(), durationMs);
    }

    function executeDiagnosticProbe() {
        let ledgerM3u8 = 0;
        let ledgerFiles = 0;
        for (const rec of _urlLedger.values()) {
            if (rec.kind === 'm3u8') ledgerM3u8++; else ledgerFiles++;
        }
        const report = {
            scriptVersion:  SCRIPT_VERSION, // v7.4.0: unified version surface
            timestamp:       new Date().toISOString(),
            url:             window.location.href,
            topology:        currentAlbumMatch() ? 'GRID_VIEW' : 'SINGLE_ASSET_VIEW',
            viewMode:        currentAlbumMatch()
                ? (isAdvancedViewActive()
                    ? 'ADVANCED'
                    : (document.querySelector('.pagination, [aria-label="Pagination"], nav.pagination') ? 'PAGINATED' : 'STANDARD'))
                : 'N/A',
            scripts:         Array.from(document.querySelectorAll('script[data-file-id]'))
                               .map(s => s.outerHTML),
            nativeDls:       Array.from(document.querySelectorAll(
                               'a[download], a.ic-download-01, a[href*="get.bunk"], a.btn-main, #download-btn'
                             )).map(a => ({
                               className: a.className,
                               href:      a.href,
                               text:      a.innerText.trim(),
                               id:        a.id,
                             })),
            gridItemsCount:  document.querySelectorAll(GRID_ITEM_SEL).length ||
                             document.querySelectorAll('#galleryGrid > div, .grid-images > div').length,
            albumFilesCount: (getAlbumFilesData() || []).length,
            lastCdnMedia:    _lastCdnMedia || 'none',
            lastStreamUrl:   _lastStreamUrl || 'none', // v7.4.0: MPV dispatch surface
            signedPipelineArmed: !!resolveBulkFile, // v7.1.0 (GAP 21): armed on every page now
            urlLedger: {
                m3u8:  ledgerM3u8,
                files: ledgerFiles,
                total: _urlLedger.size,
                cap:   URL_LEDGER_MAX,
            },
            settings: {
                canonicalDomain:  TARGET_DOMAIN,
                dlApiBase:        DL_API_BASE, // v7.4.0: derived/pinned dl-gateway base
                bulkConcurrency:  clampSetting(_settings.bulkConcurrency, 1, 6, 2),
                bulkDelayMs:      clampSetting(_settings.bulkDelayMs, 200, 10000, 1200),
                archiveFallback:  ARCHIVE_ENABLED(), // v7.2.0
                remoteFonts:      REMOTE_FONTS_ENABLED(), // v7.4.0
            },
            captchaEpisodes: _captchaEpisodes, // v7.3.0: captcha walls seen this page epoch
            hotkeys: 'V=cycle visited, B=pin bulk panel, U=copy URL ledger, A=archive audit, S=aggregate streams, K=MPV dispatch',
            envGlobals: {
                jsSlug:        typeof window.jsSlug        !== 'undefined' ? window.jsSlug        : 'undefined',
                jsCDN:         typeof window.jsCDN         !== 'undefined' ? window.jsCDN         : 'undefined',
                videoCoverUrl: typeof window.videoCoverUrl !== 'undefined' ? window.videoCoverUrl : 'undefined',
            },
        };
        const dump = JSON.stringify(report, null, 2);
        console.log('[Ψ-4NDR0666OS] Diagnostic Probe:\n', dump);
        robustCopy(dump, null);
        showToast('📡 Probe complete — data copied to clipboard.');
    }
    GM_registerMenuCommand('📡 Execute Diagnostic Probe', executeDiagnosticProbe);

    // =========================================================================
    // MODULE 9: AUTONOMOUS GATEWAY BYPASS
    // =========================================================================
    function autoEngageDownloadEndpoint() {
        const isGateway = /get\.bunkr/i.test(window.location.hostname) &&
                          window.location.pathname.includes('/file/');
        if (!isGateway) return;

        console.log('[Ψ-4NDR0666] Gateway page detected. Hunting #download-btn...');
        let attempts = 0;
        const MAX_ATTEMPTS   = 30;
        const engageInterval = setInterval(() => {
            attempts++;
            const dlBtn = document.getElementById('download-btn') ||
                          document.querySelector('a.ic-download-01');
            if (dlBtn?.href && dlBtn.href !== window.location.href && dlBtn.href !== '#') {
                clearInterval(engageInterval);
                console.log(`[Ψ-4NDR0666] Gateway: anchor found after ${attempts} attempt(s). Navigating.`);
                window.open(dlBtn.href, '_self');
            } else if (attempts >= MAX_ATTEMPTS) {
                clearInterval(engageInterval);
                console.warn(`[Ψ-4NDR0666] Gateway: anchor not ready after ${MAX_ATTEMPTS} attempts. Aborting.`);
            }
        }, 500);
        window.addEventListener('beforeunload', () => clearInterval(engageInterval), { once: true });
    }

    // =========================================================================
    // MODULE 10.5: BROKEN LINK FIXER — IMAGE HOST REPAIR
    // =========================================================================
    // Vision item "broken link fixer": bunkr rotates registrable domains
    // (bunkr.is → bunkr.cr → …), and stale bookmarked pages keep requesting
    // thumbnails/files from dead hosts. The capture-phase error listener
    // (error never bubbles, so capture on document is the only vantage
    // point) rewrites any <img> on a legacy bunkr/bunker/bunkrr host to the
    // canonical domain and retries exactly once (dataset guard). A second
    // failure marks the node .psi-img-dead instead of looping.
    function initBrokenLinkFixer() {
        document.addEventListener('error', (e) => {
            const el = e.target;
            if (!el || el.tagName !== 'IMG') return;
            const src = el.currentSrc || el.getAttribute('src') || '';
            if (!src || !/^https?:\/\//i.test(src)) return;

            const hostMatch = src.match(/^https?:\/\/([^\/]+)/i);
            if (!hostMatch) return;
            const host = hostMatch[1].toLowerCase();

            const legacy = host.match(/^(.+)\.(bunkr|bunker|bunkrr)\.[a-z0-9-]+$/);
            if (!legacy) return;

            // v7.2.0 [A4]: remember the pristine URL — by the time the
            // second error fires, el.src is already the rewritten (still
            // dead) canonical-domain retry.
            // v7.7.2 (r17 F05): WRITE-ONCE — the assignment used to run on
            // EVERY error event, so the second error (src = the rewritten
            // canonical retry, which still matches the legacy-subdomain
            // pattern and re-enters this handler) overwrote the pristine
            // original with the rewritten URL; the Wayback probe then
            // queried the wrong host and dead-marked images the archive
            // actually holds under the original.
            if (!el.dataset.psiOrigSrc) {
                el.dataset.psiOrigSrc = src;
            }

            if (el.dataset.psiImgRetry) {
                // v7.2.0 [A4]: last-chance resurrection — probe the Wayback
                // availability API for the ORIGINAL src, budgeted so a grid
                // of hundreds of dead thumbs cannot hammer archive.org. A
                // hit swaps the src exactly once; a miss (or a spent budget)
                // is terminal, preserving the baseline's no-loop guarantee.
                if (
                    ARCHIVE_ENABLED() &&
                    _archiveImgBudget > 0 &&
                    !el.dataset.psiImgArch
                ) {
                    _archiveImgBudget--;
                    el.dataset.psiImgArch = '1';
                    const origSrc = el.dataset.psiOrigSrc || src;
                    waybackAvailable(origSrc).then((snap) => {
                        if (snap && el.isConnected) {
                            console.log(`[Ψ-4NDR0666] Dead image resurrected via wayback: ${snap.url.slice(0, 80)}`);
                            el.src = snap.url;
                        } else if (el.isConnected) {
                            el.classList.add('psi-img-dead');
                        }
                    });
                    return;
                }
                el.classList.add('psi-img-dead');
                console.warn(`[Ψ-4NDR0666] Broken-link fixer: unrecoverable image — ${src.slice(0, 80)}`);
                return;
            }

            el.dataset.psiImgRetry = '1';
            const repairedHost = `${legacy[1]}.${TARGET_DOMAIN}`;
            el.src = src.replace(hostMatch[1], repairedHost);
            console.log(`[Ψ-4NDR0666] Broken-link fixer: ${host} → ${repairedHost}`);
        }, true);
    }

    // =========================================================================
    // MODULE 10.6: POWER-USER HOTKEYS
    // =========================================================================
    // Vision item "power user control": V cycles visited visibility (reuses
    // the toggle button's own handler so behaviour can never diverge), B
    // pins/unpins the bulk panel (touch/click parity with the hover peek),
    // U exports the aggregated URL ledger, A (v7.2.0) runs the ledger
    // audit against the web archives, S (v7.4.0) fires album-wide stream
    // aggregation, and M (v7.4.0) dispatches the last resolved stream to
    // MPV via the URI protocol. Modifier combos and text-entry contexts
    // are excluded so page search/typing never collides.
    function initHotkeys() {
        const _bkKeys = ['V', 'B', 'U', 'A', 'S', 'K'];
        const _bkBusInit = ((typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.__4NDR0_HOTKEY_BUS__) || (typeof window !== 'undefined' && window.__4NDR0_HOTKEY_BUS__));
        if (_bkBusInit && typeof _bkBusInit.announce === 'function') {
            for (const k of _bkKeys) _bkBusInit.announce({ script: 'Bunkr++', id: k, defaultCombo: k, scope: 'fixed' });
        }
        document.addEventListener('keydown', (e) => {
            if (e.repeat) return;
            const t = e.target;
            if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;

            const _bkBus = ((typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.__4NDR0_HOTKEY_BUS__) || (typeof window !== 'undefined' && window.__4NDR0_HOTKEY_BUS__));
            const _bkOv = (_bkBus && typeof _bkBus.getOverrides === 'function') ? _bkBus.getOverrides() : null;
            const _runBunkrKey = (k) => {
                if (k === 'v') { const btn = document.getElementById('psi-visited-toggle'); if (btn) btn.click(); }
                else if (k === 'b') { const panel = document.getElementById('psi-bulk-panel'); if (panel) panel.classList.toggle('psi-open'); }
                else if (k === 'u') { copyUrlLedger(); }
                else if (k === 'a') { auditLedgerAgainstArchive(); }
                else if (k === 's') { const btn = document.getElementById('btn-bulk-streams'); if (btn && !btn.disabled) btn.click(); else showToast('Stream aggregation available on album pages — open the bulk panel (B).', 4000); }
                else if (k === 'k') { if (_lastStreamUrl) { launchMpvProtocol(_lastStreamUrl); showToast('⦒ █▓░ Stream dispatched to MPV (URI protocol).', 4000, true); } else { showToast('No stream resolved yet — use a stream glyph first.', 4000); } }
            };
            if (_bkOv && typeof _bkBus.matchesEvent === 'function') {
                for (const k of _bkKeys) {
                    if (Object.prototype.hasOwnProperty.call(_bkOv, `Bunkr++::${k}`) && _bkBus.matchesEvent(e, 'Bunkr++', k, k)) {
                        e.preventDefault();
                        _runBunkrKey(k.toLowerCase());
                        return;
                    }
                }
            }
            if (e.ctrlKey || e.altKey || e.metaKey) return;
            if (_bkOv && Object.prototype.hasOwnProperty.call(_bkOv, `Bunkr++::${e.key.toUpperCase()}`)) return;

            switch (e.key.toLowerCase()) {
                case 'v': {
                    const btn = document.getElementById('psi-visited-toggle');
                    if (btn) btn.click();
                    break;
                }
                case 'b': {
                    const panel = document.getElementById('psi-bulk-panel');
                    if (panel) panel.classList.toggle('psi-open');
                    break;
                }
                case 'u': {
                    copyUrlLedger();
                    break;
                }
                case 'a': { // v7.2.0 [A6]: ledger audit vs the web archives
                    auditLedgerAgainstArchive();
                    break;
                }
                case 's': { // v7.4.0 [LM M1 parity]: album-wide stream aggregation
                    const btn = document.getElementById('btn-bulk-streams');
                    if (btn && !btn.disabled) {
                        btn.click();
                    } else {
                        showToast('Stream aggregation available on album pages — open the bulk panel (B).', 4000);
                    }
                    break;
                }
                case 'k': { // v7.5.1: was 'm' — MPC's capture-phase mute owns bare-M on video pages (hotkey census); K is free suite-wide. v7.4.0 [LM M4 parity]: MPV URI dispatch of the last stream
                    if (_lastStreamUrl) {
                        launchMpvProtocol(_lastStreamUrl);
                        showToast('⦒ █▓░ Stream dispatched to MPV (URI protocol).', 4000, true);
                    } else {
                        showToast('No stream resolved yet — use a stream glyph first.', 4000);
                    }
                    break;
                }
            }
        });

        GM_registerMenuCommand('⌨ Hotkey Reference', () => {
            showToast('⌨ V: visited · B: pin bulk panel · U: copy ledger · A: archive audit · S: aggregate streams · K: MPV dispatch', 8000, true);
        });
    }

    // =========================================================================
    // MODULE 10.7: SPA NAVIGATION PATCH
    // =========================================================================
    // v7 GAP 19 fix: bunkr's Next.js client navigates via history
    // .pushState/.replaceState, which fires NEITHER popstate NOR hashchange
    // — the baseline's only two SPA re-init hooks were dead code on this
    // site, so sort enforcement, visited re-tagging and the bulk engine
    // never re-armed after in-site navigation. Patching the prototype emits
    // a synthetic 'psi-spa-nav' event that bootstrap's onSpaNav also
    // listens to. The patch wraps the native method with a try/catch and
    // preserves its return value, so the page's own routing is untouched.
    function initSpaNavigationPatch() {
        try {
            for (const method of ['pushState', 'replaceState']) {
                const orig = History.prototype[method];
                History.prototype[method] = function (...args) {
                    const result = orig.apply(this, args);
                    window.dispatchEvent(new Event('psi-spa-nav'));
                    return result;
                };
            }
            console.log('[Ψ-4NDR0666] SPA navigation patch deployed (pushState/replaceState).');
        } catch (e) {
            console.warn('[Ψ-4NDR0666] SPA history patch failed — popstate/hashchange fallback only.', e);
        }
    }

    // =========================================================================
    // MODULE 11: BULK ACQUISITION ENGINE
    // =========================================================================
    function initBulkEngine() {
        if (!currentAlbumMatch()) return;
        if (document.getElementById('psi-bulk-panel')) return;

        // ── Panel DOM ────────────────────────────────────────────────────────
        const panel = document.createElement('div');
        panel.id    = 'psi-bulk-panel';
        // specPsiSvg is defined at module scope — no re-declaration needed (GAP 1)
        panel.append(
            mkEl('div', { id: 'psi-bulk-peek' }, psiSpecGlyph()),
            mkEl('div', { id: 'psi-bulk-content' },
                mkEl('h3', null, '// DOWNLOAD ALL'),
                mkEl('div', { id: 'psi-bulk-status' }, 'Scanning files...'),
                mkEl('div', { id: 'psi-bulk-info' }, '0 OK / 0 ERR / 0 TOTAL'),
                mkEl('div', { id: 'psi-bulk-progress' }, mkEl('div', { id: 'psi-bulk-bar' })),
                mkEl('div', { class: 'controls' },
                    mkEl('button', { id: 'btn-bulk-start',   class: 'psi-btn', 'aria-label': 'Start Bulk Download',  style: 'flex:1;padding:10px 4px;', disabled: true }, 'START'),
                    mkEl('button', { id: 'btn-bulk-streams', class: 'psi-btn', 'aria-label': 'Aggregate Stream URLs (m3u8/CDN) for all items', style: 'flex:1;padding:10px 4px;', disabled: true }, 'STREAMS'),
                    mkEl('button', { id: 'btn-bulk-pause',   class: 'psi-btn', 'aria-label': 'Pause Bulk Download', style: 'flex:1;padding:10px 4px;', disabled: true }, 'PAUSE'),
                    mkEl('button', { id: 'btn-bulk-stop',    class: 'psi-btn psi-destructive', 'aria-label': 'Stop Bulk Download', style: 'flex:1;padding:10px 4px;', disabled: true }, 'STOP'),
                    mkEl('button', { id: 'btn-bulk-log-tog', class: 'psi-btn', 'aria-label': 'Toggle Log Display',   style: 'flex:0 0 auto;padding:10px 8px;' }, 'LOG')),
                mkEl('div', { id: 'psi-bulk-log' })));
        document.body.appendChild(panel);

        // v7: clicking/tapping the peek handle pins the panel open — parity
        // with the CSS hover reveal and the 'B' hotkey, and the only reveal
        // path available on touch devices.
        document.getElementById('psi-bulk-peek').addEventListener('click', () => {
            panel.classList.toggle('psi-open');
        });

        // ── Queue state ───────────────────────────────────────────────────────
        const BulkState = {
            queue:          [],
            running:        0,
            done:           0,
            failed:         0,
            total:          0,
            paused:         false,
            aborted:        false,
            // v7: pacing and concurrency honor the persisted power-user
            // settings (Module 0.3); defaults match the baseline exactly.
            DELAY_MS:       clampSetting(_settings.bulkDelayMs, 200, 10000, 1200),
            MAX_CONCURRENT: clampSetting(_settings.bulkConcurrency, 1, 6, 2),
            DOWNLOAD_TIMEOUT: 60000, // GAP 8 fix: GM_download had no hard bound at all
            // GAP 21: shared module-scope registry (Module 6.5) - the
            // 3-hop pipeline and this engine abort through the same set.
            activeRequests: _activeRequests,
        };

        // GAP 21 note: sleep, logBulk, gmFetch, findFileObj, getNumericId,
        // callMainAPI, getSignedToken and the resolveBulkFile assignment that
        // previously lived inside this engine are hoisted to module scope
        // (Module 6.5) so the signed pipeline is armed on every page, not
        // only album grids. Album behavior is unchanged - logBulk still
        // sinks into the mounted panel log; the queue below drives the
        // same pipeline.
        function setBulkStatus(msg) {
            const st = document.getElementById('psi-bulk-status');
            if (st) st.textContent = msg;
        }

        function updateBulkUI() {
            const bar  = document.getElementById('psi-bulk-bar');
            const info = document.getElementById('psi-bulk-info');
            if (!BulkState.total) return;
            const pct = ((BulkState.done + BulkState.failed) / BulkState.total) * 100;
            if (bar)  bar.style.width    = `${pct}%`;
            if (info) info.textContent   =
                `${BulkState.done} OK / ${BulkState.failed} ERR / ${BulkState.total} TOTAL`;
        }

        // ── scanFiles ─────────────────────────────────────────────────────────
        // v7 GAP 15 fix: the baseline scanned ONLY a[href*="/f/"] anchors, so
        // video-heavy albums (whose grid cards link through /v/<slug>) and
        // /d/ endpoints were invisible to the bulk engine — START reported
        // "⚠ No files found!" on exactly the albums this script exists for.
        // The selector and the pathname gate now accept the full /f|/v|/d
        // asset surface while keeping per-pathname dedupe.
        function scanFiles() {
            const seen  = new Set();
            const files = [];

            // v7.7.4: in ?advanced=1 view, Bunkr renders only the first 100
            // items in #galleryGrid and lazy-appends 50-item batches via
            // IntersectionObserver, while window.albumFiles holds the complete
            // album inventory. Read window.albumFiles first (respecting any
            // active #advFilterInput query) so bulk ops see every file.
            const albumData = getAlbumFilesData();
            if (albumData) {
                const filterInput = document.getElementById('advFilterInput');
                const q = filterInput ? (filterInput.value || '').trim().toLowerCase() : '';
                const origin = window.location.origin;
                for (const item of albumData) {
                    try {
                        if (!item || !item.slug) continue;
                        const orig = String(item.original || '').trim();
                        const fname = String(item.name || '').trim();
                        if (q && !orig.toLowerCase().includes(q) && !fname.toLowerCase().includes(q)) continue;
                        const pathname = `/f/${item.slug}`;
                        if (seen.has(pathname)) continue;
                        seen.add(pathname);
                        files.push({
                            filePageURL: `${origin}${pathname}`,
                            slug:        String(item.slug),
                            name:        orig || fname || String(item.slug),
                        });
                    } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP */ }
                }
            }

            for (const a of document.querySelectorAll('a[href*="/f/"], a[href*="/v/"], a[href*="/d/"]')) {
                try {
                    const url = new URL(a.href);
                    if (!/^\/[fvd]\//.test(url.pathname) || seen.has(url.pathname)) continue;
                    seen.add(url.pathname);
                    const slug = url.pathname.split('/').pop();
                    const card = a.closest(GRID_ITEM_SEL);
                    const name = extractGridItemName(card, a);
                    files.push({ filePageURL: a.href, slug, name: name || slug });
                } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP */ }
            }
            return files;
        }

        // ── downloadBulkFile ──────────────────────────────────────────────────
        // GAP 5/8 fix: GM_download exposes no native `timeout` option, so the
        // prior comment's claim that "API_TIMEOUT covers each hop" was false —
        // gmFetch's timeout only bounds the 3-hop resolution, never the actual
        // file transfer. A stalled transfer previously held `running` open
        // forever, hanging processBulkQueue's completion-wait indefinitely.
        // We now race the transfer against an explicit setTimeout and abort()
        // the control handle if it fires (Gate 4.2). GAP 9 fix: the handle is
        // also registered in activeRequests so STOP can abort it directly.
        function downloadBulkFile(url, filename) {
            return new Promise((resolve, reject) => {
                let settled = false;
                const cleanup = () => {
                    clearTimeout(hardTimeout);
                    BulkState.activeRequests.delete(control);
                };
                const control = GM_download({
                    url,
                    name:   (filename || 'bunkr_file').replace(/[\\/:*?"<>|]/g, '_').substring(0, 200),
                    saveAs: false,
                    headers: { 'Referer': `${DL_API_BASE}/` },
                    onerror(e) {
                        if (settled) return;
                        settled = true;
                        cleanup();
                        const reason = (e && (e.error || e.message)) ? (e.error || e.message) : 'unknown GM_download error';
                        reject(new Error(String(reason)));
                    },
                    onload() {
                        if (settled) return;
                        settled = true;
                        cleanup();
                        resolve();
                    },
                });
                BulkState.activeRequests.add(control);
                const hardTimeout = setTimeout(() => {
                    if (settled) return;
                    settled = true;
                    try { control && typeof control.abort === 'function' && control.abort(); } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP */ }
                    cleanup();
                    reject(new Error('Download timeout (' + (BulkState.DOWNLOAD_TIMEOUT / 1000) + 's): ' + url));
                }, BulkState.DOWNLOAD_TIMEOUT);
            });
        }

        // v7.4.0 [LM M1 parity]: album-wide stream aggregation — resolve
        // the m3u8/CDN URL for EVERY grid item without navigation, aggregate
        // into the ledger, and copy the playlist-first list. This is the
        // vision's "m3u8 URL aggregation" as a first-class bulk action,
        // mirroring what the operator used LinkMasterBETA for: a table of
        // bunkr links resolved en masse. Concurrency, inter-item delay,
        // PAUSE and STOP (shared abort registry) all honor the same
        // BulkState discipline as the download queue — the two queues are
        // mutually exclusive (the inactive one's button is disabled).
        async function resolveStreamUrlForItem(item) {
            // Tier B: signed 3-hop pipeline
            try {
                const result = await resolveBulkFile(item);
                if (result?.cdnURL) {
                    let url = result.cdnURL;
                    // [m3u8 correctness]: prefer a real playlist over a
                    // pipeline file-URL hit (single-asset glyph parity).
                    if (!isMediaPlaylist(url)) {
                        try {
                            const playlist = await resolveDomStreamUrl(item.filePageURL, { preferPlaylist: true });
                            if (playlist && isMediaPlaylist(playlist)) url = playlist;
                        } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP — keep the pipeline URL */ }
                    }
                    return url;
                }
            } catch (e) {
                // A captcha wall is terminal for this item (v7.3.0 [A5]
                // parity) — no archive probe, no stale copy; the branded
                // toast already told the operator why.
                if (e && e.isCaptcha) throw e;
                console.warn(`[Ψ-4NDR0666] Stream pipeline failed for ${item.name}: ${e.message}`);
            }
            // Tier C: playlist-preferring DOM resolver (no gateway fallback
            // in bulk — an album of gateway links is noise, not aggregation).
            const domUrl = await resolveDomStreamUrl(item.filePageURL, { preferPlaylist: true });
            if (domUrl) return domUrl;
            // Tier D: Ψ-ARCHIVE — dead items may live in the snapshots.
            if (ARCHIVE_ENABLED() && item.filePageURL) {
                try {
                    return await resolveViaWebArchive([item.filePageURL], { preferPlaylist: true });
                } catch (_) { return null; }
            }
            return null;
        }

        async function processStreamQueue() {
            const resolved = [];
            while (BulkState.queue.length > 0 && !BulkState.aborted) {
                if (BulkState.paused)                        { await sleep(400); continue; }
                if (BulkState.running >= BulkState.MAX_CONCURRENT) { await sleep(200); continue; }

                const item = BulkState.queue.shift();
                BulkState.running++;

                (async () => {
                    try {
                        setBulkStatus(`⟳ STREAM: ${item.name}`);
                        logBulk(`→ STREAM: ${item.name}`, 'inf');
                        const url = await resolveStreamUrlForItem(item);
                        if (url) {
                            recordUrl(url, 'stream');
                            resolved.push(url);
                            BulkState.done++;
                            logBulk(`✓ STREAM OK: ${item.name}`, 'ok');
                        } else {
                            BulkState.failed++;
                            logBulk(`✗ STREAM ERR: ${item.name} — no URL resolved`, 'err');
                        }
                    } catch (e) {
                        BulkState.failed++;
                        logBulk(`✗ STREAM ERR: ${item.name} — ${e.message}`, 'err');
                    } finally {
                        // GAP 10 parity: the inter-item delay runs while the
                        // concurrency slot is still held.
                        if (!BulkState.aborted && BulkState.queue.length > 0) {
                            await sleep(BulkState.DELAY_MS);
                        }
                        BulkState.running--;
                        updateBulkUI();
                    }
                })();
            }

            // Wait for all concurrent resolutions to settle
            await new Promise(r => {
                const iv = setInterval(() => {
                    if (!BulkState.running) { clearInterval(iv); r(); }
                }, 300);
            });

            if (!BulkState.aborted) {
                const playlists  = resolved.filter(u => isMediaPlaylist(u));
                const fileUrls   = resolved.filter(u => !isMediaPlaylist(u));
                if (resolved.length) {
                    robustCopy(playlists.concat(fileUrls).join('\n'), null);
                    if (playlists.length) _lastStreamUrl = playlists[0];
                    setBulkStatus(`✅ Streams: ${playlists.length} m3u8 / ${fileUrls.length} file / ${BulkState.failed} ERR — copied`);
                    logBulk(`✓ Aggregated ${resolved.length} stream URL(s): ${playlists.length} m3u8 / ${fileUrls.length} CDN — list copied to clipboard.`, 'ok');
                } else {
                    setBulkStatus(`✅ Streams complete: 0 resolved / ${BulkState.failed} ERR`);
                }
                const bar = document.getElementById('psi-bulk-bar');
                if (bar) {
                    bar.style.background = 'var(--accent-cyan)';
                    bar.style.boxShadow  = '0 0 8px var(--glow-cyan-active)';
                }
            }
            resetBulkControls();
        }

        // v7.4.0: shared terminal control state — both queues and STOP land
        // here (baseline cosmetic fix folded in: the PAUSE button previously
        // kept a stale 'RESUME' label after a paused run completed).
        function resetBulkControls() {
            const startBtn   = document.getElementById('btn-bulk-start');
            const streamsBtn = document.getElementById('btn-bulk-streams');
            const pauseBtn   = document.getElementById('btn-bulk-pause');
            const stopBtn    = document.getElementById('btn-bulk-stop');
            if (startBtn)   startBtn.disabled   = false;
            if (streamsBtn) streamsBtn.disabled = false;
            if (pauseBtn)  { pauseBtn.disabled  = true;  pauseBtn.textContent = 'PAUSE'; }
            if (stopBtn)    stopBtn.disabled    = true;
            BulkState.paused = false;
        }

        function armBulkRun() {
            const startBtn   = document.getElementById('btn-bulk-start');
            const streamsBtn = document.getElementById('btn-bulk-streams');
            const pauseBtn   = document.getElementById('btn-bulk-pause');
            const stopBtn    = document.getElementById('btn-bulk-stop');
            if (startBtn)   startBtn.disabled   = true;
            if (streamsBtn) streamsBtn.disabled = true;
            if (pauseBtn)   pauseBtn.disabled   = false;
            if (stopBtn)    stopBtn.disabled    = false;
        }

        // ── processBulkQueue ────────────────────────────────────────────
        async function processBulkQueue() {
            while (BulkState.queue.length > 0 && !BulkState.aborted) {
                if (BulkState.paused)                        { await sleep(400); continue; }
                if (BulkState.running >= BulkState.MAX_CONCURRENT) { await sleep(200); continue; }

                const item = BulkState.queue.shift();
                BulkState.running++;

                (async () => {
                    try {
                        setBulkStatus(`⟳ Res: ${item.name}`);
                        logBulk(`→ Res: ${item.name}`, 'inf');
                        const { cdnURL, fname } = await resolveBulkFile(item);

                        setBulkStatus(`⟳ DL: ${fname}`);
                        logBulk(`↓ DL: ${fname}`, 'inf');
                        await downloadBulkFile(cdnURL, fname);

                        BulkState.done++;
                        logBulk(`✓ OK: ${fname}`, 'ok');
                    } catch (e) {
                        // v7.2.0 [A5]: one archive resurrection attempt per
                        // failed item — a deleted/DMCA'd file is dead live,
                        // but the page snapshot still carries its links. The
                        // archive tier is abort-aware and memoised, so STOP
                        // and duplicate failures cannot amplify it.
                        // v7.3.0: a captcha wall is a live-web gate, not a
                        // dead asset — the archive tier is not consulted
                        // for it (no snapshot probe, no stale-copy download
                        // of a file that is merely gated). The item fails,
                        // the branded toast tells the operator why, and the
                        // next item (or a re-run after solving) retries fresh.
                        let archivedUrl = null;
                        if (
                            ARCHIVE_ENABLED() &&
                            item.filePageURL &&
                            !BulkState.aborted &&
                            !(e && e.isCaptcha)
                        ) {
                            try {
                                logBulk(`🗄 ARCH: ${item.name} — probing web archive…`, 'dbg');
                                archivedUrl = await resolveViaWebArchive(
                                    [item.filePageURL],
                                    { preferPlaylist: false }
                                );
                            } catch (_) { archivedUrl = null; }
                        }
                        if (archivedUrl) {
                            try {
                                setBulkStatus(`⟳ DL: ${item.name} (ARCHIVED)`);
                                logBulk(`↓ DL: ${item.name} (archived)`, 'inf');
                                await downloadBulkFile(archivedUrl, item.name);
                                BulkState.done++;
                                logBulk(`✓ OK: ${item.name} — via web archive`, 'ok');
                            } catch (e2) {
                                BulkState.failed++;
                                logBulk(`✗ ERR: ${item.name} — ${e2.message} (archive retry failed)`, 'err');
                            }
                        } else {
                            BulkState.failed++;
                            logBulk(`✗ ERR: ${item.name} — ${e.message}`, 'err');
                        }
                    } finally {
                        // GAP 10 fix: previously `running--` happened here and
                        // the DELAY_MS sleep ran *after*, outside the finally.
                        // That freed the concurrency slot immediately, so the
                        // outer while-loop admitted the next item before any
                        // delay elapsed — DELAY_MS traced through the code but
                        // never actually paced requests against the CDN. The
                        // sleep now runs while the slot is still held.
                        if (!BulkState.aborted && BulkState.queue.length > 0) {
                            await sleep(BulkState.DELAY_MS);
                        }
                        BulkState.running--;
                        updateBulkUI();
                    }
                })();
            }

            // Wait for all concurrent downloads to settle
            await new Promise(r => {
                const iv = setInterval(() => {
                    if (!BulkState.running) { clearInterval(iv); r(); }
                }, 300);
            });

            if (!BulkState.aborted) {
                setBulkStatus(`✅ Complete: ${BulkState.done} OK / ${BulkState.failed} ERR`);
                const bar = document.getElementById('psi-bulk-bar');
                if (bar) {
                    bar.style.background = '#00E5FF';
                    bar.style.boxShadow  = '0 0 10px #00E5FF';
                }
            }
            resetBulkControls(); // v7.4.0: shared terminal state (incl. PAUSE label reset)
        }

        // ── Button event wiring ───────────────────────────────────────────────
        document.getElementById('btn-bulk-log-tog').onclick = () => {
            const l = document.getElementById('psi-bulk-log');
            l.style.display = l.style.display === 'block' ? 'none' : 'block';
        };

        document.getElementById('btn-bulk-start').onclick = async () => {
            const files = scanFiles();
            if (!files.length) { setBulkStatus('⚠ No files found!'); return; }

            Object.assign(BulkState, {
                queue:   [...files],
                total:   files.length,
                done:    0,
                failed:  0,
                running: 0,
                paused:  false,
                aborted: false,
            });

            const log = document.getElementById('psi-bulk-log');
            const bar = document.getElementById('psi-bulk-bar');
            if (log) log.replaceChildren();
            if (log) log.style.display = 'block';
            if (bar) {
                bar.style.background = 'var(--accent-cyan)';
                bar.style.boxShadow  = '0 0 8px var(--glow-cyan-active)';
            }
            armBulkRun();

            updateBulkUI();
            setBulkStatus('Initiating Pipeline…');
            logBulk(`Registered ${files.length} payload(s) from DOM matrix.`, 'inf');
            processBulkQueue();
        };

        // v7.4.0 [LM M1 parity]: STREAMS — album-wide m3u8/CDN aggregation.
        document.getElementById('btn-bulk-streams').onclick = async () => {
            const files = scanFiles();
            if (!files.length) { setBulkStatus('⚠ No files found!'); return; }

            Object.assign(BulkState, {
                queue:   [...files],
                total:   files.length,
                done:    0,
                failed:  0,
                running: 0,
                paused:  false,
                aborted: false,
            });

            const log = document.getElementById('psi-bulk-log');
            const bar = document.getElementById('psi-bulk-bar');
            if (log) log.replaceChildren();
            if (log) log.style.display = 'block';
            if (bar) {
                bar.style.background = 'var(--accent-cyan)';
                bar.style.boxShadow  = '0 0 8px var(--glow-cyan-active)';
            }
            armBulkRun();

            updateBulkUI();
            setBulkStatus('Initiating stream aggregation…');
            logBulk(`Registered ${files.length} payload(s) for stream aggregation (m3u8 first).`, 'inf');
            processStreamQueue();
        };

        document.getElementById('btn-bulk-pause').onclick = () => {
            BulkState.paused = !BulkState.paused;
            document.getElementById('btn-bulk-pause').textContent =
                BulkState.paused ? 'RESUME' : 'PAUSE';
            setBulkStatus(BulkState.paused ? '⏸ Pipeline Suspended' : '▶ Resuming Pipeline…');
        };

        document.getElementById('btn-bulk-stop').onclick = () => {
            BulkState.aborted = true;
            BulkState.queue   = [];
            // GAP 9 fix: previously left already-running GM_xmlhttpRequest /
            // GM_download calls to finish on their own — STOP only prevented
            // *new* items from starting. Now actively abort every live handle
            // (v7.4.0: resolver hops register too — fetchPageHop).
            for (const control of BulkState.activeRequests) {
                try { control && typeof control.abort === 'function' && control.abort(); } catch (_) { console.debug('BUNKR interceptor:', _); /* EAFP */ }
            }
            BulkState.activeRequests.clear();
            setBulkStatus('✕ Pipeline Cancelled');
            resetBulkControls();
        };

        // Initial scan — polls until grid is populated
        // v7 GAP 18 fix: bounded polling (GUP B.1) — 60 attempts × 1.5s = a
        // 90s ceiling, then a terminal status message instead of an
        // infinite setTimeout chain that ticks forever on barren pages.
        let scanAttempts = 0;
        const scanAndShow = () => {
            const files      = scanFiles();
            const status     = document.getElementById('psi-bulk-status');
            const startBtn   = document.getElementById('btn-bulk-start');
            const streamsBtn = document.getElementById('btn-bulk-streams');
            if (files.length) {
                if (status)     status.textContent   = `${files.length} grid files acquired.`;
                if (startBtn)   startBtn.disabled    = false;
                if (streamsBtn) streamsBtn.disabled  = false;
            } else if (++scanAttempts >= 60) {
                if (status) status.textContent = 'No grid files detected after 90s — START rescans on demand.';
            } else {
                if (status) status.textContent = 'Awaiting grid population…';
                setTimeout(scanAndShow, 1500);
            }
        };
        setTimeout(scanAndShow, 1000);
    }

    // =========================================================================
    // MODULE 10: DEFENSIVE ORCHESTRATION
    // =========================================================================
    function bootstrap() {
        if (!document.body) { setTimeout(bootstrap, 50); return; }
        console.log('[Ψ-4NDR0666] Intelligence baseline established. Injecting payloads.');

        // v7.4.0: opt-in spec typography (no-op unless the operator enabled
        // remote fonts — OPSEC-quiet by default).
        ensureRemoteFonts();

        // v7: new power-user surfaces come online before any acquisition
        // logic so every later module can rely on them — SPA nav events,
        // broken-image repair, and the V/B/U hotkeys.
        initSpaNavigationPatch();
        initBrokenLinkFixer();
        initHotkeys();

        initVisitedTracker();
        forceLargestFirst();
        autoEngageDownloadEndpoint();

        // initBulkEngine must run BEFORE injectCaptureVector so that
        // resolveBulkFile is populated when grid glyphs are injected
        initBulkEngine();
        setTimeout(injectCaptureVector, 800);

        const observer = new MutationObserver((mutations) => {
            const structural = mutations.some(m => m.addedNodes.length > 0);
            if (!structural) return;
            clearTimeout(_debounceTimer);
            _debounceTimer = setTimeout(() => { injectCaptureVector(); }, 400);
        });
        observer.observe(document.body, { childList: true, subtree: true });
        window.addEventListener('beforeunload', () => observer.disconnect(), { once: true });

        // v7: debounced SPA re-init. The baseline bound only popstate +
        // hashchange, neither of which fires on Next.js pushState/replaceState
        // navigation (GAP 19); 'psi-spa-nav' from Module 10.7 closes that
        // hole, and the timer debounce collapses rapid-route burst re-arms.
        // The gateway re-engage is re-armed too — a client-side route into
        // /file/ gets the same bypass as a full page load.
        let _spaNavTimer = null;
        const onSpaNav = () => {
            observer.disconnect();
            _sortExecuted = false;
            _ledgerEpoch = Date.now(); // v7.1.0: playlist fast-path must not leak across routes
            clearTimeout(_spaNavTimer);
            _spaNavTimer = setTimeout(() => {
                if (document.body) {
                    observer.observe(document.body, { childList: true, subtree: true });
                    initVisitedTracker();
                    forceLargestFirst();
                    autoEngageDownloadEndpoint();
                    if (!document.getElementById('psi-bulk-panel')) initBulkEngine();
                    injectCaptureVector();
                }
            }, 600);
        };
        window.addEventListener('popstate',    onSpaNav);
        window.addEventListener('hashchange',  onSpaNav);
        window.addEventListener('psi-spa-nav', onSpaNav);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootstrap);
    } else {
        bootstrap();
    }
})();