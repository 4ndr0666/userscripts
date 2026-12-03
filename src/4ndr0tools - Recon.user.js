// ==UserScript==
// @name         4ndr0tools - Recon
// @namespace    https://github.com/4ndr0666/userscripts
// @author       4ndr0666
// @version      9.1.4

// @description  Alt+Shift+R hotkey — unified forensic recon platform: hardened XHR/fetch/beacon interception through the suite's shared NetHook hub with MITM block & mute rules and failure pacification, console harvesting, WebSocket + postMessage bridge capture, JWT identity harvesting, headless C2 API (reconEngine / chimeraRecon / Hook) and a moveable Shadow-DOM glass dock with full markdown reporting. For security research only.
// @icon         data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%20fill%3D%22none%22%20stroke%3D%22%2300E5FF%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M%2064%2C12%20A%2052%2C52%200%201%201%2063.9%2C12%20Z%22%20stroke-dasharray%3D%2221.78%2021.78%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M%2064%2C20%20A%2044%2C44%200%201%201%2063.9%2C20%20Z%22%20stroke-dasharray%3D%2210%2010%22%20stroke-width%3D%221.5%22%20opacity%3D%220.7%22%2F%3E%3Cpath%20d%3D%22M64%2030%20L91.3%2047%20L91.3%2081%20L64%2098%20L36.7%2081%20L36.7%2047%20Z%22%2F%3E%3Ctext%20x%3D%2264%22%20y%3D%2267%22%20text-anchor%3D%22middle%22%20dominant-baseline%3D%22middle%22%20fill%3D%22%2300E5FF%22%20stroke%3D%22none%22%20font-size%3D%2256%22%20font-weight%3D%22700%22%20font-family%3D%22Cinzel%20Decorative%2C%20serif%22%3E%CE%A8%3C%2Ftext%3E%3C%2Fsvg%3E
// @match        *://*/*
// @run-at       document-start
// @grant        GM_setClipboard
// @grant        unsafeWindow
// @license      MIT
// @downloadURL  https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20Recon.user.js
// @updateURL    https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20Recon.user.js
// ==/UserScript==
// 9.1.2 (WO-01 round 12): the fifth stale banner literal (12b-F03 — the
// initialize() boot log still printed v9.1.0-Ω; the 9.1.1 banner-truth sync
// fixed four literals and missed this one) + the identities registry cap
// (12b-F06 — STATE.identities was the sole uncapped registry among capped
// siblings: BUFFER_LIMIT 1000 / SESSION_LIMIT 1000 / PENDING_LIMIT 512; a
// JWT-heavy session grew it for the page lifetime; FIFO 1000 now).
// 9.1.1 (suite v1.12.0, WO-01 round 4): banner-truth sync — the log/error
// prefixes, panel title and arming toast now print the live version (four
// stale v9.0.0-Ω literals rode a CERTIFIED gate since the 9.1.0 bump; 4-c F04).
// 9.1.0 (suite v1.4.6): NetHook adoption — the fetch/XHR recorders and the reconh
// MITM blocklist ride the suite's shared hub (kernel/net.js v4: request verdicts,
// structured traffic events, failure recovery); blocklist doctrine extended to
// beacons; the reconh TypeError→204 pacification is preserved on the onError channel.
// 9.0.1 (suite v1.4.0): 3lectric-Glass universality pass — spec palette (rgba(10,19,26,α) · #00E5FF · #67E8F9 · #ff0055) · JetBrains Mono / Orbitron · 150ms ease-in-out · Ψ branding.

/* Paradigm (D1): Userscript Interceptor — document-start interception of
 * fetch / XMLHttpRequest / sendBeacon through the suite's shared NetHook
 * singleton (kernel/net.js, build-inlined; request-time verdicts +
 * structured traffic events + failure recovery), plus local wraps for the
 * non-request channels (WebSocket / console / postMessage) on the page
 * context (unsafeWindow), closure-scoped module state, and a Shadow-DOM-
 * isolated dock UI. Zero frameworks; zero page-global leakage beyond the
 * three documented operator entry points: window.reconEngine,
 * window.chimeraRecon, window.Hook.
 *
 * Unified superset of: recon3 [HUD] v3.0.0, recond [Dock] v8.1.0-Ω,
 * recon4 [Dock] v8.2.02-Ω, reconc [Chimera's Eye] v3.0.0, reconh [Headless] v2.3.7.
 */

(() => {
    'use strict';

    // ─── OPERATOR WORKFLOW (reconh lineage, updated for the unified platform) ───
    // 1. Activate  : the glass dock auto-injects when the DOM is ready. Toggle it with Alt+Shift+R.
    // 2. Operate   : use the site. Everything is captured live — the NETWORK /
    //                CONSOLE / REPORT / DATA tabs update in real time.
    // 3. Silence   : reconEngine.applyMuteRules('play.google.com/log')
    //                (capture continues; only the console feed is silenced)
    // 4. Block     : reconEngine.applyBlockRules('/_/rpc/PostImage/Annotate')
    //                (matching fetch/XHR/beacon requests are MITM-blocked and
    //                pacified with 204 through the shared NetHook hub)
    // 5. Extract   : the REPORT button copies the full forensic markdown report, or use
    //                reconEngine.copySessionData(), then run: copy(reconEngine.sessionData)
    // 6. Fresh run : PURGE button, reconEngine.startNewSession() or
    //                chimeraRecon.startNewSession()
    // 7. Float     : the FLOAT button detaches the dock into a draggable floating panel
    //                (recon3/reconc moveability); the resizer and Alt+Shift+R work in both modes.

    // ─── 0. SINGLETON GUARD (stable key — fixes reconc's random-key lock defect) ───
    if (window.__RECON_Ω_UNIFIED_V9__) return;
    window.__RECON_Ω_UNIFIED_V9__ = true;

    // ─── 1. CONTEXT & OPSEC ALIASES (reconc lineage; makes the unsafeWindow grant real) ───
    const _window = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const _console = _window.console;
    const _JSON = _window.JSON;
    const _document = _window.document;
    const _navigator = _window.navigator;
    // Pristine console references captured BEFORE hooking, so this platform's own
    // diagnostics never feed back into the console harvester.
    const pristineConsole = {
        log: _console.log,
        warn: _console.warn,
        error: _console.error,
        debug: _console.debug
    };

    // ─── 2. CONFIGURATION & STATE ───
    const THEME = {
        cyan: '#00E5FF',
        glass: 'rgba(10, 19, 26, 0.45)',
        border: 'rgba(0, 229, 255, 0.2)',
        glow: 'rgba(0, 229, 255, 0.4)'
    };
    const BUFFER_LIMIT = 1000;        // ring-buffer ceiling for network + console captures
    const SESSION_LIMIT = 1000;       // FIFO ceiling for the raw sessionData ledger (B.1 bounded cache)
    const VIEW_SLICE = 50;            // rows rendered per live tab (max of recond 40 / recon4 50)
    const SNIPPET_LEN = 500;          // max characters stored per captured raw payload
    const CONSOLE_TYPES = ['log', 'warn', 'error', 'info', 'debug'];   // union of recon3 (4) + recon4 (5)
    const REPORT_DEBOUNCE_MS = 2000;  // recon4 clipboard debounce
    const BOOT_POLL_MS = 50;          // reconc boot-poll cadence
    const BOOT_POLL_MAX = 200;        // B.1: every interval carries an attempt ceiling (10s)
    const HOST_ID = 'psi-dock-host';  // stable host id (recond/recon4 injection guard)
    const STYLE_ID = 'psi-recon-toast-styles';
    const CSS_PREFIX = 'psi' + Math.random().toString(36).slice(2, 8);   // reconc OPSEC polymorphism
    const JWT_PATTERN = /eyJ[a-zA-Z0-9._-]+/g;                            // recond/recon4 identity pattern

    const STATE = {
        network: [],
        logs: [],
        identities: new Set(),
        sessionData: [],
        startTime: new Date().toISOString(),
        currentTab: 'net',
        isHidden: false,
        isFloat: false,
        lastReportCopy: 0,
        packetCount: 0,
        logCount: 0,
        isInitialized: false,
        hooksInstalled: false,
        isUiReady: false,
        blockRules: [],
        muteRules: []
    };

    // Dock references (closed shadow root is unreachable from outside by design)
    let dockHost = null;
    let dockShadow = null;
    let panelEl = null;
    let viewportEl = null;

    // Per-MessageEvent dedupe table shared by the passive listener and the wrapper
    const seenMessages = new WeakSet();

    // ─── 3. HELPERS ───
    const HELPERS = {
        log: (...args) => pristineConsole.log('%c[Ψ-RECON-Ω UNIFIED v9.1.1-Ω]%c', 'color:#00E5FF;font-weight:bold;', 'color:inherit;', ...args),
        error: (...args) => pristineConsole.error('%c[Ψ-RECON-Ω UNIFIED v9.1.1-Ω]%c', 'color:#FF0066;font-weight:bold;', 'color:inherit;', ...args),
        debug: (...args) => pristineConsole.debug('[Ψ-RECON-Ω interceptor]', ...args),
        escapeHtml: (text) => String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])),
        safeStringify: (value) => {
            try { return _JSON.stringify(value, null, 2); }
            catch (stringifyError) { return '[Unserializable Object]'; }
        },
        normalizeUrl: (input) => {
            if (typeof input === 'string') return input;
            if (input && typeof input.url === 'string') return input.url;    // Request objects
            if (input && typeof input.href === 'string') return input.href;  // URL objects
            return '[unknown]';                                              // recon4 label
        },
        normalizePayload: (payload) => {
            if (payload == null) return null;
            if (typeof payload === 'string') {
                return { format: 'text', content: payload.length > SNIPPET_LEN ? payload.substring(0, SNIPPET_LEN) : payload };
            }
            if (typeof payload === 'object' && ('format' in payload) && ('content' in payload)) return payload;
            return { format: 'binary', content: '[binary]' };                // recon4 non-string label
        },
        harvestIdentities: (text) => {
            if (typeof text !== 'string' || !text) return;
            const tokens = text.match(JWT_PATTERN);
            /* 12b-F06 (v9.1.2): FIFO cap — the same B.1 discipline as the
             * BUFFER/SESSION/PENDING siblings (1000); insertion order is the
             * eviction order. */
            if (tokens) tokens.forEach((token) => {
                STATE.identities.add(token);
                if (STATE.identities.size > 1000) {
                    STATE.identities.delete(STATE.identities.values().next().value);
                }
            });
        },
        markHooked: (fn) => {
            try { Object.defineProperty(fn, '__psiReconHooked', { value: true, configurable: true }); }
            catch (markerError) { HELPERS.debug('hook marker failed:', markerError); }
        }
    };

    // ─── 4. UI PLUMBING (event bus + rAF-coalesced rendering + clipboard + toast) ───
    const UI = {
        renderPending: false,
        notifyUI() {
            _window.dispatchEvent(new _window.CustomEvent('psi-update'));        // recond lineage bus
            _window.dispatchEvent(new _window.CustomEvent('psi-recon-update'));  // recon4 lineage bus
            UI.scheduleRender();
        },
        scheduleRender() {
            if (UI.renderPending || !STATE.isUiReady) return;
            UI.renderPending = true;
            const raf = _window.requestAnimationFrame || ((fn) => setTimeout(fn, 16));
            raf(() => {
                UI.renderPending = false;
                updateView();
                updateHUD();
            });
        },
        injectStyles() {
            if (_document.getElementById(STYLE_ID)) return;
            const style = _document.createElement('style');
            style.id = STYLE_ID;
            style.textContent = `
                .${CSS_PREFIX}-toast { position:fixed; bottom:20px; left:50%; transform:translateX(-50%);
                    background:rgba(10,19,26,0.95); color:#00E5FF; padding:10px 22px; border-radius:6px;
                    font:15px 'JetBrains Mono', monospace; z-index:2147483647; opacity:0; transition:opacity 150ms ease-in-out; pointer-events:none; }
                .${CSS_PREFIX}-toast-visible { opacity:1; }
            `;
            (_document.head || _document.documentElement).appendChild(style);
        },
        showToast(msg, duration = 3000) {
            if (!_document.body) return;
            _document.querySelectorAll('.' + CSS_PREFIX + '-toast').forEach((el) => el.remove());
            const el = _document.createElement('div');
            el.className = CSS_PREFIX + '-toast';
            el.textContent = msg;
            _document.body.appendChild(el);
            const raf = _window.requestAnimationFrame || ((fn) => setTimeout(fn, 16));
            raf(() => el.classList.add(CSS_PREFIX + '-toast-visible'));
            setTimeout(() => {
                el.classList.remove(CSS_PREFIX + '-toast-visible');
                el.addEventListener('transitionend', () => el.remove(), { once: true });
                setTimeout(() => el.remove(), 500);   // fallback if transitionend never fires (reconc leak fix)
            }, duration);
        },
        copyToClipboard(text) {   // B.1 chain: GM_setClipboard → navigator.clipboard → execCommand
            return new Promise((resolve) => {
                try {
                    if (typeof GM_setClipboard === 'function') { GM_setClipboard(text); resolve(true); return; }
                } catch (gmError) { HELPERS.debug('[clipboard] GM_setClipboard failed:', gmError); }
                if (_navigator.clipboard && typeof _navigator.clipboard.writeText === 'function') {
                    _navigator.clipboard.writeText(text).then(() => resolve(true)).catch((navError) => {
                        HELPERS.debug('[clipboard] navigator.clipboard failed:', navError);
                        resolve(UI.fallbackExecCommand(text));
                    });
                    return;
                }
                resolve(UI.fallbackExecCommand(text));
            });
        },
        fallbackExecCommand(text) {   // B.1 clipboard fallback for cross-origin iframe contexts
            try {
                const ta = _document.createElement('textarea');
                ta.value = text;
                ta.style.cssText = 'position:fixed; left:-9999px; top:0; opacity:0;';
                _document.body.appendChild(ta);
                ta.focus();
                ta.select();
                const ok = _document.execCommand('copy');
                ta.remove();
                return ok;
            } catch (execError) {
                HELPERS.debug('[clipboard] execCommand fallback failed:', execError);
                return false;
            }
        },
        toggleFloat() {
            if (!STATE.isUiReady) return;
            STATE.isFloat = !STATE.isFloat;
            if (STATE.isFloat) {
                dockHost.style.width = 'min(760px, 92vw)';
                dockHost.style.left = '16px';
                dockHost.style.top = '16px';
                dockHost.style.bottom = 'auto';
                panelEl.style.height = '420px';
                panelEl.style.maxHeight = '80vh';
                panelEl.style.resize = 'both';       // reconc native resize capability
                panelEl.style.overflow = 'auto';
                UI.showToast('FLOAT MODE — drag the header to reposition');
            } else {
                dockHost.style.width = '100%';
                dockHost.style.left = '0';
                dockHost.style.top = 'auto';
                dockHost.style.bottom = '0';
                panelEl.style.height = '280px';
                panelEl.style.maxHeight = '';
                panelEl.style.resize = 'none';
                panelEl.style.overflow = 'hidden';
                UI.showToast('DOCK MODE');
            }
        }
    };

    // ─── 5. SHARED HOOK REGISTRY (recond/recon4 window.Hook contract, init() repaired) ───
    const Hook = {
        init() {
            if (STATE.hooksInstalled) return;
            STATE.hooksInstalled = true;
            hookConsole();               // recon3 lineage: console harvester (5 types)
            armNetworkHub();             // v9.1.0: fetch/XHR/beacon defusal + capture on the shared NetHook
            Hook.hookPostMessage();      // recond + recon4 lineage: postMessage bridge
            Hook.hookWebSocket();        // recon4 lineage: WebSocket bridge (statics preserved)
            pristineConsole.log('%c[Ψ-RECON-Ω] UNIFIED v9.1.1-Ω — ALL INTERCEPTORS ARMED', 'color:#00E5FF;font-weight:bold');
        },
        record(url, method, data, type) {          // recon4 external contract
            captureNetwork(HELPERS.normalizeUrl(url), method, null, data, type);
        },
        logConsole(type, ...args) {                // recon4 external contract
            let content;
            try {
                content = args.map((a) => {
                    if (a == null) return String(a);
                    if (typeof a === 'object') return _JSON.stringify(a, null, 2);
                    return String(a);
                }).join(' ');
            } catch (stringifyError) { content = '[Complex object]'; }
            STATE.logs.push({
                ts: new Date().toISOString(),
                localTs: new Date().toLocaleTimeString(),
                type: String(type).toUpperCase(),
                content: content
            });
            STATE.logCount++;
            if (STATE.logs.length > BUFFER_LIMIT) STATE.logs.shift();
            UI.notifyUI();
        },
        hookPostMessage() {
            // (a) Passive bridge listener (recond lineage): sees every MessageEvent
            //     delivered to window, even when no host listener exists.
            _window.addEventListener('message', (e) => {
                if (seenMessages.has(e)) return;
                seenMessages.add(e);
                Hook.recordBridge(e);
            });
            // (b) Intercepting wrapper (recon4 lineage): records before host
            //     listeners run. v9.1.3 (r18 R18-F12): THE IDENTITY CONTRACT —
            //     ONE wrapper is cached per (listener, capture) pair and
            //     reused on every registration, so the native dedup sees the
            //     same function object and fires a duplicate registration
            //     exactly ONCE (the old hook minted a fresh closure per add:
            //     double fire); the wrapper is a real function that forwards
            //     `this` (the event target) to the host listener (the old
            //     arrow-wrapper called it bare — strict-mode listeners lost
            //     their receiver); and removal resolves the cached wrapper
            //     by listener + capture (the old table keyed listener only,
            //     so a second add overwrote the first wrapper and one live
            //     callback survived a "successful" remove). handleEvent
            //     objects and non-message types pass through untouched.
            const origAdd = _window.addEventListener;
            const origRemove = _window.removeEventListener;
            const unwrap = new WeakMap(); /* listener -> Map(capture -> wrapper) */
            const captureOf = (options) => (typeof options === 'boolean' ? options : !!(options && options.capture));
            _window.addEventListener = function(type, listener, options) {
                if (type === 'message' && typeof listener === 'function') {
                    const cap = captureOf(options);
                    let byCapture = unwrap.get(listener);
                    if (!byCapture) { byCapture = new Map(); unwrap.set(listener, byCapture); }
                    let wrapped = byCapture.get(cap);
                    if (!wrapped) {
                        wrapped = function (e) {
                            if (!seenMessages.has(e)) {
                                seenMessages.add(e);
                                Hook.recordBridge(e);
                            }
                            return listener.call(this, e);
                        };
                        byCapture.set(cap, wrapped);
                    }
                    return origAdd.call(this, type, wrapped, options);
                }
                return origAdd.apply(this, arguments);
            };
            _window.removeEventListener = function(type, listener, options) {
                if (type === 'message' && typeof listener === 'function') {
                    const byCapture = unwrap.get(listener);
                    const wrappedListener = byCapture && byCapture.get(captureOf(options));
                    if (wrappedListener) {
                        byCapture.delete(captureOf(options));
                        return origRemove.call(this, type, wrappedListener, options);
                    }
                }
                return origRemove.apply(this, arguments);
            };
        },
        recordBridge(e) {
            let payload;
            try { payload = _JSON.stringify(e.data); }
            catch (bridgeError) { payload = '[non-serializable]'; }   // fixes recond's unguarded stringify
            Hook.record(_window.location.href, 'MSG', payload, 'BRIDGE');
        },
        hookWebSocket() {
            const NativeWS = _window.WebSocket;
            if (typeof NativeWS !== 'function' || NativeWS.__psiReconHooked) return;
            const WSWrapper = function(...args) {
                const ws = new NativeWS(...args);
                const bridgeUrl = HELPERS.normalizeUrl(args[0]);
                ws.addEventListener('message', (e) => {
                    const snippet = (typeof e.data === 'string') ? e.data.substring(0, SNIPPET_LEN) : '[binary/blob]';
                    captureNetwork(bridgeUrl, 'WS', null, { format: 'ws-in', content: snippet }, 'BRIDGE');
                });
                const nativeSend = (typeof ws.send === 'function') ? ws.send.bind(ws) : null;
                if (nativeSend) {
                    ws.send = (data) => {                 // outgoing bridge capture (new capability)
                        const snippet = (typeof data === 'string') ? data.substring(0, SNIPPET_LEN) : '[binary/blob]';
                        captureNetwork(bridgeUrl, 'WS', { format: 'ws-out', content: snippet }, null, 'BRIDGE');
                        return nativeSend(data);
                    };
                }
                return ws;
            };
            // Preserve constructor statics and prototype identity (fixes recon4's
            // instanceof / READY-state regression).
            ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach((key) => {
                if (NativeWS[key] !== undefined) {
                    try { Object.defineProperty(WSWrapper, key, { value: NativeWS[key], configurable: true }); }
                    catch (staticError) { HELPERS.debug('WebSocket static copy failed:', staticError, key); }
                }
            });
            try { WSWrapper.prototype = NativeWS.prototype; }
            catch (protoError) { HELPERS.debug('WebSocket prototype link failed:', protoError); }
            HELPERS.markHooked(WSWrapper);
            _window.WebSocket = WSWrapper;
        }
    };

    // ─── 6. OPERATOR CONTROL SURFACES (reconh C2 + reconc facade) ───
    const API = {
        get sessionData() { return STATE.sessionData; },
        purgeAll() {
            STATE.network = [];
            STATE.logs = [];
            STATE.sessionData = [];
            STATE.identities.clear();
            STATE.packetCount = 0;
            STATE.logCount = 0;
            UI.notifyUI();
        },
        startNewSession() {
            API.purgeAll();
            HELPERS.log('New reconnaissance session started. All captured data has been cleared.');
            UI.showToast('New Recon Session Started');
        },
        applyBlockRules(rulesStr) {
            if (typeof rulesStr !== 'string') { HELPERS.error('applyBlockRules expects a string.'); return; }
            STATE.blockRules = rulesStr.split('\n').map((r) => r.trim()).filter(Boolean);
            HELPERS.log('Applied ' + STATE.blockRules.length + ' block rule(s):', STATE.blockRules);
        },
        applyMuteRules(rulesStr) {
            if (typeof rulesStr !== 'string') { HELPERS.error('applyMuteRules expects a string.'); return; }
            STATE.muteRules = rulesStr.split('\n').map((r) => r.trim()).filter(Boolean);
            HELPERS.log('Applied ' + STATE.muteRules.length + ' mute rule(s):', STATE.muteRules);
        },
        copySessionData() {
            if (STATE.sessionData.length === 0) { HELPERS.log('Session data is empty. Nothing to copy.'); return; }
            HELPERS.log('Session data (' + STATE.sessionData.length + ' entries) staged below.');
            pristineConsole.log(STATE.sessionData);
            HELPERS.log('>>> FOOLPROOF COPY: Run the following command in the console to copy the data as a JSON object:');
            pristineConsole.log('copy(reconEngine.sessionData)');
        }
    };

    // ─── 7. CORE PARSING & CAPTURE (reconh + reconc + recon3 lineage) ───

    function safeDeepClone(obj) {
        try { return _JSON.parse(_JSON.stringify(obj)); }
        catch (cloneError) { HELPERS.error('Clone failed:', cloneError); return null; }
    }

    async function parseBody(body, headers = {}) {
        if (body == null) return { format: 'empty', content: null };
        const contentType = (headers && typeof headers.get === 'function')
            ? (headers.get('content-type') || '')
            : ((headers && headers['content-type']) || '');
        try {
            if (body instanceof _window.FormData) {
                const fields = {};
                for (const [key, value] of body.entries()) {
                    fields[key] = (value instanceof _window.File)
                        ? { fileName: value.name, fileSize: value.size, fileType: value.type }
                        : value;
                }
                return { format: 'form-data', content: fields };
            }
            if (body instanceof _window.URLSearchParams) {
                return { format: 'urlencoded', content: Object.fromEntries(body.entries()) };
            }
            if (body instanceof _window.Blob) {
                const blobText = await body.text();
                try { return { format: 'json-from-blob', content: _JSON.parse(blobText) }; }
                catch (blobJsonError) { return { format: 'text-from-blob', content: blobText.substring(0, SNIPPET_LEN) }; }
            }
            if (typeof body === 'string') {
                try { return { format: 'json-from-string', content: _JSON.parse(body) }; }
                catch (jsonError) { return { format: 'text', content: body.substring(0, SNIPPET_LEN) }; }
            }
            if (typeof body === 'object' && typeof body.text === 'function') {
                const streamText = await body.text();
                try { return { format: 'json', content: _JSON.parse(streamText) }; }
                catch (streamJsonError) { return { format: 'text', content: streamText.substring(0, SNIPPET_LEN) }; }
            }
            if (body instanceof _window.ArrayBuffer) {
                return { format: 'binary', content: '[ArrayBuffer ' + body.byteLength + ' bytes]' };
            }
            if (typeof body === 'object') {
                // Pre-parsed bodies (XHR responseType 'json') pass through and are
                // deep-cloned downstream — fixes reconc's JSON.parse(object) crash.
                return { format: 'object', content: body };
            }
            return { format: 'unknown', content: '[Unsupported Body Type]' };
        } catch (parseError) {
            return { format: 'error', content: '[Parse Error: ' + (parseError && parseError.message) + ']' };
        }
    }

    function logApiResponse(source, url, data, type, method) {
        const clonedData = safeDeepClone(data);
        if (clonedData === null) return;   // uncloneable payloads are skipped (baseline guarantee)
        STATE.sessionData.push({
            timestamp: new Date().toISOString(),
            source: source,
            url: url,
            type: type,
            method: method,
            data: clonedData
        });
        if (STATE.sessionData.length > SESSION_LIMIT) STATE.sessionData.shift();   // B.1 FIFO eviction
        if (url && STATE.muteRules.some((rule) => url.includes(rule))) {
            UI.notifyUI();   // reconh guarantee: always recorded, console feed silenced only
            return;
        }
        pristineConsole.log('[Ψ-RECON-Ω] [' + String(type).toUpperCase() + '] ' + (method || 'GET') + ' -> ' + url, clonedData);
        UI.notifyUI();
    }

    function captureNetwork(url, method, req, res, proto) {
        url = String(url == null ? '' : url);
        if (!url || url.includes('blob:') || url.includes('data:')) return;   // recon3 blob: + recon4 data: filters
        const request = req ? HELPERS.normalizePayload(req) : null;
        const response = HELPERS.normalizePayload(res);
        STATE.network.push({
            timestamp: new Date().toISOString(),
            localTs: new Date().toLocaleTimeString(),
            protocol: proto || 'NET',
            method: String(method || 'GET').toUpperCase(),
            url: url,
            displayUrl: url.split('?')[0],        // recond/recon4 query-stripped display form
            request: request,
            response: response
        });
        STATE.packetCount++;
        if (STATE.network.length > BUFFER_LIMIT) STATE.network.shift();
        HELPERS.harvestIdentities(url + ' ' + HELPERS.safeStringify(request) + ' ' + HELPERS.safeStringify(response));
        UI.notifyUI();
    }

    // ─── 8. NETWORK DEFUSAL & CAPTURE — the shared NetHook hub (v9.1.0) ───
    // The reconh/recon3/reconc fetch/XHR recorders rode their own wraps
    // until v9.1.0; they now subscribe to the suite's shared NetHook
    // singleton (kernel/net.js, build-inlined as __4NDR0_NET_API__): one
    // wrap set per realm, shared with every co-installed suite script —
    // the stacked-proxy interference the sink census measured is gone.
    // Recon keeps its full baseline surface, expressed as hub verdicts
    // and structured traffic events instead of local proxies:
    //   - MITM block rules → request-time respond verdicts (the same 204
    //     pacification; fetch resolves a phantom Response, XHR delivers
    //     the full mocked load surface on the hub cadence, and the
    //     blocklist doctrine now extends to beacons);
    //   - request/response envelopes → traffic events, phase-correlated
    //     by the hub's exchange id (request parses awaited exactly like
    //     the loadend await the local facade performed);
    //   - external-block logging + the reconh TypeError→204 pacification
    //     → the onError recovery channel (hub vetoes from co-installed
    //     defusers are final and never un-defused).
    const NET_HUB = typeof __4NDR0_NET_API__ !== 'undefined' ? __4NDR0_NET_API__ : null;   // build-inlined (tools/build.mjs CANON_KERNEL; kernel-less safe)

    // In-flight request parses, keyed by hub exchange id — bounded FIFO
    // (B.1): beyond 512 concurrent exchanges the oldest entry evicts and
    // its response records a null request envelope (the exact shape a
    // bodyless GET always produced).
    const PENDING_LIMIT = 512;
    const pendingRequests = new Map();   // id -> { reqUrl, promise }

    function stashPending(id, reqUrl, promise) {
        pendingRequests.set(id, { reqUrl: reqUrl, promise: promise });
        if (pendingRequests.size > PENDING_LIMIT) {
            pendingRequests.delete(pendingRequests.keys().next().value);
        }
    }

    function ledgerLabel(kind) {
        return kind === 'xhr' ? 'XHR' : kind === 'beacon' ? 'BEACON' : 'FETCH';
    }

    function messageLabel(kind) {
        return kind === 'xhr' ? 'XHR' : kind === 'beacon' ? 'Beacon' : 'Fetch';
    }

    function armNetworkHub() {
        if (!NET_HUB) return;
        // Defusal — the reconh MITM blocklist as request-time verdicts: a
        // blocked exchange never leaves the page.
        NET_HUB.onRequest((req) => {
            const url = HELPERS.normalizeUrl(req.url);
            if (url && STATE.blockRules.some((rule) => url.includes(rule))) {   // reconh MITM block
                const kind = messageLabel(req.kind);
                const method = String(req.method || 'GET').toUpperCase();
                HELPERS.log('[MITM] BLOCKED ' + kind + ' request to: ' + url);
                parseBody(req.body).then((blockedBody) => {
                    logApiResponse(ledgerLabel(req.kind), url, { body: blockedBody }, 'blocked', method);
                }).catch((blockedParseError) => {
                    HELPERS.debug('[interceptor] blocked-body parse failed:', blockedParseError);
                });
                return { respond: { status: 204, statusText: 'Blocked by ReconEngine Rule' } };
            }
            return undefined;
        });

        // Observation — the recon3 rich capture + reconc parsing as
        // structured traffic events (every fetch status, XHR loads,
        // phantom parity; request bodies awaited, never raced).
        NET_HUB.onTraffic((ev) => {
            const url = HELPERS.normalizeUrl(ev.url);
            const method = String(ev.method || 'GET').toUpperCase();

            if (ev.phase === 'request') {
                // Baseline parity: fetch logged request envelopes only when
                // a body was present; XHR always logged (empty envelope for
                // bodyless sends). Beacons are the v9.1.0 forensic
                // extension of the same recorder to the third channel.
                if (ev.kind === 'fetch' && ev.body == null) return;
                const parse = parseBody(ev.body).catch(() => ({ format: 'error', content: null }));
                stashPending(ev.id, url, parse);
                parse.then((requestEnvelope) => {
                    logApiResponse(ledgerLabel(ev.kind), url, requestEnvelope, 'request', method);
                });
                return;
            }

            if (ev.phase === 'response') {
                if (ev.kind === 'beacon') return;   // beacons have no response phase on the hub
                const pending = pendingRequests.get(ev.id);
                const captureUrl = pending ? pending.reqUrl : url;   // open-time URL (baseline shape)
                pendingRequests.delete(ev.id);
                parseBody(ev.body, { 'content-type': ev.contentType || '' })   // recon3 rich + reconc headers-aware
                    .then((responseEnvelope) => {
                        return (pending ? pending.promise : Promise.resolve(null)).then((requestEnvelope) => {
                            captureNetwork(captureUrl, method, requestEnvelope, responseEnvelope, ledgerLabel(ev.kind));
                            logApiResponse(ledgerLabel(ev.kind), url, responseEnvelope, 'response', method);
                        });
                    })
                    .catch((responseParseError) => {
                        HELPERS.debug('[interceptor] ' + ledgerLabel(ev.kind) + ' response parse failed:', responseParseError);
                    });
                return;
            }

            // Error phase — XHR external blocks (reconh twin), hub vetoes
            // from co-installed defusers (forensic observation only — a
            // veto is final and never un-defused), and real non-TypeError
            // fetch failures exactly as the local facade logged them
            // (TypeError-class failures log — and pacify — in the onError
            // recoverer below, so they do not double-log here).
            if (ev.kind === 'xhr') {
                if (!(url && STATE.muteRules.some((rule) => url.includes(rule)))) {
                    HELPERS.error('XHR Error for ' + method + ' ' + url + '. This may be due to an external filter.');
                }
                logApiResponse('XHR', url, { error: 'XHR failed' }, 'external_block', method);
                return;
            }
            if (ev.source === 'veto') {
                logApiResponse('FETCH', url, { error: 'Failed to fetch' }, 'external_block', method);
                return;
            }
            if (ev.errorName !== 'TypeError') {
                HELPERS.error('Fetch failed for ' + method + ' ' + url + ': ' + (ev.errorMessage || 'network error'));
            }
        });

        // Recovery — the reconh 204 pacification: an externally-nulled
        // fetch (ad-blocker / dead endpoint) resolves as a synthetic 204
        // instead of crashing the host app. TypeError-class only — the
        // instanceof gate the local facade carried; hub vetoes never
        // reach this consult (final by kernel contract).
        NET_HUB.onError((ev) => {
            const url = HELPERS.normalizeUrl(ev.url);
            const method = String(ev.method || 'GET').toUpperCase();
            if (ev.errorName === 'TypeError') {
                if (!(url && STATE.muteRules.some((rule) => url.includes(rule)))) {
                    HELPERS.error('Fetch to ' + url + ' was blocked by an external filter (e.g., ad-blocker).');
                }
                logApiResponse('FETCH', url, { error: ev.errorMessage || 'Failed to fetch' }, 'external_block', method);
                return { respond: { status: 204, statusText: 'Intercepted & Nullified by ReconEngine' } };
            }
            return undefined;
        });

        HELPERS.log('NetHub interception active on the shared NetHook (recorder + block/mute + identity rules ARMED).');
    }


    function hookConsole() {
        CONSOLE_TYPES.forEach((type) => {
            const org = _console[type];
            if (typeof org !== 'function' || org.__psiReconHooked) return;
            _console[type] = (...args) => {
                Hook.logConsole(type, ...args);
                return org.apply(_console, args);
            };
            HELPERS.markHooked(_console[type]);
        });
        HELPERS.log('Console harvester ARMED (log/warn/error/info/debug).');
    }

    // ─── 9. REPORTING (recon3 full forensic + recond/recon4 compact) ───

    function generateReport() {          // compact dock report (recond/recon4 lineage)
        let r = '# 📂 Ψ-FORENSIC RECON REPORT\n';
        r += '**Host:** ' + _window.location.host + '\n';
        r += '**Session Start:** ' + STATE.startTime + '\n';
        r += '**Time:** ' + new Date().toISOString() + '\n\n';
        r += '## 🌐 Identities (' + STATE.identities.size + ')\n';
        r += STATE.identities.size
            ? [...STATE.identities].map((identity) => '* `' + identity.slice(0, 40) + '...`').join('\n')
            : '* None';
        r += '\n\n## 📡 Network (last ' + VIEW_SLICE + ')\n| Type | Method | Path |\n|---|---|---|\n';
        r += STATE.network.slice(-VIEW_SLICE).reverse()
            .map((n) => '| ' + n.protocol + ' | ' + n.method + ' | `' + String(n.displayUrl).replace(/\|/g, '\\|') + '` |')
            .join('\n') || '| | | |';
        r += '\n\n## 🖥️ Console (last ' + VIEW_SLICE + ')\n';
        r += STATE.logs.slice(-VIEW_SLICE).reverse()
            .map((l) => '[' + l.ts + '] ' + l.type + ': ' + String(l.content).replace(/\|/g, '\\|'))
            .join('\n') || '* None';
        r += '\n\n## 🧾 Session Ledger (last ' + VIEW_SLICE + ' of ' + STATE.sessionData.length + ')\n';
        r += STATE.sessionData.slice(-VIEW_SLICE).reverse()
            .map((s) => '[' + s.timestamp + '] ' + s.source + ' ' + s.type + ' ' + s.method + ' ' + s.url)
            .join('\n') || '* None';
        return r;
    }

    function generateMarkdownReport() {  // full forensic report (recon3 lineage, superset)
        let md = '# 📂 Ψ-FORENSIC RECON REPORT\n';
        md += '**Session Start:** ' + STATE.startTime + '\n';
        md += '**Report Generated:** ' + new Date().toISOString() + '\n';
        md += '**Target Host:** ' + _window.location.host + '\n\n';
        md += '## 📊 Telemetry Summary\n';
        md += '* Total Network Packets: ' + STATE.packetCount + '\n';
        md += '* Total Console Logs: ' + STATE.logCount + '\n';
        md += '* Session Ledger Events: ' + STATE.sessionData.length + '\n';
        md += '* Identities Harvested: ' + STATE.identities.size + '\n\n';
        md += '## 🌐 Identities\n';
        md += STATE.identities.size
            ? [...STATE.identities].map((identity) => '* `' + identity.slice(0, 40) + '...`').join('\n')
            : '* None';
        md += '\n\n## 🌐 Network Stream (' + STATE.network.length + ' entries)\n';
        STATE.network.forEach((n) => {
            md += '### [' + n.protocol + '] ' + n.method + ' - ' + n.url + '\n';
            md += '* **Timestamp:** ' + n.timestamp + '\n';
            if (n.request) md += '* **Request Payload:** ```json\n' + HELPERS.safeStringify(n.request) + '\n```\n';
            md += '* **Response:** ```json\n' + HELPERS.safeStringify(n.response) + '\n```\n\n';
            md += '---\n';
        });
        md += '\n## 💻 Console Output (' + STATE.logs.length + ' entries)\n';
        md += '| Timestamp | Type | Content |\n|---|---|---|\n';
        STATE.logs.forEach((l) => {
            md += '| ' + l.ts + ' | ' + l.type + ' | `' + String(l.content).substring(0, 200).replace(/\|/g, '\\|') + '` |\n';
        });
        md += '\n## 🧾 Raw Session Ledger (' + STATE.sessionData.length + ' events)\n';
        md += '```json\n' + HELPERS.safeStringify(STATE.sessionData) + '\n```\n';
        return md;
    }

    // ─── 10. DOCK UI (recond/recon4 glass dock + recon3 HUD counters + reconc float/drag) ───

    function injectHUD() {
        if (_document.getElementById(HOST_ID)) return null;
        const host = _document.createElement('div');
        host.id = HOST_ID;
        host.style.cssText = 'all:initial; position:fixed; bottom:0; left:0; width:100%; z-index:2147483647; pointer-events:none;';
        _document.documentElement.appendChild(host);
        const shadow = host.attachShadow({ mode: 'closed' });
        const style = _document.createElement('style');
        style.textContent = `
            #panel { width:100%; height:280px; background:${THEME.glass}; border-top:1px solid ${THEME.border};
                backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px);
                display:flex; flex-direction:column; font-family:'JetBrains Mono',monospace;
                overflow:hidden; color:#fff; box-shadow:0 -4px 15px ${THEME.glow};
                transition:transform 300ms cubic-bezier(0.4,0,0.2,1), opacity 150ms ease-in-out; pointer-events:auto; }
            #panel.hidden { transform:translateY(100%); }
            #resizer { height:8px; cursor:ns-resize; width:100%; background:transparent; position:absolute; top:0; z-index:10; }
            #resizer:hover { background:${THEME.border}; }
            .header { display:flex; justify-content:space-between; align-items:center; padding:10px 15px;
                background:rgba(0,229,255,0.05); border-bottom:1px solid ${THEME.border}; }
            .header-info { display:flex; align-items:center; gap:10px; color:${THEME.cyan}; font-weight:bold; font-size:11px; }
            .counters { display:flex; gap:8px; font-size:9px; color:rgba(0,229,255,0.35); }
            .tabs { display:flex; background:rgba(0,0,0,0.2); }
            .tab { padding:8px 20px; cursor:pointer; font-size:10px; border-right:1px solid ${THEME.border}; opacity:0.6; }
            .tab.active { opacity:1; color:${THEME.cyan}; background:rgba(0,229,255,0.05); border-bottom:2px solid ${THEME.cyan}; }
            #viewport { flex:1; overflow-y:auto; padding:10px; font-size:9px; background:rgba(0,0,0,0.1);
                white-space:pre-wrap; word-break:break-all; }
            .row { margin-bottom:3px; border-bottom:1px solid rgba(255,255,255,0.02); padding:2px 0; }
            .btn { background:transparent; border:1px solid ${THEME.border}; color:${THEME.cyan};
                padding:3px 10px; font-size:10px; cursor:pointer; font-weight:bold; transition:0.2s; }
            #status { font-size:9px; color:#00E5FF; text-align:center; border:1px solid rgba(0,229,255,0.15); padding:4px; margin:0 15px 8px 15px; }
        `;
        shadow.appendChild(style);
        const ui = _document.createElement('div');
        ui.id = 'panel';
        /* [R3] element-built panel (was an innerHTML template inside the
         * closed shadow root). IDs/classes/handlers preserved 1:1. */
        const resizer = _document.createElement('div');
        resizer.id = 'resizer';
        const header = _document.createElement('div');
        header.className = 'header';
        const headerInfo = _document.createElement('div');
        headerInfo.className = 'header-info';
        const SVG_NS = 'http://www.w3.org/2000/svg';
        const glyph = _document.createElementNS(SVG_NS, 'svg');
        glyph.setAttribute('viewBox', '0 0 128 128');
        glyph.setAttribute('style', 'width:14px;height:14px;');
        const glyphRing = _document.createElementNS(SVG_NS, 'path');
        glyphRing.setAttribute('d', 'M 64,12 A 52,52 0 1 1 63.9,12 Z');
        glyphRing.setAttribute('stroke', THEME.cyan);
        glyphRing.setAttribute('fill', 'none');
        glyphRing.setAttribute('stroke-width', '2');
        const glyphPsi = _document.createElementNS(SVG_NS, 'text');
        glyphPsi.setAttribute('x', '64');
        glyphPsi.setAttribute('y', '75');
        glyphPsi.setAttribute('text-anchor', 'middle');
        glyphPsi.setAttribute('fill', THEME.cyan);
        glyphPsi.setAttribute('font-size', '50');
        glyphPsi.setAttribute('font-weight', '700');
        glyphPsi.textContent = 'Ψ';
        glyph.append(glyphRing, glyphPsi);
        const titleSpan = _document.createElement('span');
        titleSpan.textContent = 'RECON_Ω_UNIFIED_9.1.1-Ω';
        const counters = _document.createElement('span');
        counters.className = 'counters';
        counters.append('PKT:', (() => { const b = _document.createElement('b'); b.id = 'p-count'; b.textContent = '0'; return b; })(),
            ' LOG:', (() => { const b = _document.createElement('b'); b.id = 'l-count'; b.textContent = '0'; return b; })(),
            ' ID:', (() => { const b = _document.createElement('b'); b.id = 'i-count'; b.textContent = '0'; return b; })(),
            ' EVT:', (() => { const b = _document.createElement('b'); b.id = 'evt-count'; b.textContent = '0'; return b; })());
        headerInfo.append(glyph, titleSpan, counters);
        const headerBtns = _document.createElement('div');
        headerBtns.style.cssText = 'display:flex; gap:10px;';
        const mkBtn = (id, text, extraStyle) => {
            const b = _document.createElement('button');
            b.className = 'btn';
            b.id = id;
            if (extraStyle) b.style.cssText = extraStyle;
            b.textContent = text;
            return b;
        };
        headerBtns.append(
            mkBtn('do-float', 'FLOAT'),
            mkBtn('do-rep', 'REPORT'),
            mkBtn('do-purge', 'PURGE', 'color:#ff0055;'));
        header.append(headerInfo, headerBtns);
        const tabs = _document.createElement('div');
        tabs.className = 'tabs';
        const mkTab = (id, text, active) => {
            const t = _document.createElement('div');
            t.className = 'tab' + (active ? ' active' : '');
            t.id = id;
            t.textContent = text;
            return t;
        };
        tabs.append(
            mkTab('tab-net', 'NETWORK', true),
            mkTab('tab-log', 'CONSOLE', false),
            mkTab('tab-rep', 'REPORT', false),
            mkTab('tab-data', 'DATA', false));
        const status = _document.createElement('div');
        status.id = 'status';
        status.className = 'status';
        status.textContent = 'SNIFFING_ACTIVE...';
        const viewport = _document.createElement('div');
        viewport.id = 'viewport';
        ui.append(resizer, header, tabs, status, viewport);
        shadow.appendChild(ui);
        return { host: host, shadow: shadow, ui: ui };
    }

    function injectUI() {
        if (STATE.isUiReady) return;
        const hud = injectHUD();
        if (!hud) return;
        STATE.isUiReady = true;
        dockHost = hud.host;
        dockShadow = hud.shadow;
        panelEl = hud.ui;
        viewportEl = dockShadow.getElementById('viewport');

        // Event delegation for tabs and buttons (recon4 lineage)
        panelEl.addEventListener('click', (e) => {
            const target = e.target.closest ? e.target.closest('.tab, .btn') : null;
            if (!target) return;
            if (target.classList.contains('tab')) {
                dockShadow.querySelectorAll('.tab').forEach((tab) => tab.classList.remove('active'));
                target.classList.add('active');
                STATE.currentTab = target.id.replace('tab-', '');
                updateView();
            } else if (target.id === 'do-rep') {
                if (Date.now() - STATE.lastReportCopy < REPORT_DEBOUNCE_MS) return;   // recon4 debounce
                STATE.lastReportCopy = Date.now();
                UI.copyToClipboard(generateMarkdownReport()).then((copied) => {
                    UI.showToast(copied
                        ? 'Full forensic report copied to clipboard!'
                        : 'Clipboard copy failed — open the REPORT tab and copy manually.');
                });
                target.textContent = 'COPIED TO CLIPBOARD!';   // recon3 visual feedback
                target.style.background = '#00E5FF';
                target.style.color = '#000';
                setTimeout(() => {
                    target.textContent = 'REPORT';
                    target.style.background = '';
                    target.style.color = '';
                }, 2000);
            } else if (target.id === 'do-purge') {
                API.startNewSession();   // recond/recon4 PURGE + reconc New Session semantics
            } else if (target.id === 'do-float') {
                UI.toggleFloat();
            }
        });

        // Resizer (recond/recon4 lineage) — dock-mode vertical resize
        const resizer = dockShadow.getElementById('resizer');
        resizer.addEventListener('mousedown', (e) => {
            e.preventDefault();
            const startY = e.clientY;
            const startH = panelEl.offsetHeight;
            const onMove = (ev) => {
                const h = _window.innerHeight - ev.clientY;
                // Safety floor 40px / ceiling 95% of viewport so the resizer stays reachable
                if (h > 40 && h < _window.innerHeight * 0.95) panelEl.style.height = h + 'px';
            };
            const onUp = () => {
                _document.removeEventListener('mousemove', onMove);
                _document.removeEventListener('mouseup', onUp);
            };
            _document.addEventListener('mousemove', onMove);
            _document.addEventListener('mouseup', onUp);
        });

        // Header drag (recon3/reconc lineage) — repositioning in float mode
        const header = dockShadow.querySelector('.header');
        header.addEventListener('mousedown', (e) => {
            if (!STATE.isFloat) return;
            e.preventDefault();
            const rect = panelEl.getBoundingClientRect();
            const offsetX = e.clientX - rect.left;
            const offsetY = e.clientY - rect.top;
            const onMouseMove = (ev) => {
                dockHost.style.left = (ev.clientX - offsetX) + 'px';
                dockHost.style.top = (ev.clientY - offsetY) + 'px';
            };
            const onMouseUp = () => {
                _document.removeEventListener('mousemove', onMouseMove);
                _document.removeEventListener('mouseup', onMouseUp);
            };
            _document.addEventListener('mousemove', onMouseMove);
            _document.addEventListener('mouseup', onMouseUp);
        });

        // Alt+Shift+R hide/show (recond/recon4 lineage, phantom-click mitigation).
        // Suite collision fix: bare Alt+R is owned by PageCraft's broken-image
        // retrigger (legacy BrokenImgFixer binding); Recon takes the shifted combo.
        const _rcBusInit = ((typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.__4NDR0_HOTKEY_BUS__) || (typeof window !== 'undefined' && window.__4NDR0_HOTKEY_BUS__));
        if (_rcBusInit && typeof _rcBusInit.announce === 'function') _rcBusInit.announce({ script: 'Recon', id: 'Alt+Shift+R', defaultCombo: 'Alt+Shift+R', scope: 'fixed' });
        _window.addEventListener('keydown', (e) => {
            const _rcBus = ((typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.__4NDR0_HOTKEY_BUS__) || (typeof window !== 'undefined' && window.__4NDR0_HOTKEY_BUS__));
            const _rcHit = (_rcBus && typeof _rcBus.matchesEvent === 'function')
                ? _rcBus.matchesEvent(e, 'Recon', 'Alt+Shift+R', 'Alt+Shift+R')
                : (e.altKey && e.shiftKey && (e.key || '').toLowerCase() === 'r');
            if (_rcHit) {
                STATE.isHidden = !STATE.isHidden;
                panelEl.classList.toggle('hidden');
                dockHost.style.visibility = STATE.isHidden ? 'hidden' : 'visible';
                updateHUD();
            }
        });

        // Live updates (recond 'psi-update' + recon4 'psi-recon-update' buses)
        _window.addEventListener('psi-update', UI.scheduleRender);
        _window.addEventListener('psi-recon-update', UI.scheduleRender);

        UI.injectStyles();
        updateView();
        updateHUD();
        UI.showToast('Ψ-RECON-Ω UNIFIED v9.1.1-Ω ARMED');
    }

    function updateView() {
        if (!STATE.isUiReady || !viewportEl) return;
        /* [R3] element-built views (was per-row HTML string assembly —
         * textContent carries the payloads, so escapeHtml is no longer
         * needed on this path: structural safety by construction). */
        const mkRow = (...kids) => {
            const row = _document.createElement('div');
            row.className = 'row';
            row.append(...kids.filter(Boolean));
            return row;
        };
        const mkSpan = (color, text) => {
            const s = _document.createElement('span');
            if (color) s.style.color = color;
            s.textContent = text;
            return s;
        };
        const mkPre = (text) => {
            const pre = _document.createElement('pre');
            pre.style.cssText = 'white-space:pre-wrap; color:#67E8F9; margin:0;';
            pre.textContent = text;
            return pre;
        };
        if (STATE.currentTab === 'net') {
            const rows = STATE.network.slice(-VIEW_SLICE).reverse().map((n) =>
                mkRow(
                    mkSpan('rgba(103,232,249,0.5)', '[' + n.localTs + ']'),
                    ' ',
                    mkSpan(THEME.cyan, n.protocol),
                    ' ' + n.method + ' ' + n.displayUrl));
            viewportEl.replaceChildren(...(rows.length ? rows : [mkRow('* No traffic captured yet.')]));
        } else if (STATE.currentTab === 'log') {
            const rows = STATE.logs.slice(-VIEW_SLICE).reverse().map((l) =>
                mkRow(
                    mkSpan('rgba(103,232,249,0.5)', '[' + l.localTs + ']'),
                    ' ' + l.type + ': ' + l.content));
            viewportEl.replaceChildren(...(rows.length ? rows : [mkRow('* No console output captured yet.')]));
        } else if (STATE.currentTab === 'rep') {
            viewportEl.replaceChildren(mkPre(generateReport()));
        } else {
            // DATA tab — reconc's raw JSON ledger view
            viewportEl.replaceChildren(mkPre(HELPERS.safeStringify(STATE.sessionData) || '[]'));
        }
    }

    function updateHUD() {
        if (!STATE.isUiReady || !dockShadow) return;
        const packetCountEl = dockShadow.getElementById('p-count');
        const logCountEl = dockShadow.getElementById('l-count');
        const identityCountEl = dockShadow.getElementById('i-count');
        const eventCountEl = dockShadow.getElementById('evt-count');
        const statusLine = dockShadow.getElementById('status');
        if (packetCountEl) packetCountEl.textContent = STATE.packetCount;
        if (logCountEl) logCountEl.textContent = STATE.logCount;
        if (identityCountEl) identityCountEl.textContent = STATE.identities.size;
        if (eventCountEl) eventCountEl.textContent = STATE.sessionData.length;
        if (statusLine) statusLine.textContent = STATE.isHidden ? 'SNIFFING_SUSPENDED_UI — Alt+Shift+R to restore' : 'SNIFFING_ACTIVE...';
    }

    // ─── 11. LIFECYCLE ───

    function boot() {
        if (_document.body) { injectUI(); return; }
        let attempts = 0;
        const bootPoll = setInterval(() => {                       // reconc poll, now bounded (B.1)
            attempts++;
            if (_document.body) {
                clearInterval(bootPoll);
                injectUI();
                return;
            }
            if (attempts >= BOOT_POLL_MAX) {
                clearInterval(bootPoll);
                HELPERS.error('Boot polling exhausted before document.body appeared; dock UI not injected. Interceptors remain armed.');
            }
        }, BOOT_POLL_MS);
        _document.addEventListener('DOMContentLoaded', () => {      // recond/recon4 path
            clearInterval(bootPoll);
            if (!STATE.isUiReady) injectUI();
        }, { once: true });
    }

    function initialize() {
        if (STATE.isInitialized) return;
        STATE.isInitialized = true;
        Hook.init();    // all five interceptors, armed at document-start (zero missed traffic)
        // Operator control surfaces (reconh reconEngine + reconc chimeraRecon + recon4 Hook),
        // exposed on both the page context and the userscript sandbox window.
        _window.reconEngine = API;
        _window.chimeraRecon = {
            get sessionData() { return STATE.sessionData; },
            startNewSession: () => API.startNewSession()
        };
        _window.Hook = Hook;
        window.reconEngine = API;
        window.chimeraRecon = _window.chimeraRecon;
        window.Hook = Hook;
        HELPERS.log('Ψ-RECON-Ω UNIFIED v9.1.3-Ω initialized. C2 via reconEngine / chimeraRecon / Hook in the console; dock toggles with Alt+Shift+R.');
    }

    initialize();   // interceptors armed at document-start (reconh guarantee)
    boot();         // dock UI injected as soon as the DOM can host it (recon3/recond/reconc timing superset)
})();
