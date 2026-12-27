// ==UserScript==
// @name        4ndr0tools - GoFile++
// @namespace    https://github.com/4ndr0666/userscripts
// @author      4ndr0666
// @version     3.3.2
// @description Bunkr++/Filester++-grade sovereign suite for Gofile.io: auto-load all folder pages, default largest-file-first auto-sort, visited tracking (dim/hide/restore/export/import), recursive scans, URL ledger, MPV dispatch, hotkey bus, and Direct/ABDM/Aria2/IDM.
// @match       *://*.gofile.io/*
// @icon        data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%20fill%3D%22none%22%20stroke%3D%22%2300E5FF%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M%2064%2C12%20A%2052%2C52%200%201%201%2063.9%2C12%20Z%22%20stroke-dasharray%3D%2221.78%2021.78%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M%2064%2C20%20A%2044%2C44%200%201%201%2063.9%2C20%20Z%22%20stroke-dasharray%3D%2210%2010%22%20stroke-width%3D%221.5%22%20opacity%3D%220.7%22%2F%3E%3Cpath%20d%3D%22M64%2030%20L91.3%2047%20L91.3%2081%20L64%2098%20L36.7%2081%20L36.7%2047%20Z%22%2F%3E%3Ctext%20x%3D%2264%22%20y%3D%2267%22%20text-anchor%3D%22middle%22%20dominant-baseline%3D%22middle%22%20fill%3D%22%2300E5FF%22%20stroke%3D%22none%22%20font-size%3D%2256%22%20font-weight%3D%22700%22%20font-family%3D%22Cinzel%20Decorative%2C%20serif%22%3E%CE%A8%3C%2Ftext%3E%3C%2Fsvg%3E
// @connect     api.gofile.io
// @connect     gofile.io
// @connect     127.0.0.1
// @connect     localhost
// @connect     *
// @grant       GM_getValue
// @grant       GM_setValue
// @grant       GM_deleteValue
// @grant       GM_setClipboard
// @grant       GM_registerMenuCommand
// @grant       GM_download
// @grant       GM_xmlhttpRequest
// @license     MIT
// @downloadURL  https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20Gofile++.user.js
// @updateURL    https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20Gofile++.user.js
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

// 2.4.0 (WO-01 round 17): THE DISPATCH AUTH ERA — the external-manager
// dispatches (ABDM, aria2, IDM .ef2 export) still attached the pre-2023
// `Cookie: document.cookie` credential the script's own v2.3.0 note
// declares DEAD (guest context lives in the account token, not the page
// jar): the recursive scan succeeded via Bearer while the dispatched
// downloads 401/403'd on token-gated content — the scan and the download
// disagreed about the auth model. All three dispatch surfaces now carry
// the live guest-account token as the accountToken cookie (browser-session
// parity for the web download links the resolver emits), and the dead
// utils.getToken() helper is retired with them (zero callers remain).
// 2.3.0 (suite v1.19.0, WO-01 round 11): THE ZERO-AVAIL BATCH — the
// operator's battery run fired Gofile++ up 'to absolutely zero avail'
// (11a-F01..F04). (1) @match widens to *://*.gofile.io/* — the exact-host
// pattern never injected on www.gofile.io, the site's canonical app host:
// total silence, no boot banner, nothing (11a-F01). (2) The observer now
// falls back to document.documentElement when #index_main is absent at
// init — the childList+subtree config is behaviorally equivalent at the
// document root, and a layout-id change no longer disarms the whole panel
// (11a-F02). (3) getContent rides the CURRENT API era: a guest-account
// token (POST /accounts, cached 24 h) carried as Authorization: Bearer —
// the pre-2023 `Cookie: document.cookie` auth and the years-stale
// hardcoded 'wt' fallback token are dead (11a-F03). (4) The sidebar
// append is null-guarded (11a-F04). Plus: the Direct arm checks
// window.open's return (popup blocking was a silent drop; 11a-F05), zh-CN
// gains the missing abdm_not_configured key (11a-F06), the inline pageApp
// duplicate calls the helper (11a-F07), the 'Stop observing' comment tells
// the truth — the observer is intentionally never disconnected, it is the
// panel's liveness keeper (11a-F08), and the dead classList remnant is
// gone (11a-F09).
// 2.1.1 (suite v1.4.0): 3lectric-Glass universality pass — spec palette (rgba(10,19,26,α) · #00E5FF · #67E8F9 · #ff0055) · JetBrains Mono / Orbitron · 150ms ease-in-out · Ψ branding.
console.log('%c [💀Ψ•-⦑4NDR0666OS⦒-•Ψ💀]: Gofile++.user v3.3.2 — 3LECTRIC-GLASS Ψ · GUP-certified', 'background:#000;color:#00E5FF;font-weight:bold;font-family:monospace;padding:4px;');


; (function () {
    'use strict'

    const SUPPORTED_DOWNLOADERS = ['Direct', 'ABDM', 'Aria2', 'IDM']

    const DEFAULT_LANGUAGE = 'en-US'
    const CRLF = '\r\n'

    const GE_CONTAINER_ID = 'GofileEnhanced_Container'
    const GE_GORM_ID_PREFIX = 'GofileEnhanced_Form'

    const I18N = {
        'zh-CN': {
            abdm_connected: 'ABDM 连接成功',
            abdm_connection_fail: 'ABDM 连接失败',
            abdm_download_folder: 'ABDM 下载目录',
            abdm_download_folder_placeholder: '若留空则使用 ABDM 默认设置',
            abdm_port: 'ABDM 端口',
            abdm_port_not_configured: 'ABDM 端口未配置',
            abdm_not_configured: 'ABDM 端口未配置',
            abdm_port_placeholder: '默认为 15151',
            abdm_settings: ' AB Download Manager 设置',
            are_you_sure_to_download__these_files: '确定要下载下列文件吗？',
            aria2_connected: 'Aria2 连接成功',
            aria2_connection_fail: 'Aria2 连接失败',
            aria2_rpc_address: 'Aria2 RPC 地址',
            aria2_rpc_address_placeholder: '默认为 http://localhost:6800/jsonrpc',
            aria2_rpc_secret: 'Aria2 RPC 密钥',
            aria2_rpc_secret_placeholder: '若未设置留空即可',
            aria2_rpc_dir: 'Aria2 下载目录',
            aria2_rpc_dir_placeholder: '若留空则使用 Aria2 默认设置',
            aria2_settings: 'Aria2 设置',
            cancel: '取消',
            config: '配置',
            confirm: '确定',
            download_all: '下载全部',
            download_selected: '下载选中',
            empty_folder: '文件夹为空',
            empty_folder_description: '当前文件夹内容为空',
            error: '错误',
            export_all: '导出全部',
            export_selected: '导出选中',
            failed_to_fetch_folder_content: '获取文件夹内容失败',
            failed_to_send_to_abdm: '未成功发送至 ABDM',
            failed_to_send_to_aria2: '未成功发送至 Aria2',
            fetching_file_list: '正在获取文件列表',
            loading: '加载中...',
            loading_file_list: '正在加载文件列表',
            loading_please_wait: '正在加载，请稍候',
            no_file_selected: '未选择文件',
            no_file_selected_description: '请至少选择一个文件',
            please_make_sure_you_have_configured_download_folder: '请确保已正确配置下载目录。',
            recursive_download: '递归下载',
            reset_aria2: '重置 Aria2',
            send_all: '发送全部',
            send_selected: '发送选中',
            success: '成功',
            successfully_fetched_file_list: '成功获取文件列表',
            successfully_reset: '已重置',
            successfully_sent_to_abdm: '已成功发送至 ABDM',
            successfully_sent_to_aria2: '已成功发送至 Aria2',
            test_abdm: '测试 ABDM',
            test_aria2: '测试 Aria2',
            unknown_error: '未知错误',
            unsupported_format: '不支持的格式',
            request_aborted: '请求中断',
            request_timed_out: '请求超时',
        },
        'en-US': {
            abdm_connected: 'ABDM connected successfully',
            abdm_connection_fail: 'ABDM connection failed',
            abdm_download_folder: 'ABDM Download Folder',
            abdm_download_folder_placeholder: 'Leave empty to use ABDM default settings',
            abdm_port: 'ABDM Port',
            abdm_port_not_configured: 'ABDM port not configured',
            abdm_port_placeholder: 'Default is 15151',
            abdm_settings: 'AB Download Manager Settings',
            are_you_sure_to_download__these_files: 'Are you sure you want to download the following files?',
            aria2_connected: 'Aria2 connected successfully',
            aria2_connection_fail: 'Aria2 connection failed',
            aria2_rpc_address: 'Aria2 RPC Address',
            aria2_rpc_address_placeholder: 'Default is http://localhost:6800/jsonrpc',
            aria2_rpc_secret: 'Aria2 RPC Secret',
            aria2_rpc_secret_placeholder: 'Leave empty if not set',
            aria2_rpc_dir: 'Aria2 RPC Directory',
            aria2_rpc_dir_placeholder: 'Leave empty to use Aria2 default settings',
            aria2_settings: 'Aria2 Settings',
            cancel: 'Cancel',
            config: 'Config',
            confirm: 'Confirm',
            download_all: 'Download All',
            download_selected: 'Download Selected',
            empty_folder: 'Empty Folder',
            empty_folder_description: 'The current folder is empty',
            error: 'Error',
            export_all: 'Export All',
            export_selected: 'Export Selected',
            failed_to_fetch_folder_content: 'Failed to fetch folder content',
            failed_to_send_to_abdm: 'Failed to send to ABDM',
            failed_to_send_to_aria2: 'Failed to send to Aria2',
            fetching_file_list: 'Fetching file list',
            loading: 'Loading...',
            loading_file_list: 'Loading file list',
            loading_please_wait: 'Loading, please wait',
            no_file_selected: 'No File Selected',
            no_file_selected_description: 'Please select at least one file',
            please_make_sure_you_have_configured_download_folder: 'Please make sure you have configured the download folder.',
            reset_aria2: 'Reset Aria2',
            recursive_download: 'Recursive Download',
            send_all: 'Send All',
            send_selected: 'Send Selected',
            success: 'Success',
            successfully_fetched_file_list: 'Successfully fetched file list',
            successfully_reset: 'successfully reset',
            successfully_sent_to_abdm: 'successfully sent to ABDM',
            successfully_sent_to_aria2: 'successfully sent to Aria2',
            test_abdm: 'Test ABDM',
            test_aria2: 'Test Aria2',
            unknown_error: 'Unknown Error',
            unsupported_format: 'Unsupported Format',
            request_aborted: 'Request Aborted',
            request_timed_out: 'Request Timed Out',
            abdm_not_configured: 'ABDM port not configured',
        },
    }

    const ICONS = {
        circle_down_s: 'fas fa-circle-down',
        circle_down_r: 'far fa-circle-down',
        circle_nodes_s: 'fas fa-circle-nodes',
        copy_s: 'fas fa-copy',
        copy_r: 'far fa-copy',
        file_s: 'fas fa-file',
        file_r: 'far fa-file',
        file_ziper_s: 'fas fa-file-zipper',
        file_ziper_r: 'far fa-file-zipper',
        folder_s: 'fas fa-folder',
        folder_r: 'far fa-folder',
        gear_s: 'fas fa-gear',
        google_plus: 'fa-brands fa-google-plus',
        key_s: 'fas fa-key',
        link_s: 'fas fa-link',
        plane_s: 'fas fa-paper-plane',
        plane_r: 'far fa-paper-plane',
        plug_s: 'fas fa-plug',
        rotate_left_s: 'fas fa-rotate-left',
    }

    /* ═══ UI LAYER (v2.1.0 — restored) ═════════════════════════════════════════
     * The v2.0.0 rewrite referenced createNotification / createAlert /
     * createPopup / closePopup / getContent but never defined them — every
     * button action died on a ReferenceError before reaching its fetch.
     * Restored here in the suite's electric-glass idiom, self-contained
     * (no grants beyond the existing set: a <style> element + fixed
     * z-index layer do the job). */
    const GE_UI_STYLE_ID = 'GofileEnhanced_UILayer';
    const GE_UI_CSS = `
        #GofileEnhanced_Layer { position: fixed; inset: 0; z-index: 2147483000; pointer-events: none; }
        #GofileEnhanced_Layer > * { pointer-events: auto; }
        .ge-modal-backdrop {
            position: fixed; inset: 0; background: rgba(10, 19, 26, 0.72);
            backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center;
            animation: geFadeIn 0.18s ease-out;
        }
        .ge-modal {
            width: min(560px, calc(100vw - 48px)); max-height: calc(100vh - 96px); overflow: auto;
            background: rgba(10, 19, 26, 0.97); border: 1px solid #00E5FF; border-radius: 10px;
            transition: all 150ms ease-in-out;
            box-shadow: 0 0 32px rgba(0, 229, 255, 0.25); color: #67E8F9;
            font-family: 'JetBrains Mono', ui-monospace, monospace; font-size: 13px;
        }
        .ge-modal-head {
            display: flex; align-items: center; gap: 10px; padding: 14px 18px;
            border-bottom: 1px solid rgba(0, 229, 255, 0.35); color: #00E5FF;
            font-weight: 700; letter-spacing: 0.5px; position: sticky; top: 0;
            background: rgba(10, 19, 26, 0.97); z-index: 1;
        }
        .ge-modal-close {
            margin-left: auto; cursor: pointer; color: #ff0055; font-size: 18px; line-height: 1;
            padding: 2px 8px; border-radius: 4px; border: none; background: none;
        }
        .ge-modal-close:hover { color: #ff0055; }
        .ge-modal-body { padding: 16px 18px; }
        .ge-modal-body a { color: #00E5FF; }
        .ge-spinner {
            width: 18px; height: 18px; border-radius: 50%; flex: none;
            border: 2px solid rgba(0, 229, 255, 0.25); border-top-color: #00E5FF;
            animation: geSpin 0.8s linear infinite;
        }
        #GofileEnhanced_Toasts {
            position: fixed; right: 20px; bottom: 20px; display: flex;
            flex-direction: column; gap: 10px; max-width: min(420px, calc(100vw - 40px));
        }
        .ge-toast {
            background: rgba(10, 15, 26, 0.96); color: #67E8F9; padding: 12px 16px;
            border-left: 3px solid #00E5FF; border-radius: 6px; font-size: 12.5px;
            font-family: 'JetBrains Mono', ui-monospace, monospace;
            box-shadow: 0 6px 24px rgba(0, 0, 0, 0.5); animation: geSlideIn 0.25s ease-out;
        }
        .ge-toast .ge-toast-title { font-weight: 700; color: #00E5FF; margin-bottom: 3px; }
        .ge-toast.ge-success { border-left-color: #00E5FF; }
        .ge-toast.ge-success .ge-toast-title { color: #00E5FF; }
        .ge-toast.ge-error { border-left-color: #ff0055; }
        .ge-toast.ge-error .ge-toast-title { color: #ff0055; }
        .ge-toast.ge-warning { border-left-color: #67E8F9; }
        .ge-toast.ge-warning .ge-toast-title { color: #67E8F9; }
        @keyframes geSpin { to { transform: rotate(360deg); } }
        @keyframes geFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes geSlideIn { from { transform: translateX(30px); opacity: 0; } to { transform: none; opacity: 1; } }
    `;

    function ensureUiLayer() {
        if (!document.getElementById(GE_UI_STYLE_ID)) {
            const style = document.createElement('style');
            style.id = GE_UI_STYLE_ID;
            style.textContent = GE_UI_CSS;
            document.head.appendChild(style);
        }
        let layer = document.getElementById('GofileEnhanced_Layer');
        if (!layer) {
            layer = document.createElement('div');
            layer.id = 'GofileEnhanced_Layer';
            const toasts = document.createElement('div');
            toasts.id = 'GofileEnhanced_Toasts';
            layer.appendChild(toasts);
            document.documentElement.appendChild(layer);
        }
        return layer;
    }

    function createNotification(title, message, type = 'info') {
        ensureUiLayer();
        const toasts = document.querySelector('#GofileEnhanced_Toasts');
        const toast = document.createElement('div');
        toast.className = `ge-toast ge-${type}`;
        const t = document.createElement('div');
        t.className = 'ge-toast-title';
        t.textContent = String(title || '');
        const m = document.createElement('div');
        m.textContent = String(message || '');
        toast.append(t, m);
        toasts.appendChild(toast);
        setTimeout(() => {
            toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(30px)';
            setTimeout(() => toast.remove(), 320);
        }, 4200);
    }

    function createAlert(type, message) {
        // Compact non-dismissable modal — closed by closePopup(). The
        // classic 'loading' spinner plus any status message.
        ensureUiLayer();
        closePopup();
        const backdrop = document.createElement('div');
        backdrop.className = 'ge-modal-backdrop';
        const modal = document.createElement('div');
        modal.className = 'ge-modal';
        modal.style.width = 'auto';
        const head = document.createElement('div');
        head.className = 'ge-modal-head';
        if (type === 'loading') head.appendChild(Object.assign(document.createElement('span'), { className: 'ge-spinner' }));
        const title = document.createElement('span');
        title.textContent = String(message || '');
        head.appendChild(title);
        const body = document.createElement('div');
        body.className = 'ge-modal-body';
        modal.append(head, body);
        backdrop.appendChild(modal);
        document.getElementById('GofileEnhanced_Layer').appendChild(backdrop);
    }

    function createPopup({ title, content, icon } = {}) {
        ensureUiLayer();
        closePopup();
        const backdrop = document.createElement('div');
        backdrop.className = 'ge-modal-backdrop';
        const modal = document.createElement('div');
        modal.className = 'ge-modal';
        const head = document.createElement('div');
        head.className = 'ge-modal-head';
        if (icon) {
            const i = document.createElement('i');
            i.className = icon;
            head.appendChild(i);
        }
        const t = document.createElement('span');
        t.textContent = String(title || '');
        head.appendChild(t);
        const close = document.createElement('button');
        close.className = 'ge-modal-close';
        close.textContent = '✕';
        close.title = 'Close';
        close.addEventListener('click', closePopup);
        head.appendChild(close);
        const body = document.createElement('div');
        body.className = 'ge-modal-body';
        // [R3] content is a Node or array of Nodes (trusted local markup
        // built element-side; the innerHTML string path is retired).
        body.append(...(Array.isArray(content) ? content : [content]).filter(Boolean));
        modal.append(head, body);
        backdrop.appendChild(modal);
        backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closePopup(); });
        document.getElementById('GofileEnhanced_Layer').appendChild(backdrop);
        const onKey = (e) => { if (e.key === 'Escape') { closePopup(); } };
        _activePopupEsc = onKey;
        document.addEventListener('keydown', onKey);
        return modal;
    }

    let _activePopupEsc = null;
    function closePopup() {
        if (_activePopupEsc) {
            document.removeEventListener('keydown', _activePopupEsc);
            _activePopupEsc = null;
        }
        const layer = document.getElementById('GofileEnhanced_Layer');
        if (!layer) return;
        layer.querySelectorAll('.ge-modal-backdrop').forEach((el) => el.remove());
    }

    /** GoFile content fetch for the recursive scan (v2.1.0 — was missing
     *  entirely). v2.3.0 (11a-F03): rides the CURRENT API era — the guest
     *  account token (POST /accounts, cached 24 h) carried as
     *  `Authorization: Bearer`; the pre-2023 `Cookie: document.cookie`
     *  auth era is dead (guest context lives in the account token, not the
     *  page jar). The website token still rides the query string when the
     *  page exposes one. */
    let _capturedWebsiteToken = '';
    async function getContent(contentId, page = null, pageSize = null) {
        const wt = (pageApp() && pageApp().wt) ? pageApp().wt : _capturedWebsiteToken;
        const token = await getGuestToken();
        const params = [];
        if (wt) params.push(`wt=${encodeURIComponent(wt)}`);
        if (page != null) params.push(`page=${encodeURIComponent(page)}`);
        if (pageSize != null) params.push(`pageSize=${encodeURIComponent(pageSize)}`);
        const qs = params.length ? `?${params.join('&')}` : '';
        const headers = { 'X-Website-Token': wt || '4fd6sg89d7s6' };
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await utils.gmFetch(`https://api.gofile.io/contents/${contentId}${qs}`, { headers });
        return res.json();
    }

    /** v2.3.0 (11a-F03): the guest-account token — POST /accounts creates
     *  (or returns) a guest account; the token is cached for 24 h (the
     *  site's own guest-session lifetime class) so recursive scans do not
     *  mint an account per folder. Mint failures degrade to the
     *  unauthenticated request — the toast path reports the API's own
     *  verdict instead of a silent death. */
    async function getGuestToken() {
        const CACHE_KEY = 'GE_guest_token_cache';
        try {
            const cached = JSON.parse(GM_getValue(CACHE_KEY, 'null'));
            if (cached && cached.token && (Date.now() - cached.at) < 86400000) return cached.token;
        } catch (e) { console.debug('[Gofile Enhanced] guest-token cache read rejected — minting fresh:', e && e.message); }
        try {
            const res = await utils.gmFetch('https://api.gofile.io/accounts', { method: 'POST' });
            const acc = await res.json();
            const token = acc && acc.data && acc.data.token;
            if (token) {
                try { GM_setValue(CACHE_KEY, JSON.stringify({ token, at: Date.now() })); } catch (e) { console.debug('[Gofile Enhanced] guest-token cache write rejected — token not cached:', e && e.message); }
                return token;
            }
        } catch (e) { console.debug('[Gofile Enhanced] guest-account mint rejected — degrading to unauthenticated:', e && e.message); }
        return null;
    }


    const GE_CONFIG = {
        ABDM: {
            name: 'ABDM',
            id: 'ABDM',
            desc: 'AB Download Manager',
            homepage: 'https://github.com/amir1376/ab-download-manager',
            settings: {
                abdmPort: {
                    key: 'abdm_port',
                    defaultValue: '15151',
                    i18nKey: 'abdm_port',
                    icon: ICONS.plug_s,
                    placeholderI18nKey: 'abdm_port_placeholder',
                },
                abdmDownloadFolder: {
                    key: 'abdm_download_folder',
                    defaultValue: '',
                    i18nKey: 'abdm_download_folder',
                    icon: ICONS.folder_s,
                    placeholderI18nKey: 'abdm_download_folder_placeholder',
                },
            },
        },
        Aria2: {
            name: 'Aria2',
            id: 'Aria2',
            desc: 'Aria2 RPC Interface',
            homepage: 'https://aria2.github.io/manual/en/html/aria2c.html#rpc-interface',
            settings: {
                rpcAddress: {
                    key: 'aria2_rpc_address',
                    defaultValue: 'http://localhost:6800/jsonrpc',
                    i18nKey: 'aria2_rpc_address',
                    icon: ICONS.link_s,
                    placeholderI18nKey: 'aria2_rpc_address_placeholder',
                },
                rpcSecret: {
                    key: 'aria2_rpc_secret',
                    defaultValue: '',
                    i18nKey: 'aria2_rpc_secret',
                    icon: ICONS.key_s,
                    placeholderI18nKey: 'aria2_rpc_secret_placeholder',
                },
                rpcDir: {
                    key: 'aria2_rpc_dir',
                    defaultValue: '',
                    i18nKey: 'aria2_rpc_dir',
                    icon: ICONS.folder_s,
                    placeholderI18nKey: 'aria2_rpc_dir_placeholder',
                },
            },
        },
    }

    /* Page-state accessor: `appdata` is gofile.io's Nuxt payload and may
     * not exist yet when our observer first fires — bare references throw
     * ReferenceError, so every read goes through this guard. */
    const pageApp = () => ((typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.appdata) || (typeof window !== 'undefined' && window.appdata) || (typeof appdata !== 'undefined' && appdata) || null)

    const utils = {
        getValue: (name) => GM_getValue(name),
        setValue(name, value) {
            GM_setValue(name, value)
        },
        gmFetch(url, options = {}) {
            // v2.2.0 (suite v1.4.9): transport mechanics ride the kernel's
            // privileged gmFetch (__4NDR0_NET_API__, kernel/net.js v5.1) —
            // settle-once, grant feature-detection, the typed NetError
            // taxonomy, and a 20 s hard timeout (the baseline dispatched
            // with no timeout at all: a dead endpoint could hang the
            // recursive scan forever — GUP hard-timeout compliance; the
            // gofile API, the ADBM bridge, and aria2 RPC are all fast
            // localhost/LAN answers where 20 s is generous). Every status
            // still resolves; the fetch-Response facade below is preserved
            // byte-for-byte for callers (ok/status/statusText/url/text/
            // json/xml/raw).
            const gfKernelLessGmFetch = (u, o) => {
                if (typeof GM_xmlhttpRequest !== 'function') return Promise.reject(Object.assign(new Error('kernel-less transport unavailable'), { kind: 'gm-unavailable' }));
                o = o || {};
                return new Promise((res, rej) => {
                    let s = false;
                    const d = (fn, v) => { if (!s) { s = true; fn(v); } };
                    GM_xmlhttpRequest({
                        method: o.method || 'GET',
                        url: u,
                        headers: o.headers || {},
                        data: o.data != null ? o.data : null,
                        responseType: o.responseType || 'text',
                        timeout: Math.max(1, o.timeout || 20000),
                        onload: (r) => d(res, r),
                        onerror: () => d(rej, Object.assign(new Error('network error'), { kind: 'transport' })),
                        ontimeout: () => d(rej, Object.assign(new Error('gmFetch timeout'), { kind: 'timeout' })),
                        onabort: () => d(rej, Object.assign(new Error('aborted'), { kind: 'abort' })),
                    });
                });
            };
            return (typeof __4NDR0_NET_API__ === 'undefined' ? gfKernelLessGmFetch : __4NDR0_NET_API__.gmFetch)(url, {
                method: options.method,
                headers: options.headers,
                data: options.body != null ? options.body : null,
                responseType: options.responseType,
                timeout: options.timeout != null ? options.timeout : 20000,
                checkStatus: false,
            }).then((response) => ({
                ok: response.status >= 200 && response.status < 300,
                status: response.status,
                statusText: response.statusText,
                url: response.finalUrl,
                text: () => Promise.resolve(response.responseText),
                json: () => Promise.resolve(JSON.parse(response.responseText)),
                xml: () => Promise.resolve(response.responseXML),
                raw: response,
            }))
        },
        getSettings(category, settingKey) {
            const setting = GE_CONFIG[category].settings[settingKey]
            return utils.getValue(setting.key) ?? setting.defaultValue
        },
        setSettings(category, settingKey, value) {
            const setting = GE_CONFIG[category].settings[settingKey]
            utils.setValue(setting.key, value)
        },
        getAllSettings(category) {
            const settings = GE_CONFIG[category].settings
            return Object.keys(settings).reduce((acc, key) => {
                acc[key] = utils.getSettings(category, key)
                return acc
            }, {})
        },
        resetAllSettings(category) {
            const settings = GE_CONFIG[category].settings
            Object.keys(settings).forEach((key) => {
                const setting = settings[key]
                utils.setValue(setting.key, setting.defaultValue)
                createNotification(utils.getTranslation('success'), `${utils.getTranslation(setting.i18nKey)} ${utils.getTranslation('successfully_reset')}`, 'success')
            })
        },
        initSettings() {
            Object.keys(GE_CONFIG).forEach((category) => {
                const settings = GE_CONFIG[category].settings
                Object.keys(settings).forEach((key) => {
                    const setting = settings[key]
                    if (utils.getValue(setting.key) === undefined) {
                        utils.setValue(setting.key, setting.defaultValue)
                    }
                })
            })
        },
        getTranslation(key) {
            const lang = I18N[navigator.language] ? navigator.language : DEFAULT_LANGUAGE
            return I18N[lang][key] || key
        },
        /* v2.4.0 (r17 F07): getToken() retired — the pre-2023
         * `Cookie: document.cookie` dispatch credential it served is dead
         * (see the v2.3.0 getContent note) and its three call sites now
         * carry the guest-account token instead. */
        goDirectLinks(links) {
            let blocked = 0;
            links.forEach((link) => {
                /* v2.3.0 (11a-F05): '_blank' (the URL-as-window-name made
                 * repeat clicks reuse a named window) and the popup-block
                 * check — a blocked opener was a SILENT drop. */
                const win = window.open(link, '_blank');
                if (!win) blocked++;
            });
            if (blocked) {
                createNotification(utils.getTranslation('error'), `popup blocked (${blocked} of ${links.length}) — allow popups for this site`, 'error');
            }
        },
        async collectAllItems() {
            createAlert('loading', utils.getTranslation('fetching_file_list'))

            const mainContentData = pageApp()?.fileManager?.mainContent?.data
            if (!mainContentData) { closePopup(); return { items: [] } }
            const tbdItems = []

            const collectItems = async (contentData, parentPath = '') => {
                if (contentData && contentData.childrenCount > 0 && contentData.children && typeof contentData.children === 'object') {
                    for (const key of Object.keys(contentData.children)) {
                        const childItem = contentData.children[key]

                        const currentPath = `${parentPath}/${contentData.name}`

                        if (childItem.type === 'file') {
                            tbdItems.push({ ...childItem, downloadFolder: currentPath })
                        } else if (childItem.type === 'folder') {
                            if (childItem.childrenCount === 0) {
                                continue
                            }
                            try {
                                // API
                                const res = await getContent(childItem.id)

                                if (res.status === 'ok') {
                                    const currentContentData = res.data
                                    await collectItems(currentContentData, currentPath)
                                } else {
                                    createNotification(utils.getTranslation('error'), `${utils.getTranslation('failed_to_fetch_folder_content')} ${childItem.name}: ${res.message || 'unknown'}`, 'error')
                                }
                            } catch (error) {
                                createNotification(utils.getTranslation('error'), `${utils.getTranslation('failed_to_fetch_folder_content')} ${childItem.name}`, 'error')
                            }
                        }
                    }
                }
            }

            await collectItems(mainContentData)
            closePopup()

            return { items: tbdItems }
        },
        recursiveDownload(tbdItems, callback) {
            const fileItems = tbdItems.map((item) => {
                return {
                    name: item.name,
                    path: item.downloadFolder || '',
                }
            })
            const fileList = fileItems.map((file) => {
                const p = document.createElement('p')
                p.append(`${file.path}/`)
                const nameSpan = document.createElement('span')
                nameSpan.className = 'text-blue-500'
                nameSpan.textContent = file.name
                p.appendChild(nameSpan)
                return p
            }).sort((a, b) => a.textContent.localeCompare(b.textContent))

            /* [R3] element-built popup body (was the HTML string above). */
            const popupWrap = document.createElement('div')
            popupWrap.className = 'space-y-4'
            const infoBox = document.createElement('div')
            infoBox.className = 'bg-blue-900 bg-opacity-20 border border-blue-800 rounded-lg p-4'
            const infoRow = document.createElement('div')
            infoRow.className = 'flex items-center space-x-3'
            const infoIcon = document.createElement('i')
            infoIcon.className = 'fas fa-info-circle text-blue-400 text-xl'
            const infoText = document.createElement('p')
            infoText.className = 'text-gray-300 text-sm'
            const infoSpan1 = document.createElement('span')
            infoSpan1.textContent = utils.getTranslation('are_you_sure_to_download__these_files')
            const infoSpan2 = document.createElement('span')
            infoSpan2.textContent = utils.getTranslation('please_make_sure_you_have_configured_download_folder')
            infoText.append(infoSpan1, infoSpan2)
            infoRow.append(infoIcon, infoText)
            infoBox.appendChild(infoRow)
            const listForm = document.createElement('form')
            listForm.id = `${GE_GORM_ID_PREFIX}_FILE_LIST`
            listForm.className = 'space-y-4'
            for (const entry of fileList) listForm.appendChild(entry)
            const listSubmit = document.createElement('button')
            listSubmit.type = 'submit'
            listSubmit.className = 'w-full py-3 bg-blue-600 rounded-lg hover:bg-blue-700 transition duration-300 ' +
                'ease-in-out text-center text-white font-semibold flex items-center justify-center space-x-2'
            const listSubmitIcon = document.createElement('i')
            listSubmitIcon.className = 'fas fa-check'
            const listSubmitText = document.createElement('span')
            listSubmitText.textContent = ` ${utils.getTranslation('confirm')} `
            listSubmit.append(listSubmitIcon, listSubmitText)
            listForm.appendChild(listSubmit)
            popupWrap.append(infoBox, listForm)
            createPopup({
                title: utils.getTranslation('successfully_fetched_file_list'),
                content: popupWrap,
                icon: ICONS.copy_s,
            })

            const form = document.forms[`${GE_GORM_ID_PREFIX}_FILE_LIST`]

            if (form) {
                form.addEventListener('submit', (event) => {
                    event.preventDefault()

                    callback()

                    closePopup()
                })
            }
        },
        async sendToABDM(tbdItems) {
            const { abdmPort, abdmDownloadFolder } = utils.getAllSettings('ABDM')
            /* v2.4.0 (r17 F07): the dispatch rides the CURRENT auth era —
             * the guest-account token as the accountToken cookie
             * (browser-session parity for the web download links), not the
             * dead pre-2023 page-jar credential. */
            const token = await getGuestToken()
            const cookie = token ? `accountToken=${token}` : ''

            if (!abdmPort) {
                return createNotification(utils.getTranslation('error'), utils.getTranslation('abdm_port_not_configured'), 'error')
            }

            const postDatas = tbdItems.map((item) => {
                return {
                    downloadSource: {
                        link: item.link,
                        headers: cookie ? { cookie } : {},
                    },
                    name: item.name,
                    folder: item.downloadFolder || (abdmDownloadFolder === '' ? '/' : abdmDownloadFolder),
                }
            })

            postDatas.forEach(async (data) => {
                try {
                    const res = await utils.gmFetch(`http://localhost:${abdmPort}/start-headless-download`, {
                        method: 'POST',
                        body: JSON.stringify(data),
                    })
                    if (res.ok) {
                        createNotification(utils.getTranslation('success'), `${data.name} ${utils.getTranslation('successfully_sent_to_abdm')}`, 'success')
                    } else {
                        createNotification(utils.getTranslation('error'), `${data.name} ${utils.getTranslation('failed_to_send_to_abdm')} / ${res.status} - ${res.statusText}`, 'error')
                        console.error('[GoFile Enhanced] Error sending to ABDM:', res)
                    }
                } catch (error) {
                    createNotification(utils.getTranslation('error'), `${data.name}  ${utils.getTranslation('failed_to_send_to_abdm')}`, 'error')
                    console.error('[GoFile Enhanced] Error sending to ABDM:', error)
                }
            })
        },
        async testABDMConnection() {
            const port = utils.getSettings('ABDM', 'abdmPort')

            if (port) {
                try {
                    const res = await utils.gmFetch(`http://localhost:${port}/ping`)
                    if (res.ok) {
                        createNotification(utils.getTranslation('success'), utils.getTranslation('abdm_connected'), 'success')
                    } else {
                        createNotification(utils.getTranslation('error'), `${utils.getTranslation('abdm_connection_fail')} / ${res.status} - ${res.statusText}`, 'error')
                    }
                } catch (e) {
                    createNotification(utils.getTranslation('error'), utils.getTranslation('abdm_connection_fail'), 'error')
                }
            } else {
                createNotification(utils.getTranslation('error'), utils.getTranslation('abdm_not_configured'), 'error')
            }
        },
        async testAria2Connection() {
            const { rpcAddress, rpcSecret } = utils.getAllSettings('Aria2')

            try {
                const res = await utils.gmFetch(rpcAddress, {
                    method: 'POST',
                    body: JSON.stringify({
                        id: new Date().getTime(),
                        jsonrpc: '2.0',
                        method: 'aria2.getVersion',
                        params: [`token:${rpcSecret}`],
                    }),
                })

                if (res.ok) {
                    createNotification(utils.getTranslation('success'), utils.getTranslation('aria2_connected'), 'success')
                } else {
                    createNotification(utils.getTranslation('error'), `${utils.getTranslation('aria2_connection_fail')} / ${res.status} - ${res.statusText}`, 'error')
                }
            } catch (e) {
                createNotification(utils.getTranslation('error'), utils.getTranslation('aria2_connection_fail'), 'error')
            }
        },
        async sendToAria2(tbdItems) {
            const { rpcAddress, rpcSecret, rpcDir } = utils.getAllSettings('Aria2')

            /* v2.4.0 (r17 F07): the dispatch rides the CURRENT auth era —
             * see sendToABDM. */
            const token = await getGuestToken()
            const cookie = token ? `accountToken=${token}` : ''
            const header = cookie ? [`Cookie: ${cookie}`] : []

            const rpcData = tbdItems.map((item) => {
                return {
                    id: crypto.randomUUID(),
                    jsonrpc: '2.0',
                    method: 'aria2.addUri',
                    params: [
                        `token:${rpcSecret}`,
                        [item.link],
                        {
                            header,
                            dir: item.downloadFolder || rpcDir,
                        },
                    ],
                }
            })

            try {
                const res = await utils.gmFetch(rpcAddress, {
                    method: 'POST',
                    body: JSON.stringify(rpcData),
                })

                if (res.ok) {
                    const responseArray = await res.json()

                    responseArray.forEach((item) => {
                        if (item.error) {
                            createNotification(utils.getTranslation('error'), `${utils.getTranslation('failed_to_send_to_aria2')} / ${item.error.code} - ${item.error.message}`, 'error')
                        } else {
                            createNotification(utils.getTranslation('success'), `${utils.getTranslation('successfully_sent_to_aria2')} / ID: ${item.result}`, 'success')
                        }
                    })
                } else {
                    createNotification(utils.getTranslation('error'), `${utils.getTranslation('failed_to_send_to_aria2')} /  ${res.status} - ${res.statusText}`, 'error')
                }
            } catch (e) {
                createNotification(utils.getTranslation('error'), utils.getTranslation('failed_to_send_to_aria2'), 'error')
            }
        },
        async exportToIDM(tbdItems) {
            /* v2.4.0 (r17 F07): the dispatch rides the CURRENT auth era —
             * see sendToABDM. The cookie line is emitted only when a token
             * exists (an empty `cookie:` line is noise in the .ef2). */
            const token = await getGuestToken()
            const cookie = token ? `accountToken=${token}` : ''
            const IDMFormatContent = tbdItems
                .map((item) => {
                    return `<${CRLF}${item.link}${CRLF}${cookie ? `cookie: ${cookie}${CRLF}` : ''}>${CRLF}`
                })
                .join('')

            utils.saveAsFile(IDMFormatContent, 'ef2')
        },
        saveAsFile(content, fileExtension) {
            const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            const rootName = pageApp()?.fileManager?.mainContent?.data?.name
            link.download = `${rootName || 'gofile-export'}.${fileExtension}`
            link.click()
            URL.revokeObjectURL(url)
        },
        getHrLine() {
            const hrLine = document.createElement('li')
            hrLine.classList.add('border-b', 'border-gray-700')
            return hrLine
        },
        /* [R3] element-built button (was getButtonTemplate's HTML string). */
        getButtonTemplate(icon, text) {
            const anchor = document.createElement('a')
            anchor.href = 'javascript:void(0)'
            anchor.className = 'hover:text-blue-500 flex items-center gap-2'
            anchor.setAttribute('aria-label', text)
            const iconEl = document.createElement('i')
            iconEl.className = icon
            anchor.append(iconEl, ' ', text)
            return anchor
        },
        createButton(options = {}) {
            const { icon, text, onClick } = options

            const button = document.createElement('li')
            button.appendChild(utils.getButtonTemplate(icon, text))

            if (onClick) {
                button.addEventListener('click', onClick)
            }

            return button
        },
        getRegularButtons(format) {
            // Header
            const formatTitleElement = document.createElement('li')
            const formatTitleSpan = document.createElement('span')
            formatTitleSpan.className = 'flex items-center gap-2 text-blue-500 font-bold'
            const formatTitleIcon = document.createElement('i')
            formatTitleIcon.className = ICONS.google_plus
            formatTitleSpan.append(formatTitleIcon, ` ${format}`)
            formatTitleElement.appendChild(formatTitleSpan)

            let exportAllText, exportSelectedText, exportAllIcon, exportSelectedIcon

            for (const it of tbdItems) {
                if (it && it.id) gfSovereign.addVisited(it.id, false)
                if (it && it.link) gfSovereign.recordLedger(it.link, { id: it.id, name: it.name, sizeBytes: Number(it.size) || 0 })
            }
            gfSovereign.applyVisitedVisuals()
            gfSovereign.updateHudCounters()

            switch (format) {
                case 'ABDM':
                case 'Aria2':
                    exportAllText = utils.getTranslation('send_all')
                    exportAllIcon = ICONS.plane_s
                    exportSelectedText = utils.getTranslation('send_selected')
                    exportSelectedIcon = ICONS.plane_r
                    break
                case 'IDM':
                    exportAllText = utils.getTranslation('export_all')
                    exportAllIcon = ICONS.file_s
                    exportSelectedText = utils.getTranslation('export_selected')
                    exportSelectedIcon = ICONS.file_r
                    break
                default:
                    exportAllText = utils.getTranslation('download_all')
                    exportAllIcon = ICONS.circle_down_s
                    exportSelectedText = utils.getTranslation('download_selected')
                    exportSelectedIcon = ICONS.circle_down_r
                    break
            }

            const exportAllButton = utils.createButton({
                text: exportAllText,
                icon: exportAllIcon,
                onClick: operations.handleExport.bind(null, {
                    selectMode: false,
                    format,
                }),
            })

            const exportSelectedButton = utils.createButton({
                text: exportSelectedText,
                icon: exportSelectedIcon,
                onClick: operations.handleExport.bind(null, {
                    selectMode: true,
                    format,
                }),
            })

            return [formatTitleElement, exportAllButton, exportSelectedButton]
        },
        getSpecialButtons(downloader) {
            const additionalButtons = []

            const settingsPanleTitle = utils.getTranslation(`${downloader.toLowerCase()}_settings`)
            const settingsButton = utils.createButton({
                icon: ICONS.gear_s,
                text: `${utils.getTranslation('config')} ${downloader}`,
                onClick: () => {
                    createPopup({
                        title: settingsPanleTitle,
                        content: utils.getConfigPanel(downloader),
                        icon: ICONS.gear_s,
                    })

                    const form = document.forms[`${GE_GORM_ID_PREFIX}_${downloader}`]

                    if (form) {
                        form.addEventListener('submit', (event) => {
                            event.preventDefault()

                            Object.entries(GE_CONFIG[downloader].settings).forEach(([settingKey, _value]) => {
                                utils.setSettings(downloader, settingKey, form.elements[_value.key].value)
                            })

                            closePopup()
                        })
                    }
                },
            })

            const abdmRecursiveDownloadButton = utils.createButton({
                text: utils.getTranslation('recursive_download'),
                icon: ICONS.copy_s,
                onClick: operations.handleExport.bind(null, {
                    enableRecursion: true,
                    format: 'ABDM',
                }),
            })

            const testABDMButton = utils.createButton({
                icon: ICONS.circle_nodes_s,
                text: utils.getTranslation('test_abdm'),
                onClick: () => {
                    utils.testABDMConnection()
                },
            })

            const aria2RecursiveDownloadButton = utils.createButton({
                text: utils.getTranslation('recursive_download'),
                icon: ICONS.copy_s,
                onClick: operations.handleExport.bind(null, {
                    enableRecursion: true,
                    format: 'Aria2',
                }),
            })

            const testAria2Button = utils.createButton({
                icon: ICONS.circle_nodes_s,
                text: utils.getTranslation('test_aria2'),
                onClick: () => {
                    utils.testAria2Connection()
                },
            })

            const rpcResetButton = utils.createButton({
                icon: ICONS.rotate_left_s,
                text: utils.getTranslation('reset_aria2'),
                onClick: () => {
                    utils.resetAllSettings('Aria2')
                },
            })

            switch (downloader) {
                case 'ABDM':
                    additionalButtons.push(abdmRecursiveDownloadButton)
                    additionalButtons.push(settingsButton)
                    additionalButtons.push(testABDMButton)
                    break
                case 'Aria2':
                    additionalButtons.push(aria2RecursiveDownloadButton)
                    additionalButtons.push(settingsButton)
                    additionalButtons.push(testAria2Button)
                    additionalButtons.push(rpcResetButton)
                    break
                default:
                    break
            }

            return additionalButtons
        },
        getButtonsByDownloader(downloader) {
            const regularButtons = utils.getRegularButtons(downloader)

            const additionalButtons = utils.getSpecialButtons(downloader)

            return [utils.getHrLine(), ...regularButtons, ...additionalButtons]
        },
        /* [R3] element-built form item (was getFormInputItemTemplate's HTML string). */
        getFormInputItem(setting) {
            const { key, i18nKey, icon, placeholderI18nKey } = setting

            const wrap = document.createElement('div')
            wrap.className = 'space-y-2'
            const label = document.createElement('label')
            label.setAttribute('for', key)
            label.className = 'block text-sm font-medium text-gray-300'
            label.textContent = ' ' + utils.getTranslation(i18nKey) + ' '
            const relative = document.createElement('div')
            relative.className = 'relative'
            const iconBox = document.createElement('div')
            iconBox.className = 'absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none'
            const iconEl = document.createElement('i')
            iconEl.className = icon + ' text-gray-400'
            iconBox.appendChild(iconEl)
            const input = document.createElement('input')
            input.type = 'text'
            input.id = key
            input.setAttribute('key', key)
            input.className = 'w-full pl-10 pr-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:ring-2 ' +
                'focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition duration-200 text-white placeholder-gray-400'
            input.value = utils.getValue(key)
            input.title = utils.getTranslation(placeholderI18nKey)
            relative.append(iconBox, input)
            wrap.append(label, relative)
            return wrap
        },
        /* [R3] element-built config panel (was an HTML string return). */
        getConfigPanel(category) {
            const config = GE_CONFIG[category]

            const wrap = document.createElement('div')
            wrap.className = 'space-y-4'
            const infoBox = document.createElement('div')
            infoBox.className = 'bg-blue-900 bg-opacity-20 border border-blue-800 rounded-lg p-4'
            const infoRow = document.createElement('div')
            infoRow.className = 'flex items-center space-x-3'
            const infoIcon = document.createElement('i')
            infoIcon.className = 'fas fa-info-circle text-blue-400 text-xl'
            const infoText = document.createElement('p')
            infoText.className = 'text-gray-300 text-sm'
            const infoLink = document.createElement('a')
            infoLink.href = config.homepage
            infoLink.target = '_blank'
            infoLink.rel = 'noopener noreferrer'
            infoLink.textContent = ' ' + config.homepage + ' '
            infoText.appendChild(infoLink)
            infoRow.append(infoIcon, infoText)
            infoBox.appendChild(infoRow)
            const form = document.createElement('form')
            form.id = `${GE_GORM_ID_PREFIX}_${config.id}`
            form.className = 'space-y-4'
            for (const [, setting] of Object.entries(config.settings)) {
                form.appendChild(utils.getFormInputItem(setting))
            }
            const submit = document.createElement('button')
            submit.id = `GofileEnhanced_${config.id}_Submit`
            submit.type = 'submit'
            submit.className = 'w-full py-3 bg-blue-600 rounded-lg hover:bg-blue-700 transition duration-300 ' +
                'ease-in-out text-center text-white font-semibold flex items-center justify-center space-x-2'
            const submitIcon = document.createElement('i')
            submitIcon.className = 'fas fa-check'
            const submitText = document.createElement('span')
            submitText.textContent = ` ${utils.getTranslation('confirm')} `
            submit.append(submitIcon, submitText)
            form.appendChild(submit)
            wrap.append(infoBox, form)
            return wrap
        },
    }

    const operations = {
        async handleExport(options) {
            const { selectMode, format, enableRecursion } = options
            const abdmDownloadFolder = utils.getSettings('ABDM', 'abdmDownloadFolder')
            const aria2RpcDir = utils.getSettings('Aria2', 'rpcDir')

            let tbdItems = []

            if (enableRecursion) {
                const { items } = await utils.collectAllItems()
                tbdItems = items
            } else {
                const pageData = pageApp()?.fileManager?.mainContent?.data
                if (!pageData) { return createNotification(utils.getTranslation('error'), utils.getTranslation('loading_please_wait'), 'warning') }
                const allFiles = pageData.children
                const selectedKeys = pageApp()?.fileManager?.contentsSelected || {}

                // all file keys or selected file keys
                const fileKeys = Object.keys(selectMode ? selectedKeys : allFiles)
                // to be downloaded keys
                const tbdKeys = fileKeys.filter((key) => allFiles && allFiles[key] && allFiles[key].type === 'file')

                tbdItems = tbdKeys.map((key) => allFiles[key])
            }

            if (tbdItems.length === 0) {
                return createNotification(
                    selectMode ? utils.getTranslation('no_file_selected') : utils.getTranslation('empty_folder'),
                    selectMode ? utils.getTranslation('no_file_selected_description') : utils.getTranslation('empty_folder_description'),
                    'warning',
                )
            }

            switch (format) {
                case 'Direct':
                    utils.goDirectLinks(tbdItems.map((item) => item.link))
                    break
                case 'ABDM':
                    if (enableRecursion) {
                        utils.recursiveDownload(tbdItems, () => {
                            utils.sendToABDM(tbdItems.map((item) => ({ ...item, downloadFolder: abdmDownloadFolder + item.downloadFolder })))
                        })
                    } else {
                        utils.sendToABDM(tbdItems)
                    }
                    break
                case 'Aria2':
                    if (enableRecursion) {
                        utils.recursiveDownload(tbdItems, () => {
                            utils.sendToAria2(tbdItems.map((item) => ({ ...item, downloadFolder: aria2RpcDir + item.downloadFolder })))
                        })
                    } else {
                        utils.sendToAria2(tbdItems)
                    }
                    break
                case 'IDM':
                    utils.exportToIDM(tbdItems)
                    break
                default:
                    createNotification(utils.getTranslation('error'), `${utils.getTranslation('unsupported_format')}`, 'error')
                    break
            }
        },
        // add buttons to sidebar
        addContainerToSidebar() {
            // create container
            const container = document.createElement('ul')
            container.id = GE_CONTAINER_ID
            container.classList.add('pt-4', 'space-y-4')

            // append buttons to container
            SUPPORTED_DOWNLOADERS.forEach((downloader) => {
                utils.getButtonsByDownloader(downloader).forEach((item) => {
                    container.appendChild(item)
                })
            })

            // append container to sidebar
            /* v2.3.0 (11a-F04): null-guarded — a stale layout id must not
             * throw a TypeError on every debounced observer pass. */
            const sidebar = document.querySelector('#index_sidebar');
            if (!sidebar) return;
            sidebar.appendChild(container)
        },
    }

    const main = {
        init() {
            utils.initSettings()

            // Observe changes in the DOM
            let sidebarSyncTimer
            const observer = new MutationObserver((_mutations, _obs) => {
                // v1.5.1 observer discipline: coalesced sidebar sync — the same
                // idempotent add/remove check, bounded to one pass per 150 ms.
                clearTimeout(sidebarSyncTimer)
                sidebarSyncTimer = setTimeout(() => {
                    // Check if the target node is available
                    const container = document.getElementById(GE_CONTAINER_ID)

                    // Check if the mainContent is available
                    if (pageApp()?.fileManager?.mainContent?.data) {
                        // Add buttons to sidebar
                        !container && operations.addContainerToSidebar()
                        gfSovereign.syncFolderView()
                        // v2.3.0 (11a-F08) truth note: NEVER disconnect —
                        // this observer is the panel's liveness keeper
                        // (idempotent add/remove as the SPA swaps content).
                    } else {
                        // remove GofileEnhanced_Container
                        container && container.remove()
                    }
                }, 150)
            })

            // Observe the target node "#index_main"; v2.3.0 (11a-F02): when
            // the layout id is absent at init, fall back to the document
            // root — the childList+subtree config is behaviorally equivalent
            // there and a layout-id change can no longer disarm the panel.
            const targetNode = document.getElementById('index_main') || document.documentElement
            const config = { childList: true, subtree: true }
            observer.observe(targetNode, config)
            if (!document.getElementById('index_main')) {
                /* [R3 boot hygiene] wrong-host diagnostic kept: the fallback
                 * is armed, this line only records the layout-id drift for
                 * anyone debugging a redesigned page. */
                console.debug('[Gofile Enhanced] #index_main not found — observing document root.')
            }
            gfSovereign.boot()
        },
    }

    /* ═══ v3.0.0 SOVEREIGN MODULE (Bunkr++ / Filester++ Parity for Gofile.io) ═══
     * - Auto-load all folder pages via Gofile /contents/{id}?page=N&pageSize=1000
     * - Default largest-file-first auto-sort (`size-desc`) on DOM & Bulk Panel
     * - Persistent visited tracking (dim / hide / show / unmark / restore / export / import)
     * - 3lectric-Glass floating HUD, Bulk Panel, Session URL Ledger, MPV launch
     * - Collision-free `__4NDR0_HOTKEY_BUS__` wiring (V/B/S/U/L/R)
     * ═════════════════════════════════════════════════════════════════════════ */
    const gfSovereign = (() => {
        const SCRIPT_VERSION = '3.3.2'
        const KEYS = Object.freeze({
            visited: 'gf::visited',
            visitedMode: 'gf::visitedMode',
            sortMode: 'gf::sortMode',
            autoLoadPages: 'gf::autoLoadPages',
            bulkConcurrency: 'gf::bulkConcurrency',
            bulkDelayMs: 'gf::bulkDelayMs',
        })
        const MAX_AUTO_PAGES = 50
        const PAGE_SIZE = 1000
        const VISITED_MODES = ['dim', 'hide', 'show']
        const SORT_MODES = ['size-desc', 'size-asc', 'name-asc', 'name-desc', 'original']
        const SORT_LABELS = Object.freeze({
            'size-desc': 'Largest ↓',
            'size-asc': 'Smallest ↑',
            'name-asc': 'Name A→Z',
            'name-desc': 'Name Z→A',
            'original': 'Original',
        })
        const SIZE_UNITS = Object.freeze({
            B: 1, KB: 1000, KIB: 1024, K: 1024,
            MB: 1000 ** 2, MIB: 1024 ** 2, M: 1024 ** 2,
            GB: 1000 ** 3, GIB: 1024 ** 3, G: 1024 ** 3,
            TB: 1000 ** 4, TIB: 1024 ** 4, T: 1024 ** 4,
        })

        const urlLedger = new Map()
        let _visitedCache = null
        let _lastStreamUrl = ''
        let _origIdx = 0
        let _lastFolderId = ''
        let _bulkFilter = ''
        const _bulkSelected = new Set()
        let _hotkeysBound = false
        let _booted = false
        let pageLoadState = { running: false, loaded: 1, totalDetected: 1, abortCtl: null }

        function sRead(key, dflt) {
            let v = null
            try { if (typeof GM_getValue === 'function') v = GM_getValue(key, null) } catch (_) { v = null }
            if (v === null || v === undefined) {
                try { v = localStorage.getItem('a4:' + key) } catch (_) { v = null }
            }
            return (v === null || v === undefined) ? dflt : v
        }
        function sWrite(key, val) {
            try { if (typeof GM_setValue === 'function') { GM_setValue(key, val); return } } catch (_) { /* fallback */ }
            try { localStorage.setItem('a4:' + key, String(val)) } catch (_) { /* private */ }
        }
        function sDelete(key) {
            try { if (typeof GM_deleteValue === 'function') GM_deleteValue(key) } catch (_) { /* ignore */ }
            try { localStorage.removeItem('a4:' + key) } catch (_) { /* ignore */ }
        }

        let currentVisitedMode = (() => {
            const s = String(sRead(KEYS.visitedMode, 'dim'))
            return VISITED_MODES.includes(s) ? s : 'dim'
        })()
        let currentSortMode = (() => {
            const s = String(sRead(KEYS.sortMode, 'size-desc'))
            return SORT_MODES.includes(s) ? s : 'size-desc'
        })()
        let autoLoadPagesEnabled = (() => {
            const r = sRead(KEYS.autoLoadPages, 'true')
            return r !== false && r !== 'false' && r !== '0'
        })()

        function $el(tag, attrs, ...children) {
            const node = document.createElement(tag)
            if (attrs && typeof attrs === 'object') {
                for (const [k, v] of Object.entries(attrs)) {
                    if (v == null) continue
                    if (k === 'style' && typeof v === 'object') Object.assign(node.style, v)
                    else if (k === 'class') node.className = String(v)
                    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v)
                    else if (k in node && typeof v !== 'string' && !k.startsWith('data-') && !k.startsWith('aria-')) node[k] = v
                    else node.setAttribute(k, String(v))
                }
            }
            for (const ch of children.flat()) {
                if (ch == null) continue
                node.append(ch instanceof Node ? ch : document.createTextNode(String(ch)))
            }
            return node
        }

        function parseSizeToBytes(raw) {
            if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) return Math.floor(raw)
            if (raw === null || raw === undefined) return 0
            const s = String(raw).trim()
            if (!s) return 0
            if (/^\d+$/.test(s)) return parseInt(s, 10)
            const m = s.match(/(\d+(?:[.,]\d+)?)\s*(TIB|GIB|MIB|KIB|TB|GB|MB|KB|B|T|G|M|K)\b/i)
            if (!m) return 0
            const num = parseFloat(m[1].replace(',', '.'))
            const mult = SIZE_UNITS[m[2].toUpperCase()] || 1
            return Number.isFinite(num) ? Math.round(num * mult) : 0
        }

        function formatBytes(bytes) {
            const n = Number(bytes) || 0
            if (n <= 0) return '0 B'
            const units = ['B', 'KB', 'MB', 'GB', 'TB']
            let val = n, idx = 0
            while (val >= 1024 && idx < units.length - 1) { val /= 1024; idx++ }
            return `${val >= 100 || idx === 0 ? val.toFixed(0) : val.toFixed(2)} ${units[idx]}`
        }

        async function copyText(text) {
            try { if (typeof GM_setClipboard === 'function') { GM_setClipboard(text, 'text'); return true } } catch (_) { /* fallback */ }
            try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true } } catch (_) { /* fail */ }
            return false
        }

        const _MEDIA_URL_RE = /(?:https?:\/\/)[^\s"'<>\\]+?(?:\.(?:m3u8|mp4|webm|mkv|mov|avi|m4v|zip|rar|7z)(?:\?[^\s"'<>\\]*)?|\.gofile\.io\/download\/[^\s"'<>\\]+)/gi
        const isMediaPlaylist = (url) => /\.m3u8(\?|#|$)/i.test(String(url || ''))
        const _sniffedFolders = new Map()
        const _hydratingFolders = new Set()

        const isThumbnailUrl = (url) => {
            const s = String(url || '').trim()
            if (!s) return false
            return /\/thumb_[A-Za-z0-9._-]+(?:[?#]|$)/i.test(s) ||
                /\/thumbnails?\//i.test(s) ||
                /[?&](?:thumb|thumbnail)=/i.test(s)
        }
        const isApiEndpointUrl = (url) => {
            const s = String(url || '').trim()
            if (!s || /^blob:|^data:/i.test(s)) return true
            return /^https?:\/\/api\.gofile\.io\//i.test(s) ||
                /^https?:\/\/(?:www\.)?gofile\.io\/(?:d|contents)\//i.test(s) ||
                /\/api\/v\d+\/|\/v\d+\/api\//i.test(s)
        }
        const isGofileMediaUrl = (url) => {
            const s = String(url || '').trim()
            if (!s || !/^https?:\/\//i.test(s) || isApiEndpointUrl(s) || isThumbnailUrl(s)) return false
            return /^https?:\/\/[^/]*\.gofile\.io\/download\//i.test(s) ||
                isMediaPlaylist(s) ||
                /\.(?:mp4|webm|mkv|mov|avi|m4v|mp3|flac|zip|rar|7z)(\?|#|$)/i.test(s)
        }

        function extractDirectFileLink(item) {
            if (!item || typeof item !== 'object') return ''
            if (typeof item.directLink === 'string' && isGofileMediaUrl(item.directLink)) return item.directLink
            if (item.directLinks && typeof item.directLinks === 'object') {
                for (const entry of Object.values(item.directLinks)) {
                    const candidate = typeof entry === 'string' ? entry : (entry && entry.link)
                    if (typeof candidate === 'string' && isGofileMediaUrl(candidate)) return candidate
                }
            }
            if (typeof item.link === 'string' && isGofileMediaUrl(item.link)) return item.link
            if (item.serverSelected && item.id && item.name) {
                const srv = String(item.serverSelected).replace(/[^a-zA-Z0-9.-]/g, '')
                if (srv) {
                    const built = `https://${srv}.gofile.io/download/web/${encodeURIComponent(String(item.id))}/${encodeURIComponent(String(item.name))}`
                    if (isGofileMediaUrl(built)) return built
                }
            }
            return ''
        }

        function recordLedger(url, meta = {}) {
            if (!url || typeof url !== 'string' || !isGofileMediaUrl(url)) return false
            const kind = meta.kind || (isMediaPlaylist(url) ? 'm3u8' : 'file')
            urlLedger.set(url, {
                id: meta.id || '',
                name: meta.name || '',
                sizeBytes: Number.isFinite(meta.sizeBytes) ? meta.sizeBytes : 0,
                kind,
                source: meta.source || 'gofile',
                ts: Date.now(),
            })
            _lastStreamUrl = url
            return true
        }

        function getCurrentFolderCode() {
            const mainData = pageApp()?.fileManager?.mainContent?.data
            if (mainData && (mainData.code || mainData.id)) return String(mainData.code || mainData.id)
            const m = (window.location?.pathname || '').match(/^\/d\/([^/?#]+)/)
            return m ? m[1] : ''
        }

        function ingestContentsPayload(payload, folderHint = '') {
            if (!payload || typeof payload !== 'object') return 0
            const data = (payload.data && typeof payload.data === 'object') ? payload.data : payload
            if (!data.children || typeof data.children !== 'object') return 0
            const keys = new Set()
            if (data.id) keys.add(String(data.id))
            if (data.code) keys.add(String(data.code))
            if (folderHint) keys.add(String(folderHint))
            const curCode = getCurrentFolderCode()
            if (curCode) keys.add(curCode)
            if (keys.size === 0) return 0

            let primaryRec = null
            for (const k of keys) {
                if (_sniffedFolders.has(k)) { primaryRec = _sniffedFolders.get(k); break }
            }
            if (!primaryRec) {
                primaryRec = {
                    id: String(data.id || folderHint || curCode || ''),
                    code: String(data.code || folderHint || curCode || ''),
                    children: {},
                    totalPages: Number(data.totalPages) || 1,
                    hasNextPage: data.hasNextPage === true,
                }
            }
            if (Number(data.totalPages) > primaryRec.totalPages) primaryRec.totalPages = Number(data.totalPages)
            if (typeof data.hasNextPage === 'boolean') primaryRec.hasNextPage = data.hasNextPage

            let added = 0
            for (const [ck, child] of Object.entries(data.children)) {
                if (!child || typeof child !== 'object') continue
                const cid = String(child.id || ck)
                if (!Object.prototype.hasOwnProperty.call(primaryRec.children, cid)) added++
                primaryRec.children[cid] = child
                if (child.type === 'file') {
                    const direct = extractDirectFileLink(child)
                    if (direct) {
                        recordLedger(direct, {
                            id: cid,
                            name: String(child.name || cid),
                            sizeBytes: parseSizeToBytes(child.size),
                            kind: isMediaPlaylist(direct) ? 'm3u8' : 'file',
                            source: 'contents-api',
                        })
                    }
                }
            }
            for (const k of keys) _sniffedFolders.set(k, primaryRec)
            return added
        }

        function sniffResponseBodyText(text, urlHint = '') {
            if (!text || typeof text !== 'string') return 0
            const seen = new Set()
            const trimmed = text.trim()
            if (trimmed.startsWith('{') && trimmed.endsWith('}') && trimmed.includes('"children"')) {
                try {
                    const parsed = JSON.parse(trimmed)
                    const folderMatch = String(urlHint || '').match(/\/contents\/([^/?#]+)/)
                    const ingested = ingestContentsPayload(parsed, folderMatch ? folderMatch[1] : '')
                    if (ingested > 0 && _booted) {
                        setTimeout(() => { try { syncFolderView() } catch (_) {} }, 50)
                    }
                } catch (_) { /* non-JSON or unrelated JSON */ }
            }
            // Unescape JSON slashes BEFORE matching so https:\/\/store-*.gofile.io\/... is captured
            const normalized = text.replace(/\\u002F/gi, '/').replace(/\\\//g, '/')
            _MEDIA_URL_RE.lastIndex = 0
            let m
            while ((m = _MEDIA_URL_RE.exec(normalized)) !== null) {
                const u = m[0]
                if (isGofileMediaUrl(u) && !seen.has(u)) {
                    if (recordLedger(u, { kind: isMediaPlaylist(u) ? 'm3u8' : 'file', source: 'net-sniff' })) seen.add(u)
                }
            }
            return seen.size
        }

        function latestPlaylistFromLedger(sinceTs = 0) {
            let bestUrl = ''
            let bestTs = sinceTs
            for (const [url, rec] of urlLedger.entries()) {
                if (rec.kind === 'm3u8' && rec.ts >= bestTs) { bestTs = rec.ts; bestUrl = url }
            }
            return bestUrl
        }

        function armNetSniffer() {
            if (typeof __4NDR0_NET_API__ === 'undefined' || typeof __4NDR0_NET_API__.onTraffic !== 'function') return
            __4NDR0_NET_API__.onTraffic((ev) => {
                if (!ev) return
                if (ev.phase === 'request') {
                    if (ev.headers && typeof ev.headers === 'object') {
                        const wtHdr = ev.headers['x-website-token'] || ev.headers['X-Website-Token']
                        if (wtHdr) _capturedWebsiteToken = String(wtHdr)
                    }
                    if (ev.url) {
                        const wtMatch = String(ev.url).match(/[?&]wt=([^&]+)/)
                        if (wtMatch) _capturedWebsiteToken = decodeURIComponent(wtMatch[1])
                        if (isGofileMediaUrl(ev.url)) {
                            recordLedger(ev.url, { kind: isMediaPlaylist(ev.url) ? 'm3u8' : 'file', source: 'net-req' })
                        }
                    }
                } else if (ev.phase === 'response') {
                    if (ev.responseURL && isGofileMediaUrl(ev.responseURL)) {
                        recordLedger(ev.responseURL, { kind: isMediaPlaylist(ev.responseURL) ? 'm3u8' : 'file', source: 'net-res' })
                    }
                    if (typeof ev.body === 'string' && ev.body) {
                        sniffResponseBodyText(ev.body, ev.url || ev.responseURL || '')
                    }
                }
            })
        }

        async function copyUrlLedger() {
            const items = collectFolderItems()
            for (const it of items) {
                if (it.link) recordLedger(it.link, { id: it.id, name: it.name, sizeBytes: it.sizeBytes, kind: isMediaPlaylist(it.link) ? 'm3u8' : 'file' })
            }
            if (urlLedger.size === 0) {
                createNotification('Gofile++', 'URL ledger is empty — open a folder or play a video first.', 'warning')
                return false
            }
            const playlists = []
            const files = []
            for (const [u, rec] of urlLedger.entries()) {
                if (rec.kind === 'm3u8') playlists.push(u); else files.push(u)
            }
            const ordered = [...playlists, ...files]
            const ok = await copyText(ordered.join('\n'))
            createNotification('Gofile++', ok ? `Ledger copied: ${playlists.length} m3u8 / ${files.length} CDN URLs.` : 'Clipboard write failed.', ok ? 'success' : 'error')
            return ok
        }

        async function copyM3u8Urls() {
            // Also sweep any active <video>/<source> elements in DOM (skip blob: & API URLs)
            for (const el of document.querySelectorAll('video, source')) {
                const src = el.currentSrc || el.getAttribute?.('src') || el.src || ''
                if (isGofileMediaUrl(src) && isMediaPlaylist(src)) recordLedger(src, { kind: 'm3u8', source: 'dom' })
            }
            const playlists = []
            for (const [u, rec] of urlLedger.entries()) {
                if (rec.kind === 'm3u8' && isGofileMediaUrl(u)) playlists.push(u)
            }
            if (playlists.length === 0) {
                createNotification('Gofile++', 'No m3u8 playlists captured yet — play a video or run Aggregate Streams.', 'warning')
                return false
            }
            const ok = await copyText(playlists.join('\n'))
            createNotification('Gofile++', ok ? `Copied ${playlists.length} m3u8 URL(s).` : 'Clipboard write failed.', ok ? 'success' : 'error')
            return ok
        }

        async function resolveStreamUrlForItem(item) {
            if (!item) return ''
            // 1. Check live ledger for an m3u8 first, then a captured CDN file URL matching this item id
            let ledgerFileHit = ''
            for (const [u, rec] of urlLedger.entries()) {
                if (!isGofileMediaUrl(u)) continue
                if (rec.id === item.id || (item.id && u.includes(item.id))) {
                    if (rec.kind === 'm3u8') return u
                    if (!ledgerFileHit) ledgerFileHit = u
                }
            }
            // 2. Check DOM <video>/<source> for active m3u8/media (check currentSrc, reject blob: & API URLs)
            for (const el of document.querySelectorAll('video, source')) {
                const src = el.currentSrc || el.getAttribute?.('src') || el.src || ''
                if (src && isGofileMediaUrl(src) && (isMediaPlaylist(src) || (item.id && src.includes(item.id)))) {
                    recordLedger(src, { id: item.id, name: item.name, kind: isMediaPlaylist(src) ? 'm3u8' : 'file', source: 'dom' })
                    return src
                }
            }
            if (ledgerFileHit) return ledgerFileHit
            // 3. Direct CDN link from appdata (directLink / directLinks / link / serverSelected)
            const direct = extractDirectFileLink(item)
            if (direct) {
                recordLedger(direct, { id: item.id, name: item.name, sizeBytes: item.sizeBytes, kind: isMediaPlaylist(direct) ? 'm3u8' : 'file' })
                return direct
            }
            // 4. Hydrate from Gofile /contents/{folderId} API if DOM-only row lacked link
            const mainData = pageApp()?.fileManager?.mainContent?.data
            const folderId = (mainData && mainData.id) || (window.location?.pathname || '').match(/^\/d\/([^/?#]+)/)?.[1] || ''
            if (folderId && item.id) {
                try {
                    const res = await getContent(folderId, 1, PAGE_SIZE)
                    const child = res && res.status === 'ok' && res.data && res.data.children && res.data.children[item.id]
                    const hydrated = extractDirectFileLink(child)
                    if (hydrated) {
                        recordLedger(hydrated, { id: item.id, name: item.name, sizeBytes: item.sizeBytes, kind: isMediaPlaylist(hydrated) ? 'm3u8' : 'file', source: 'api-hydrate' })
                        return hydrated
                    }
                } catch (e) { console.debug('[Ψ-Gofile] /contents hydration failed:', e && e.message) }
            }
            return ''
        }

        /* ── Authenticated Direct Download (Cookie Sync + GM_download + Blob + Browser-Native Anchor Fallback) ── */
        function syncAccountCookie(token) {
            if (!token) return false
            try {
                document.cookie = `accountToken=${encodeURIComponent(token)}; domain=.gofile.io; path=/; SameSite=None; Secure`
                return true
            } catch (_) { return false }
        }

        function triggerBrowserAnchorDownload(url, safeName) {
            try {
                const a = $el('a', { href: url, download: safeName, rel: 'noopener', style: { display: 'none' } })
                ;(document.body || document.documentElement).appendChild(a)
                a.click()
                a.remove()
                return true
            } catch (_) { return false }
        }

        function tryGmDownload(url, safeName, headers) {
            if (typeof GM_download !== 'function') return Promise.resolve(false)
            return new Promise((resolve) => {
                let settled = false
                const done = (v) => { if (!settled) { settled = true; resolve(v) } }
                try {
                    GM_download({
                        url,
                        name: safeName,
                        headers,
                        saveAs: false,
                        onload: () => done(true),
                        onerror: () => done(false),
                        ontimeout: () => done(false),
                    })
                } catch (_) { done(false) }
            })
        }

        async function nativeDownload(url, filename) {
            if (!url) return false
            const safeName = String(filename || url.split('/').pop()?.split('?')[0] || 'gofile-download').replace(/[<>:"/\\|?*]+/g, '_')
            const token = await getGuestToken()
            if (token) syncAccountCookie(token)
            const headersWithCookie = token
                ? { Cookie: `accountToken=${token}`, Referer: 'https://gofile.io/' }
                : { Referer: 'https://gofile.io/' }

            // Tier 1a: GM_download with Cookie + Referer
            if (await tryGmDownload(url, safeName, headersWithCookie)) return true
            // Tier 1b: Retry GM_download without custom Cookie header (Violentmonkey relies on synced .gofile.io browser cookie)
            if (token && await tryGmDownload(url, safeName, { Referer: 'https://gofile.io/' })) return true

            // Tier 2: Authenticated gmFetch blob download
            try {
                const res = await utils.gmFetch(url, { headers: headersWithCookie, responseType: 'blob', timeout: 60000 })
                if (res && res.ok) {
                    const blob = res.raw && res.raw.response instanceof Blob
                        ? res.raw.response
                        : new Blob([await res.text()], { type: 'application/octet-stream' })
                    const objUrl = URL.createObjectURL(blob)
                    const a = $el('a', { href: objUrl, download: safeName, style: { display: 'none' } })
                    ;(document.body || document.documentElement).appendChild(a)
                    a.click()
                    a.remove()
                    setTimeout(() => URL.revokeObjectURL(objUrl), 5000)
                    return true
                }
            } catch (err) {
                console.debug('[Ψ-Gofile] gmFetch blob fallback failed (handing off to browser-native download):', err && err.message)
            }

            // Tier 3: Browser-native <a download> handoff (streams directly with synced .gofile.io cookie; immune to XHR NetError & large-file RAM limits)
            if (triggerBrowserAnchorDownload(url, safeName)) {
                createNotification('Gofile++', `Browser-native download dispatched: ${safeName}`, 'info')
                return true
            }

            console.warn('[Ψ-Gofile] nativeDownload exhausted all tiers for:', safeName)
            createNotification('Gofile++', `Direct download failed for ${safeName}.`, 'error')
            return false
        }

        function launchMpvProtocol(url) {
            if (!url) return false
            try {
                const a = $el('a', { href: 'mpv://' + encodeURIComponent(url), style: { display: 'none' } })
                ;(document.body || document.documentElement).appendChild(a)
                a.click()
                a.remove()
                return true
            } catch (_) { return false }
        }

        async function streamToLocalMpv(url) {
            if (!url) return false
            try {
                const res = await utils.gmFetch('http://127.0.0.1:19999', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: `url=${encodeURIComponent(url)}`,
                    timeout: 5000,
                })
                if (res.ok) {
                    createNotification('Gofile++', 'Stream dispatched to local MPV bridge (127.0.0.1:19999).', 'success')
                    return true
                }
            } catch (_) { /* bridge not running — fall back to mpv:// */ }
            const ok = launchMpvProtocol(url)
            createNotification('Gofile++', ok ? 'MPV bridge offline — dispatched via mpv:// protocol.' : 'MPV dispatch failed.', ok ? 'info' : 'error')
            return ok
        }

        /* ── Visited Registry ────────────────────────────────────────────── */
        function getVisitedCache() {
            if (_visitedCache !== null) return _visitedCache
            const raw = sRead(KEYS.visited, '{}')
            try {
                const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
                _visitedCache = (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? { ...parsed } : {}
            } catch (_) { _visitedCache = {} }
            return _visitedCache
        }
        function persistVisited() { sWrite(KEYS.visited, JSON.stringify(getVisitedCache())) }
        function isVisited(id) { return Boolean(id && Object.prototype.hasOwnProperty.call(getVisitedCache(), String(id))) }
        function addVisited(id, refresh = true) {
            if (!id) return false
            getVisitedCache()[String(id)] = Date.now()
            persistVisited()
            if (refresh) { applyVisitedVisuals(); updateHudCounters() }
            return true
        }
        function unmarkVisited(id) {
            if (!id) return false
            const c = getVisitedCache()
            if (!Object.prototype.hasOwnProperty.call(c, String(id))) return false
            delete c[String(id)]
            persistVisited()
            applyVisitedVisuals()
            updateHudCounters()
            return true
        }
        function setVisitedMode(mode, notify = true) {
            const next = VISITED_MODES.includes(mode) ? mode : 'dim'
            currentVisitedMode = next
            sWrite(KEYS.visitedMode, next)
            applyVisitedVisuals()
            updateHudCounters()
            if (notify) createNotification('Gofile++', `Visited mode: ${next.toUpperCase()}`, 'info')
            return next
        }
        function cycleVisitedMode() {
            return setVisitedMode(VISITED_MODES[(VISITED_MODES.indexOf(currentVisitedMode) + 1) % VISITED_MODES.length], true)
        }
        function restoreCurrentFolderVisited() {
            const items = collectFolderItems()
            const c = getVisitedCache()
            let restored = 0
            for (const it of items) {
                if (it.id && Object.prototype.hasOwnProperty.call(c, it.id)) { delete c[it.id]; restored++ }
            }
            if (restored > 0) persistVisited()
            setVisitedMode('dim', false)
            applyVisitedVisuals()
            updateHudCounters()
            createNotification('Gofile++', restored > 0 ? `Restored ${restored} visited item(s) in this folder.` : 'No visited items in this folder to restore.', 'success')
            return restored
        }
        function exportVisitedRegistry() {
            return JSON.stringify({ version: 1, domain: 'gofile.io', visited: getVisitedCache() }, null, 2)
        }
        function importVisitedRegistry(raw) {
            let parsed
            try { parsed = typeof raw === 'string' ? JSON.parse(raw) : raw }
            catch (_) { throw new Error('Gofile visited import: invalid JSON') }
            const src = (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.visited && typeof parsed.visited === 'object' && !Array.isArray(parsed.visited))
                ? parsed.visited : parsed
            if (!src || typeof src !== 'object' || Array.isArray(src)) {
                throw new Error('Gofile visited import: expected JSON object')
            }
            const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype'])
            const c = getVisitedCache()
            let added = 0
            const skipped = []
            for (const [k, v] of Object.entries(src)) {
                if (!k || FORBIDDEN.has(k) || !/^[A-Za-z0-9._-]+$/.test(k)) { skipped.push(k); continue }
                c[k] = (typeof v === 'number' && Number.isFinite(v)) ? v : Date.now()
                added++
            }
            if (skipped.length) console.warn('[Ψ-Gofile] importVisitedRegistry skipped invalid key(s):', skipped.join(', '))
            if (Object.keys(src).length > 0 && added === 0) {
                throw new Error('Gofile visited import: no valid item IDs found in payload')
            }
            persistVisited()
            applyVisitedVisuals()
            updateHudCounters()
            return { added, skipped: skipped.length }
        }

        /* ── Folder Items & DOM Row Resolution (Gofile SPA native) ───────── */
        function getMainChildrenMap() {
            const data = pageApp()?.fileManager?.mainContent?.data
            if (data && data.children && typeof data.children === 'object' && Object.keys(data.children).length > 0) {
                return data.children
            }
            const folderKey = getCurrentFolderCode()
            if (folderKey && _sniffedFolders.has(folderKey)) {
                return _sniffedFolders.get(folderKey).children || {}
            }
            return (data && data.children && typeof data.children === 'object') ? data.children : {}
        }

        async function hydrateCurrentFolder(force = false) {
            const folderCode = getCurrentFolderCode()
            if (!folderCode) return 0
            if (!force && Object.keys(getMainChildrenMap()).length > 0) return Object.keys(getMainChildrenMap()).length
            if (_hydratingFolders.has(folderCode)) return 0
            _hydratingFolders.add(folderCode)
            try {
                const res = await getContent(folderCode, 1, PAGE_SIZE)
                if (res && res.status === 'ok' && res.data && res.data.children) {
                    const added = ingestContentsPayload(res, folderCode)
                    if (added > 0) {
                        sortDirectoryItems(currentSortMode)
                        applyVisitedVisuals()
                        updateHudCounters()
                        refreshBulkListIfOpen()
                    }
                    return added
                }
            } catch (e) {
                console.debug('[Ψ-Gofile] Page-1 folder hydration skipped:', e && e.message)
            } finally {
                _hydratingFolders.delete(folderCode)
            }
            return 0
        }

        function findDomRowForId(id) {
            const list = document.getElementById('filemanager_itemslist') || document
            const direct = list.querySelector(`[data-item-id="${id}"]`) ||
                list.querySelector(`[data-id="${id}"]`) ||
                list.querySelector(`#item_${id}`)
            if (direct) return direct
            const mediaHint = list.querySelector(`img[src*="/${id}/"], a[href*="/${id}/"]`)
            if (mediaHint && typeof mediaHint.closest === 'function') {
                return mediaHint.closest('[data-item-id], [data-id], .item, [class*="item"], [class*="content"], li, tr, article, div') || mediaHint.parentElement
            }
            return null
        }

        function collectFolderItems() {
            const children = getMainChildrenMap()
            const out = []
            const seen = new Set()
            for (const [key, item] of Object.entries(children)) {
                if (!item || item.type !== 'file') continue
                const id = String(item.id || key)
                if (seen.has(id)) continue
                seen.add(id)
                const el = findDomRowForId(id)
                if (el && !el.dataset.gfOrigIdx) el.dataset.gfOrigIdx = String(_origIdx++)
                out.push({
                    id,
                    name: String(item.name || id),
                    sizeBytes: parseSizeToBytes(item.size),
                    link: extractDirectFileLink(item),
                    el,
                    origIdx: el ? (parseInt(el.dataset.gfOrigIdx, 10) || 0) : out.length,
                })
            }
            // Fallback: DOM-only rows if appdata isn't hydrated yet
            if (out.length === 0) {
                const list = document.getElementById('filemanager_itemslist')
                if (list) {
                    for (const row of list.querySelectorAll('[data-item-id], [data-id]')) {
                        const id = row.getAttribute('data-item-id') || row.getAttribute('data-id')
                        if (!id || seen.has(id)) continue
                        seen.add(id)
                        if (!row.dataset.gfOrigIdx) row.dataset.gfOrigIdx = String(_origIdx++)
                        const name = row.getAttribute('data-name') || row.querySelector('.item_open, .item_name, a')?.textContent?.trim() || id
                        const sizeBytes = parseSizeToBytes(row.getAttribute('data-size') || row.querySelector('.item_size, [class*="size"]')?.textContent || row.textContent)
                        out.push({ id, name, sizeBytes, link: '', el: row, origIdx: parseInt(row.dataset.gfOrigIdx, 10) || 0 })
                    }
                }
            }
            return out
        }

        /* ── Auto-Sort Largest First by Default ──────────────────────────── */
        function orderFolderItems(items, mode = currentSortMode) {
            const validMode = SORT_MODES.includes(mode) ? mode : 'size-desc'
            return [...items].sort((a, b) => {
                if (validMode === 'size-desc') return (b.sizeBytes - a.sizeBytes) || a.name.localeCompare(b.name)
                if (validMode === 'size-asc') return (a.sizeBytes - b.sizeBytes) || a.name.localeCompare(b.name)
                if (validMode === 'name-asc') return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
                if (validMode === 'name-desc') return b.name.localeCompare(a.name, undefined, { numeric: true, sensitivity: 'base' })
                return a.origIdx - b.origIdx
            })
        }

        function sortDirectoryItems(mode = currentSortMode, opts = {}) {
            const validMode = SORT_MODES.includes(mode) ? mode : 'size-desc'
            currentSortMode = validMode
            sWrite(KEYS.sortMode, validMode)

            const items = orderFolderItems(collectFolderItems(), validMode)
            const list = document.getElementById('filemanager_itemslist')
            if (list) {
                const domItems = items.filter((it) => it.el && it.el.parentElement === list)
                if (domItems.length >= 2) {
                    const frag = document.createDocumentFragment()
                    for (const it of domItems) frag.appendChild(it.el)
                    list.appendChild(frag)
                }
            }
            if (!opts.skipBulkRefresh) refreshBulkListIfOpen()
            return items
        }

        function cycleSortMode() {
            const next = SORT_MODES[(SORT_MODES.indexOf(currentSortMode) + 1) % SORT_MODES.length]
            sortDirectoryItems(next)
            const sel = document.getElementById('psi-gf-sort-select')
            if (sel) sel.value = next
            createNotification('Gofile++', `Sorted: ${SORT_LABELS[next]}`, 'info')
            return next
        }

        /* ── Visited Visuals (Dim / Hide / Show + per-row badge & unmark) ── */
        function applyVisitedVisuals() {
            const items = collectFolderItems()
            for (const it of items) {
                const row = it.el
                if (!row) continue
                const vis = isVisited(it.id)
                row.classList.toggle('psi-gf-visited', vis)
                row.classList.toggle('psi-gf-mode-dim', vis && currentVisitedMode === 'dim')
                row.classList.toggle('psi-gf-mode-hide', vis && currentVisitedMode === 'hide')

                if (!row.dataset.gfVisitedBound) {
                    row.dataset.gfVisitedBound = '1'
                    row.addEventListener('click', (e) => {
                        if (e.target && e.target.closest('.psi-gf-unmark')) return
                        addVisited(it.id)
                    })
                    row.addEventListener('auxclick', (e) => { if (e.button === 1) addVisited(it.id) })
                }
                if (!row.querySelector('.psi-gf-visited-badge')) {
                    if (getComputedStyle(row).position === 'static') row.style.position = 'relative'
                    row.appendChild($el('span', { class: 'psi-gf-visited-badge' }, '✓ VISITED'))
                }
                if (!row.querySelector('.psi-gf-dl-glyph') && it.link) {
                    row.appendChild($el('button', {
                        type: 'button',
                        class: 'psi-gf-dl-glyph',
                        title: `Direct Download: ${it.name}`,
                        'aria-label': `Direct download ${it.name}`,
                        onclick: async (e) => {
                            e.preventDefault(); e.stopImmediatePropagation()
                            addVisited(it.id)
                            recordLedger(it.link, { id: it.id, name: it.name, sizeBytes: it.sizeBytes })
                            const ok = await nativeDownload(it.link, it.name)
                            if (ok) createNotification('Gofile++', `Direct download started: ${it.name}`, 'success')
                        },
                    }, '⬇'))
                }
                if (!row.querySelector('.psi-gf-stream-glyph')) {
                    row.appendChild($el('button', {
                        type: 'button',
                        class: 'psi-gf-stream-glyph',
                        title: `Copy m3u8 / Direct Stream URL: ${it.name}`,
                        'aria-label': `Copy stream URL ${it.name}`,
                        onclick: async (e) => {
                            e.preventDefault(); e.stopImmediatePropagation()
                            const u = await resolveStreamUrlForItem(it)
                            if (!u) return createNotification('Gofile++', `No stream URL found for ${it.name}.`, 'warning')
                            addVisited(it.id)
                            const ok = await copyText(u)
                            createNotification('Gofile++', ok ? `Copied ${isMediaPlaylist(u) ? 'm3u8' : 'direct'} URL: ${it.name}` : 'Clipboard failed.', ok ? 'success' : 'error')
                        },
                    }, '▶'))
                }
                if (!row.querySelector('.psi-gf-unmark')) {
                    row.appendChild($el('button', {
                        type: 'button',
                        class: 'psi-gf-unmark',
                        title: 'Restore / Unmark visited',
                        'aria-label': 'Unmark visited',
                        onclick: (e) => {
                            e.preventDefault()
                            e.stopImmediatePropagation()
                            unmarkVisited(it.id)
                            createNotification('Gofile++', `Restored: ${it.name}`, 'info')
                        },
                    }, '↺'))
                }
            }
        }

        /* ── Auto-Load All Folder Pages via Gofile /contents API ─────────── */
        async function autoLoadAllPages(manualTrigger = false) {
            if (pageLoadState.running) {
                if (manualTrigger && pageLoadState.abortCtl) {
                    pageLoadState.abortCtl.abort()
                    createNotification('Gofile++', 'Folder page loading stopped by operator.', 'warning')
                }
                return { loaded: pageLoadState.loaded, added: 0, stopped: true }
            }

            const mainData = pageApp()?.fileManager?.mainContent?.data
            const pathMatch = window.location.pathname.match(/^\/d\/([^/?#]+)/)
            const contentId = (mainData && mainData.id) || (pathMatch && pathMatch[1]) || ''
            if (!contentId) {
                if (manualTrigger) createNotification('Gofile++', 'No active Gofile folder detected.', 'warning')
                return { loaded: 1, added: 0, stopped: false }
            }

            const existingChildren = (mainData && mainData.children && typeof mainData.children === 'object') ? mainData.children : {}
            const hasMoreInitial = Boolean(
                (mainData && (mainData.hasNextPage === true || (mainData.totalPages && mainData.totalPages > 1))) ||
                document.querySelector('#filemanager_pagination [data-page], .pagination a[href*="page="]') ||
                manualTrigger
            )
            if (!hasMoreInitial) return { loaded: 1, added: 0, stopped: false }

            const ctl = new AbortController()
            pageLoadState = {
                running: true,
                loaded: 1,
                totalDetected: (mainData && Number(mainData.totalPages)) || 2,
                abortCtl: ctl,
            }
            updateHudCounters()

            let page = 2
            let totalAdded = 0
            try {
                while (page <= MAX_AUTO_PAGES && !ctl.signal.aborted) {
                    let res
                    try {
                        res = await getContent(contentId, page, PAGE_SIZE)
                    } catch (err) {
                        console.warn(`[Ψ-Gofile] Failed to fetch folder page ${page}:`, err)
                        createNotification('Gofile++', `Page ${page} fetch failed (${err.message || err}).`, 'error')
                        break
                    }
                    if (!res || res.status !== 'ok' || !res.data || !res.data.children || typeof res.data.children !== 'object') break
                    const entries = Object.entries(res.data.children)
                    if (entries.length === 0) break

                    let pageAdded = 0
                    for (const [k, item] of entries) {
                        if (!Object.prototype.hasOwnProperty.call(existingChildren, k)) {
                            existingChildren[k] = item
                            pageAdded++
                            totalAdded++
                        }
                    }
                    if (res.data.totalPages && Number(res.data.totalPages) > pageLoadState.totalDetected) {
                        pageLoadState.totalDetected = Number(res.data.totalPages)
                    }
                    pageLoadState.loaded++
                    updateHudCounters()

                    if (pageAdded === 0 || res.data.hasNextPage === false || (res.data.totalPages && page >= Number(res.data.totalPages))) break
                    page++
                }

                if (page > MAX_AUTO_PAGES) {
                    console.warn(`[Ψ-Gofile] Hit MAX_AUTO_PAGES ceiling (${MAX_AUTO_PAGES}); remaining pages not loaded.`)
                    createNotification('Gofile++', `Reached ${MAX_AUTO_PAGES}-page safety cap (+${totalAdded} items).`, 'warning')
                } else if (totalAdded > 0 && !ctl.signal.aborted) {
                    if (mainData) mainData.childrenCount = Object.keys(existingChildren).length
                    sortDirectoryItems(currentSortMode)
                    applyVisitedVisuals()
                    createNotification('Gofile++', `Loaded ${pageLoadState.loaded} page(s) (+${totalAdded} items) · Sorted ${SORT_LABELS[currentSortMode]}`, 'success')
                }
            } finally {
                pageLoadState.running = false
                pageLoadState.abortCtl = null
                updateHudCounters()
                refreshBulkListIfOpen()
            }
            return { loaded: pageLoadState.loaded, added: totalAdded, stopped: ctl.signal.aborted }
        }

        /* ── 3lectric-Glass HUD & Bulk Panel ─────────────────────────────── */
        const GF_SOVEREIGN_CSS = `
            .psi-gf-visited-badge { position: absolute; top: 4px; right: 36px; z-index: 9; background: rgba(10,19,26,0.92); color: #67E8F9; border: 1px solid rgba(103,232,249,0.55); padding: 1px 6px; font: 700 9.5px 'JetBrains Mono', monospace; pointer-events: none; display: none; }
            .psi-gf-unmark { position: absolute; top: 4px; right: 6px; z-index: 10; width: 22px; height: 22px; background: rgba(10,19,26,0.94); border: 1px solid #67E8F9; color: #67E8F9; font: 700 11px 'JetBrains Mono', monospace; cursor: pointer; display: none; align-items: center; justify-content: center; }
            .psi-gf-unmark:hover { background: #67E8F9; color: #000; }
            .psi-gf-dl-glyph, .psi-gf-stream-glyph { position: absolute; bottom: 4px; z-index: 10; width: 24px; height: 24px; background: rgba(10,19,26,0.95); border: 1px solid #00E5FF; color: #00E5FF; font: 700 12px 'JetBrains Mono', monospace; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 150ms ease-in-out; }
            .psi-gf-dl-glyph { right: 6px; }
            .psi-gf-stream-glyph { right: 34px; border-color: #67E8F9; color: #67E8F9; }
            .psi-gf-dl-glyph:hover { background: #00E5FF; color: #000; }
            .psi-gf-stream-glyph:hover { background: #67E8F9; color: #000; }
            .psi-gf-visited .psi-gf-visited-badge { display: inline-block; }
            .psi-gf-visited .psi-gf-unmark { display: flex; }
            .psi-gf-visited.psi-gf-mode-dim { opacity: 0.42 !important; filter: saturate(0.45); transition: opacity 150ms ease-in-out; }
            .psi-gf-visited.psi-gf-mode-dim:hover { opacity: 0.92 !important; filter: none; }
            .psi-gf-visited.psi-gf-mode-hide { display: none !important; }
            #psi-gf-hud { position: fixed; bottom: 14px; left: 14px; z-index: 2147482900; background: rgba(10,19,26,0.96); border: 1px solid rgba(0,229,255,0.55); box-shadow: 0 0 28px rgba(0,229,255,0.22); color: #00E5FF; font: 11px 'JetBrains Mono', monospace; padding: 8px 10px; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; max-width: calc(100vw - 28px); }
            #psi-gf-hud .psi-gf-brand { font-family: 'Orbitron', 'JetBrains Mono', monospace; font-weight: 700; color: #67E8F9; letter-spacing: 0.8px; }
            #psi-gf-hud .psi-gf-stat { color: #94E2F5; font-size: 10.5px; padding: 2px 6px; border: 1px solid rgba(0,229,255,0.22); background: rgba(5,12,18,0.75); }
            .psi-gf-btn, .psi-gf-select, .psi-gf-input { background: rgba(10,19,26,0.92); border: 1px solid rgba(0,229,255,0.5); color: #00E5FF; font: 700 10.5px 'JetBrains Mono', monospace; padding: 4px 8px; cursor: pointer; transition: all 150ms ease-in-out; border-radius: 0; outline: none; }
            .psi-gf-btn:hover, .psi-gf-select:hover { background: rgba(0,229,255,0.18); border-color: #00E5FF; color: #fff; }
            .psi-gf-btn--danger { border-color: #ff0055; color: #ff0055; }
            .psi-gf-input { cursor: text; font-weight: 400; min-width: 140px; }
            #psi-gf-bulk-panel { position: fixed; bottom: 64px; left: 14px; z-index: 2147482901; width: min(580px, calc(100vw - 28px)); max-height: 62vh; background: rgba(10,19,26,0.97); border: 1px solid #00E5FF; box-shadow: 0 0 36px rgba(0,229,255,0.32); color: #00E5FF; font: 11px 'JetBrains Mono', monospace; display: none; flex-direction: column; overflow: hidden; }
            #psi-gf-bulk-panel.psi-open { display: flex; }
            .psi-gf-panel-hdr, .psi-gf-panel-bar, .psi-gf-panel-ftr { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 10px; align-items: center; }
            .psi-gf-panel-hdr { justify-content: space-between; border-bottom: 1px solid rgba(0,229,255,0.4); background: rgba(5,12,18,0.95); }
            .psi-gf-panel-bar { border-bottom: 1px solid rgba(0,229,255,0.2); }
            .psi-gf-panel-ftr { border-top: 1px solid rgba(0,229,255,0.3); justify-content: space-between; }
            .psi-gf-panel-list { overflow: auto; flex: 1; padding: 6px 10px; display: flex; flex-direction: column; gap: 4px; max-height: 36vh; }
            .psi-gf-row { display: flex; align-items: center; gap: 8px; padding: 4px 6px; border: 1px solid rgba(0,229,255,0.18); background: rgba(6,14,20,0.8); }
            .psi-gf-row-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #e2f7ff; }
            .psi-gf-row-size { color: #67E8F9; font-weight: 700; white-space: nowrap; }
        `

        function injectSovereignStyles() {
            if (document.getElementById('GofileEnhanced_SovereignCSS')) return
            const st = document.createElement('style')
            st.id = 'GofileEnhanced_SovereignCSS'
            st.textContent = GF_SOVEREIGN_CSS
            ;(document.head || document.documentElement).appendChild(st)
        }

        function updateHudCounters() {
            const statEl = document.getElementById('psi-gf-stats')
            const visBtn = document.getElementById('psi-gf-visited-btn')
            const loadBtn = document.getElementById('psi-gf-load-btn')
            const items = collectFolderItems()
            let visitedCount = 0, totalBytes = 0
            for (const it of items) {
                if (isVisited(it.id)) visitedCount++
                totalBytes += it.sizeBytes
            }
            const hiddenCount = currentVisitedMode === 'hide' ? visitedCount : 0
            if (statEl) {
                const pgStr = pageLoadState.totalDetected > 1 ? ` · Pgs ${pageLoadState.loaded}/${pageLoadState.totalDetected}` : ''
                statEl.textContent = `Files: ${items.length} (${formatBytes(totalBytes)}) · Visited: ${visitedCount}${hiddenCount ? ` (${hiddenCount} hidden)` : ''}${pgStr}`
            }
            if (visBtn) visBtn.textContent = `Visited: ${currentVisitedMode.toUpperCase()}`
            if (loadBtn) loadBtn.textContent = pageLoadState.running ? `⏹ Loading (${pageLoadState.loaded}/${pageLoadState.totalDetected})` : '⬇ Load All Pages'
        }

        let _renderingBulkList = false
        function refreshBulkListIfOpen() {
            if (_renderingBulkList) return
            const panel = document.getElementById('psi-gf-bulk-panel')
            if (panel && panel.classList.contains('psi-open')) renderBulkList()
        }

        function renderBulkList() {
            if (_renderingBulkList) return
            const listEl = document.getElementById('psi-gf-bulk-list')
            const countEl = document.getElementById('psi-gf-bulk-count')
            if (!listEl) return
            _renderingBulkList = true
            try {
                listEl.replaceChildren()
                const q = _bulkFilter.trim().toLowerCase()
                const items = orderFolderItems(collectFolderItems(), currentSortMode).filter((it) => !q || it.name.toLowerCase().includes(q) || it.id.toLowerCase().includes(q))
                for (const it of items) {
                    const cb = $el('input', {
                        type: 'checkbox',
                        checked: _bulkSelected.has(it.id),
                        onchange: () => {
                            if (cb.checked) _bulkSelected.add(it.id); else _bulkSelected.delete(it.id)
                            if (countEl) countEl.textContent = `${_bulkSelected.size} selected / ${items.length} shown`
                        },
                    })
                    listEl.appendChild($el('div', { class: 'psi-gf-row' },
                        cb,
                        $el('span', { class: 'psi-gf-row-name', title: it.name }, (isVisited(it.id) ? '✓ ' : '') + it.name),
                        $el('span', { class: 'psi-gf-row-size' }, formatBytes(it.sizeBytes)),
                    ))
                }
                if (countEl) countEl.textContent = `${_bulkSelected.size} selected / ${items.length} shown`
            } finally {
                _renderingBulkList = false
            }
        }

        function getBulkTargets() {
            const items = orderFolderItems(collectFolderItems(), currentSortMode)
            return _bulkSelected.size > 0 ? items.filter((i) => _bulkSelected.has(i.id)) : items.filter((i) => !isVisited(i.id))
        }

        let bulkQueueState = { running: false, paused: false, stopped: false }
        const getBulkConcurrency = () => Math.max(1, Math.min(6, parseInt(sRead(KEYS.bulkConcurrency, '2'), 10) || 2))
        const getBulkDelayMs = () => Math.max(0, Math.min(10000, parseInt(sRead(KEYS.bulkDelayMs, '350'), 10) || 350))

        async function waitWhilePaused() {
            while (bulkQueueState.paused && !bulkQueueState.stopped) {
                await new Promise((r) => setTimeout(r, 150))
            }
        }

        async function processBulkQueue() {
            if (bulkQueueState.running) {
                bulkQueueState.stopped = true
                bulkQueueState.paused = false
                createNotification('Gofile++', 'Bulk direct download stopped.', 'warning')
                return { completed: 0, stopped: true }
            }
            const targets = getBulkTargets().filter((i) => i.link)
            if (!targets.length) {
                createNotification('Gofile++', 'No downloadable items selected or unvisited.', 'warning')
                return { completed: 0, stopped: false }
            }
            bulkQueueState = { running: true, paused: false, stopped: false }
            const statusEl = document.getElementById('psi-gf-bulk-status')
            const conc = getBulkConcurrency()
            const delayMs = getBulkDelayMs()
            let cursor = 0, completed = 0
            try {
                const worker = async () => {
                    while (cursor < targets.length && !bulkQueueState.stopped) {
                        await waitWhilePaused()
                        if (bulkQueueState.stopped) break
                        const it = targets[cursor++]
                        const ok = await nativeDownload(it.link, it.name)
                        if (ok) { addVisited(it.id, false); recordLedger(it.link, { id: it.id, name: it.name, sizeBytes: it.sizeBytes }); completed++ }
                        if (statusEl) statusEl.textContent = `Downloaded ${completed}/${targets.length}${bulkQueueState.paused ? ' (PAUSED)' : ''}`
                        if (delayMs > 0 && cursor < targets.length && !bulkQueueState.stopped) await new Promise((r) => setTimeout(r, delayMs))
                    }
                }
                await Promise.all(Array.from({ length: Math.min(conc, targets.length) }, worker))
                applyVisitedVisuals(); updateHudCounters()
                createNotification('Gofile++', `Direct download queue complete: ${completed}/${targets.length} file(s).`, 'success')
            } finally {
                bulkQueueState = { running: false, paused: false, stopped: false }
                if (statusEl) statusEl.textContent = 'Ready'
                refreshBulkListIfOpen()
            }
            return { completed, stopped: false }
        }

        async function processStreamQueue() {
            const targets = getBulkTargets()
            if (!targets.length) {
                createNotification('Gofile++', 'No items selected or unvisited for stream aggregation.', 'warning')
                return { count: 0, playlists: 0 }
            }
            const playlists = []
            const files = []
            for (const it of targets) {
                const u = await resolveStreamUrlForItem(it)
                if (!u) continue
                addVisited(it.id, false)
                if (isMediaPlaylist(u)) playlists.push(u); else files.push(u)
            }
            applyVisitedVisuals(); updateHudCounters()
            const all = [...new Set([...playlists, ...files])]
            if (all.length === 0) {
                createNotification('Gofile++', 'No direct m3u8 or CDN URLs could be resolved for selected items.', 'warning')
                return { count: 0, playlists: 0 }
            }
            const ok = await copyText(all.join('\n'))
            createNotification('Gofile++', ok ? `Aggregated ${playlists.length} m3u8 / ${files.length} CDN URL(s) and copied to clipboard.` : 'Clipboard write failed.', ok ? 'success' : 'error')
            return { count: all.length, playlists: playlists.length }
        }

        function executeDiagnosticProbe() {
            let m3u8Count = 0, fileCount = 0
            for (const rec of urlLedger.values()) { if (rec.kind === 'm3u8') m3u8Count++; else fileCount++ }
            const items = collectFolderItems()
            const report = {
                version: SCRIPT_VERSION,
                folderId: _lastFolderId || window.location.pathname,
                items: items.length,
                visited: Object.keys(getVisitedCache()).length,
                visitedMode: currentVisitedMode,
                sortMode: currentSortMode,
                ledgerM3u8: m3u8Count,
                ledgerFiles: fileCount,
                lastStreamUrl: _lastStreamUrl || null,
            }
            console.log('[Ψ-Gofile] Diagnostic Probe:', report)
            createNotification('Gofile++ Probe', `Files: ${report.items} · Visited: ${report.visited} (${report.visitedMode}) · Ledger: ${m3u8Count} m3u8 / ${fileCount} CDN`, 'info')
            return report
        }

        function toggleBulkPanel(force) {
            const panel = document.getElementById('psi-gf-bulk-panel')
            if (!panel) return
            const open = typeof force === 'boolean' ? force : !panel.classList.contains('psi-open')
            panel.classList.toggle('psi-open', open)
            if (open) renderBulkList()
        }

        function initHud() {
            if (document.getElementById('psi-gf-hud')) return
            const host = document.body || document.documentElement
            if (!host) return
            injectSovereignStyles()

            const sortSel = $el('select', {
                id: 'psi-gf-sort-select', class: 'psi-gf-select', title: 'Sort directory files (S)',
                onchange: (e) => { sortDirectoryItems(e.target.value); createNotification('Gofile++', `Sorted: ${SORT_LABELS[e.target.value]}`, 'info') },
            }, ...SORT_MODES.map((m) => $el('option', { value: m, selected: m === currentSortMode }, SORT_LABELS[m])))

            const hud = $el('div', { id: 'psi-gf-hud' },
                $el('span', { class: 'psi-gf-brand' }, `Ψ GOFILE++ v${SCRIPT_VERSION}`),
                $el('span', { id: 'psi-gf-stats', class: 'psi-gf-stat' }, 'Scanning…'),
                sortSel,
                $el('button', { id: 'psi-gf-visited-btn', type: 'button', class: 'psi-gf-btn', title: 'Cycle visited: DIM → HIDE → SHOW (V)', onclick: () => cycleVisitedMode() }, `Visited: ${currentVisitedMode.toUpperCase()}`),
                $el('button', { id: 'psi-gf-restore-btn', type: 'button', class: 'psi-gf-btn', title: 'Restore visited in folder (R)', onclick: () => restoreCurrentFolderVisited() }, '↺ Restore'),
                $el('button', { id: 'psi-gf-load-btn', type: 'button', class: 'psi-gf-btn', title: 'Auto-load all folder pages (L)', onclick: () => autoLoadAllPages(true) }, '⬇ Load All Pages'),
                $el('button', { id: 'psi-gf-bulk-btn', type: 'button', class: 'psi-gf-btn', title: 'Toggle Bulk Panel (B)', onclick: () => toggleBulkPanel() }, '☰ Bulk'),
                $el('button', { type: 'button', class: 'psi-gf-btn', title: 'Copy m3u8 URLs only (M)', onclick: () => copyM3u8Urls() }, '🎬 m3u8'),
                $el('button', { type: 'button', class: 'psi-gf-btn', title: 'Copy URL ledger: m3u8 + CDN (U)', onclick: () => copyUrlLedger() }, '📋 Ledger'),
            )

            const panel = $el('div', { id: 'psi-gf-bulk-panel' },
                $el('div', { class: 'psi-gf-panel-hdr' },
                    $el('span', { style: { fontWeight: '700', color: '#67E8F9' } }, 'Ψ GOFILE++ BULK & VISITED CONSOLE'),
                    $el('button', { type: 'button', class: 'psi-gf-btn psi-gf-btn--danger', onclick: () => toggleBulkPanel(false) }, '✕'),
                ),
                $el('div', { class: 'psi-gf-panel-bar' },
                    $el('input', { type: 'text', class: 'psi-gf-input', placeholder: 'Filter files…', oninput: (e) => { _bulkFilter = e.target.value; renderBulkList() } }),
                    $el('button', { type: 'button', class: 'psi-gf-btn', onclick: () => { collectFolderItems().forEach((i) => _bulkSelected.add(i.id)); renderBulkList() } }, 'All'),
                    $el('button', { type: 'button', class: 'psi-gf-btn', onclick: () => { _bulkSelected.clear(); collectFolderItems().filter((i) => !isVisited(i.id)).forEach((i) => _bulkSelected.add(i.id)); renderBulkList() } }, 'Unvisited'),
                    $el('button', { type: 'button', class: 'psi-gf-btn', onclick: () => { _bulkSelected.clear(); renderBulkList() } }, 'None'),
                    $el('button', {
                        type: 'button', class: 'psi-gf-btn',
                        onclick: async () => {
                            const targets = getBulkTargets().filter((i) => i.link)
                            if (!targets.length) return createNotification('Gofile++', 'No links available for selection.', 'warning')
                            targets.forEach((i) => { addVisited(i.id, false); recordLedger(i.link, { id: i.id, name: i.name, sizeBytes: i.sizeBytes }) })
                            applyVisitedVisuals(); updateHudCounters()
                            const ok = await copyText(targets.map((i) => i.link).join('\n'))
                            createNotification('Gofile++', ok ? `Copied ${targets.length} direct URL(s).` : 'Clipboard failed.', ok ? 'success' : 'error')
                        },
                    }, 'Copy Links'),
                    $el('button', { type: 'button', class: 'psi-gf-btn', title: 'Direct Download Queue (GM_download / Blob)', onclick: () => processBulkQueue() }, '⬇ Direct DL'),
                    $el('button', { type: 'button', class: 'psi-gf-btn', title: 'Pause / Resume Bulk Queue', onclick: () => { if (bulkQueueState.running) { bulkQueueState.paused = !bulkQueueState.paused; createNotification('Gofile++', bulkQueueState.paused ? 'Queue PAUSED' : 'Queue RESUMED', 'info') } } }, '⏯ Pause'),
                    $el('button', { type: 'button', class: 'psi-gf-btn', title: 'Aggregate m3u8 / CDN Streams', onclick: () => processStreamQueue() }, '📡 Streams'),
                    $el('button', { type: 'button', class: 'psi-gf-btn', title: 'Copy m3u8 Playlists Only (M)', onclick: () => copyM3u8Urls() }, '🎬 Copy m3u8'),
                    $el('button', {
                        type: 'button', class: 'psi-gf-btn', title: 'Dispatch to Local MPV Bridge / mpv:// (K)',
                        onclick: async () => {
                            const target = getBulkTargets()[0]
                            const url = (target ? await resolveStreamUrlForItem(target) : '') || latestPlaylistFromLedger() || _lastStreamUrl
                            if (url) { if (target) addVisited(target.id); await streamToLocalMpv(url) }
                            else createNotification('Gofile++', 'No stream link available.', 'warning')
                        },
                    }, '▶ MPV'),
                ),
                $el('div', { id: 'psi-gf-bulk-list', class: 'psi-gf-panel-list' }),
                $el('div', { class: 'psi-gf-panel-ftr' },
                    $el('span', { id: 'psi-gf-bulk-count', style: { color: '#94E2F5' } }, '0 selected'),
                    $el('span', { id: 'psi-gf-bulk-status', style: { color: '#67E8F9' } }, 'Ready'),
                    $el('div', { style: { display: 'flex', gap: '6px' } },
                        $el('button', { type: 'button', class: 'psi-gf-btn', onclick: async () => { const ok = await copyText(exportVisitedRegistry()); createNotification('Gofile++', ok ? 'Visited JSON copied.' : 'Clipboard failed.', ok ? 'success' : 'error') } }, 'Export Visited'),
                        $el('button', {
                            type: 'button', class: 'psi-gf-btn',
                            onclick: () => {
                                const raw = typeof prompt === 'function' ? prompt('Paste Gofile++ visited JSON:') : null
                                if (!raw) return
                                try {
                                    const res = importVisitedRegistry(raw)
                                    createNotification('Gofile++', `Imported ${res.added} visited ID(s)${res.skipped ? ` (${res.skipped} skipped)` : ''}.`, 'success')
                                    renderBulkList()
                                } catch (err) { createNotification('Gofile++', `Import failed: ${err.message || err}`, 'error') }
                            },
                        }, 'Import Visited'),
                    ),
                ),
            )
            host.appendChild(hud)
            host.appendChild(panel)
            updateHudCounters()
        }

        /* ── Hotkeys (__4NDR0_HOTKEY_BUS__ integrated) ───────────────────── */
        const _GF_KEYS = ['V', 'B', 'S', 'U', 'M', 'K', 'L', 'R']
        function bindHotkeys() {
            if (_hotkeysBound) return
            _hotkeysBound = true
            const busInit = ((typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.__4NDR0_HOTKEY_BUS__) || (typeof window !== 'undefined' && window.__4NDR0_HOTKEY_BUS__))
            if (busInit && typeof busInit.announce === 'function') {
                for (const k of _GF_KEYS) busInit.announce({ script: 'Gofile++', id: k, defaultCombo: k, scope: 'fixed' })
            }
            const runAct = (k) => {
                if (k === 'V') cycleVisitedMode()
                else if (k === 'B') toggleBulkPanel()
                else if (k === 'S') cycleSortMode()
                else if (k === 'U') copyUrlLedger()
                else if (k === 'M') copyM3u8Urls()
                else if (k === 'K') {
                    const u = latestPlaylistFromLedger() || _lastStreamUrl
                    if (u) streamToLocalMpv(u)
                    else createNotification('Gofile++', 'No stream captured yet — click a stream glyph first.', 'warning')
                }
                else if (k === 'L') autoLoadAllPages(true)
                else if (k === 'R') restoreCurrentFolderVisited()
            }
            document.addEventListener('keydown', (e) => {
                if (e.repeat || e.isComposing) return
                const t = e.target
                if (t && (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable)) return
                const bus = ((typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.__4NDR0_HOTKEY_BUS__) || (typeof window !== 'undefined' && window.__4NDR0_HOTKEY_BUS__))
                const ov = (bus && typeof bus.getOverrides === 'function') ? bus.getOverrides() : null
                if (ov && typeof bus.matchesEvent === 'function') {
                    for (const k of _GF_KEYS) {
                        if (Object.prototype.hasOwnProperty.call(ov, `Gofile++::${k}`) && bus.matchesEvent(e, 'Gofile++', k, k)) {
                            e.preventDefault(); runAct(k); return
                        }
                    }
                }
                if (e.ctrlKey || e.altKey || e.metaKey) return
                const up = String(e.key || '').toUpperCase()
                if (!_GF_KEYS.includes(up)) return
                if (ov && Object.prototype.hasOwnProperty.call(ov, `Gofile++::${up}`)) return
                e.preventDefault()
                runAct(up)
            })
        }

        function syncFolderView() {
            initHud()
            const mainData = pageApp()?.fileManager?.mainContent?.data
            const folderId = (mainData && mainData.id) || getCurrentFolderCode() || window.location.pathname
            const isNewFolder = folderId !== _lastFolderId
            if (isNewFolder) {
                _lastFolderId = folderId
                if (Object.keys(getMainChildrenMap()).length === 0 && getCurrentFolderCode()) {
                    hydrateCurrentFolder(false)
                }
                sortDirectoryItems(currentSortMode)
                if (autoLoadPagesEnabled) autoLoadAllPages(false)
            }
            applyVisitedVisuals()
            updateHudCounters()
        }

        function patchSpaNavigation() {
            try {
                const hist = window.history
                if (!hist || hist.__4ndroGfPatched) return
                hist.__4ndroGfPatched = true
                for (const m of ['pushState', 'replaceState']) {
                    if (typeof hist[m] === 'function') {
                        const orig = hist[m].bind(hist)
                        hist[m] = function (...args) {
                            const r = orig(...args)
                            setTimeout(() => { if (pageApp()?.fileManager?.mainContent?.data || getCurrentFolderCode()) syncFolderView() }, 200)
                            return r
                        }
                    }
                }
                if (typeof window.addEventListener === 'function') {
                    window.addEventListener('popstate', () => {
                        setTimeout(() => { if (pageApp()?.fileManager?.mainContent?.data || getCurrentFolderCode()) syncFolderView() }, 200)
                    })
                }
            } catch (_) { /* restricted history */ }
        }

        function boot() {
            if (_booted) return
            _booted = true
            armNetSniffer()
            bindHotkeys()
            patchSpaNavigation()
            if (typeof GM_registerMenuCommand === 'function') {
                GM_registerMenuCommand('📋 Copy URL Ledger (m3u8 + CDN)', copyUrlLedger)
                GM_registerMenuCommand('🎬 Copy m3u8 URLs Only', copyM3u8Urls)
                GM_registerMenuCommand('⬇ Load All Gofile Pages', () => autoLoadAllPages(true))
                GM_registerMenuCommand('⚙ Bulk Concurrency (1-6)', () => {
                    const v = typeof prompt === 'function' ? prompt('Gofile++ Bulk Concurrency (1-6):', String(getBulkConcurrency())) : null
                    if (v !== null) sWrite(KEYS.bulkConcurrency, String(Math.max(1, Math.min(6, parseInt(v, 10) || 2))))
                })
                GM_registerMenuCommand('⏱ Bulk Inter-Item Delay (ms)', () => {
                    const v = typeof prompt === 'function' ? prompt('Gofile++ Inter-Item Delay (ms):', String(getBulkDelayMs())) : null
                    if (v !== null) sWrite(KEYS.bulkDelayMs, String(Math.max(0, Math.min(10000, parseInt(v, 10) || 350))))
                })
                GM_registerMenuCommand('🔬 Diagnostic Probe', executeDiagnosticProbe)
                GM_registerMenuCommand('↺ Restore Visited in Current Folder', () => restoreCurrentFolderVisited())
                GM_registerMenuCommand('🗑 Clear ALL Gofile Visited History', () => {
                    _visitedCache = {}
                    sDelete(KEYS.visited)
                    applyVisitedVisuals(); updateHudCounters()
                    createNotification('Gofile++', 'Cleared all Gofile++ visited history.', 'info')
                })
            }
            if (pageApp()?.fileManager?.mainContent?.data) syncFolderView()
            try {
                const target = (typeof unsafeWindow !== 'undefined' && unsafeWindow) ? unsafeWindow : window
                Object.defineProperty(target, '__4NDR0_GOFILE__', {
                    value: Object.freeze({
                        version: SCRIPT_VERSION,
                        parseSizeToBytes,
                        formatBytes,
                        isMediaPlaylist,
                        isThumbnailUrl,
                        isApiEndpointUrl,
                        isGofileMediaUrl,
                        extractDirectFileLink,
                        ingestContentsPayload,
                        hydrateCurrentFolder,
                        getUrlLedger: () => Array.from(urlLedger.keys()),
                        sniffResponseBodyText,
                        latestPlaylistFromLedger,
                        collectFolderItems,
                        orderFolderItems,
                        sortDirectoryItems,
                        toggleBulkPanel,
                        renderBulkList,
                        autoLoadAllPages,
                        addVisited,
                        unmarkVisited,
                        isVisited,
                        setVisitedMode,
                        cycleVisitedMode,
                        restoreCurrentFolderVisited,
                        exportVisitedRegistry,
                        importVisitedRegistry,
                        recordLedger,
                        copyUrlLedger,
                        copyM3u8Urls,
                        resolveStreamUrlForItem,
                        syncAccountCookie,
                        triggerBrowserAnchorDownload,
                        nativeDownload,
                        launchMpvProtocol,
                        streamToLocalMpv,
                        processBulkQueue,
                        processStreamQueue,
                        executeDiagnosticProbe,
                        syncFolderView,
                    }),
                    configurable: true,
                    enumerable: false,
                    writable: false,
                })
            } catch (_) { /* frozen realm */ }
        }

        return Object.freeze({
            boot, syncFolderView, addVisited, recordLedger, applyVisitedVisuals, updateHudCounters,
        })
    })()

    // Script Entry Point
    main.init()
})()
