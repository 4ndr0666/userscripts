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
