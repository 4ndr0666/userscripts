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
