// ==UserScript==
// @name         4ndr0tools - Filester++
// @namespace    https://github.com/4ndr0666/userscripts
// @version      8.1.1
// @author       4ndr0666
// @description  Bunkr++-grade sovereign suite for Filester.me: auto-load all directory pages, default largest-first auto-sort, visited tracking (dim/hide/restore/export/import), v2 public ticket resolver, bulk panel, URL ledger, MPV dispatch, and 3lectric-Glass HUD.
// @icon         data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%20fill%3D%22none%22%20stroke%3D%22%2300E5FF%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M%2064%2C12%20A%2052%2C52%200%201%201%2063.9%2C12%20Z%22%20stroke-dasharray%3D%2221.78%2021.78%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M%2064%2C20%20A%2044%2C44%200%201%201%2063.9%2C20%20Z%22%20stroke-dasharray%3D%2210%2010%22%20stroke-width%3D%221.5%22%20opacity%3D%220.7%22%2F%3E%3Cpath%20d%3D%22M64%2030%20L91.3%2047%20L91.3%2081%20L64%2098%20L36.7%2081%20L36.7%2047%20Z%22%2F%3E%3Ctext%20x%3D%2264%22%20y%3D%2267%22%20text-anchor%3D%22middle%22%20dominant-baseline%3D%22middle%22%20fill%3D%22%2300E5FF%22%20stroke%3D%22none%22%20font-size%3D%2256%22%20font-weight%3D%22700%22%20font-family%3D%22Cinzel%20Decorative%2C%20serif%22%3E%CE%A8%3C%2Ftext%3E%3C%2Fsvg%3E
// @include      /^[^:]*?://filester\.me/.*?$/
// @include      /^[^:]*?://.*?\.filester\.me/.*?$/
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_registerMenuCommand
// @grant        GM_setClipboard
// @connect      filester.me
// @connect      u1.filester.me
// @connect      cdn.cr
// @run-at       document-start
// @downloadURL  https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20Filester++.user.js
// @updateURL    https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20Filester++.user.js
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

// 8.1.0 (Round 20, superset of 8.0.0): Eliminated API-endpoint-as-media leaks
//   (e.g. u1.filester.me/api/v1/file/filester/download) — removed bare <img>
//   logo slug matching, removed fabricated v1 fallback URL, enforced strict
//   isDirectMediaUrl / isApiEndpointUrl ledger & resolver gates, upgraded
//   NetHook onTraffic to sniff response bodies (v2 ticket JSON & CDN/m3u8
//   URLs like fsc2.cdn.cr/v2/...mp4?token=...), followed redirect res.url,
//   checked video.currentSrc/<source> (rejecting blob:), and added
//   copyM3u8Urls + m3u8-first ledger + M/K hotkeys.
// 8.0.0 (Round 17, superset of 7.6.3): Full Bunkr++-parity upgrade tailored to
// Filester.me's domain selectors (`data-name`, `data-size`, `/f/<folder>`,
// `/d/<slug>`, `a.page-link[href*="page="]`) and v2 public ticket API
// (`/v2/api/public/view` & `/v2/api/public/download`):
//   - Auto-load all directory pages (idempotent, abortable, bounded, deduplicated)
//   - Default largest-file-first auto-sort (`size-desc`, with `size-asc`,
//     `name-asc`, `name-desc`, `original` lossless restore)
//   - Persistent visited tracking with Dim / Hide / Show modes, per-item unmark
//     (`↺`), folder restore, and validated JSON Export/Import (no silent drops)
//   - 3lectric-Glass floating HUD + collapsible Bulk Panel (filter, select all /
//     unvisited, batch direct-link copy, batch download, URL ledger, MPV launch)
//   - Collision-free `__4NDR0_HOTKEY_BUS__` wiring (V/B/S/U/L/R)
//   - Zero `innerHTML` sinks (Trusted Types safe), 10 s AbortController bounds.
// 7.6.3 (suite v1.19.0, WO-01 round 11): 10 s AbortController on every probe.
// 7.5.1 (suite v1.4.0): 3lectric-Glass universality pass — spec palette (rgba(10,19,26,α) · #00E5FF · #67E8F9 · #ff0055) · JetBrains Mono / Orbitron · 150ms ease-in-out · Ψ branding.

(function () {
    'use strict';

    const SCRIPT_VERSION = '8.1.1';
    console.log(`%c[4NDR0tools] Filester++ v${SCRIPT_VERSION}-Ψ`, 'color:#00E5FF; font-family:monospace; font-weight:bold;');

    const API_BASE = 'https://u1.filester.me';
    const PUBLIC_API_BASE = 'https://filester.me/v2/api/public';
    const STORAGE_KEYS = Object.freeze({
        visited: 'fs::visited',
        visitedMode: 'fs::visitedMode',
        sortMode: 'fs::sortMode',
        autoLoadPages: 'fs::autoLoadPages',
    });
    const MAX_AUTO_PAGES = 100;
    const PROBE_TIMEOUT_MS = 10000;
    const BULK_CONCURRENCY = 3;

    const mediaCache = new Map(); // id/slug → {type, streamUrl, directUrl, name?, sizeBytes?}
    const urlLedger = new Map();  // url → {slug, name, sizeBytes, kind, ts}
    let _lastStreamUrl = '';
    let _visitedCache = null;
    let _origIdxCounter = 0;

    /* v7.6.2 (8c F06): bounded 500-entry FIFO cache. */
    const setMediaCache = (k, v) => {
        mediaCache.set(k, v);
        if (mediaCache.size > 500) mediaCache.delete(mediaCache.keys().next().value);
    };

    const _MEDIA_URL_RE = /(?:https?:\/\/)[^\s"'<>\\]+?(?:\.(?:m3u8|mp4|webm|mkv|mov|avi|m4v|zip|rar|7z)(?:\?[^\s"'<>\\]*)?|\/v2\/[^\s"'<>\\]+?\?[^\s"'<>\\]*token=[^\s"'<>\\]*)/gi;
    const isMediaPlaylist = (url) => /\.m3u8(\?|#|$)/i.test(String(url || ''));
    const isApiEndpointUrl = (url) => {
        const s = String(url || '').trim();
        if (!s || /^blob:|^data:/i.test(s)) return true;
        return /\/api\/v\d+\/|\/v\d+\/api\//i.test(s) ||
            /^https?:\/\/(?:www\.)?filester\.me\/(?:d|f|file|folder)\//i.test(s);
    };
    const isThumbnailUrl = (url) => {
        const s = String(url || '').trim();
        if (!s) return false;
        return /\/thumb_[A-Za-z0-9._-]+(?:[?#]|$)/i.test(s) ||
            /\/thumbnails?\//i.test(s) ||
            /[?&](?:thumb|thumbnail)=/i.test(s);
    };
    const isDirectMediaUrl = (url) => {
        const s = String(url || '').trim();
        if (!s || !/^https?:\/\//i.test(s) || isApiEndpointUrl(s) || isThumbnailUrl(s)) return false;
        return isMediaPlaylist(s) ||
            /\.(?:mp4|webm|mkv|mov|avi|m4v|mp3|flac|zip|rar|7z|jpg|jpeg|png|webp|gif)(\?|#|$)/i.test(s) ||
            /cdn\.cr\/v\d+\//i.test(s);
    };

    const recordLedger = (url, meta = {}) => {
        if (!url || typeof url !== 'string' || !isDirectMediaUrl(url)) return false;
        urlLedger.set(url, {
            slug: meta.slug || '',
            name: meta.name || '',
            sizeBytes: Number.isFinite(meta.sizeBytes) ? meta.sizeBytes : 0,
            kind: meta.kind || (isMediaPlaylist(url) ? 'm3u8' : 'file'),
            ts: Date.now(),
        });
        _lastStreamUrl = url;
        return true;
    };

    function latestPlaylistFromLedger(sinceTs = 0) {
        let bestUrl = '';
        let bestTs = sinceTs;
        for (const [url, rec] of urlLedger.entries()) {
            if (rec.kind === 'm3u8' && rec.ts >= bestTs) {
                bestTs = rec.ts;
                bestUrl = url;
            }
        }
        return bestUrl;
    }

    // =========================================================================
    // STORAGE HELPERS (GM first, localStorage fallback, quota-safe)
    // =========================================================================
    function storeRead(key, fallback) {
        let raw = null;
        try {
            if (typeof GM_getValue === 'function') raw = GM_getValue(key, null);
        } catch (e) { console.debug('[Ψ-Filester] GM_getValue failed:', key, e); }
        if (raw === null || raw === undefined) {
            try { raw = localStorage.getItem('a4:' + key); } catch (_) { raw = null; }
        }
        if (raw === null || raw === undefined) return fallback;
        return raw;
    }

    function storeWrite(key, value) {
        try {
            if (typeof GM_setValue === 'function') { GM_setValue(key, value); return; }
        } catch (e) { console.debug('[Ψ-Filester] GM_setValue failed:', key, e); }
        try { localStorage.setItem('a4:' + key, String(value)); } catch (_) { /* quota/private */ }
    }

    function storeDelete(key) {
        try {
            if (typeof GM_deleteValue === 'function') GM_deleteValue(key);
        } catch (e) { console.debug('[Ψ-Filester] GM_deleteValue failed:', key, e); }
        try { localStorage.removeItem('a4:' + key); } catch (_) { /* private */ }
    }

    // =========================================================================
    // TRUSTED TYPES SAFE HTML PARSING (zero innerHTML sinks)
    // =========================================================================
    const ttCreateHTML = (() => {
        let policy = null;
        let tried = false;
        return (html) => {
            if (!tried) {
                tried = true;
                try {
                    const TT = typeof trustedTypes !== 'undefined' && trustedTypes;
                    if (TT && typeof TT.createPolicy === 'function') {
                        for (const name of ['4ndr0666tools#filester', '4ndr0666tools#filester.2']) {
                            try { policy = TT.createPolicy(name, { createHTML: (v) => v }); break; } catch (_) { /* taken */ }
                        }
                    }
                } catch (_) { policy = null; }
            }
            return policy ? policy.createHTML(html) : html;
        };
    })();

    function parseHtmlDoc(html) {
        return new DOMParser().parseFromString(ttCreateHTML(String(html || '')), 'text/html');
    }

    function $el(tag, attrs, ...children) {
        const node = document.createElement(tag);
        if (attrs && typeof attrs === 'object') {
            for (const [k, v] of Object.entries(attrs)) {
                if (v == null) continue;
                if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
                else if (k === 'class') node.className = String(v);
                else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
                else if (k in node && typeof v !== 'string' && !k.startsWith('data-') && !k.startsWith('aria-')) node[k] = v;
                else node.setAttribute(k, String(v));
            }
        }
        for (const ch of children.flat()) {
            if (ch == null) continue;
            node.append(ch instanceof Node ? ch : document.createTextNode(String(ch)));
        }
        return node;
    }

    // =========================================================================
    // SIZE PARSING & FORMATTING
    // =========================================================================
    const SIZE_UNITS = Object.freeze({
        B: 1,
        KB: 1000, KIB: 1024, K: 1024,
        MB: 1000 ** 2, MIB: 1024 ** 2, M: 1024 ** 2,
        GB: 1000 ** 3, GIB: 1024 ** 3, G: 1024 ** 3,
        TB: 1000 ** 4, TIB: 1024 ** 4, T: 1024 ** 4,
    });

    function parseSizeToBytes(raw) {
        if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) return Math.floor(raw);
        if (raw === null || raw === undefined) return 0;
        const s = String(raw).trim();
        if (!s) return 0;
        if (/^\d+$/.test(s)) return parseInt(s, 10);
        const m = s.match(/(\d+(?:[.,]\d+)?)\s*(TIB|GIB|MIB|KIB|TB|GB|MB|KB|B|T|G|M|K)\b/i);
        if (!m) return 0;
        const num = parseFloat(m[1].replace(',', '.'));
        const mult = SIZE_UNITS[m[2].toUpperCase()] || 1;
        return Number.isFinite(num) ? Math.round(num * mult) : 0;
    }

    function formatBytes(bytes) {
        const n = Number(bytes) || 0;
        if (n <= 0) return '0 B';
        const units = ['B', 'KB', 'MB', 'GB', 'TB'];
        let val = n;
        let idx = 0;
        while (val >= 1024 && idx < units.length - 1) { val /= 1024; idx++; }
        return `${val >= 100 || idx === 0 ? val.toFixed(0) : val.toFixed(2)} ${units[idx]}`;
    }

    // =========================================================================
    // VISITED REGISTRY (dim / hide / show / restore / export / import)
    // =========================================================================
    function getVisitedCache() {
        if (_visitedCache !== null) return _visitedCache;
        const raw = storeRead(STORAGE_KEYS.visited, '{}');
        try {
            const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
            _visitedCache = (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? { ...parsed } : {};
        } catch (_) {
            _visitedCache = {};
        }
        return _visitedCache;
    }

    function persistVisited() {
        const cache = getVisitedCache();
        storeWrite(STORAGE_KEYS.visited, JSON.stringify(cache));
    }

    function isVisited(slug) {
        if (!slug) return false;
        return Object.prototype.hasOwnProperty.call(getVisitedCache(), String(slug));
    }

    function addVisited(slug) {
        if (!slug) return false;
        const key = String(slug);
        const cache = getVisitedCache();
        cache[key] = Date.now();
        persistVisited();
        applyVisitedVisuals();
        updateHudCounters();
        return true;
    }

    function unmarkVisited(slug) {
        if (!slug) return false;
        const key = String(slug);
        const cache = getVisitedCache();
        if (!Object.prototype.hasOwnProperty.call(cache, key)) return false;
        delete cache[key];
        persistVisited();
        applyVisitedVisuals();
        updateHudCounters();
        return true;
    }

    function restoreCurrentFolderVisited() {
        const items = collectDirectoryItems();
        const cache = getVisitedCache();
        let restored = 0;
        for (const item of items) {
            if (item.slug && Object.prototype.hasOwnProperty.call(cache, item.slug)) {
                delete cache[item.slug];
                restored++;
            }
        }
        if (restored > 0) persistVisited();
        setVisitedMode('dim', false);
        applyVisitedVisuals();
        updateHudCounters();
        showToast(restored > 0 ? `Restored ${restored} visited item(s) in this folder.` : 'No visited items in this folder to restore.', 3500, true);
        return restored;
    }

    function exportVisitedRegistry() {
        return JSON.stringify({ version: 1, domain: 'filester.me', visited: getVisitedCache() }, null, 2);
    }

    function importVisitedRegistry(raw) {
        let parsed;
        try { parsed = typeof raw === 'string' ? JSON.parse(raw) : raw; }
        catch (_) { throw new Error('Filester visited import: invalid JSON'); }
        const src = (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.visited && typeof parsed.visited === 'object' && !Array.isArray(parsed.visited))
            ? parsed.visited
            : parsed;
        if (!src || typeof src !== 'object' || Array.isArray(src)) {
            throw new Error('Filester visited import: expected JSON object');
        }
        const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype']);
        const cache = getVisitedCache();
        let added = 0;
        const skipped = [];
        for (const [k, v] of Object.entries(src)) {
            if (!k || FORBIDDEN.has(k) || !/^[A-Za-z0-9._-]+$/.test(k)) { skipped.push(k); continue; }
            const ts = typeof v === 'number' && Number.isFinite(v) ? v : Date.now();
            cache[k] = ts;
            added++;
        }
        if (skipped.length) {
            console.warn('[Ψ-Filester] importVisitedRegistry skipped invalid key(s):', skipped.join(', '));
        }
        if (Object.keys(src).length > 0 && added === 0) {
            throw new Error('Filester visited import: no valid file slugs found in payload');
        }
        persistVisited();
        applyVisitedVisuals();
        updateHudCounters();
        return { added, skipped: skipped.length };
    }

    const VISITED_MODES = ['dim', 'hide', 'show'];
    let currentVisitedMode = (() => {
        const saved = String(storeRead(STORAGE_KEYS.visitedMode, 'dim'));
        return VISITED_MODES.includes(saved) ? saved : 'dim';
    })();

    function setVisitedMode(mode, notify = true) {
        const next = VISITED_MODES.includes(mode) ? mode : 'dim';
        currentVisitedMode = next;
        storeWrite(STORAGE_KEYS.visitedMode, next);
        applyVisitedVisuals();
        updateHudCounters();
        if (notify) showToast(`Visited mode: ${next.toUpperCase()}`, 2500);
        return next;
    }

    function cycleVisitedMode() {
        const idx = VISITED_MODES.indexOf(currentVisitedMode);
        return setVisitedMode(VISITED_MODES[(idx + 1) % VISITED_MODES.length], true);
    }

    // =========================================================================
    // SORT STATE (Default: Largest File First — 'size-desc')
    // =========================================================================
    const SORT_MODES = ['size-desc', 'size-asc', 'name-asc', 'name-desc', 'original'];
    const SORT_LABELS = Object.freeze({
        'size-desc': 'Largest ↓',
        'size-asc': 'Smallest ↑',
        'name-asc': 'Name A→Z',
        'name-desc': 'Name Z→A',
        'original': 'Original',
    });
    let currentSortMode = (() => {
        const saved = String(storeRead(STORAGE_KEYS.sortMode, 'size-desc'));
        return SORT_MODES.includes(saved) ? saved : 'size-desc';
    })();

    let autoLoadPagesEnabled = (() => {
        const raw = storeRead(STORAGE_KEYS.autoLoadPages, 'true');
        return raw !== false && raw !== 'false' && raw !== '0';
    })();

    // =========================================================================
    // STYLING (3lectric-Glass universality — zero remote @import)
    // =========================================================================
    GM_addStyle(`
        :root { --cyan: #00E5FF; --yellow: #67E8F9; --purple: #ff0055; }

        .psi-liberator-glyph {
            position: absolute; bottom: 10px; right: 10px;
            width: 38px; height: 38px; background: rgba(10,19,26,0.96);
            border: 2px solid var(--cyan); border-radius: 50%;
            display: flex; align-items: center; justify-content: center;
            font-size: 18px; color: var(--cyan); cursor: pointer;
            z-index: 9999; transition: all 150ms ease-in-out;
            box-shadow: 0 0 12px rgba(0,229,255,0.45);
            user-select: none;
        }
        .psi-liberator-glyph:hover {
            background: var(--cyan); color: #000; transform: scale(1.18);
            box-shadow: 0 0 22px var(--cyan);
        }

        .psi-folder-glyph {
            right: 56px; border-color: var(--yellow); color: var(--yellow);
        }
        .psi-folder-glyph:hover { background: var(--yellow); color: #000; }

        .psi-unmark-glyph {
            position: absolute; top: 8px; right: 8px;
            width: 24px; height: 24px; background: rgba(10,19,26,0.94);
            border: 1px solid var(--yellow); border-radius: 3px;
            display: none; align-items: center; justify-content: center;
            font: 700 12px 'JetBrains Mono', monospace; color: var(--yellow);
            cursor: pointer; z-index: 9999; transition: all 150ms ease-in-out;
        }
        .psi-unmark-glyph:hover { background: var(--yellow); color: #000; }

        .psi-fs-visited-badge {
            position: absolute; top: 8px; left: 8px; z-index: 9998;
            background: rgba(10,19,26,0.92); color: var(--yellow);
            border: 1px solid rgba(103,232,249,0.55); padding: 2px 6px;
            font: 700 9.5px 'JetBrains Mono', monospace; letter-spacing: 0.6px;
            pointer-events: none; display: none;
        }
        .psi-fs-visited .psi-fs-visited-badge { display: inline-block; }
        .psi-fs-visited .psi-unmark-glyph { display: flex; }
        .psi-fs-visited.psi-fs-mode-dim { opacity: 0.42 !important; filter: saturate(0.45); transition: opacity 150ms ease-in-out; }
        .psi-fs-visited.psi-fs-mode-dim:hover { opacity: 0.92 !important; filter: none; }
        .psi-fs-visited.psi-fs-mode-hide { display: none !important; }

        .psi-overlay {
            position: absolute; top: 8px; right: 8px; z-index: 99999;
            background: rgba(10,19,26,0.95); color: var(--cyan);
            padding: 5px 9px; font: 10.5px 'JetBrains Mono', monospace; border: 1px solid var(--cyan);
            border-radius: 4px; max-width: 360px; word-break: break-all;
            cursor: pointer;
        }

        #psi-fs-hud {
            position: fixed; bottom: 14px; left: 14px; z-index: 2147483640;
            background: rgba(10,19,26,0.95); border: 1px solid rgba(0,229,255,0.55);
            box-shadow: 0 0 28px rgba(0,229,255,0.22); color: #00E5FF;
            font: 11px 'JetBrains Mono', monospace; padding: 8px 10px;
            display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
            max-width: calc(100vw - 28px);
        }
        #psi-fs-hud .psi-fs-brand {
            font-family: 'Orbitron', 'JetBrains Mono', monospace;
            font-weight: 700; color: #67E8F9; letter-spacing: 0.8px; margin-right: 4px;
        }
        #psi-fs-hud .psi-fs-stat {
            color: #94E2F5; font-size: 10.5px; padding: 2px 6px;
            border: 1px solid rgba(0,229,255,0.22); background: rgba(5,12,18,0.75);
        }
        .psi-fs-btn, .psi-fs-select, .psi-fs-input {
            background: rgba(10,19,26,0.92); border: 1px solid rgba(0,229,255,0.5);
            color: #00E5FF; font: 700 10.5px 'JetBrains Mono', monospace;
            padding: 4px 8px; cursor: pointer; transition: all 150ms ease-in-out;
            border-radius: 0; outline: none;
        }
        .psi-fs-btn:hover, .psi-fs-select:hover {
            background: rgba(0,229,255,0.18); border-color: #00E5FF; color: #fff;
            box-shadow: 0 0 12px rgba(0,229,255,0.35);
        }
        .psi-fs-btn--danger { border-color: #ff0055; color: #ff0055; }
        .psi-fs-btn--danger:hover { background: rgba(255,0,85,0.25); color: #fff; }
        .psi-fs-input { cursor: text; font-weight: 400; min-width: 140px; }

        #psi-fs-bulk-panel {
            position: fixed; bottom: 64px; left: 14px; z-index: 2147483641;
            width: min(560px, calc(100vw - 28px)); max-height: 62vh;
            background: rgba(10,19,26,0.97); border: 1px solid #00E5FF;
            box-shadow: 0 0 36px rgba(0,229,255,0.32); color: #00E5FF;
            font: 11px 'JetBrains Mono', monospace; display: none;
            flex-direction: column; overflow: hidden;
        }
        #psi-fs-bulk-panel.psi-open { display: flex; }
        .psi-fs-panel-hdr {
            display: flex; align-items: center; justify-content: space-between;
            padding: 8px 10px; border-bottom: 1px solid rgba(0,229,255,0.4);
            background: rgba(5,12,18,0.95);
        }
        .psi-fs-panel-bar {
            display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 10px;
            border-bottom: 1px solid rgba(0,229,255,0.2);
        }
        .psi-fs-panel-list {
            overflow: auto; flex: 1; padding: 6px 10px; display: flex;
            flex-direction: column; gap: 4px; max-height: 36vh;
        }
        .psi-fs-row {
            display: flex; align-items: center; gap: 8px; padding: 4px 6px;
            border: 1px solid rgba(0,229,255,0.18); background: rgba(6,14,20,0.8);
        }
        .psi-fs-row-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #e2f7ff; }
        .psi-fs-row-size { color: #67E8F9; font-weight: 700; white-space: nowrap; }
        .psi-fs-panel-ftr {
            display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 10px;
            border-top: 1px solid rgba(0,229,255,0.3); justify-content: space-between; align-items: center;
        }
        .psi-fs-toast {
            position: fixed; right: 14px; bottom: 14px; z-index: 2147483647;
            background: rgba(10,19,26,0.96); border: 1px solid #00E5FF;
            border-left: 3px solid #00E5FF; color: #e2f7ff;
            padding: 9px 13px; font: 700 11.5px 'JetBrains Mono', monospace;
            max-width: 360px; box-shadow: 0 0 20px rgba(0,229,255,0.35);
            transition: opacity 150ms ease-in-out;
        }
        .psi-fs-toast--psi { border-left-color: #67E8F9; color: #67E8F9; }
    `);

    // =========================================================================
    // TOAST FEEDBACK (auto-stacked, zero innerHTML)
    // =========================================================================
    const toastStack = [];
    function repositionToasts() {
        for (let i = 0; i < toastStack.length; i++) {
            toastStack[i].style.bottom = (14 + i * 46) + 'px';
        }
    }
    function showToast(msg, durationMs = 3500, isPsi = false) {
        const host = document.body || document.documentElement;
        if (!host) return;
        const el = $el('div', { class: `psi-fs-toast${isPsi ? ' psi-fs-toast--psi' : ''}`, role: 'status' }, String(msg));
        host.appendChild(el);
        toastStack.push(el);
        while (toastStack.length > 5) {
            const old = toastStack.shift();
            if (old && old.isConnected) old.remove();
        }
        repositionToasts();
        const die = () => {
            const idx = toastStack.indexOf(el);
            if (idx >= 0) { toastStack.splice(idx, 1); repositionToasts(); }
            el.style.opacity = '0';
            setTimeout(() => { if (el.isConnected) el.remove(); }, 180);
        };
        el.addEventListener('click', die, { once: true });
        if (durationMs > 0) setTimeout(die, durationMs);
    }

    // =========================================================================
    // CLIPBOARD — GM first (focus-independent), navigator fallback
    // =========================================================================
    async function copyText(text) {
        try {
            GM_setClipboard(text, 'text');
            return true;
        } catch (e) { console.debug('FILESTER interceptor:', e); /* fall through */ }
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (e) {
            console.warn('[Ψ-4NDR0666] Clipboard write failed:', e);
            return false;
        }
    }

    async function copyUrlLedger() {
        if (urlLedger.size === 0) {
            showToast('URL ledger is empty — resolve a stream or run Copy Direct Links first.', 3500);
            return false;
        }
        const playlists = [];
        const files = [];
        for (const [u, rec] of urlLedger.entries()) {
            if (!isDirectMediaUrl(u)) continue;
            if (rec.kind === 'm3u8') playlists.push(u); else files.push(u);
        }
        const lines = [...playlists, ...files];
        if (lines.length === 0) {
            showToast('URL ledger has no direct CDN/m3u8 URLs yet.', 3500);
            return false;
        }
        const ok = await copyText(lines.join('\n'));
        showToast(ok ? `Ledger copied: ${playlists.length} m3u8 / ${files.length} CDN URL(s).` : 'Clipboard write failed.', 3500, ok);
        return ok;
    }

    async function copyM3u8Urls() {
        for (const el of document.querySelectorAll('video, source')) {
            const src = el.currentSrc || el.getAttribute?.('src') || el.src || '';
            if (isDirectMediaUrl(src) && isMediaPlaylist(src)) {
                recordLedger(src, { kind: 'm3u8' });
            }
        }
        const playlists = [];
        for (const [u, rec] of urlLedger.entries()) {
            if (rec.kind === 'm3u8' && isDirectMediaUrl(u)) playlists.push(u);
        }
        if (playlists.length === 0) {
            showToast('No m3u8 playlists captured yet — play a video or resolve a stream first.', 3500);
            return false;
        }
        const ok = await copyText(playlists.join('\n'));
        showToast(ok ? `Copied ${playlists.length} m3u8 URL(s).` : 'Clipboard write failed.', 3500, ok);
        return ok;
    }

    function launchMpvProtocol(url) {
        if (!url) return false;
        const encoded = 'mpv://' + encodeURIComponent(url);
        try {
            const a = $el('a', { href: encoded, style: { display: 'none' } });
            (document.body || document.documentElement).appendChild(a);
            a.click();
            a.remove();
            return true;
        } catch (e) {
            console.warn('[Ψ-Filester] MPV launch failed:', e);
            return false;
        }
    }

    // =========================================================================
    // NETWORK OBSERVATION — NetHook shared hub (suite v1.4.7)
    // =========================================================================
    const origFetch = window.fetch;

    function sniffResponseBodyText(text, slugHint = '') {
        if (!text || typeof text !== 'string') return 0;
        const seen = new Set();
        const trimmed = text.trim();
        if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
            try {
                const parsed = JSON.parse(trimmed);
                const ticketUrl = buildV2TicketUrl(parsed, false);
                if (ticketUrl && isDirectMediaUrl(ticketUrl) && !seen.has(ticketUrl)) {
                    const key = slugHint || ticketUrl.split('/').pop().split('?')[0];
                    const kind = isMediaPlaylist(ticketUrl) ? 'm3u8' : 'video';
                    setMediaCache(key, { type: 'video', streamUrl: ticketUrl, directUrl: ticketUrl });
                    if (recordLedger(ticketUrl, { slug: key, kind })) seen.add(ticketUrl);
                }
            } catch (_) { /* non-JSON or unrelated JSON */ }
        }
        const normalized = text.replace(/\\u002F/gi, '/').replace(/\\\//g, '/');
        _MEDIA_URL_RE.lastIndex = 0;
        let m;
        while ((m = _MEDIA_URL_RE.exec(normalized)) !== null) {
            const u = m[0];
            if (!isDirectMediaUrl(u) || seen.has(u)) continue;
            const key = slugHint || u.split('/').pop().split('?')[0];
            const kind = isMediaPlaylist(u) ? 'm3u8' : 'video';
            setMediaCache(key, { type: 'video', streamUrl: u, directUrl: u });
            if (recordLedger(u, { slug: key, kind })) seen.add(u);
        }
        return seen.size;
    }

    if (typeof __4NDR0_NET_API__ !== 'undefined' && typeof __4NDR0_NET_API__.onTraffic === 'function') {
        __4NDR0_NET_API__.onTraffic((ev) => {
            if (!ev) return;
            const reqUrl = ev.url || '';
            if (ev.phase === 'request' && reqUrl) {
                if (isDirectMediaUrl(reqUrl)) {
                    const key = reqUrl.split('/').pop().split('?')[0];
                    setMediaCache(key, { type: 'video', streamUrl: reqUrl, directUrl: reqUrl });
                    recordLedger(reqUrl, { slug: key, kind: isMediaPlaylist(reqUrl) ? 'm3u8' : 'video' });
                } else if (reqUrl.includes('/api/v1/') || reqUrl.includes('/v2/api/public/')) {
                    console.log(`[Ψ-4NDR0666] API hit: ${reqUrl}`);
                }
            } else if (ev.phase === 'response') {
                if (ev.responseURL && isDirectMediaUrl(ev.responseURL)) {
                    const key = ev.responseURL.split('/').pop().split('?')[0];
                    setMediaCache(key, { type: 'video', streamUrl: ev.responseURL, directUrl: ev.responseURL });
                    recordLedger(ev.responseURL, { slug: key, kind: isMediaPlaylist(ev.responseURL) ? 'm3u8' : 'video' });
                }
                if (typeof ev.body === 'string' && ev.body) {
                    const pageSlug = (window.location?.pathname || '').match(/^\/(?:d|file)\/([^/?#]+)/)?.[1] || '';
                    sniffResponseBodyText(ev.body, pageSlug);
                }
            }
        });
    }

    // =========================================================================
    // DYNAMIC STREAM / MEDIA RESOLVER (Filester v2 public API + v1 fallback)
    // =========================================================================
    async function fetchWithTimeout(url, opts = {}, timeoutMs = PROBE_TIMEOUT_MS) {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), timeoutMs);
        try {
            return await origFetch(url, { ...opts, signal: ctl.signal });
        } finally {
            clearTimeout(timer);
        }
    }

    function buildV2TicketUrl(payload, asDownload = false) {
        if (!payload || typeof payload !== 'object') return null;
        const data = (payload.data && typeof payload.data === 'object') ? payload.data : payload;
        const server = String(data.server || '').replace(/\/+$/, '');
        const filePath = String(data.file || '').replace(/^\/+/, '');
        const token = String(data.token || '');
        if (server && filePath && token) {
            const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
            const built = `${server}/v2/${encodedPath}?token=${encodeURIComponent(token)}${asDownload ? '&download=true' : ''}`;
            return isDirectMediaUrl(built) ? built : null;
        }
        const directFields = [data.m3u8, data.hls, data.stream_url, data.direct_url, data.download_url, data.url];
        for (const candidate of directFields) {
            if (typeof candidate === 'string' && isDirectMediaUrl(candidate)) {
                return candidate;
            }
        }
        return null;
    }

    async function resolveMedia(idOrSlug, container, opts = {}) {
        const slug = String(idOrSlug || '').trim();
        if (!slug) {
            return { type: 'unresolved', streamUrl: '', directUrl: '', error: 'Missing file slug' };
        }
        const asDownload = opts.download === true;
        const cacheKey = asDownload ? `${slug}::dl` : slug;
        if (mediaCache.has(cacheKey)) {
            const cached = mediaCache.get(cacheKey);
            if (cached && isDirectMediaUrl(cached.streamUrl)) return cached;
        }

        // 0. Check session ledger for an already-captured m3u8 or CDN URL for this slug
        let ledgerFileHit = '';
        for (const [u, rec] of urlLedger.entries()) {
            if (!isDirectMediaUrl(u)) continue;
            if (rec.slug === slug || u.includes(slug)) {
                if (rec.kind === 'm3u8') {
                    const entry = { type: 'video', streamUrl: u, directUrl: u };
                    setMediaCache(cacheKey, entry);
                    return entry;
                }
                if (!ledgerFileHit) ledgerFileHit = u;
            }
        }
        if (ledgerFileHit && !asDownload) {
            const isVid = /\.(mp4|webm|m3u8|mov|mkv|avi)(?:$|\?)/i.test(ledgerFileHit);
            const entry = { type: isVid ? 'video' : 'file', streamUrl: ledgerFileHit, directUrl: ledgerFileHit };
            setMediaCache(cacheKey, entry);
            return entry;
        }

        // 1. Filester v2 Public Ticket API (download / view)
        const v2Endpoints = asDownload
            ? [`${PUBLIC_API_BASE}/download`, `${PUBLIC_API_BASE}/view`]
            : [`${PUBLIC_API_BASE}/view`, `${PUBLIC_API_BASE}/download`];
        for (const ep of v2Endpoints) {
            try {
                const ctl = new AbortController();
                const abortTimer = setTimeout(() => ctl.abort(), PROBE_TIMEOUT_MS);
                let payload = null;
                try {
                    const res = await origFetch(ep, {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                        body: JSON.stringify({ slug }),
                        signal: ctl.signal,
                    });
                    if (res.ok && (res.headers.get('content-type') || '').includes('json')) {
                        payload = await res.json();
                    }
                } finally {
                    clearTimeout(abortTimer);
                }
                const directUrl = buildV2TicketUrl(payload, asDownload);
                if (directUrl && isDirectMediaUrl(directUrl)) {
                    const isPl = isMediaPlaylist(directUrl);
                    const isVid = isPl || /\.(mp4|webm|mov|mkv|avi)(?:$|\?)/i.test(directUrl);
                    const entry = { type: isVid ? 'video' : 'file', streamUrl: directUrl, directUrl };
                    setMediaCache(cacheKey, entry);
                    recordLedger(directUrl, { slug, kind: isPl ? 'm3u8' : (isVid ? 'video' : 'file') });
                    return entry;
                }
            } catch (e) { console.debug('FILESTER v2 probe:', e); }
        }

        // 2. Legacy v1 HEAD redirect probes — ONLY accept final redirected CDN/media URL (res.url), NEVER raw API endpoints
        const probes = [
            `${API_BASE}/api/v1/file/${slug}/stream`,
            `${API_BASE}/api/v1/file/${slug}`,
            `${API_BASE}/api/v1/file/${slug}/download`,
            `https://filester.me/d/${slug}`,
        ];

        for (const url of probes) {
            try {
                const res = await fetchWithTimeout(url, { method: 'HEAD', credentials: 'same-origin' });
                const finalUrl = res && res.ok && typeof res.url === 'string' ? res.url : '';
                if (finalUrl && isDirectMediaUrl(finalUrl)) {
                    const isPl = isMediaPlaylist(finalUrl);
                    const isVid = isPl || res.headers?.get('content-type')?.includes('video') || /\.(mp4|webm|mov|mkv|avi)(?:$|\?)/i.test(finalUrl);
                    const entry = { type: isVid ? 'video' : 'file', streamUrl: finalUrl, directUrl: finalUrl };
                    setMediaCache(cacheKey, entry);
                    recordLedger(finalUrl, { slug, kind: isPl ? 'm3u8' : (isVid ? 'video' : 'file') });
                    return entry;
                }
            } catch (e) { console.debug('FILESTER interceptor:', e); }
        }

        // 3. DOM fallback for video players (check currentSrc, src, and <source> children; reject blob: & API URLs)
        const videos = [];
        if (container) {
            if (container.tagName === 'VIDEO') videos.push(container);
            videos.push(...(container.querySelectorAll?.('video') || []));
        }
        videos.push(...(document.querySelectorAll?.('video') || []));
        for (const video of videos) {
            const candidates = [
                video.currentSrc,
                video.getAttribute?.('src'),
                video.src,
                ...[...(video.querySelectorAll?.('source[src]') || [])].map((s) => s.getAttribute?.('src') || s.src),
            ];
            for (const c of candidates) {
                if (c && isDirectMediaUrl(c)) {
                    const entry = { type: 'video', streamUrl: c, directUrl: c };
                    setMediaCache(cacheKey, entry);
                    recordLedger(c, { slug, kind: isMediaPlaylist(c) ? 'm3u8' : 'video' });
                    return entry;
                }
            }
        }

        // 4. Fail-visible: never fabricate an API endpoint URL (e.g. u1.filester.me/api/v1/file/*/download)
        return { type: 'unresolved', streamUrl: '', directUrl: '', error: `Could not resolve direct CDN/m3u8 URL for ${slug}` };
    }

    // =========================================================================
    // FOLDER ENUMERATION — probe the API, dump what answers
    // =========================================================================
    async function enumerateFolder(folderId) {
        const probes = [
            `${API_BASE}/api/v1/folder/${folderId}`,
            `${API_BASE}/api/v1/folders/${folderId}`,
            `${API_BASE}/api/v1/folder/${folderId}/files`,
        ];
        for (const url of probes) {
            try {
                const ctl = new AbortController();
                const abortTimer = setTimeout(() => ctl.abort(), PROBE_TIMEOUT_MS);
                let data = null;
                try {
                    const res = await origFetch(url, { signal: ctl.signal });
                    if (res.ok) {
                        const ct = res.headers.get('content-type') || '';
                        if (ct.includes('json')) {
                            data = await res.json();
                        }
                    }
                } finally {
                    clearTimeout(abortTimer);
                }
                if (data) {
                    console.log(`[Ψ-4NDR0666] Folder ${folderId} enumerated via ${url}:`, data);
                    if (Array.isArray(data) || Array.isArray(data?.files) || Array.isArray(data?.data)) {
                        console.table(Array.isArray(data) ? data : (data.files || data.data));
                    }
                    return true;
                }
            } catch (e) { console.debug('FILESTER interceptor:', e); }
        }
        console.warn(`[Ψ-4NDR0666] Folder API probes exhausted for ${folderId} — falling back to DOM directory loader.`);
        return false;
    }

    // =========================================================================
    // DIRECTORY ITEM EXTRACTION (Filester.me native data-name / data-size / /d/)
    // =========================================================================
    const FILE_CARD_SELECTOR = '[data-name][data-size], .file-item, [data-file-id], [data-slug]';

    function extractSlugFromEl(el) {
        if (!el) return '';
        const attrSlug = el.getAttribute?.('data-file-id') || el.getAttribute?.('data-slug') || '';
        if (attrSlug) return attrSlug.trim();
        const link = el.matches?.('a[href*="/d/"], a[href*="/file/"]')
            ? el
            : el.querySelector?.('a[href*="/d/"], a[href*="/file/"]');
        if (link && link.getAttribute('href')) {
            const m = link.getAttribute('href').match(/\/(?:d|file)\/([^/?#]+)/);
            if (m) return m[1];
        }
        const clickSrc = [
            el.getAttribute?.('onclick') || '',
            ...[...(el.querySelectorAll?.('[onclick]') || [])].map((n) => n.getAttribute('onclick') || ''),
        ].join(' ');
        const mClick = clickSrc.match(/(?:\/d\/|downloadFile\()['"]?([A-Za-z0-9_-]+)/);
        if (mClick) return mClick[1];
        if (el.tagName === 'VIDEO') {
            const pageMatch = (window.location?.pathname || '').match(/^\/(?:d|file)\/([^/?#]+)/);
            if (pageMatch) return pageMatch[1];
        }
        return '';
    }

    function extractFileItem(card) {
        const slug = extractSlugFromEl(card);
        if (!slug) return null;
        const rawName = card.getAttribute?.('data-name') ||
            card.querySelector?.('.file-name, .filename, .name, a[href*="/d/"], a[href*="/file/"]')?.textContent?.trim() ||
            slug;
        const rawSizeAttr = card.getAttribute?.('data-size');
        let sizeBytes = rawSizeAttr != null ? parseSizeToBytes(rawSizeAttr) : 0;
        if (sizeBytes === 0) {
            const sizeNode = card.querySelector?.('.file-size, .size, [class*="size"]');
            sizeBytes = parseSizeToBytes(sizeNode ? sizeNode.textContent : card.textContent);
        }
        if (!card.dataset.fsOrigIdx) {
            card.dataset.fsOrigIdx = String(_origIdxCounter++);
        }
        card.dataset.fsSlug = slug;
        card.dataset.fsSize = String(sizeBytes);
        return {
            el: card,
            slug,
            name: String(rawName).trim() || slug,
            sizeBytes,
            origIdx: parseInt(card.dataset.fsOrigIdx, 10) || 0,
        };
    }

    function findDirectoryCards(root = document) {
        const cards = [];
        const seen = new Set();
        const candidates = root.querySelectorAll(FILE_CARD_SELECTOR);
        for (const el of candidates) {
            if (el.closest('#psi-fs-hud, #psi-fs-bulk-panel')) continue;
            if (!seen.has(el)) { seen.add(el); cards.push(el); }
        }
        if (cards.length > 0) return cards;

        // Fallback for link-only / table layouts
        const links = root.querySelectorAll('a[href*="/d/"], a[href*="/file/"]');
        for (const a of links) {
            if (a.closest('#psi-fs-hud, #psi-fs-bulk-panel')) continue;
            const row = a.closest('tr, li, article, figure, .card, .item, div') || a;
            if (!seen.has(row)) { seen.add(row); cards.push(row); }
        }
        return cards;
    }

    function collectDirectoryItems(root = document) {
        const out = [];
        const seenSlugs = new Set();
        for (const card of findDirectoryCards(root)) {
            const item = extractFileItem(card);
            if (!item || seenSlugs.has(item.slug)) continue;
            seenSlugs.add(item.slug);
            out.push(item);
        }
        return out;
    }

    function getDirectoryContainer(items) {
        if (!items || items.length === 0) return null;
        const counts = new Map();
        for (const it of items) {
            const p = it.el.parentElement;
            if (p) counts.set(p, (counts.get(p) || 0) + 1);
        }
        let best = null;
        let bestCount = 0;
        for (const [parent, count] of counts) {
            if (count > bestCount) { best = parent; bestCount = count; }
        }
        return best;
    }

    // =========================================================================
    // AUTO-SORT DIRECTORY (Default: Largest File First — 'size-desc')
    // =========================================================================
    function sortDirectoryItems(mode = currentSortMode) {
        const validMode = SORT_MODES.includes(mode) ? mode : 'size-desc';
        currentSortMode = validMode;
        storeWrite(STORAGE_KEYS.sortMode, validMode);

        const items = collectDirectoryItems();
        if (items.length < 2) return items;
        const container = getDirectoryContainer(items);
        if (!container) return items;

        const sortable = items.filter((it) => it.el.parentElement === container);
        sortable.sort((a, b) => {
            if (validMode === 'size-desc') return (b.sizeBytes - a.sizeBytes) || a.name.localeCompare(b.name);
            if (validMode === 'size-asc') return (a.sizeBytes - b.sizeBytes) || a.name.localeCompare(b.name);
            if (validMode === 'name-asc') return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
            if (validMode === 'name-desc') return b.name.localeCompare(a.name, undefined, { numeric: true, sensitivity: 'base' });
            return a.origIdx - b.origIdx;
        });

        const frag = document.createDocumentFragment();
        for (const it of sortable) frag.appendChild(it.el);
        container.appendChild(frag);
        refreshBulkListIfOpen();
        return sortable;
    }

    function cycleSortMode() {
        const idx = SORT_MODES.indexOf(currentSortMode);
        const next = SORT_MODES[(idx + 1) % SORT_MODES.length];
        sortDirectoryItems(next);
        const sel = document.getElementById('psi-fs-sort-select');
        if (sel) sel.value = next;
        showToast(`Sorted: ${SORT_LABELS[next]}`, 2500);
        return next;
    }

    // =========================================================================
    // VISITED VISUALS (Dim / Hide / Show + per-card badge & unmark button)
    // =========================================================================
    function applyVisitedVisuals() {
        const items = collectDirectoryItems();
        for (const item of items) {
            const card = item.el;
            const vis = isVisited(item.slug);
            card.classList.toggle('psi-fs-visited', vis);
            card.classList.toggle('psi-fs-mode-dim', vis && currentVisitedMode === 'dim');
            card.classList.toggle('psi-fs-mode-hide', vis && currentVisitedMode === 'hide');

            if (!card.dataset.fsVisitedBound) {
                card.dataset.fsVisitedBound = '1';
                card.addEventListener('click', (e) => {
                    if (e.target && e.target.closest('.psi-unmark-glyph')) return;
                    addVisited(item.slug);
                });
                card.addEventListener('auxclick', (e) => {
                    if (e.button === 1) addVisited(item.slug);
                });
            }

            if (!card.querySelector('.psi-fs-visited-badge')) {
                if (getComputedStyle(card).position === 'static') card.style.position = 'relative';
                card.appendChild($el('span', { class: 'psi-fs-visited-badge' }, '✓ VISITED'));
            }
            if (!card.querySelector('.psi-unmark-glyph')) {
                const unmarkBtn = $el('button', {
                    type: 'button',
                    class: 'psi-unmark-glyph',
                    title: 'Restore / Unmark visited',
                    'aria-label': 'Unmark visited',
                    onclick: (e) => {
                        e.preventDefault();
                        e.stopImmediatePropagation();
                        unmarkVisited(item.slug);
                        showToast(`Restored: ${item.name}`, 2200);
                    },
                }, '↺');
                card.appendChild(unmarkBtn);
            }
        }
    }

    // =========================================================================
    // AUTO-LOAD ALL DIRECTORY PAGES (Filester ?page=N pagination — idempotent)
    // =========================================================================
    let pageLoadState = { running: false, loaded: 1, totalDetected: 1, abortCtl: null };

    function findNextPageUrl(doc, currentUrl) {
        // 1. Filester native next arrow: <a href="?page=2" class="page-link">→</a>
        const links = [...doc.querySelectorAll('a.page-link[href*="page="], a[rel="next"][href*="page="], .pagination a[href*="page="]')];
        for (const a of links) {
            const txt = (a.textContent || '').trim();
            if (txt === '→' || txt === '›' || txt === '»' || /^next$/i.test(txt) || a.getAttribute('rel') === 'next') {
                const href = a.getAttribute('href');
                if (href) return new URL(href, currentUrl).href;
            }
        }
        // 2. Fallback: numeric page = currentPage + 1
        const curNum = parseInt(new URL(currentUrl).searchParams.get('page') || '1', 10) || 1;
        for (const a of links) {
            const href = a.getAttribute('href');
            if (!href) continue;
            const u = new URL(href, currentUrl);
            const p = parseInt(u.searchParams.get('page') || '0', 10);
            if (p === curNum + 1) return u.href;
        }
        return null;
    }

    function detectMaxPageNumber(doc, currentUrl) {
        let maxP = parseInt(new URL(currentUrl).searchParams.get('page') || '1', 10) || 1;
        for (const a of doc.querySelectorAll('a.page-link[href*="page="], .pagination a[href*="page="]')) {
            const href = a.getAttribute('href');
            if (!href) continue;
            const p = parseInt(new URL(href, currentUrl).searchParams.get('page') || '0', 10);
            if (p > maxP) maxP = p;
        }
        return maxP;
    }

    async function autoLoadAllPages(manualTrigger = false) {
        if (pageLoadState.running) {
            if (manualTrigger && pageLoadState.abortCtl) {
                pageLoadState.abortCtl.abort();
                showToast('Directory page loading stopped by operator.', 3000);
            }
            return { loaded: pageLoadState.loaded, added: 0, stopped: true };
        }

        const startUrl = window.location.href;
        const firstNext = findNextPageUrl(document, startUrl);
        if (!firstNext) {
            if (manualTrigger) showToast('All directory pages are already loaded (single page).', 2500);
            return { loaded: 1, added: 0, stopped: false };
        }

        const initialItems = collectDirectoryItems(document);
        const container = getDirectoryContainer(initialItems);
        if (!container) {
            console.warn('[Ψ-Filester] Pagination detected but no directory container found.');
            return { loaded: 1, added: 0, stopped: false };
        }

        const seenSlugs = new Set(initialItems.map((i) => i.slug));
        const visitedUrls = new Set([startUrl]);
        const ctl = new AbortController();
        pageLoadState = {
            running: true,
            loaded: 1,
            totalDetected: detectMaxPageNumber(document, startUrl),
            abortCtl: ctl,
        };
        updateHudCounters();

        let nextUrl = firstNext;
        let totalAdded = 0;
        let failedPages = 0;

        try {
            while (nextUrl && !visitedUrls.has(nextUrl) && pageLoadState.loaded < MAX_AUTO_PAGES) {
                if (ctl.signal.aborted) break;
                visitedUrls.add(nextUrl);

                let html = null;
                const reqCtl = new AbortController();
                const onOuterAbort = () => reqCtl.abort();
                ctl.signal.addEventListener('abort', onOuterAbort, { once: true });
                const timer = setTimeout(() => reqCtl.abort(), PROBE_TIMEOUT_MS);
                try {
                    const res = await origFetch(nextUrl, { credentials: 'same-origin', signal: reqCtl.signal });
                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                    html = await res.text();
                } catch (err) {
                    if (ctl.signal.aborted) break;
                    failedPages++;
                    console.warn(`[Ψ-Filester] Failed to fetch directory page ${nextUrl}:`, err);
                    showToast(`Page load stopped on error (${err.message || err}) after ${pageLoadState.loaded} page(s).`, 4500);
                    break;
                } finally {
                    clearTimeout(timer);
                    ctl.signal.removeEventListener('abort', onOuterAbort);
                }

                if (!html) break;
                const doc = parseHtmlDoc(html);
                const maxP = detectMaxPageNumber(doc, nextUrl);
                if (maxP > pageLoadState.totalDetected) pageLoadState.totalDetected = maxP;

                const pageCards = findDirectoryCards(doc);
                const frag = document.createDocumentFragment();
                let pageAdded = 0;
                for (const rawCard of pageCards) {
                    const slug = extractSlugFromEl(rawCard);
                    if (!slug || seenSlugs.has(slug)) continue;
                    seenSlugs.add(slug);
                    const adopted = document.importNode(rawCard, true);
                    extractFileItem(adopted);
                    frag.appendChild(adopted);
                    pageAdded++;
                    totalAdded++;
                }
                if (pageAdded > 0) {
                    container.appendChild(frag);
                    sortDirectoryItems(currentSortMode);
                    applyVisitedVisuals();
                    injectLiberatorGlyphs();
                }

                pageLoadState.loaded++;
                updateHudCounters();
                nextUrl = findNextPageUrl(doc, nextUrl);
            }

            if (nextUrl && pageLoadState.loaded >= MAX_AUTO_PAGES) {
                console.warn(`[Ψ-Filester] Hit MAX_AUTO_PAGES ceiling (${MAX_AUTO_PAGES}); remaining pages not loaded.`);
                showToast(`Reached ${MAX_AUTO_PAGES}-page safety cap (${totalAdded} files appended).`, 5000);
            } else if (!ctl.signal.aborted && failedPages === 0 && totalAdded > 0) {
                // Hide redundant pagination bar once every page is merged
                document.querySelectorAll('.pagination, nav[aria-label*="pag" i]').forEach((nav) => {
                    nav.dataset.fsMerged = '1';
                    nav.style.opacity = '0.35';
                });
                showToast(`Loaded ${pageLoadState.loaded} pages (+${totalAdded} files) · Sorted ${SORT_LABELS[currentSortMode]}`, 4000, true);
            }
        } finally {
            pageLoadState.running = false;
            pageLoadState.abortCtl = null;
            updateHudCounters();
            refreshBulkListIfOpen();
        }

        return { loaded: pageLoadState.loaded, added: totalAdded, stopped: ctl.signal.aborted };
    }

    // =========================================================================
    // GLYPH INJECTION — Universal (strict superset of v7.6.3)
    // =========================================================================
    function injectLiberatorGlyphs() {
        // Files / Media items
        document.querySelectorAll('[data-name][data-size], a[href*="/file/"], a[href*="/d/"], .file-item, [data-file-id], [data-slug], video').forEach((el) => {
            if (el.closest('#psi-fs-hud, #psi-fs-bulk-panel')) return;
            const wrapper = el.closest('[data-name][data-size], .file-item, div, figure, .item') || el.parentElement;
            if (!wrapper || wrapper.closest('#psi-fs-hud, #psi-fs-bulk-panel')) return;
            if (wrapper.querySelector('.psi-liberator-glyph')) return;

            const id = extractSlugFromEl(el) || extractSlugFromEl(wrapper);
            if (!id) return;

            const glyph = document.createElement('div');
            glyph.className = 'psi-liberator-glyph';
            glyph.textContent = el.tagName === 'VIDEO' || el.tagName === 'IMG' ? '▶' : '🔗';
            glyph.title = 'Extract Stream / Direct URL (Filester v2 API)';

            glyph.onclick = async (e) => {
                e.preventDefault(); e.stopImmediatePropagation();
                const saved = glyph.textContent;
                glyph.textContent = '⟳';

                const media = await resolveMedia(id, el.parentElement || el);
                const url = media && isDirectMediaUrl(media.streamUrl) ? media.streamUrl : '';
                if (!url) {
                    glyph.textContent = '✗';
                    setTimeout(() => { glyph.textContent = saved; }, 1500);
                    showToast(`Failed to resolve direct CDN/m3u8 URL for ${id} — play video or retry.`, 3500);
                    return;
                }
                addVisited(id);

                const ok = await copyText(url);
                glyph.textContent = ok ? '✓' : '✗';
                setTimeout(() => { glyph.textContent = saved; }, 1500);

                if (ok) {
                    showToast(`Copied ${isMediaPlaylist(url) ? 'm3u8' : 'CDN'} URL (${media.type})`, 2600, true);
                    console.log(`[Ψ-4NDR0666] Media liberated: ${url} (${media.type})`);
                }
            };

            if (getComputedStyle(wrapper).position === 'static') wrapper.style.position = 'relative';
            wrapper.appendChild(glyph);
        });

        // Folder items
        document.querySelectorAll('a[href*="/folder/"], a[href*="/f/"], .folder-item, [data-folder-id]').forEach((el) => {
            if (el.closest('#psi-fs-hud, #psi-fs-bulk-panel')) return;
            const w = el.closest('div') || el;
            if (!w || w.querySelector('.psi-folder-glyph')) return;

            const folderId = el.getAttribute('data-folder-id') || el.href?.match(/\/(?:folder|f)\/([^/?#]+)/)?.[1];
            if (!folderId) return;

            const fg = document.createElement('div');
            fg.className = 'psi-liberator-glyph psi-folder-glyph';
            fg.textContent = '📂';
            fg.title = 'Enumerate Folder';

            fg.onclick = async (e) => {
                e.preventDefault(); e.stopImmediatePropagation();
                console.log(`[Ψ-4NDR0666] Folder detected: ${folderId}`);
                const enumerated = await enumerateFolder(folderId);
                if (!enumerated) {
                    showToast(`Folder ${folderId}: API unavailable — open folder to auto-load all pages.`, 4000);
                } else {
                    showToast(`Folder ${folderId} enumerated to console table.`, 3000, true);
                }
            };

            if (getComputedStyle(w).position === 'static') w.style.position = 'relative';
            w.appendChild(fg);
        });
    }

    // =========================================================================
    // 3LECTRIC-GLASS HUD + BULK PANEL (Bunkr++ parity, zero innerHTML)
    // =========================================================================
    let bulkFilterText = '';
    let bulkSelected = new Set();
    let bulkAbortCtl = null;

    function updateHudCounters() {
        const statEl = document.getElementById('psi-fs-stats');
        const visBtn = document.getElementById('psi-fs-visited-btn');
        const loadBtn = document.getElementById('psi-fs-load-btn');
        const items = collectDirectoryItems();
        let visitedCount = 0;
        let totalBytes = 0;
        for (const it of items) {
            if (isVisited(it.slug)) visitedCount++;
            totalBytes += it.sizeBytes;
        }
        const hiddenCount = currentVisitedMode === 'hide' ? visitedCount : 0;
        if (statEl) {
            const pgStr = pageLoadState.totalDetected > 1
                ? ` · Pgs ${pageLoadState.loaded}/${pageLoadState.totalDetected}`
                : '';
            statEl.textContent = `Files: ${items.length} (${formatBytes(totalBytes)}) · Visited: ${visitedCount}${hiddenCount ? ` (${hiddenCount} hidden)` : ''}${pgStr}`;
        }
        if (visBtn) visBtn.textContent = `Visited: ${currentVisitedMode.toUpperCase()}`;
        if (loadBtn) loadBtn.textContent = pageLoadState.running ? `⏹ Loading (${pageLoadState.loaded}/${pageLoadState.totalDetected})` : '⬇ Load All Pages';
    }

    function refreshBulkListIfOpen() {
        const panel = document.getElementById('psi-fs-bulk-panel');
        if (panel && panel.classList.contains('psi-open')) renderBulkList();
    }

    function renderBulkList() {
        const listEl = document.getElementById('psi-fs-bulk-list');
        const countEl = document.getElementById('psi-fs-bulk-count');
        if (!listEl) return;
        listEl.replaceChildren();
        const q = bulkFilterText.trim().toLowerCase();
        const items = collectDirectoryItems().filter((it) => !q || it.name.toLowerCase().includes(q) || it.slug.toLowerCase().includes(q));
        for (const it of items) {
            const cb = $el('input', {
                type: 'checkbox',
                checked: bulkSelected.has(it.slug),
                onchange: () => {
                    if (cb.checked) bulkSelected.add(it.slug); else bulkSelected.delete(it.slug);
                    if (countEl) countEl.textContent = `${bulkSelected.size} selected / ${items.length} shown`;
                },
            });
            const row = $el('div', { class: 'psi-fs-row' },
                cb,
                $el('span', { class: 'psi-fs-row-name', title: it.name }, (isVisited(it.slug) ? '✓ ' : '') + it.name),
                $el('span', { class: 'psi-fs-row-size' }, formatBytes(it.sizeBytes)),
            );
            listEl.appendChild(row);
        }
        if (countEl) countEl.textContent = `${bulkSelected.size} selected / ${items.length} shown`;
    }

    async function runBulkResolve(action) {
        if (bulkAbortCtl) {
            bulkAbortCtl.abort();
            showToast('Bulk operation cancelled.', 2500);
            return;
        }
        const allItems = collectDirectoryItems();
        const targets = bulkSelected.size > 0
            ? allItems.filter((it) => bulkSelected.has(it.slug))
            : allItems.filter((it) => !isVisited(it.slug));
        if (targets.length === 0) {
            showToast('No items selected or unvisited for bulk action.', 3000);
            return;
        }
        const ctl = new AbortController();
        bulkAbortCtl = ctl;
        const statusEl = document.getElementById('psi-fs-bulk-status');
        const resolvedUrls = [];
        let done = 0;

        try {
            let cursor = 0;
            const worker = async () => {
                while (cursor < targets.length && !ctl.signal.aborted) {
                    const item = targets[cursor++];
                    const media = await resolveMedia(item.slug, item.el, { download: action === 'download' });
                    if (media && media.streamUrl && isDirectMediaUrl(media.streamUrl)) {
                        resolvedUrls.push(media.streamUrl);
                        addVisited(item.slug);
                        if (action === 'download' && !ctl.signal.aborted) {
                            const a = $el('a', { href: media.streamUrl, download: item.name, target: '_blank', rel: 'noopener', style: { display: 'none' } });
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            await new Promise((r) => setTimeout(r, 350));
                        }
                    }
                    done++;
                    if (statusEl) statusEl.textContent = `Resolved ${done}/${targets.length}…`;
                }
            };
            const workers = Array.from({ length: Math.min(BULK_CONCURRENCY, targets.length) }, worker);
            await Promise.all(workers);

            if (resolvedUrls.length === 0) {
                showToast('No direct CDN/m3u8 URLs could be resolved for selected items.', 3500);
            } else if (action === 'copy') {
                const ok = await copyText(resolvedUrls.join('\n'));
                showToast(ok ? `Copied ${resolvedUrls.length} direct URL(s).` : 'Clipboard write failed.', 3500, ok);
            } else if (action === 'download') {
                showToast(`Dispatched ${resolvedUrls.length} download(s).`, 3500, true);
            }
        } finally {
            bulkAbortCtl = null;
            if (statusEl) statusEl.textContent = 'Ready';
            refreshBulkListIfOpen();
        }
    }

    function initHudAndBulkPanel() {
        if (document.getElementById('psi-fs-hud')) return;
        const host = document.body || document.documentElement;
        if (!host) return;

        const sortSelect = $el('select', {
            id: 'psi-fs-sort-select',
            class: 'psi-fs-select',
            title: 'Sort directory files (S)',
            onchange: (e) => {
                sortDirectoryItems(e.target.value);
                showToast(`Sorted: ${SORT_LABELS[e.target.value] || e.target.value}`, 2200);
            },
        }, ...SORT_MODES.map((m) => $el('option', { value: m, selected: m === currentSortMode }, SORT_LABELS[m])));

        const hud = $el('div', { id: 'psi-fs-hud' },
            $el('span', { class: 'psi-fs-brand' }, `Ψ FILESTER++ v${SCRIPT_VERSION}`),
            $el('span', { id: 'psi-fs-stats', class: 'psi-fs-stat' }, 'Scanning…'),
            sortSelect,
            $el('button', {
                id: 'psi-fs-visited-btn', type: 'button', class: 'psi-fs-btn',
                title: 'Cycle visited mode: DIM → HIDE → SHOW (V)',
                onclick: () => cycleVisitedMode(),
            }, `Visited: ${currentVisitedMode.toUpperCase()}`),
            $el('button', {
                id: 'psi-fs-restore-btn', type: 'button', class: 'psi-fs-btn',
                title: 'Restore / unmark visited items in this folder (R)',
                onclick: () => restoreCurrentFolderVisited(),
            }, '↺ Restore'),
            $el('button', {
                id: 'psi-fs-load-btn', type: 'button', class: 'psi-fs-btn',
                title: 'Auto-load all remaining directory pages (L)',
                onclick: () => autoLoadAllPages(true),
            }, '⬇ Load All Pages'),
            $el('button', {
                id: 'psi-fs-bulk-btn', type: 'button', class: 'psi-fs-btn',
                title: 'Toggle Bulk Panel (B)',
                onclick: () => toggleBulkPanel(),
            }, '☰ Bulk'),
            $el('button', {
                type: 'button', class: 'psi-fs-btn',
                title: 'Copy m3u8 URLs only (M)',
                onclick: () => copyM3u8Urls(),
            }, '🎬 m3u8'),
            $el('button', {
                type: 'button', class: 'psi-fs-btn',
                title: 'Copy session URL ledger (U)',
                onclick: () => copyUrlLedger(),
            }, '📋 Ledger'),
        );

        const filterInput = $el('input', {
            type: 'text', class: 'psi-fs-input', placeholder: 'Filter files…',
            oninput: (e) => { bulkFilterText = e.target.value; renderBulkList(); },
        });

        const panel = $el('div', { id: 'psi-fs-bulk-panel' },
            $el('div', { class: 'psi-fs-panel-hdr' },
                $el('span', { style: { fontWeight: '700', color: '#67E8F9' } }, 'Ψ FILESTER++ BULK & VISITED CONSOLE'),
                $el('button', { type: 'button', class: 'psi-fs-btn psi-fs-btn--danger', onclick: () => toggleBulkPanel(false) }, '✕'),
            ),
            $el('div', { class: 'psi-fs-panel-bar' },
                filterInput,
                $el('button', {
                    type: 'button', class: 'psi-fs-btn',
                    onclick: () => { collectDirectoryItems().forEach((i) => bulkSelected.add(i.slug)); renderBulkList(); },
                }, 'All'),
                $el('button', {
                    type: 'button', class: 'psi-fs-btn',
                    onclick: () => { bulkSelected.clear(); collectDirectoryItems().filter((i) => !isVisited(i.slug)).forEach((i) => bulkSelected.add(i.slug)); renderBulkList(); },
                }, 'Unvisited'),
                $el('button', {
                    type: 'button', class: 'psi-fs-btn',
                    onclick: () => { bulkSelected.clear(); renderBulkList(); },
                }, 'None'),
                $el('button', {
                    type: 'button', class: 'psi-fs-btn',
                    onclick: () => runBulkResolve('copy'),
                }, 'Copy Direct Links'),
                $el('button', {
                    type: 'button', class: 'psi-fs-btn',
                    onclick: () => runBulkResolve('download'),
                }, 'Batch Download'),
                $el('button', {
                    type: 'button', class: 'psi-fs-btn',
                    onclick: () => {
                        if (_lastStreamUrl) { launchMpvProtocol(_lastStreamUrl); showToast('Dispatched last stream to MPV.', 3000, true); }
                        else showToast('No stream resolved yet — click a glyph first.', 3000);
                    },
                }, '▶ MPV'),
            ),
            $el('div', { id: 'psi-fs-bulk-list', class: 'psi-fs-panel-list' }),
            $el('div', { class: 'psi-fs-panel-ftr' },
                $el('span', { id: 'psi-fs-bulk-count', style: { color: '#94E2F5' } }, '0 selected'),
                $el('span', { id: 'psi-fs-bulk-status', style: { color: '#67E8F9' } }, 'Ready'),
                $el('div', { style: { display: 'flex', gap: '6px' } },
                    $el('button', {
                        type: 'button', class: 'psi-fs-btn',
                        onclick: async () => {
                            const ok = await copyText(exportVisitedRegistry());
                            showToast(ok ? 'Visited JSON copied to clipboard.' : 'Clipboard write failed.', 3000, ok);
                        },
                    }, 'Export Visited'),
                    $el('button', {
                        type: 'button', class: 'psi-fs-btn',
                        onclick: () => {
                            const raw = typeof prompt === 'function' ? prompt('Paste Filester++ visited JSON:') : null;
                            if (!raw) return;
                            try {
                                const res = importVisitedRegistry(raw);
                                showToast(`Imported ${res.added} visited slug(s)${res.skipped ? ` (${res.skipped} skipped)` : ''}.`, 3500, true);
                                renderBulkList();
                            } catch (err) {
                                showToast(`Import failed: ${err.message || err}`, 4000);
                            }
                        },
                    }, 'Import Visited'),
                ),
            ),
        );

        host.appendChild(hud);
        host.appendChild(panel);
        updateHudCounters();
    }

    function toggleBulkPanel(force) {
        const panel = document.getElementById('psi-fs-bulk-panel');
        if (!panel) return;
        const open = typeof force === 'boolean' ? force : !panel.classList.contains('psi-open');
        panel.classList.toggle('psi-open', open);
        if (open) renderBulkList();
    }

    // =========================================================================
    // HOTKEYS (__4NDR0_HOTKEY_BUS__ integrated + standalone fallback)
    // =========================================================================
    const _FS_KEYS = ['V', 'B', 'S', 'U', 'M', 'K', 'L', 'R'];
    let hotkeysBound = false;

    function bindHotkeys() {
        if (hotkeysBound) return;
        hotkeysBound = true;
        const busInit = ((typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.__4NDR0_HOTKEY_BUS__) || (typeof window !== 'undefined' && window.__4NDR0_HOTKEY_BUS__));
        if (busInit && typeof busInit.announce === 'function') {
            for (const k of _FS_KEYS) {
                busInit.announce({ script: 'Filester++', id: k, defaultCombo: k, scope: 'fixed' });
            }
        }
        const runAction = (k) => {
            if (k === 'V') cycleVisitedMode();
            else if (k === 'B') toggleBulkPanel();
            else if (k === 'S') cycleSortMode();
            else if (k === 'U') copyUrlLedger();
            else if (k === 'M') copyM3u8Urls();
            else if (k === 'K') {
                const u = latestPlaylistFromLedger() || _lastStreamUrl;
                if (u && isDirectMediaUrl(u)) { launchMpvProtocol(u); showToast('Dispatched stream to MPV.', 3000, true); }
                else showToast('No stream captured yet — click a glyph first.', 3000);
            }
            else if (k === 'L') autoLoadAllPages(true);
            else if (k === 'R') restoreCurrentFolderVisited();
        };
        document.addEventListener('keydown', (e) => {
            if (e.repeat || e.isComposing) return;
            const t = e.target;
            if (t && (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable)) return;

            const bus = ((typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.__4NDR0_HOTKEY_BUS__) || (typeof window !== 'undefined' && window.__4NDR0_HOTKEY_BUS__));
            const ov = (bus && typeof bus.getOverrides === 'function') ? bus.getOverrides() : null;
            if (ov && typeof bus.matchesEvent === 'function') {
                for (const k of _FS_KEYS) {
                    if (Object.prototype.hasOwnProperty.call(ov, `Filester++::${k}`) && bus.matchesEvent(e, 'Filester++', k, k)) {
                        e.preventDefault();
                        runAction(k);
                        return;
                    }
                }
            }
            if (e.ctrlKey || e.altKey || e.metaKey) return;
            const up = String(e.key || '').toUpperCase();
            if (!_FS_KEYS.includes(up)) return;
            if (ov && Object.prototype.hasOwnProperty.call(ov, `Filester++::${up}`)) return;
            e.preventDefault();
            runAction(up);
        });
    }

    // =========================================================================
    // BOOTSTRAP (idempotent, throttled observer, auto-load + largest-first sort)
    // =========================================================================
    let rescanTimer = null,
        bodyWaitTries = 0,
        bootstrapped = false;

    function scheduleRescan() {
        if (rescanTimer) return;
        rescanTimer = setTimeout(() => {
            rescanTimer = null;
            injectLiberatorGlyphs();
            applyVisitedVisuals();
            updateHudCounters();
        }, 400);
    }

    function bootstrap() {
        if (bootstrapped) return;
        if (!document.body) {
            if (++bodyWaitTries > 100) {
                console.warn('[Ψ-4NDR0666] document.body never appeared — Liberator stood down (non-HTML frame).');
                return;
            }
            return setTimeout(bootstrap, 100);
        }
        bootstrapped = true;

        console.log(`[Ψ-4NDR0666] Filester++ v${SCRIPT_VERSION} online — auto-load, largest-first sort, visited tracking & v2 ticket resolver`);

        // Mark single-file asset visits automatically
        const singleMatch = window.location.pathname.match(/^\/(?:d|file)\/([^/?#]+)/);
        if (singleMatch) addVisited(singleMatch[1]);

        initHudAndBulkPanel();
        sortDirectoryItems(currentSortMode);
        applyVisitedVisuals();
        injectLiberatorGlyphs();
        bindHotkeys();

        if (autoLoadPagesEnabled && /^\/(?:f|folder)\//i.test(window.location.pathname)) {
            autoLoadAllPages(false);
        }

        new MutationObserver(scheduleRescan)
            .observe(document.body, { childList: true, subtree: true });

        GM_registerMenuCommand('📊 Dump Media Cache', () => {
            console.table(Object.fromEntries(mediaCache));
        });
        GM_registerMenuCommand('⬇ Load All Directory Pages', () => { autoLoadAllPages(true); });
        GM_registerMenuCommand(`🔁 Toggle Auto-Load Pages (now: ${autoLoadPagesEnabled ? 'ON' : 'OFF'})`, () => {
            autoLoadPagesEnabled = !autoLoadPagesEnabled;
            storeWrite(STORAGE_KEYS.autoLoadPages, String(autoLoadPagesEnabled));
            showToast(`Auto-Load Pages: ${autoLoadPagesEnabled ? 'ON' : 'OFF'}`, 3000, true);
        });
        GM_registerMenuCommand('🎬 Copy m3u8 URLs Only', copyM3u8Urls);
        GM_registerMenuCommand('📋 Copy URL Ledger (m3u8 + CDN)', copyUrlLedger);
        GM_registerMenuCommand('↺ Restore Visited in Current Folder', () => { restoreCurrentFolderVisited(); });
        GM_registerMenuCommand('🗑 Clear ALL Visited History', () => {
            _visitedCache = {};
            storeDelete(STORAGE_KEYS.visited);
            applyVisitedVisuals();
            updateHudCounters();
            showToast('Cleared all Filester++ visited history.', 3000);
        });

        // Frozen diagnostic/test surface for isolated unit verification
        try {
            const target = (typeof unsafeWindow !== 'undefined' && unsafeWindow) ? unsafeWindow : window;
            Object.defineProperty(target, '__4NDR0_FILESTER__', {
                value: Object.freeze({
                    version: SCRIPT_VERSION,
                    parseSizeToBytes,
                    formatBytes,
                    buildV2TicketUrl,
                    extractFileItem,
                    collectDirectoryItems,
                    sortDirectoryItems,
                    autoLoadAllPages,
                    addVisited,
                    unmarkVisited,
                    isVisited,
                    setVisitedMode,
                    cycleVisitedMode,
                    restoreCurrentFolderVisited,
                    exportVisitedRegistry,
                    importVisitedRegistry,
                    isMediaPlaylist,
                    isThumbnailUrl,
                    isApiEndpointUrl,
                    isDirectMediaUrl,
                    sniffResponseBodyText,
                    latestPlaylistFromLedger,
                    extractSlugFromEl,
                    recordLedger,
                    getUrlLedger: () => Array.from(urlLedger.keys()),
                    resolveMedia,
                    enumerateFolder,
                    copyUrlLedger,
                    copyM3u8Urls,
                }),
                configurable: true,
                enumerable: false,
                writable: false,
            });
        } catch (_) { /* frozen realm */ }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootstrap);
    } else {
        bootstrap();
    }
})();
