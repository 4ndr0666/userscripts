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
