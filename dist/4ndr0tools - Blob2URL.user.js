// ==UserScript==
// @name         4ndr0tools - Blob2URL
// @namespace    https://github.com/4ndr0666/userscripts
// @version      7.3.2
// @author       4ndr0666
// @description  Universal blob exfiltration, universal media URL sniffer + wire capture + URL vault (Alt+Shift+V), interactive asset sniffing, CSP/CORS bypass.
// @license      MIT
// @downloadURL  https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20Blob2URL.user.js
// @updateURL    https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20Blob2URL.user.js
// @icon         data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%20fill%3D%22none%22%20stroke%3D%22%2300E5FF%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M%2064%2C12%20A%2052%2C52%200%201%201%2063.9%2C12%20Z%22%20stroke-dasharray%3D%2221.78%2021.78%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M%2064%2C20%20A%2044%2C44%200%201%201%2063.9%2C20%20Z%22%20stroke-dasharray%3D%2210%2010%22%20stroke-width%3D%221.5%22%20opacity%3D%220.7%22%2F%3E%3Cpath%20d%3D%22M64%2030%20L91.3%2047%20L91.3%2081%20L64%2098%20L36.7%2081%20L36.7%2047%20Z%22%2F%3E%3Ctext%20x%3D%2264%22%20y%3D%2267%22%20text-anchor%3D%22middle%22%20dominant-baseline%3D%22middle%22%20fill%3D%22%2300E5FF%22%20stroke%3D%22none%22%20font-size%3D%2256%22%20font-weight%3D%22700%22%20font-family%3D%22Cinzel%20Decorative%2C%20serif%22%3E%CE%A8%3C%2Ftext%3E%3C%2Fsvg%3E
// @match        *://*/*
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @grant        GM_setClipboard
// @grant        GM_xmlhttpRequest
// @grant        GM_download
// @connect      *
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

// 7.3.1 (suite v1.18.0, WO-01 round 10): registry-truth pair from the rotation
// audit — IG.autoSaved (the instagram.com auto-download dedupe Set) is now
// bounded at 500 with FIFO eviction mirroring merge()'s entries/index cap,
// closing the one unbounded registry in the script (10b-F13); the boot
// banner stamps the live version (blob2url_v7.3.1_ONLINE — it still reported
// v7.1 against @version 7.3.0, 10b-F14).


/* ═══ SUITE PROMOTION 7.0.0 ═══════════════════════════════════════════
 * Blob2URLBETA v6.5 promoted: SUPerset gap mitigation (G1..G3) + IG vault render — strict superset of stable v6.3.
 * Retired duplicate: 4ndr0tools - Blob2URL.user.js (uninstall it; this script is its superset).
 * Built by the 4ndr0666tools consolidation (canon assembly, GUP v5.3).
 * ═══════════════════════════════════════════════════════════════════════ */

/* ═══ v7.2.0 — suite v1.4.3 TT render class fix (live-proven) ═══
   tt-smoke (tools/tt-smoke.mjs) caught the vault panels DEAD on any
   require-trusted-types-for host: both render() paths assigned innerHTML,
   so the universal URL vault + IG vault could not open — "Failed to set the
   'innerHTML' property on 'Element': This document requires 'TrustedHTML'
   assignment". The renders are now createElement builders (shared el /
   panelHead / glyphEl helpers; the Ψ glyph is createElementNS geometry, the
   CONFIG.glyph string is retired), row buttons carry their payloads through
   setAttribute, and clean()'s textarea innerHTML entity-decode idiom is a
   string decoder (decodeEntities). Escaping discipline is now structural:
   textContent + setAttribute — no HTML assembly anywhere in the panels.

/* ═══ v7.1.3 — suite v1.4.3 NetHook round ═══
   The universal wire capture now subscribes to the shared kernel/net.js singleton
   (build-inlined) instead of installing its own fetch/XHR property wraps. One wrap
   per realm, every response body read once and fanned out to all suite subscribers
   (this vault + the IG module's ingest on instagram.com; LinkMasterΨ's IG harvester
   rides the same hub — the v7.1.2 + LMΨ 6.2.2 co-install read every body twice).
   4 MB per-body cap and res.ok gating preserved from the v7.1.2 wrap. The IG
   module's own deferred net-hook is removed as redundant (vault feed covers it).
   TT-immunity unchanged (no string-sink sites added; parse path untouched).

/* ═══ v6.5 — SUPerset gap mitigation (GUP v5.3 audit; strictly additive, zero regressions) ═══
   G1  Page-context fetch() fallback transport is now hard-bounded by a 45s AbortController
       timeout with timer reclamation on every terminal path — v6.4 could hang forever on a
       stalled cross-origin response, permanently locking the extract button (busy) and every
       IG inFlight entry. The privileged GM transport remains first; the CSP/CORS bypass
       posture is unchanged.
   G2  GM_download terminal failures (onerror/ontimeout) now escalate to the same-origin
       blob: anchor transport — v6.4 only reached the anchor path when a manager lacked the
       API entirely, leaving managers whose GM_download rejects blob: URLs with a dead
       download path. Object-URL revocation still runs on every terminal path.
   G3  The IG vault renders every retained entry (bounded by the 500-entry cap) — v6.4
       sliced rendering to the newest 100, leaving entries 101+ in state but unreachable
       from any UI action.
   G4  The MutationObserver now also watches media-URL attribute mutations
       (src/href/data/srcset/poster, childList fallback retained): a blob: source assigned
       AFTER element insertion (no structural mutation) is hooked within one debounced scan.
       The 100ms debounce — the v6.2 anti-thrash guarantee — is untouched.
   G5  route2() now dedupes within a batch (mirroring ingest()'s net semantics): one DOM
       sweep previously emitted one vault entry per regex OCCURRENCE, so every .mp4 present
       as element attribute + mounted-button title + inline script text (3+ occurrences)
       yielded duplicate vault rows — violating the "dedupe semantics preserved 1:1"
       guarantee for the ig_extract.py port.
   Every v6.1–v6.4 guarantee — privileged-first transports, button UX, MIME/magic-byte
   extension resolution, leak-free download lifecycle, sniffer semantics, hotkeys, per-frame
   operation, duplicate-injection sentinel, IG module routes/ordering/autosave-once, manager
   portability guards, both menu commands — is intact.
*/

/* ═══ v6.4 — 3LECTRIC-GLASS RESKIN + GLYPH BRANDING (aesthetic-only; zero logic touched) ═══
   01  UI realigned to the 4NDR0666OS "3lectric-Glass" GTK3 spec: matrix-green-on-black is
       retired for the alpha-composited glass stack — window rgba(10,19,26,0.72), headerbar
       0.95, controls 0.65, panels 0.55 — with backdrop-filter blur as the web stand-in for
       the RGBA compositor pipeline, containment borders, spatial glows, and the mandated
       150ms ease-in-out transitions on every interactive node. The spec's universal `*`
       reset is deliberately NOT ported (it would restyle host pages); the paradigm is
       scoped to .psi-* nodes only.
   02  Colorimetry: Electric Cyan #00E5FF primary, #67E8F9 hover/highlight, #ff0055
       destructive surfaces (Ψ_ERR, vault close), #ffffff reserved for active/critical
       text; console log chrome follows the same matrix.
   03  Typography: "JetBrains Mono", monospace on all data surfaces; "Orbitron", sans-serif
       weight 700 reserved for the vault header title (spec display font). Strict 0px
       button brutalism, 4px glass-panel geometry, spec scrollbar trough/slider mapping.
   04  Branding: the 4ndr0666 splash glyph (dashed orbit rings, hex shell, Ψ core) ships as
       an inline SVG in the IG vault header and as the @icon data-URI rendered by
       userscript manager dashboards; extract-button labels and menu prefixes keep the Ψ
       sigil. Glyph strokes bind to the spec's Electric Cyan.
   05  Vault header rebuilt as a headerbar (glyph + title + subtitle + controls);
       AUTOSAVE latches to the switch:checked cyan flood; the empty state renders as the
       spec's white-bold notification label. Logic, hotkeys, observers, transports, and
       the extraction pipeline are untouched — every v6.2/v6.3 guarantee holds.
*/

/* ═══ v6.2/v6.3 — superset gap mitigation + IG auto-extract (strictly additive; zero regressions) ═══
   01  Per-document injection sentinel: a second copy of the script (dual install, re-exec)
       aborts before registering any UI, hotkeys, or observers.
   02  hardenedFetch error surface completed: onerror/ontimeout/onabort wired, 45s timeout,
       HTTP status validation (status 0 tolerated for opaque blob: responses), and a
       page-context fetch() fallback transport — the privileged transport stays first, so
       the CSP/CORS bypass is preserved and only failure escalates to the fallback.
   03  GM_download lifecycle completed: onerror/ontimeout handlers, 60s timeout, object-URL
       revocation on every terminal path (v6.1 leaked the URL on failure), anchor-click
       fallback for managers without GM_download.
   04  MIME map extended 6 → 50 types; unknown types derive an extension from the subtype;
       untyped blobs go through a magic-byte sniffer (PNG/JPG/GIF/PDF/WEBP/WAV/AVI/MP4/MOV/
       M4A/AVIF/HEIC/MKV/MP3/OGG/FLAC/ZIP/GZ/BMP/ICO/SVG) before the .bin terminal fallback.
   05  Filenames salted with 4 random chars — rapid extractions can no longer collide.
   06  Extract buttons hardened: type="button" (cannot submit an ancestor form), in-flight
       click lock, self-reverting state labels, safe insertion with appendChild fallback,
       and <source> elements now mount their control after the host <video|audio|picture>
       so it is actually visible and clickable (v6.1 dropped it inside the container).
   07  deploy(): selector extended with iframe/embed/object; supplementary sweep catches
       currentSrc blob URLs that attribute selectors cannot see (MSE-style sources);
       observer re-scans debounced 100ms so mutation-storm SPAs stop thrashing; bootstrap
       is body-ready so document-start execution also survives.
   08  URL resolution unified in resolveMediaUrl(): currentSrc → href → src → data → first
       srcset entry → computed background-image, with non-string candidates filtered
       (v6.1 could throw on SVG anchors exposing SVGAnimatedString).
   09  Sniffer hardened: self-healing mask when host pages rewrite <body>, passive
       mousemove, ESC exits, Enter no longer hijacks editable contexts (v6.1 broke form
       submission while sniffing), blob: captures also drive the full extraction pipeline
       (a raw blob: URL pasted off-page is inert — the file is the actionable artifact),
       clipboard writes fall back to navigator.clipboard/execCommand.
   10  Hotkeys: Alt+S (sniffer; now Alt+B after the v7.1.1 census round) is case-insensitive with modifier/IME/repeat guards and listens in
       the capture phase so page handlers cannot swallow it first.
   11  Manager portability guards for GM_addStyle/GM_setClipboard/GM_download/
       GM_registerMenuCommand with in-page fallbacks — graceful degradation instead of a
       crash on managers lacking the grants.
   12  New command "Ψ: Copy All Discovered Blob URLs" (deduped, newline-joined).
   13  Instagram auto-extract module — faithful JS port of ig_extract.py (FINAL REVISION):
       Route 1 structural walk (video_versions progressive with min-type dedupe;
       video_dash_manifest DASH BaseURLs + FBQualityLabel via DOMParser) and Route 2
       regex fallback net over the surrogate-safe clean() chain (entity decode →
       surrogate pairs → \u singles → \/ \" unescape). Ordering + dedupe semantics
       preserved 1:1 (progressive sorted by type, labeled dash, fallback net).
   14  Live sources the CLI could never reach: best-effort page-context fetch/XHR
       response sniffing (unsafeWindow property wrap — no inline script, CSP-safe,
       fingerprint-masked toString), script[type="application/json"] scanning on every
       debounced re-scan, and a one-shot full-DOM Route 2 sweep. The session is already
       authenticated, so cookies/login-wall juggling is moot; --save maps to the vault
       SAVE/AUTOSAVE actions.
   15  Ψ IG VAULT panel (Alt+J / menu, instagram.com only; was Alt+I before the
       v7.1.1 census round): newest-first entries with
       per-URL SAVE/COPY, URL dedupe index, 500-entry cap, XSS-escaped rendering,
       RESCAN and AUTOSAVE toggle (auto-downloads the best progressive URL of each
       new capture, once per URL).
   16  IG CDN <video> elements get direct extract controls with click-time URL
       re-resolution (survives React element reuse); runExtraction/buildFileName gain
       an optional filename prefix — v6.2 default naming unchanged. Alt+I only binds
       on instagram.com so page shortcuts elsewhere are untouched.
   Superset check: every v6.1 feature — privileged fetch, button UX (labels/states/styles),
   mimeExt table, sniffer (mask/track/capture/toggle), deploy + MutationObserver + lock,
   both menu commands, Alt+S (now Alt+B after the v7.1.1 census round) / Enter hotkeys, per-frame operation, metadata — is intact.
*/

/* ═══ v7.1.0 — UNIVERSAL SNIFFER + URL VAULT (suite v1.3.0) ═════════════════
   The v6/v7 lineage was blob:-centric: outside instagram.com its discovery
   surface was a blob:-only element scan plus the interactive sniffer — as a
   “universal url sniffer and DOM scraper” that was structurally hit-or-miss.
   U1  UNIVERSAL VAULT (Alt+Shift+V, every site): one registry of every
       discovered media URL — DOM-scraped, wire-captured and sniffer-picked —
       with per-URL COPY / SAVE, COPY ALL and RESCAN. 500-entry cap, deduped.
   U2  WIRE CAPTURE: page-context fetch/XHR wraps (property wrap, CSP-safe,
       fingerprint-masked toString — the [14] technique, now universal)
       scan textual response bodies for media URLs (mp4/webm/m3u8/ts/m4s/
       mpd/mkv/mov/flac/jpg/webp/…), so URLs that only ever exist inside
       API/JSON payloads surface without opening devtools. On instagram.com
       the same wrap feeds the IG structural parser (single wrap, no double
       scanning).
   U3  DOM SCRAPE DEPTH: every deploy() sweep also registers element-resolved
       media URLs (video/audio/source/img/iframe/embed/object/anchor, plus
       the data-src lazy family) into the vault — the vault is always the
       complete answer even when no per-element button is mounted.
   U4  EXTRACT-BUTTON REACH: direct (non-blob) media files now mount Ψ_EXTRACT
       controls on A/V-bearing elements (video/audio/source/iframe/embed) —
       previously only IG CDN mp4s qualified. Images/anchors stay vault +
       sniffer territory (a button on every <img> on the internet was the
       v6 design boundary and it stands).
   Every v7.0 guarantee — privileged-first transports, IG module routes,
   vault autosave, G1–G5 mitigations — is intact; this is a strict superset.
*/

(function() {
    'use strict';

    // ──[01] Duplicate-injection sentinel (DOM-based: shared truth across sandbox modes) ──
    const SENTINEL = 'data-psi-blob2url-instance';
    const root = document.documentElement;
    if (!root || (root.hasAttribute && root.hasAttribute(SENTINEL))) return;
    try { root.setAttribute(SENTINEL, String(Date.now())); } catch (_) { console.debug('B2U interceptor:', _);}

    const SCRIPT_ID = 'Ψ-blob2url';
    const log = (m) => console.log(`%c[${SCRIPT_ID}] %c${m}`, "color: #00E5FF; font-weight: bold;", "color: #67E8F9;");

    const CONFIG = {
        styles: `
            /* ═══ 3LECTRIC-GLASS PARADIGM — web port of the 4NDR0666OS GTK3 spec ═══
               base rgba(10,19,26,α) glass · #00E5FF primary · #67E8F9 hover · #ff0055 purge
               all interactive nodes: transition all 150ms ease-in-out (spec §2.2) */

            .psi-btn { margin-left:8px; padding:3px 10px; color:#00E5FF; background:rgba(10,19,26,0.65); border:1px solid rgba(0,229,255,0.4); border-radius:0; cursor:crosshair; z-index:2147483647; font-family:"JetBrains Mono", monospace; font-size:10px; font-weight:bold; text-transform:uppercase; white-space:nowrap; backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px); transition:all 150ms ease-in-out; }
            .psi-btn:hover { background:rgba(0,229,255,0.2); border-color:#00E5FF; box-shadow:0 0 20px rgba(0,229,255,0.5); color:#67E8F9; }
            .psi-btn:active { background:rgba(0,229,255,0.3); color:#ffffff; }
            .psi-btn.loading { background:rgba(10,19,26,0.55); color:rgba(0,229,255,0.55); border-color:rgba(0,229,255,0.25); box-shadow:none; }
            .psi-btn.success { background:rgba(0,229,255,0.3); border-color:#00E5FF; color:#ffffff; box-shadow:0 0 20px rgba(0,229,255,0.5); }
            .psi-btn.fail { background:rgba(255,0,85,0.3); border-color:#ff0055; color:#ffffff; box-shadow:0 0 25px #ff0055; }

            .psi-sniff-mask { background:rgba(0,229,255,0.1); border:1px solid #00E5FF; box-shadow:0 0 12px rgba(0,229,255,0.8); position:fixed; z-index:10000; pointer-events:none; }

            .psi-ig-panel { position:fixed; right:12px; bottom:12px; max-width:440px; max-height:46vh; overflow-y:auto; background:rgba(10,19,26,0.72); border:1px solid rgba(0,229,255,0.2); border-radius:4px; box-shadow:0 0 40px rgba(0,229,255,0.15); color:#00E5FF; font-family:"JetBrains Mono", monospace; font-size:10px; z-index:2147483647; backdrop-filter:blur(10px) saturate(130%); -webkit-backdrop-filter:blur(10px) saturate(130%); scrollbar-width:thin; scrollbar-color:#00E5FF rgba(0,0,0,0.4); }
            .psi-ig-panel::-webkit-scrollbar { width:8px; height:8px; }
            .psi-ig-panel::-webkit-scrollbar-track { background:rgba(0,0,0,0.4); }
            .psi-ig-panel::-webkit-scrollbar-thumb { background:#00E5FF; border-radius:0; }
            .psi-ig-panel::-webkit-scrollbar-thumb:hover { background:#67E8F9; }

            .psi-ig-head { position:sticky; top:0; z-index:5; display:flex; align-items:center; flex-wrap:wrap; gap:6px; background:rgba(10,19,26,0.95); border-bottom:2px solid #00E5FF; border-radius:3px 3px 0 0; padding:6px 8px; color:#00E5FF; }
            .psi-glyph { width:20px; height:20px; flex:0 0 auto; display:block; }
            .psi-ig-title { font-family:"Orbitron", sans-serif; font-size:14px; font-weight:700; color:#67E8F9; letter-spacing:1px; }
            .psi-ig-sub { font-family:"JetBrains Mono", monospace; font-size:9px; color:rgba(0,229,255,0.7); margin-right:auto; }
            .psi-ig-entry { border-bottom:1px solid rgba(0,229,255,0.15); padding:4px 7px; }
            .psi-ig-tag { font-weight:bold; color:#00E5FF; }
            .psi-ig-code { color:#67E8F9; margin-left:6px; }
            .psi-ig-url { color:rgba(0,229,255,0.7); word-break:break-all; margin:2px 0 3px 0; }
            .psi-ig-empty { color:#ffffff; font-weight:bold; }
            .psi-ig-act { margin:1px 4px 0 0; padding:2px 7px; color:#00E5FF; background:rgba(10,19,26,0.55); border:1px solid rgba(0,229,255,0.4); border-radius:0; cursor:pointer; font-family:"JetBrains Mono", monospace; font-size:9px; font-weight:bold; text-transform:uppercase; transition:all 150ms ease-in-out; }
            .psi-ig-act:hover { background:rgba(0,229,255,0.2); border-color:#00E5FF; color:#67E8F9; box-shadow:0 0 20px rgba(0,229,255,0.5); }
            .psi-ig-act:active { background:rgba(0,229,255,0.3); color:#ffffff; }
            .psi-ig-head .psi-ig-act { margin:0; }
            .psi-ig-act.psi-ig-on { background:rgba(0,229,255,0.2); border-color:#00E5FF; color:#ffffff; box-shadow:0 0 12px rgba(0,229,255,0.8); }
            .psi-ig-act.psi-ig-close { border-color:#ff0055; color:#ff0055; }
            .psi-ig-act.psi-ig-close:hover { background:rgba(255,0,85,0.3); border-color:#ff0055; color:#ffffff; box-shadow:0 0 25px #ff0055; }
        `,
        labels: { init: "Ψ_EXTRACT", load: "Ψ_PROC...", win: "Ψ_DONE", fail: "Ψ_ERR" },
        mimeExt: {
            // v6.1 set (preserved)
            'video/mp4':'.mp4', 'video/webm':'.webm',
            'image/png':'.png', 'image/jpeg':'.jpg', 'image/webp':'.webp',
            'application/pdf':'.pdf',
            // v6.2 coverage
            'video/quicktime':'.mov', 'video/x-matroska':'.mkv', 'video/x-msvideo':'.avi',
            'video/ogg':'.ogv', 'video/mp2t':'.ts', 'video/3gpp':'.3gp', 'video/x-flv':'.flv',
            'image/gif':'.gif', 'image/svg+xml':'.svg', 'image/bmp':'.bmp', 'image/tiff':'.tiff',
            'image/avif':'.avif', 'image/apng':'.png', 'image/x-icon':'.ico',
            'image/vnd.microsoft.icon':'.ico', 'image/heic':'.heic', 'image/heif':'.heif',
            'audio/mpeg':'.mp3', 'audio/mp4':'.m4a', 'audio/x-m4a':'.m4a', 'audio/aac':'.aac',
            'audio/ogg':'.ogg', 'audio/wav':'.wav', 'audio/x-wav':'.wav', 'audio/webm':'.weba',
            'audio/flac':'.flac',
            'text/plain':'.txt', 'text/csv':'.csv', 'text/html':'.html', 'text/css':'.css',
            'text/javascript':'.js', 'application/json':'.json', 'application/xml':'.xml',
            'application/rtf':'.rtf', 'application/zip':'.zip', 'application/gzip':'.gz',
            'application/x-tar':'.tar', 'application/x-7z-compressed':'.7z',
            'application/wasm':'.wasm',
            'font/woff':'.woff', 'font/woff2':'.woff2', 'font/ttf':'.ttf', 'font/otf':'.otf'
        }
    };

    // ──[11] Style injection with manager fallback ──
    const injectStyles = (css) => {
        try {
            if (typeof GM_addStyle === 'function') { GM_addStyle(css); return; }
        } catch (_) { console.debug('B2U interceptor:', _);}
        try {
            const s = document.createElement('style');
            s.textContent = css;
            (document.head || document.documentElement).appendChild(s);
        } catch (_) { console.debug('B2U interceptor:', _);}
    };
    injectStyles(CONFIG.styles);

    // ──[11] Clipboard with escalation chain (GM → async API → execCommand) ──
    const fallbackCopy = (text) => {
        try {
            const ta = document.createElement('textarea');
            ta.value = String(text);
            ta.setAttribute('readonly', '');
            ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;pointer-events:none;';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            ta.remove();
            return !!ok;
        } catch (_) { return false; }
    };
    const copyText = (text) => new Promise((resolve) => {
        try {
            if (typeof GM_setClipboard === 'function') { GM_setClipboard(String(text)); resolve(true); return; }
        } catch (_) { console.debug('B2U interceptor:', _);}
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(String(text)).then(() => resolve(true), () => resolve(fallbackCopy(text)));
            return;
        }
        resolve(fallbackCopy(text));
    });

    /* v7.1.2 (suite v1.4.2 TT class fix): Blob2URL is universal-scope
     * (wildcard match), so the DASH-manifest parse must survive
     * require-trusted-types-for 'script' hosts. Mint an identity policy
     * where allowed; raw fallback otherwise (the existing try/catch at
     * the parse site degrades gracefully). */
    const TTwrapXML = (() => {
        let policy = null, tried = false;
        return (s) => {
            if (!tried) {
                tried = true;
                try {
                    const TT = window.trustedTypes;
                    if (TT && typeof TT.createPolicy === 'function')
                        policy = TT.createPolicy('4ndr0666tools#b2u', { createHTML: (v) => v });
                } catch (e) { policy = null; }
            }
            return policy ? policy.createHTML(s) : s;
        };
    })();

    // ──[08] Unified, type-safe URL resolution (superset of every v6.1 path) ──
    const firstSrcsetUrl = (el) => {
        try {
            const ss = el.getAttribute && el.getAttribute('srcset');
            if (!ss) return '';
            const first = ss.split(',')[0].trim();
            return first ? first.split(/\s+/)[0] : '';
        } catch (_) { return ''; }
    };
    const resolveMediaUrl = (el) => {
        try {
            if (!el || el.nodeType !== 1) return '';
            const candidates = [el.currentSrc, el.href, el.src, el.data, firstSrcsetUrl(el)];
            for (let i = 0; i < candidates.length; i++) {
                const c = candidates[i];
                if (typeof c === 'string' && c) return c;
            }
            const bg = getComputedStyle(el).backgroundImage;
            if (bg && bg !== 'none') {
                const m = bg.match(/url\(["']?(.*?)["']?\)/);
                if (m && m[1]) return m[1];
            }
        } catch (_) { console.debug('B2U interceptor:', _);}
        return '';
    };

    // ──[02] Transports: privileged first (CSP/CORS bypass), page-context fallback second ──
    // v7.3.0 (suite v1.4.9): the privileged blob hop rides the kernel's
    // gmFetch (__4NDR0_NET_API__, kernel/net.js v5.1) — settle-once, grant
    // feature-detection, the typed NetError taxonomy (kind: timeout|http|
    // transport|abort|gm-unavailable), and the 45 s hard timeout all live
    // in the ONE suite-wide transport implementation. This facade keeps
    // its POLICY verbatim: blob resolution, the status-0 opaque tolerance
    // (blob:/file: URLs on some managers), the empty-body and
    // unexpected-status failure classifications, and the exact diagnostic
    // messages hardenedFetch reports through its fallback chain (the
    // 'GM_xmlhttpRequest unavailable' pre-check is now the kernel's typed
    // gm-unavailable rejection — no ReferenceError, same fallback tier).
    const b2uKernelLessGmFetch = (url, opts) => {
        if (typeof GM_xmlhttpRequest !== 'function') return Promise.reject(Object.assign(new Error('kernel-less transport unavailable'), { kind: 'gm-unavailable' }));
        opts = opts || {};
        return new Promise((resolve, reject) => {
            let settled = false;
            const done = (fn, val) => { if (!settled) { settled = true; fn(val); } };
            GM_xmlhttpRequest({
                method: 'GET',
                url,
                responseType: opts.responseType || 'blob',
                timeout: Math.max(1, opts.timeout || 45000),
                onload: (res) => done(resolve, res),
                onerror: () => done(reject, Object.assign(new Error('network error'), { kind: 'transport' })),
                ontimeout: () => done(reject, Object.assign(new Error('gmFetch timeout'), { kind: 'timeout' })),
                onabort: () => done(reject, Object.assign(new Error('aborted'), { kind: 'abort' })),
            });
        });
    };
    const gmFetch = (url) => (typeof __4NDR0_NET_API__ === 'undefined' ? b2uKernelLessGmFetch : __4NDR0_NET_API__.gmFetch)(url, {
        responseType: 'blob',
        timeout: 45000,
        checkStatus: false,
    }).then((res) => {
        const status = res && typeof res.status === 'number' ? res.status : -1;
        const body = res && res.response;
        const statusOk = (status >= 200 && status < 300) || status === 0; // 0 = opaque blob:/file: on some managers
        if (statusOk && body) return body;
        else if (status >= 400) throw new Error(`HTTP ${status} via privileged transport`);
        else if (!body) throw new Error(`empty response body (HTTP ${status})`);
        else throw new Error(`unexpected HTTP status ${status}`);
    });
    const pageFetch = (url) => new Promise((resolve, reject) => {
        if (typeof fetch !== 'function') { reject(new Error('page transport unavailable')); return; }
        // [G1] Hard timeout on the fallback transport too — v6.4 could hang forever here,
        // permanently locking the extract button (busy) and every IG inFlight entry.
        const ctl = (typeof AbortController === 'function') ? new AbortController() : null;
        const timer = ctl ? setTimeout(() => { try { ctl.abort(); } catch (_) { console.debug('B2U interceptor:', _);} }, 45000) : null;
        let settled = false;
        const settle = (fn, val) => { if (settled) return; settled = true; if (timer !== null) clearTimeout(timer); fn(val); };
        fetch(url, ctl ? { signal: ctl.signal } : undefined).then((r) => {
            if (!r.ok) throw new Error('HTTP ' + r.status + ' via page transport');
            return r.blob();
        }).then((b) => settle(resolve, b), (err) => settle(reject, new Error(
            err && err.name === 'AbortError' ? 'page transport timeout (45s)'
            : (err && err.message ? err.message : 'page transport failed'))));
    });
    const hardenedFetch = (url) => gmFetch(url).catch((gmErr) =>
        pageFetch(url).catch((pageErr) => {
            throw new Error('all transports failed — ' + gmErr.message + ' | ' + pageErr.message);
        })
    );

    // ──[04] Extension resolution: MIME table → subtype → magic bytes → .bin ──
    const extForMime = (type) => {
        const t = String(type || '').split(';')[0].trim().toLowerCase();
        if (CONFIG.mimeExt[t]) return CONFIG.mimeExt[t];
        if (t && t !== 'application/octet-stream') {
            const sub = t.split('/')[1];
            if (sub) {
                const cleaned = sub.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 8);
                if (cleaned) return '.' + cleaned;
            }
        }
        return '';
    };
    const sniffExt = async (blob) => {
        try {
            if (!blob || typeof blob.size !== 'number' || !blob.size || typeof blob.slice !== 'function') return '';
            const head = new Uint8Array(await blob.slice(0, 32).arrayBuffer());
            if (head.length < 4) return '';
            const eq = (i, s) => { for (let j = 0; j < s.length; j++) if (head[i + j] !== s.charCodeAt(j)) return false; return true; };
            if (eq(0, '\x89PNG')) return '.png';
            if (eq(0, '\xFF\xD8\xFF')) return '.jpg';
            if (eq(0, 'GIF8')) return '.gif';
            if (eq(0, '%PDF')) return '.pdf';
            if (eq(0, 'RIFF')) {
                if (eq(8, 'WEBP')) return '.webp';
                if (eq(8, 'WAVE')) return '.wav';
                if (eq(8, 'AVI ')) return '.avi';
            }
            if (eq(4, 'ftyp') && head.length >= 12) {
                const brand = String.fromCharCode(head[8], head[9], head[10], head[11]);
                if (/^(avif|avis)/i.test(brand)) return '.avif';
                if (/^(heic|heix|hevc|mif1|msf1)/i.test(brand)) return '.heic';
                if (eq(8, 'qt  ')) return '.mov';
                if (/^M4[AB]/.test(brand)) return '.m4a';
                if (/^3gp/i.test(brand)) return '.3gp';
                return '.mp4';
            }
            if (eq(0, '\x1A\x45\xDF\xA3')) return '.mkv';
            if (eq(0, 'ID3')) return '.mp3';
            if (head[0] === 0xFF && (head[1] & 0xE0) === 0xE0) return '.mp3';
            if (eq(0, 'OggS')) return '.ogg';
            if (eq(0, 'fLaC') || eq(0, 'FLAC')) return '.flac';
            if (eq(0, 'PK\x03\x04') || eq(0, 'PK\x05\x06') || eq(0, 'PK\x07\x08')) return '.zip';
            if (eq(0, '\x1F\x8B')) return '.gz';
            if (eq(0, 'BM')) return '.bmp';
            if (eq(0, '\x00\x00\x01\x00')) return '.ico';
            if (eq(0, '<svg') || eq(0, '<?xml') || eq(0, '<SVG')) return '.svg';
            return '';
        } catch (_) { return ''; }
    };

    // ──[03] Download lifecycle: leak-free on every terminal path + manager fallback ──
    const downloadBlob = (blob, name) => new Promise((resolve, reject) => {
        let dlUrl = '';
        try { dlUrl = URL.createObjectURL(blob); }
        catch (err) { reject(new Error('createObjectURL failed: ' + (err && err.message ? err.message : err))); return; }
        let done = false;
        const finish = (ok, msg) => {
            if (done) return;
            done = true;
            // Grace period lets the downloader drain the URL, then it is always reclaimed.
            setTimeout(() => { try { URL.revokeObjectURL(dlUrl); } catch (_) { console.debug('B2U interceptor:', _);} }, 10000);
            if (ok) resolve();
            else reject(new Error(msg || 'download failed'));
        };
        // [G2] Anchor transport extracted: same-origin blob: URLs honor the download
        // attribute, so this path never navigates the tab. It is now also the escalation
        // target when GM_download terminates in failure — v6.4 only reached it when the
        // manager lacked the API entirely, leaving managers whose GM_download rejects
        // blob: URLs with a dead download path.
        const anchorTransport = () => {
            try {
                const a = document.createElement('a');
                a.href = dlUrl;
                a.download = name;
                a.rel = 'noopener';
                a.style.display = 'none';
                (document.body || document.documentElement).appendChild(a);
                a.click();
                setTimeout(() => { try { a.remove(); } catch (_) { console.debug('B2U interceptor:', _);} }, 0);
                return true; // anchor transport is fire-and-forget: no synchronous error channel
            } catch (err) { return false; }
        };
        if (typeof GM_download === 'function') {
            try {
                GM_download({
                    url: dlUrl,
                    name: name,
                    timeout: 60000,
                    onload: () => finish(true),
                    onerror: (err) => {
                        if (anchorTransport()) finish(true);
                        else finish(false, 'GM_download error' + (err && err.error ? ': ' + err.error : err && err.message ? ': ' + err.message : ''));
                    },
                    ontimeout: () => {
                        if (anchorTransport()) finish(true);
                        else finish(false, 'GM_download timeout (60s)');
                    }
                });
                return;
            } catch (_) { console.debug('B2U interceptor:', _); /* fall through to anchor transport */ }
        }
        if (anchorTransport()) finish(true);
        else finish(false, 'anchor fallback failed');
    });

    // ──[05] Shared extraction pipeline (buttons and sniffer converge here) ──
    const buildFileName = (ext, prefix) =>
        `${prefix || 'exfiltrated'}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}${ext || '.bin'}`;

    // v7.1 [U4]: direct-media predicate for A/V-bearing elements.
    const DIRECT_MEDIA_RE = /\.(mp4|webm|mkv|mov|avi|flv|m4v|mp3|m4a|ogg|wav|flac|aac|m3u8|ts|m4s|mpd)([?#]|$)/i;
    const isDirectMediaUrl = (url) => typeof url === 'string' && DIRECT_MEDIA_RE.test(url.split('#')[0]);

    const runExtraction = async (url, opts) => {
        try {
            const blob = await hardenedFetch(url);
            if (!blob || typeof blob.size !== 'number') throw new Error('transport returned a non-blob payload');
            const ext = extForMime(blob.type) || (await sniffExt(blob)) || '.bin';
            const name = buildFileName(ext, opts && opts.namePrefix);
            await downloadBlob(blob, name);
            log(`EXTRACTED → ${name} (${(blob.size / 1024).toFixed(1)} KiB)`);
            return true;
        } catch (err) {
            log(`Extraction failed: ${err && err.message ? err.message : err}`);
            return false;
        }
    };

    // Core blob hooking (v6.1 engine, hardened)
    const hookAsset = (el, opts) => {
        const url = resolveMediaUrl(el);
        if (!url) return;
        const isBlob = url.indexOf('blob:') === 0;
        // Direct (non-blob) hooking: IG CDN media under opts.allowDirect (v6)
        // — v7.1 [U4] extends the same opt-in to ANY A/V-bearing element
        // (video/audio/source/iframe/embed) whose resolved URL is a media
        // file. Images/anchors remain vault + sniffer territory.
        const tag = (el.tagName || '').toUpperCase();
        const isAvElement = tag === 'VIDEO' || tag === 'AUDIO' || tag === 'SOURCE' || tag === 'IFRAME' || tag === 'EMBED';
        if (!isBlob && !(opts && opts.allowDirect && (IG.isIgVideoUrl(url) || (isAvElement && isDirectMediaUrl(url))))) return; // no lock set → element re-checked on later scans

        // [06] <source> lives inside <video|audio|picture> where sibling buttons never
        // render — mount the control after the host media element instead.
        const host = (el.tagName === 'SOURCE') ? (el.closest('video, audio, picture') || el) : el;
        const lock = (node) => { try { node.setAttribute('data-psi-locked', 'true'); } catch (_) { console.debug('B2U interceptor:', _);} };
        if (host.hasAttribute('data-psi-locked')) { lock(el); return; } // one control per hook target
        lock(host);
        if (el !== host) lock(el);

        const btn = document.createElement('button');
        btn.type = 'button'; // [06] never submits an ancestor <form> (default type is "submit")
        btn.className = 'psi-btn';
        btn.textContent = CONFIG.labels.init;
        btn.title = `Ψ extract: ${url.slice(0, 80)}${url.length > 80 ? '...' : ''}`;

        btn.onclick = async (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (btn.dataset.busy === '1') return; // in-flight guard: idempotent clicks
            btn.dataset.busy = '1';
            btn.textContent = CONFIG.labels.load;
            btn.classList.add('loading');
            // Click-time re-resolution survives React-style element reuse (src swap).
            const ok = await runExtraction(resolveMediaUrl(el) || url, opts);
            btn.textContent = ok ? CONFIG.labels.win : CONFIG.labels.fail;
            btn.classList.remove('loading');
            btn.classList.add(ok ? 'success' : 'fail');
            btn.dataset.busy = '0';
            // Terminal states auto-revert so the control visibly signals re-clickability.
            setTimeout(() => {
                if (btn.dataset.busy !== '1') {
                    btn.textContent = CONFIG.labels.init;
                    btn.classList.remove('success', 'fail');
                }
            }, 2500);
        };

        try {
            host.insertAdjacentElement('afterend', btn);
        } catch (_) {
            try { (host.parentNode || document.body).appendChild(btn); } catch (_) { return; }
        }
    };

    // ──[07] Heuristic DOM engine ──
    const DEPLOY_SELECTOR = 'a[href^="blob:"], img[src^="blob:"], video[src^="blob:"], audio[src^="blob:"], source[src^="blob:"], iframe[src^="blob:"], embed[src^="blob:"], object[data^="blob:"]';
    const deploy = () => {
        try {
            document.querySelectorAll(DEPLOY_SELECTOR).forEach((el) => hookAsset(el));
            // Attribute selectors cannot see MSE-selected currentSrc (property-only change).
            document.querySelectorAll('video, audio, img').forEach((el) => {
                const cs = el.currentSrc;
                if (typeof cs === 'string' && cs.indexOf('blob:') === 0) hookAsset(el);
            });
            // v7.1 [U4]: direct-media extract controls on A/V-bearing elements
            // (any media file, any site — the v6 IG-only gate opened here).
            document.querySelectorAll('video, audio, source, iframe, embed').forEach((el) => {
                const url = resolveMediaUrl(el);
                if (url && isDirectMediaUrl(url)) hookAsset(el, { allowDirect: true });
            });
            // v7.1 [U3]: every sweep also feeds the universal vault.
            VAULT.scrapeDom();
            if (IG.active) { IG.scanNewScripts(); IG.sweep(); }
        } catch (err) { log('scan error: ' + (err && err.message ? err.message : err)); }
    };
    let deployTimer = null;
    const scheduleDeploy = () => {
        if (deployTimer !== null) return;
        deployTimer = setTimeout(() => { deployTimer = null; deploy(); }, 100);
    };
    const observer = new MutationObserver(scheduleDeploy);
    // [G4] v6.4 watched childList only: an element whose blob: src/href/data/srcset is
    // assigned AFTER insertion (no structural mutation — React property/attribute sets)
    // was never re-scanned, and the supplementary currentSrc sweep never ran because
    // deploy() itself never fired. Media-URL attribute changes now re-arm the debounced
    // scan; the 100ms debounce keeps mutation-storm SPAs from thrashing (v6.2 §07 intact).
    try {
        observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'href', 'data', 'srcset', 'poster'] });
    } catch (_) {
        try { observer.observe(document.documentElement, { childList: true, subtree: true }); } catch (_) { console.debug('B2U interceptor:', _);}
    }

    // Interactive sniffer (v6.1 engine, hardened)
    let sniffMode = false;
    const sniffer = {
        mask: document.createElement('div'),
        activeEl: null,
        init() {
            this.mask.className = 'psi-sniff-mask';
            this.mask.style.display = 'none';
            this.ensureMask();
        },
        ensureMask() {
            // [09] Host pages that rewrite <body> can orphan the mask — self-heal on demand.
            if (!this.mask.isConnected) {
                try { (document.body || document.documentElement).appendChild(this.mask); } catch (_) { console.debug('B2U interceptor:', _);}
            }
            return this.mask;
        },
        toggle() {
            sniffMode = !sniffMode;
            log(`Sniffer ${sniffMode ? 'ACTIVE // MOVE CURSOR + ENTER TO CAPTURE (ESC exits)' : 'OFF'}`);
            this.ensureMask().style.display = sniffMode ? 'block' : 'none';
            if (sniffMode) document.addEventListener('mousemove', this.track, { passive: true });
            else {
                document.removeEventListener('mousemove', this.track);
                this.activeEl = null;
            }
        },
        track: (e) => {
            let el = null;
            try { el = document.elementFromPoint(e.clientX, e.clientY); } catch (_) { return; }
            if (!el || el === document.body || el === document.documentElement || el === sniffer.mask) return;
            const rect = el.getBoundingClientRect();
            Object.assign(sniffer.mask.style, {
                width: `${rect.width + 4}px`,
                height: `${rect.height + 4}px`,
                left: `${rect.left - 2}px`,
                top: `${rect.top - 2}px`
            });
            sniffer.activeEl = el;
        },
        capture() {
            if (!sniffer.activeEl) return;
            const url = resolveMediaUrl(sniffer.activeEl);
            if (!url) { log('No URL detected'); return; }
            // v7.1 [U1]: sniffer picks land in the universal vault too.
            if (/^https?:/i.test(url)) VAULT.add(url, 'snif', 'picker');
            copyText(url).then((ok) => {
                log(ok
                    ? `CAPTURED → clipboard: ${url.substring(0, 100)}${url.length > 100 ? '...' : ''}`
                    : `CAPTURED (clipboard blocked) — URL: ${url}`);
            });
            // [09] blob: URLs are page-scoped: pasted anywhere else they are inert. Route
            // them through the full extraction pipeline so Enter yields the actual file.
            if (url.indexOf('blob:') === 0) runExtraction(url);
            // Sniffer stays active after capture (v6.1 semantics preserved)
        }
    };

    // ═══[13–16] IG AUTO-EXTRACT MODULE — JS port of ig_extract.py (FINAL REVISION) ═══
    const MP4_RE = /https:\/\/[^\s"'<>\\]+?\.mp4(?:\?[^\s"'<>\\]*)?/g;
    /* v7.2.0 (suite v1.4.3 TT render class fix): the vault renders are
     * built through createElement — the v7.1.x panel-head/row innerHTML
     * renders died on require-trusted-types-for hosts (tt-smoke live
     * proof: "Failed to set the 'innerHTML' property on 'Element'"),
     * taking the whole vault UI with them. esc() string-escaping is
     * retired with them: attributes now go through setAttribute, text
     * through textContent — no HTML assembly anywhere in the panels. */
    const el = (tag, cls) => {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        return n;
    };
    /* Ψ glyph via createElementNS — same geometry as the retired
     * CONFIG.glyph string (innerHTML of an SVG string is a TT sink). */
    const glyphEl = () => {
        const NS = 'http://www.w3.org/2000/svg';
        const svgEl = (tag, attrs) => {
            const n = document.createElementNS(NS, tag);
            for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
            return n;
        };
        const svg = svgEl('svg', { class: 'psi-glyph', viewBox: '0 0 128 128', xmlns: NS, fill: 'none',
            stroke: '#00E5FF', 'stroke-width': '3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
        svg.appendChild(svgEl('path', { d: 'M 64,12 A 52,52 0 1 1 63.9,12 Z', 'stroke-dasharray': '21.78 21.78', 'stroke-width': '2' }));
        svg.appendChild(svgEl('path', { d: 'M 64,20 A 44,44 0 1 1 63.9,20 Z', 'stroke-dasharray': '10 10', 'stroke-width': '1.5', opacity: '0.7' }));
        svg.appendChild(svgEl('path', { d: 'M64 30 L91.3 47 L91.3 81 L64 98 L36.7 81 L36.7 47 Z' }));
        const psi = svgEl('text', { x: '64', y: '67', 'text-anchor': 'middle', 'dominant-baseline': 'middle',
            fill: '#00E5FF', stroke: 'none', 'font-size': '56', 'font-weight': '700', 'font-family': 'Cinzel Decorative, serif' });
        psi.textContent = '\u03A8';
        svg.appendChild(psi);
        return svg;
    };
    const panelHead = (title, sub, buttons) => {
        const head = el('div', 'psi-ig-head');
        head.appendChild(glyphEl());
        const t = el('span', 'psi-ig-title');
        t.textContent = title;
        head.appendChild(t);
        const sb = el('span', 'psi-ig-sub');
        sb.textContent = sub;
        head.appendChild(sb);
        for (const b of buttons) {
            const btn = el('button', 'psi-ig-act' + (b.on ? ' psi-ig-on' : '') + (b.cls ? ' ' + b.cls : ''));
            btn.setAttribute('data-psi-act', b.act);
            btn.textContent = b.label;
            head.appendChild(btn);
        }
        return head;
    };
    /* String entity decoder — replaces the textarea innerHTML decode
     * idiom in clean() (a TrustedHTML sink under enforcement). Named set
     * covers the entities the IG payloads actually carry; numeric dec/hex
     * covers the rest. */
    const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00A0',
        copy: '\u00A9', reg: '\u00AE', hellip: '\u2026', mdash: '\u2014', ndash: '\u2013',
        lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201C', rdquo: '\u201D', deg: '\u00B0',
        middot: '\u00B7', bull: '\u2022', dagger: '\u2020', permil: '\u2030',
        lsaquo: '\u2039', rsaquo: '\u203A', euro: '\u20AC', pound: '\u00A3', yen: '\u00A5',
        cent: '\u00A2', sect: '\u00A7', para: '\u00B6', plusmn: '\u00B1', times: '\u00D7',
        divide: '\u00F7', frac12: '\u00BD', sup2: '\u00B2', sup3: '\u00B3', micro: '\u00B5' };
    const decodeEntities = (str) => String(str).replace(/&(#[xX]?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g, (m, e) => {
        if (e[0] === '#') {
            const code = (e[1] === 'x' || e[1] === 'X') ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
            if (!Number.isFinite(code) || code <= 0 || code > 0x10FFFF) return m;
            try { return String.fromCodePoint(code); } catch (_) { return m; }
        }
        return NAMED_ENTITIES[e] || m;
    });

    const IG = {
        active: false,
        autoSave: false,
        entries: [],          // newest-first: {kind, type, label, url, code}
        index: new Set(),     // URL dedupe
        autoSaved: new Set(), // URLs already auto-downloaded
        inFlight: new Set(),
        panel: null,
        renderTimer: null,

        init() {
            const host = String((location && location.hostname) || '').toLowerCase();
            this.active = /(^|\.)instagram\.com$/.test(host);
            if (!this.active) return;
            // v7.1.3: net route removed — the universal vault's NetHook
            // subscription (installNetHook above) feeds IG.ingest for every
            // captured body on instagram.com (single-wrap, single-read).
            log('IG module ONLINE — vault-fed net route + DOM routes armed (Alt+J vault)');
            this.scanNewScripts();
            // One-shot Route 2 over the full DOM (deferred until the initial render settles).
            setTimeout(() => { try { this.route2(document.documentElement.outerHTML || ''); } catch (_) { console.debug('B2U interceptor:', _);} }, 1500);
        },

        // ──[13] Route 1 walk (video_versions progressive + video_dash_manifest DASH) ──
        walk(node, prog, dash) {
            try {
                if (!node || typeof node !== 'object') return;
                if (Array.isArray(node)) { for (const v of node) this.walk(v, prog, dash); return; }
                const vv = node.video_versions;
                if (Array.isArray(vv)) {
                    for (const entry of vv) {
                        if (entry && typeof entry.url === 'string' && entry.url) {
                            const t = entry.type || 999;
                            prog.set(entry.url, Math.min(prog.has(entry.url) ? prog.get(entry.url) : 999, t));
                        }
                    }
                }
                const manifest = node.video_dash_manifest;
                if (typeof manifest === 'string' && manifest) {
                    try {
                        const doc = new DOMParser().parseFromString(TTwrapXML(manifest), 'application/xml');
                        const reps = doc.getElementsByTagName('Representation');
                        for (let i = 0; i < reps.length; i++) {
                            const bases = reps[i].getElementsByTagName('BaseURL');
                            if (bases.length && bases[0].textContent) {
                                const label = reps[i].getAttribute('FBQualityLabel') || '?';
                                const url = bases[0].textContent.trim().replace(/&amp;/g, '&');
                                if (url) dash.push([label, url]);
                            }
                        }
                    } catch (_) { console.debug('B2U interceptor:', _);}
                }
                for (const key in node) this.walk(node[key], prog, dash);
            } catch (_) { console.debug('B2U interceptor:', _);}
        },

        // Shortcode hunt for human-friendly filenames (additive, no effect on extraction).
        findCode(node) {
            try {
                if (!node || typeof node !== 'object') return '';
                if (Array.isArray(node)) { for (const v of node) { const c = this.findCode(v); if (c) return c; } return ''; }
                const c = node.shortcode || node.code;
                if (typeof c === 'string' && /^[A-Za-z0-9_-]{4,32}$/.test(c)) return c;
                for (const key in node) { const r = this.findCode(node[key]); if (r) return r; }
            } catch (_) { console.debug('B2U interceptor:', _);}
            return '';
        },

        // ──[13] Route 2 clean chain: entities → surrogate pairs → \u singles → \/ \"
        clean(text) {
            // v7.2.0: string entity decoder — the textarea innerHTML idiom
            // was a TrustedHTML sink under enforcement (tt-smoke live proof).
            try {
                text = decodeEntities(text);
            } catch (_) { console.debug('B2U interceptor:', _);}
            text = text.replace(/\\u(d[89ab][0-9a-f]{2})\\u(d[cdef][0-9a-f]{2})/gi, (m, hi, lo) =>
                String.fromCodePoint(0x10000 + ((parseInt(hi, 16) - 0xD800) << 10) + (parseInt(lo, 16) - 0xDC00)));
            text = text.replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
            return text.replace(/\\\//g, '/').replace(/\\"/g, '"');
        },

        // ── Entry point: text → vault (Route 1 structural, then Route 2 fallback net) ──
        ingest(text) {
            try {
                if (typeof text !== 'string' || !text) return;
                if (text.indexOf('video_versions') === -1 && text.indexOf('video_dash_manifest') === -1 && text.indexOf('.mp4') === -1) return;
                const prog = new Map();
                const dash = [];
                let parsed = null, code = '';
                try { parsed = JSON.parse(text); } catch (_) { console.debug('B2U interceptor:', _);}
                if (parsed != null) {
                    this.walk(parsed, prog, dash);
                    code = this.findCode(parsed);
                }
                const seen = new Set([...prog.keys()]);
                for (const [, u] of dash) seen.add(u);
                const extra = [];
                if (text.indexOf('.mp4') !== -1) {
                    const cleaned = this.clean(text);
                    for (const raw of (cleaned.match(MP4_RE) || [])) {
                        const url = raw.replace(/&amp;/g, '&').replace(/[.,;]+$/, '');
                        if (!url || seen.has(url)) continue;
                        seen.add(url);
                        extra.push(url);
                    }
                }
                if (!prog.size && !dash.length && !extra.length) return;
                // Batch in ig_extract.py print order: progressive (type asc) → dash → fallback net.
                const batch = [];
                for (const [url, t] of [...prog].sort((a, b) => a[1] - b[1])) batch.push({ kind: 'progressive', type: t, label: '', url, code });
                for (const [label, url] of dash) batch.push({ kind: 'dash', type: 999, label, url, code });
                for (const url of extra) batch.push({ kind: 'extra', type: 999, label: '', url, code: '' });
                this.merge(batch);
            } catch (_) { console.debug('B2U interceptor:', _);}
        },

        merge(batch) {
            const fresh = batch.filter((e) => !this.index.has(e.url));
            if (!fresh.length) return;
            for (const e of fresh) this.index.add(e.url);
            this.entries.unshift(...fresh);
            while (this.entries.length > 500) { const drop = this.entries.pop(); this.index.delete(drop.url); }
            if (this.autoSave) {
                let best = null;
                for (const e of fresh) if (e.kind === 'progressive' && (!best || e.type < best.type)) best = e;
                if (best && !this.autoSaved.has(best.url)) {
                    this.autoSaved.add(best.url);
                    if (this.autoSaved.size > 500) { const it = this.autoSaved.values(); this.autoSaved.delete(it.next().value); }
                    this.saveUrl(best.url, best.code);
                }
            }
            this.renderSoon();
        },

        // ──[15] Vault panel ──
        togglePanel() {
            if (!this.active) { log('IG module idle — instagram.com only'); return; }
            if (!this.panel) this.buildPanel();
            if (!this.panel.isConnected) { try { (document.body || document.documentElement).appendChild(this.panel); } catch (_) { console.debug('B2U interceptor:', _);} }
            const show = this.panel.style.display === 'none';
            this.panel.style.display = show ? 'block' : 'none';
            if (show) this.render();
        },
        buildPanel() {
            const p = document.createElement('div');
            p.className = 'psi-ig-panel';
            p.style.display = 'none';
            p.addEventListener('click', (e) => {
                const b = e.target && e.target.closest ? e.target.closest('button[data-psi-act]') : null;
                if (!b) return;
                e.preventDefault();
                e.stopPropagation();
                const act = b.getAttribute('data-psi-act');
                if (act === 'close') { this.panel.style.display = 'none'; return; }
                if (act === 'autosave') {
                    this.autoSave = !this.autoSave;
                    this.render();
                    log(`IG auto-save ${this.autoSave ? 'ON — best progressive of each new capture downloads automatically' : 'OFF'}`);
                    return;
                }
                if (act === 'rescan') {
                    this.scanNewScripts(true);
                    try { this.route2(document.documentElement.outerHTML || ''); } catch (_) { console.debug('B2U interceptor:', _);}
                    this.render();
                    log(`IG re-scan → ${this.entries.length} unique URL(s)`);
                    return;
                }
                const url = b.getAttribute('data-psi-url');
                if (!url) return;
                if (act === 'copy') {
                    copyText(url).then((ok) => log(ok
                        ? `CAPTURED → clipboard: ${url.substring(0, 100)}${url.length > 100 ? '...' : ''}`
                        : `Clipboard blocked — URL: ${url}`));
                    return;
                }
                if (act === 'save') this.saveUrl(url, b.getAttribute('data-psi-code') || '');
            });
            (document.body || document.documentElement).appendChild(p);
            this.panel = p;
        },
        render() {
            if (!this.panel) return;
            // [G3] Render every retained entry (bounded by the 500 cap). v6.4 sliced to the
            // newest 100, leaving entries 101+ present in state but unreachable from any UI
            // action — contradicting the documented per-URL SAVE/COPY capability.
            // v7.2.0: builder form (TT-immune).
            this.panel.replaceChildren(panelHead('IG VAULT', `${this.entries.length} URL(s)`, [
                { act: 'autosave', label: `AUTOSAVE: ${this.autoSave ? 'ON' : 'OFF'}`, on: this.autoSave },
                { act: 'rescan', label: 'RESCAN' },
                { act: 'close', label: '×', cls: 'psi-ig-close' },
            ]));
            if (!this.entries.length) {
                const empty = el('div', 'psi-ig-entry psi-ig-empty');
                empty.textContent = 'no mp4 captured — login wall? scroll the feed or open a post, then RESCAN';
                this.panel.appendChild(empty);
                return;
            }
            for (const e of this.entries) {
                const tag = e.kind === 'progressive' ? `progressive type ${e.type} — video+audio`
                    : e.kind === 'dash' ? `dash ${e.label} — video-only`
                    : 'fallback net';
                const row = el('div', 'psi-ig-entry');
                const tagEl = el('span', 'psi-ig-tag');
                tagEl.textContent = `[${tag}]`;
                row.appendChild(tagEl);
                const codeEl = el('span', 'psi-ig-code');
                codeEl.textContent = e.code || '';
                row.appendChild(codeEl);
                const urlEl = el('div', 'psi-ig-url');
                urlEl.textContent = e.url.length > 96 ? `${e.url.slice(0, 96)}...` : e.url;
                row.appendChild(urlEl);
                for (const [act, label] of [['save', 'SAVE'], ['copy', 'COPY']]) {
                    const b = el('button', 'psi-ig-act');
                    b.setAttribute('data-psi-act', act);
                    b.setAttribute('data-psi-url', e.url);
                    if (act === 'save') b.setAttribute('data-psi-code', e.code || '');
                    b.textContent = label;
                    row.appendChild(b);
                }
                this.panel.appendChild(row);
            }
        },
        renderSoon() {
            if (this.renderTimer !== null) return;
            this.renderTimer = setTimeout(() => {
                this.renderTimer = null;
                if (this.panel && this.panel.style.display !== 'none') this.render();
            }, 400);
        },

        saveUrl(url, code) {
            if (this.inFlight.has(url)) return;
            this.inFlight.add(url);
            const safeCode = String(code || '').replace(/[^A-Za-z0-9_-]/g, '');
            const prefix = safeCode ? `ig_${safeCode}` : 'ig_video';
            runExtraction(url, { namePrefix: prefix }).then(() => { this.inFlight.delete(url); });
        },

        // ──[16] IG CDN <video> sweep (click-time URL re-resolution lives in hookAsset) ──
        isIgVideoUrl(url) {
            return typeof url === 'string' && /\.mp4(\?|$)/i.test(url) && /(cdninstagram|fbcdn)\./i.test(url);
        },
        sweep() {
            document.querySelectorAll('video').forEach((el) => {
                if (el.hasAttribute('data-psi-locked')) return;
                const u = resolveMediaUrl(el);
                if (u && this.isIgVideoUrl(u)) hookAsset(el, { allowDirect: true });
            });
        },

        // ──[14] DOM routes: script[type=application/json] + full-DOM Route 2 ──
        scanNewScripts(force) {
            document.querySelectorAll('script[type="application/json"]').forEach((s) => {
                if (!force && s.hasAttribute('data-psi-ig-scanned')) return;
                try { s.setAttribute('data-psi-ig-scanned', 'true'); } catch (_) { console.debug('B2U interceptor:', _);}
                const t = s.textContent;
                if (t) this.ingest(t);
            });
        },
        route2(text) {
            if (typeof text !== 'string' || text.indexOf('.mp4') === -1) return;
            const cleaned = this.clean(text);
            const batch = [];
            // [G5] Within-batch dedupe (mirrors ingest()'s net semantics). v6.4 pushed one
            // entry per regex OCCURRENCE: after extract buttons mount (title carries the URL)
            // and the vault renders (data-psi-url attributes), every .mp4 in the DOM appears
            // 3+ times in outerHTML — one DOM sweep yielded clip×3/not-ig×2 duplicate rows and
            // silently violated the changelog's "dedupe semantics preserved 1:1" guarantee.
            const seen = new Set();
            for (const raw of (cleaned.match(MP4_RE) || [])) {
                const url = raw.replace(/&amp;/g, '&').replace(/[.,;]+$/, '');
                if (!url || seen.has(url) || this.index.has(url)) continue;
                seen.add(url);
                batch.push({ kind: 'extra', type: 999, label: '', url, code: '' });
            }
            if (batch.length) this.merge(batch);
        },
    };

    // ═══[17] UNIVERSAL URL VAULT + WIRE CAPTURE (v7.1.0 [U1]–[U3]) ═══
    // One registry for every media URL this page has disclosed: DOM scrape,
    // page-context net capture, and sniffer picks all converge here. The IG
    // vault stays untouched (its entries carry structural labels the CLI port
    // depends on); VAULT is the universal surface.
    const VAULT = {
        entries: [],          // newest-first: {url, kind, tag}
        index: new Set(),     // URL dedupe
        panel: null,
        renderTimer: null,
        MAX: 500,

        add(url, kind, tag) {
            if (!url || typeof url !== 'string' || this.index.has(url)) return;
            this.index.add(url);
            this.entries.unshift({ url, kind, tag: tag || '' });
            while (this.entries.length > this.MAX) { const drop = this.entries.pop(); this.index.delete(drop.url); }
            this.renderSoon();
        },

        // [U3] DOM scrape — the element-resolved truth of the current page.
        scrapeDom() {
            let found = 0;
            const consider = (url, tag) => {
                if (!url || !/^https?:/i.test(url)) return;
                if (!isDirectMediaUrl(url)) return;
                this.add(url, 'dom', tag);
                found++;
            };
            document.querySelectorAll('video, audio, source, img, iframe, embed, object, a[href]').forEach((el) => {
                consider(resolveMediaUrl(el), (el.tagName || '').toLowerCase());
            });
            // lazy family — real thumbs/sources behind data-* placeholders
            document.querySelectorAll('[data-src], [data-original], [data-lazy-src], [data-video], [data-file]').forEach((el) => {
                for (const attr of ['data-src', 'data-original', 'data-lazy-src', 'data-video', 'data-file']) {
                    const v = el.getAttribute && el.getAttribute(attr);
                    if (v) { const abs = inspectUrlLike(v); if (abs) { consider(abs, (el.tagName || '').toLowerCase()); break; } }
                }
            });
            return found;
        },

        // ──[14] Page-context response sniffing (v7.1.3: shared NetHook) ──
        // The v7.1.2 per-script wrap (property wrap: CSP-safe, no inline
        // script) stacked with LinkMasterΨ's own IG-harvester wrap on
        // instagram.com — every response body read twice. Both consumers
        // now subscribe to the build-inlined kernel/net.js singleton:
        // ONE wrap per realm, one body read, fanned out to all suite
        // subscribers (this vault + IG.ingest below).
        installNetHook() {
            if (typeof __4NDR0_NET_API__ !== 'undefined' && __4NDR0_NET_API__ && typeof __4NDR0_NET_API__.onBody === 'function') {
                const feed = (text) => {
                    this.ingestText(text);
                    if (IG.active) IG.ingest(text);
                };
                try {
                    __4NDR0_NET_API__.onBody(feed);
                    log('wire capture ONLINE — shared NetHook subscriber (4 MB cap, single body read)');
                } catch (e) {
                    log('wire capture idle — ' + ((e && e.message) || e));
                }
            } else {
                log('wire capture idle — NetHook module unavailable (DOM routes only)');
            }
        },

        ingestText(text) {
            NET_MEDIA_RE.lastIndex = 0;
            let m;
            while ((m = NET_MEDIA_RE.exec(text)) !== null) {
                const url = m[0].replace(/&amp;/g, '&').replace(/[.,;\])}]+$/, '');
                if (url && !this.index.has(url)) this.add(url, 'net', 'wire');
            }
            NET_MEDIA_RE.lastIndex = 0;
        },

        // [U1] the panel — 3lectric-Glass, same class family as the IG vault.
        togglePanel() {
            if (!this.panel) this.buildPanel();
            if (!this.panel.isConnected) { try { (document.body || document.documentElement).appendChild(this.panel); } catch (_) { console.debug('B2U interceptor:', _);} }
            const show = this.panel.style.display === 'none';
            this.panel.style.display = show ? 'block' : 'none';
            if (show) { this.scrapeDom(); this.render(); }
        },
        buildPanel() {
            const p = document.createElement('div');
            p.className = 'psi-ig-panel';
            p.style.display = 'none';
            p.addEventListener('click', (e) => {
                const b = e.target && e.target.closest ? e.target.closest('button[data-psi-act]') : null;
                if (!b) return;
                e.preventDefault();
                e.stopPropagation();
                const act = b.getAttribute('data-psi-act');
                if (act === 'close') { this.panel.style.display = 'none'; return; }
                if (act === 'copyall') {
                    const list = this.entries.map((e2) => e2.url).join('\n');
                    if (!list) { log('Vault is empty'); return; }
                    copyText(list).then((ok) => log(ok ? `CAPTURED → clipboard: ${this.entries.length} URL(s)` : `Clipboard blocked — ${this.entries.length} URL(s) logged only:\n${list}`));
                    return;
                }
                if (act === 'rescan') {
                    this.scrapeDom();
                    try { this.ingestText(document.documentElement.outerHTML || ''); } catch (_) { console.debug('B2U interceptor:', _);}
                    this.render();
                    log(`Re-scan → ${this.entries.length} unique URL(s)`);
                    return;
                }
                const url = b.getAttribute('data-psi-url');
                if (!url) return;
                if (act === 'copy') {
                    copyText(url).then((ok) => log(ok
                        ? `CAPTURED → clipboard: ${url.substring(0, 100)}${url.length > 100 ? '...' : ''}`
                        : `Clipboard blocked — URL: ${url}`));
                    return;
                }
                if (act === 'save') this.saveUrl(url);
            });
            (document.body || document.documentElement).appendChild(p);
            this.panel = p;
        },
        render() {
            if (!this.panel) return;
            // v7.2.0: builder form (TT-immune; see the shared helpers above).
            this.panel.replaceChildren(panelHead('URL VAULT', `${this.entries.length} URL(s) · universal`, [
                { act: 'copyall', label: 'COPY ALL' },
                { act: 'rescan', label: 'RESCAN' },
                { act: 'close', label: '×', cls: 'psi-ig-close' },
            ]));
            if (!this.entries.length) {
                const empty = el('div', 'psi-ig-entry psi-ig-empty');
                empty.textContent = 'no media URLs discovered yet — play the media, then RESCAN';
                this.panel.appendChild(empty);
                return;
            }
            for (const e of this.entries) {
                const row = el('div', 'psi-ig-entry');
                const tagEl = el('span', 'psi-ig-tag');
                tagEl.textContent = `[${e.kind}${e.tag ? ' · ' + e.tag : ''}]`;
                row.appendChild(tagEl);
                const urlEl = el('div', 'psi-ig-url');
                urlEl.textContent = e.url.length > 96 ? `${e.url.slice(0, 96)}...` : e.url;
                row.appendChild(urlEl);
                for (const [act, label] of [['save', 'SAVE'], ['copy', 'COPY']]) {
                    const b = el('button', 'psi-ig-act');
                    b.setAttribute('data-psi-act', act);
                    b.setAttribute('data-psi-url', e.url);
                    b.textContent = label;
                    row.appendChild(b);
                }
                this.panel.appendChild(row);
            }
        },
        renderSoon() {
            if (this.renderTimer !== null) return;
            this.renderTimer = setTimeout(() => {
                this.renderTimer = null;
                if (this.panel && this.panel.style.display !== 'none') this.render();
            }, 400);
        },
        saveUrl(url) {
            runExtraction(url, { namePrefix: 'vault' });
        },
    };

    const NET_MEDIA_RE = /https?:\/\/[^\s"'<>\\]+?\.(?:mp4|webm|m3u8|ts|m4s|mpd|mkv|mov|avi|flv|mp3|m4a|ogg|wav|flac|aac|jpg|jpeg|png|webp|gif|avif|bmp)(?:\?[^\s"'<>\\]*)?/gi;

    // resolveUrl is scope-private above; the vault's lazy-attr sweep needs a
    // forgiving variant that also tolerates protocol-relative values.
    const inspectUrlLike = (raw) => {
        if (!raw || typeof raw !== 'string') return null;
        const trimmed = raw.trim();
        if (!trimmed) return null;
        try { return new URL(trimmed, location.href).href; } catch (_) { return null; }
    };

    // ──[12] Tradecraft controls ──
    const copyAllBlobUrls = () => {
        const urls = new Set();
        document.querySelectorAll('[data-psi-locked]').forEach((el) => {
            const u = resolveMediaUrl(el);
            if (u && u.indexOf('blob:') === 0) urls.add(u);
        });
        if (!urls.size) { log('No blob URLs discovered on this page'); return; }
        const list = Array.from(urls).join('\n');
        copyText(list).then((ok) => log(ok
            ? `CAPTURED → clipboard: ${urls.size} unique blob URL(s)`
            : `Clipboard blocked — ${urls.size} URL(s) logged only:\n${list}`));
    };
    const registerMenus = () => {
        if (typeof GM_registerMenuCommand !== 'function') return; // hotkeys + auto-scan remain fully operational
        GM_registerMenuCommand("Ψ: Toggle Universal Sniffer", () => sniffer.toggle());
        GM_registerMenuCommand("Ψ: Force DOM Re-scan", deploy);
        GM_registerMenuCommand("Ψ: Copy All Discovered Blob URLs", copyAllBlobUrls);
        GM_registerMenuCommand("Ψ: Universal URL Vault (Alt+Shift+V)", () => VAULT.togglePanel());
        GM_registerMenuCommand("Ψ: Copy All Discovered Media URLs", () => {
            VAULT.scrapeDom();
            const list = VAULT.entries.map((e) => e.url).join('\n');
            if (!list) { log('No media URLs discovered on this page'); return; }
            copyText(list).then((ok) => log(ok
                ? `CAPTURED → clipboard: ${VAULT.entries.length} unique URL(s)`
                : `Clipboard blocked — ${VAULT.entries.length} URL(s) logged only:\n${list}`));
        });
        GM_registerMenuCommand("Ψ: IG Vault Panel", () => IG.togglePanel());
    };

    // ──[10] Hotkeys (capture phase so page handlers cannot swallow them first) ──
    const _b2uBusInit = ((typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.__4NDR0_HOTKEY_BUS__) || (typeof window !== 'undefined' && window.__4NDR0_HOTKEY_BUS__));
    if (_b2uBusInit && typeof _b2uBusInit.announce === 'function') {
        _b2uBusInit.announce({ script: 'Blob2URL', id: 'Alt+B', defaultCombo: 'Alt+B', scope: 'fixed' });
        _b2uBusInit.announce({ script: 'Blob2URL', id: 'Alt+J', defaultCombo: 'Alt+J', scope: 'fixed' });
        _b2uBusInit.announce({ script: 'Blob2URL', id: 'Alt+Shift+V', defaultCombo: 'Alt+Shift+V', scope: 'fixed' });
    }
    const onKeydown = (e) => {
        if (e.isComposing) return; // IME composition safety
        const _b2uBus = ((typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.__4NDR0_HOTKEY_BUS__) || (typeof window !== 'undefined' && window.__4NDR0_HOTKEY_BUS__));
        const _hasBus = Boolean(_b2uBus && typeof _b2uBus.matchesEvent === 'function');
        const _hitB = _hasBus ? _b2uBus.matchesEvent(e, 'Blob2URL', 'Alt+B', 'Alt+B')
            : (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.repeat && typeof e.key === 'string' && e.key.toLowerCase() === 'b');
        if (_hitB) { e.preventDefault(); sniffer.toggle(); return; }
        const _hitJ = _hasBus ? _b2uBus.matchesEvent(e, 'Blob2URL', 'Alt+J', 'Alt+J')
            : (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.repeat && typeof e.key === 'string' && e.key.toLowerCase() === 'j');
        if (_hitJ && IG.active) { e.preventDefault(); IG.togglePanel(); return; }
        const _hitV = _hasBus ? _b2uBus.matchesEvent(e, 'Blob2URL', 'Alt+Shift+V', 'Alt+Shift+V')
            : (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.repeat && typeof e.key === 'string' && e.key.toLowerCase() === 'v');
        if (_hitV) {
            e.preventDefault();
            VAULT.togglePanel();
            return;
        }
        if (sniffMode && e.key === 'Escape') { sniffer.toggle(); return; } // [09] one-key exit
        if (sniffMode && e.key === 'Enter' && !e.repeat) {
            // [09] Don't hijack typing contexts (v6.1 swallowed Enter inside inputs mid-sniff).
            const t = e.target;
            const editing = !!(t && (t.isContentEditable || (t.tagName && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))));
            if (!editing) { e.preventDefault(); sniffer.capture(); }
        }
    };
    document.addEventListener('keydown', onKeydown, true);

    // ──[07] Body-ready bootstrap (document-start safe) ──
    const whenBodyReady = (fn) => {
        if (document.body) { fn(); return; }
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
        else fn();
    };
    whenBodyReady(() => {
        sniffer.init();
        registerMenus();
        VAULT.installNetHook(); // [U2] FIRST — IG's hook defers to this wrap
        IG.init();
        deploy(); // Initial scan
    });

    log("Ψ-4ndr0tools - blob2url_v7.3.1_ONLINE // 3LECTRIC-GLASS // GUP-G1..G5 + U1..U4");
})();
