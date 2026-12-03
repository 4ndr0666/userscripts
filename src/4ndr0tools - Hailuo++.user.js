// ==UserScript==
// @name         4ndr0tools - Hailuo++
// @namespace    https://github.com/4ndr0666/userscripts
// @version      6.2.2
// @author       4ndr0666
// @description  Enterprise-grade, idempotent automation engine for HailuoAI featuring automated queue management, asset fetching with tracked-download deduplication, an in-HUD Asset Bay thumbnail gallery (click-to-new-window, hover-playable previews, blob downloads that never navigate the session window) with cross-reload persistence, completion notifications, failure-card masking, API hard purge, and interactive asset links — hardened for the 2026-09 MiniMax H3 site generation and the hailuoai.video/agent chat surface. v5.4: editable-context (Slate) DOM guards, self-healing HUD watchdog, HUD collapse + Ctrl+Alt+H toggle, frame isolation, webp-aware blob transport with retry, and non-destructive title telemetry. v6.1: document-start interception platform — canvas toDataURL/toBlob commit hooks, URL.createObjectURL blob-clone vault fortification, and an a/img/video DOM stalker feeding the bay.
// @icon         data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%20fill%3D%22none%22%20stroke%3D%22%2300E5FF%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M%2064%2C12%20A%2052%2C52%200%201%201%2063.9%2C12%20Z%22%20stroke-dasharray%3D%2221.78%2021.78%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M%2064%2C20%20A%2044%2C44%200%201%201%2063.9%2C20%20Z%22%20stroke-dasharray%3D%2210%2010%22%20stroke-width%3D%221.5%22%20opacity%3D%220.7%22%2F%3E%3Cpath%20d%3D%22M64%2030%20L91.3%2047%20L91.3%2081%20L64%2098%20L36.7%2081%20L36.7%2047%20Z%22%2F%3E%3Ctext%20x%3D%2264%22%20y%3D%2267%22%20text-anchor%3D%22middle%22%20dominant-baseline%3D%22middle%22%20fill%3D%22%2300E5FF%22%20stroke%3D%22none%22%20font-size%3D%2256%22%20font-weight%3D%22700%22%20font-family%3D%22Cinzel%20Decorative%2C%20serif%22%3E%CE%A8%3C%2Ftext%3E%3C%2Fsvg%3E
// @match        https://hailuoai.com/video*
// @match        https://hailuoai.video/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @connect      cdn.hailuoai.video
// @connect      oss.hailuoai.video
// @connect      hailuoai.video
// @connect      hailuoai.com
// @connect      cdn.hailuo.com
// @noframes
// @run-at       document-start
// @downloadURL  https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20Hailuo++.user.js
// @updateURL    https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20Hailuo++.user.js
// @license      MIT
// ==/UserScript==
// 6.2.0 (WO-01 round 12): THE BLOB SANITIZER — the standing "blob
// decryption" field report, CORRECTED FOR REAL THIS TIME. The record
// honestly amended: rounds 6-8 built and verified the interception
// platform's HOOK MECHANICS (createObjectURL clone-at-create, canvas
// toDataURL/toBlob commit capture) but never verified the BYTES of a
// saved file — the operator's round-5 AND round-12 attack samples are
// both Windows-1252-then-UTF-8 DOUBLE-ENCODED JPEGs (the original binary
// was decoded as Windows-1252 — bytes 0x80-0x9F became the 27 cp1252
// punctuation/Latin-extended code points — then UTF-8-re-encoded:
// ff d8 ff e0 -> c3 bf c3 98 c3 bf c3 a0; both samples carry all 27
// wide code points, zero U+FFFD, and the reverse map roundtrips
// BYTE-IDENTICALLY through the standard cp1252 decoder — the repair is
// provably lossless). The site's own pipeline hands out pre-mangled
// blobs; the vault cloned them FAITHFULLY, preserving the corruption
// end-to-end — SAVE delivered unreadable "encrypted-looking" files
// through five rounds of "verified sound". The fix, at every boundary
// we own: (1) detect the double-encoding (raw head misses every known
// media magic; a fatal-UTF-8 decode of the head succeeds — stream mode,
// so a 64-byte boundary cut through a multi-byte pair is not a reject;
// the cp1252-reverse-mapped char codes DO match a known magic); (2)
// repair (the whole payload decodes the same way; the reverse map
// becomes bytes; a new Blob re-wraps them with the magic's MIME — so
// the extension is right too, .jpg not .png); (3) wire-in — the
// createObjectURL wrap repairs the registry entry asynchronously AFTER
// the page's URL is served (page semantics untouched), and SAVE
// sanitizes whatever payload it resolved (vault clone OR network bytes
// — the CDN itself serves the mangled form; the wrap's async repair can
// lose the race against a fast SAVE click) before filename/mint. Every
// failure path returns the original blob untouched — the sanitizer can
// never make a clean blob worse. The operator's exact fallback ask —
// cloning all underlying blobs at URL.createObjectURL so they remain
// valid — has been live since 6.1.0; this round makes what the vault
// HOLDS worth keeping.
// 6.1.2 (suite v1.15.0, WO-01 round 8): the platform's budget accounting
// made honest. The SAVE arm minted its object URL through the WRAPPED
// URL.createObjectURL — every SAVE registered a page-owned clone entry
// charging the 224 MiB byte budget the blob's size AGAIN (a vault-clone
// SAVE double-charged: the original entry plus the wrap's slice(0) copy),
// never revoked by us, evicting LIVE captures prematurely via FIFO/budget
// pressure — the SAVE now mints through the saved native. The re-mint path
// retired the source entry (the same blob was registered TWICE — a
// transient 2x charge; the minted-ness of the old URL decides its revoke).
// The stalk sweep floor anchors at ENQUEUE time (the observer anchored it
// at the first mutation batch and the debounce reset it after every sweep —
// alternating quiet/churn phases granted each burst a fresh 2 s window;
// the '2 s after the FIRST queued node' contract now holds from the
// queue's own birth). The scriptVersion fallback literal re-stamped.
// 6.1.1 (suite v1.15.0, WO-01 round 7): the interception platform's own
// audit pass — the fortification mechanisms get the correctness they
// claimed. The baseline sweep for late arming was a NO-OP (runStalkSweep
// only drained an empty queue — first install mid-session, manager update
// re-injection, and bfcache restore never stalker-captured anything; the
// existing DOM is enqueued first now). The DOM stalker observes
// attribute-only mutations too (attributeFilter src/href — a lazy <img>
// whose src materializes, a src-only React re-render, a <source> quality
// switch were all invisible). The clone registry honors BOTH bounds — the
// 120-entry count AND a 224 MiB aggregate byte budget (120 multi-MB agent
// clones retained gigabytes on exactly the long sessions the platform
// targets), with eviction REVOKING the object URLs we minted (canvas
// captures and re-mints — an un-revoked self-minted URL pinned its blob's
// bytes for the document lifetime; page-owned keys are never revoked). The
// trailing debounce gains a 2 s max-latency cap (continuous churn — agent
// token streaming — postponed the sweep indefinitely). Canvas hash commits
// only AFTER the capture entered the vault (a failed mint used to mark the
// content captured forever — a permanently lost capture on re-commit). The
// toDataURL noise floor accounts for base64 inflation (the string form
// carried a ~25% lower effective byte floor than toBlob's). SAVE filenames
// for blob: items derive their extension from the serving clone's MIME (a
// canvas image/webp or a page video/webm was saved with the wrong label —
// the UUID pathname never matched an extension). Blob admission is
// duck-typed (instanceof Blob is cross-realm fragile — isolated-world
// managers silently disabled the whole clone feature with no error
// anywhere). The page error/rejection listeners are debug-gated
// observe-only telemetry (the capture phase doubled the console line count
// on the site's own noisy upstream; a Symbol rejection reason threw INSIDE
// the error handler). The re-minted URLs register as minted (an untracked
// re-mint leaked its URL entry forever). The dead registry fields (mime /
// size / ts) are consumed now — size by the byte budget, mime by the SAVE
// filename, ts by the budget-eviction WARN.
// 6.1.0 (suite v1.14.0, WO-01 round 6): interception platform — the vault is
// fortified end-to-end per the operator directive. @run-at flips to
// document-start so three new hook families arm BEFORE the site's media
// pipeline can commit anything (the orchestrator/HUD boot sequence is
// unchanged — the same readyState/DOMContentLoaded → 1500 ms gate): (1)
// URL.createObjectURL wrap clones every Blob into a bounded registry before
// the page receives its URL — page-side revocation can no longer kill a
// vault capture (SAVE serves the clone with zero network; dead thumbnails
// re-mint from it; blob: assets now enter the bay at all — the old http-only
// gates rejected them); (2) HTMLCanvasElement.prototype.toDataURL/toBlob
// hooks capture every canvas buffer commit above the noise floor (≥96×96 px
// and ≥4 KB), deduplicated by SHA-256; (3) a DOM-stalker MutationObserver
// feeds any <a>/<img>/<video>/<source> with a media-plausible target URL
// into the bay (http media extensions, hailuo CDN media paths, or live-clone
// blob: URLs), 400 ms coalesced. Stability: per-hook try/catch (one family
// throwing never disarms the others), the __andr0HailuoIntercept realm mark
// (MPC double-injection-guard class, ledgered), page error/rejection
// isolation listeners, the fetch transport fallback gains a 60 s
// AbortController timeout (a hung CORS request no longer pins the SAVE
// button), and the window.open escalation now checks its return value.
// Subsumed @match lines (create*/agent* under hailuoai.video/*) dropped.
// 6.0.1 (suite v1.4.0): 3lectric-Glass universality pass — spec palette (rgba(10,19,26,α) · #00E5FF · #67E8F9 · #ff0055) · JetBrains Mono / Orbitron · 150ms ease-in-out · Ψ branding.
console.log('%c [💀Ψ•-⦑4NDR0666OS⦒-•Ψ💀]: Hailuo++.user v6.2.2 — 3LECTRIC-GLASS Ψ · GUP-certified', 'background:#000;color:#00E5FF;font-weight:bold;font-family:monospace;padding:4px;');


/* ═══ SUITE PROMOTION 6.0.0 ═══════════════════════════════════════════
 * Hailuo++BETA v5.4.0 promoted: 'superset upgrade over 5.3.0 (zero functional removals)' — editable-context DOM guards, self-healing HUD watchdog, cross-reload persistence absent from stable v5.1.1.
 * Retired duplicate: 4ndr0tools - Hailuo++.user.js (uninstall it; this script is its superset).
 * Built by the 4ndr0666tools consolidation (canon assembly, GUP v5.3).
 * ═══════════════════════════════════════════════════════════════════════ */

/*
 * REVISION 5.4.0 — superset upgrade over 5.3.0 (zero functional removals)
 * ------------------------------------------------------------------------
 * CONSOLE-EVIDENCE DRIVEN HARDENING
 *  - @noframes + @run-at document-end: the engine no longer boots inside
 *    nested/sandboxed frames (duplicate HUD + sandboxed-script noise class).
 *  - Slate/editable-context guard: LINK overlays are never injected into
 *    contenteditable / data-slate trees (mitigates the "Cannot get the start
 *    point in the node at path []" editor fault class). Asset capture still
 *    executes for such cards; only the DOM mutation is suppressed.
 *  - API Hard Purge confirmation is now resolved INSIDE the antd modal
 *    instead of document-wide (eliminates wrong-button dispatch risk).
 *  - MutationObserver + switch-toggle paths route through the same
 *    crash-shielded loop wrapper as the interval; observer faults can no
 *    longer surface as uncaught exceptions.
 *  - HUD self-heal watchdog: if the SPA evicts the UI root or the
 *    document-level link stylesheet, both are re-established next tick.
 *  - Notification permission probe gained a rejection handler.
 * ENGINE UPGRADES
 *  - Asset Bay persists across reloads (last 60 captures; blob: URLs are
 *    excluded) and caps at 200 session items with FIFO eviction.
 *  - Per-card REMOVE action wired into the bay grid (Save / Copy / Remove).
 *  - HUD collapse (–/+) button, global Ctrl+Alt+H visibility toggle, and
 *    manager menu commands; drag persisted position is viewport-clamped on
 *    window resize; pointer-event drag (touch-capable, leak-free).
 *  - Media resolver understands <source>, data-src, currentSrc; lazy videos
 *    are play-probed ONLY while their src has not yet materialized.
 *  - x-oss-process=format,webp aware filenames (no more .png-named webp).
 *  - Blob transport gains a single retry pass + empty-payload guard; every
 *    window.open now carries noopener,noreferrer.
 *  - document.title telemetry is non-destructive: progress is prefixed onto
 *    the real title and the original title is restored at idle.
 *  - Violation/censor matching survives CSS line-wrapping via a normalized
 *    whitespace pass behind a cheap textContent pre-filter (avoids forced
 *    reflow from innerText on healthy cards).
 *  - Tracked archive capped at 4000 tokens (FIFO) to keep GM storage
 *    healthy over long lifetimes.
 * ------------------------------------------------------------------------
 * The script performs no XHR/fetch interception: the site's own
 * "callback twice!!! / stream.push() after EOF" urllib upload warnings are
 * upstream (open-hailuo-video-web client) and are intentionally untouched.
 */

(function() {
    'use strict';

    class Logger {
        static debug(msg, data = '') { console.debug(`[4ndr0tools][DEBUG] ${msg}`, data); }
        static info(msg, data = '') { console.info(`[4ndr0tools][INFO] ${msg}`, data); }
        static warn(msg, data = '') { console.warn(`[4ndr0tools][WARN] ${msg}`, data); }
        static error(msg, err = '') { console.error(`[4ndr0tools][ERROR] ${msg}`, err); }
    }
    /* v6.1.1 (7b F07): gates the interception platform's observe-only page
     * telemetry — the capture-phase error listener sees every failed
     * resource load too, which doubled the console line count on the site's
     * own documented noisy upstream whenever devtools Verbose was on. */
    Logger.debugEnabled = false;

    /* ═════════════════════════════════════════════════════════════════════
       [ BlobSanitizer ] (6.2.0 — round 12: the operator's standing
       blob-decryption field report, never actually corrected until now)
       The site's own media pipeline hands out UTF-8 DOUBLE-ENCODED binary
       blobs (the round-5 and round-12 attack samples: JPEGs whose every
       byte >= 0x80 was Latin-1-decoded then UTF-8-re-encoded —
       ff d8 ff e0 became c3 bf c3 98 c3 bf c3 a0 — an unreadable
       "encrypted-looking" file that decodes back to a valid JPEG
       byte-for-byte). The vault cloned those blobs FAITHFULLY and SAVE
       delivered them as-is. The sanitizer detects the signature and
       repairs in place at every boundary we own; every failure path
       returns the original blob untouched (it can never make a clean
       blob worse).
       ═════════════════════════════════════════════════════════════════ */
    const BlobSanitizer = {
        /* Known binary media magics: the raw head must miss ALL of them
         * before a double-encoding probe is even attempted. */
        magics: [
            { id: 'jpeg', mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff], at: 0 },
            { id: 'png',  mime: 'image/png',  bytes: [0x89, 0x50, 0x4e, 0x47], at: 0 },
            { id: 'gif',  mime: 'image/gif',  bytes: [0x47, 0x49, 0x46, 0x38], at: 0 },
            { id: 'riff', mime: 'image/webp', bytes: [0x52, 0x49, 0x46, 0x46], at: 0 }, /* RIFF….WEBP */
            { id: 'mp4',  mime: 'video/mp4',  bytes: [0x66, 0x74, 0x79, 0x70], at: 4 }, /* ….ftyp */
        ],
        headMatches(bytes, magic) {
            if (!bytes || bytes.length < magic.at + magic.bytes.length) return false;
            return magic.bytes.every((b, i) => bytes[magic.at + i] === b);
        },
        rawMagic(bytes) {
            for (const m of this.magics) if (this.headMatches(bytes, m)) return m;
            return null;
        },
        decodeFatal(view) {
            try {
                /* stream:true defers a TRAILING partial multi-byte sequence
                 * instead of throwing — the head probe slices at an arbitrary
                 * 64-byte boundary that can cut a c3-xx pair in half, and a
                 * genuine double-encoded blob must not be discarded for it
                 * (genuinely invalid sequences within the chunk still throw:
                 * arbitrary binary stays rejected). */
                return new TextDecoder('utf-8', { fatal: true }).decode(view, { stream: true });
            } catch (_) {
                return null; /* not valid UTF-8 → not our corruption class */
            }
        },
        /* String -> bytes via the Windows-1252 reverse map; null for any
         * char outside the cp1252 domain (the mangling pipeline decodes the
         * original binary as Windows-1252 — bytes 0x80-0x9F become the 27
         * punctuation/Latin-extended code points below, bytes 0xA0-0xFF stay
         * Latin-1 — then UTF-8-encodes the result. Both operator attack
         * samples carry EXACTLY this signature: all 27 wide code points
         * present, zero U+FFFD, byte-identical roundtrip through the
         * standard cp1252 decoder. Anything wider is a different class and
         * must never be touched.) */
        cp1252Reverse: {
            0x20AC:0x80, 0x201A:0x82, 0x0192:0x83, 0x201E:0x84, 0x2026:0x85,
            0x2020:0x86, 0x2021:0x87, 0x02C6:0x88, 0x2030:0x89, 0x0160:0x8A,
            0x2039:0x8B, 0x0152:0x8C, 0x017D:0x8E, 0x2018:0x91, 0x2019:0x92,
            0x201C:0x93, 0x201D:0x94, 0x2022:0x95, 0x2013:0x96, 0x2014:0x97,
            0x02DC:0x98, 0x2122:0x99, 0x0161:0x9A, 0x203A:0x9B, 0x0153:0x9C,
            0x017E:0x9E, 0x0178:0x9F,
        },
        stringToBytes(s) {
            const out = new Uint8Array(s.length);
            for (let i = 0; i < s.length; i++) {
                const c = s.charCodeAt(i);
                if (c <= 0xff) { out[i] = c; continue; }
                const b = this.cp1252Reverse[c];
                if (b === undefined) return null;
                out[i] = b;
            }
            return out;
        },
        /* Head probe: returns the magic the DOUBLE-ENCODED form decodes to,
         * or null when the head is clean binary / foreign text. */
        detectEncodedForm(headView) {
            const bytes = headView instanceof Uint8Array ? headView : new Uint8Array(headView);
            if (this.rawMagic(bytes)) return null; /* already clean binary */
            const decoded = this.decodeFatal(bytes);
            if (decoded === null) return null;
            const recovered = this.stringToBytes(decoded);
            if (!recovered) return null;
            return this.rawMagic(recovered);
        },
        /* Full repair: null unless the WHOLE payload decodes cleanly and the
         * recovered bytes carry a known magic. */
        async repairBlob(blob) {
            try {
                if (!blob || typeof blob.arrayBuffer !== 'function' || blob.size < 16) return null;
                const headBuf = await blob.slice(0, 64).arrayBuffer();
                const magic = this.detectEncodedForm(headBuf);
                if (!magic) return null;
                const fullBuf = await blob.arrayBuffer();
                const decoded = this.decodeFatal(fullBuf);
                if (decoded === null) return null;
                const bytes = this.stringToBytes(decoded);
                if (!bytes || !this.rawMagic(bytes)) return null;
                const repaired = new Blob([bytes], { type: magic.mime });
                Logger.info(`Blob sanitizer repaired a double-encoded ${magic.id} (${blob.size} mangled bytes -> ${repaired.size} clean bytes).`);
                return repaired;
            } catch (sanitizeError) {
                Logger.debug('Blob sanitizer repair rejected; serving the original bytes.', sanitizeError);
                return null;
            }
        },
        async ensureClean(blob) {
            const repaired = await this.repairBlob(blob);
            return repaired || blob;
        },
    };

    /* v6.1.0 (round 6): the interception platform instance — declared early
     * (let, null-initialized) because AssetBayStore, the bay thumbs, the
     * transport escalation and the boot sequence all consult the clone
     * registry; it is instantiated and armed AFTER the class definitions,
     * before the orchestrator bootstraps. */
    let interceptPlatform = null;

    class PersistentState {
        constructor() {
            this.storageKey = "downloadedAssets";
            this.maxTrackedEntries = 4000;
            this.cache = this.load();
        }
        load() {
            try {
                const stored = GM_getValue(this.storageKey, []);
                return new Set(Array.isArray(stored) ? stored : []);
            } catch (e) {
                Logger.error("Failed to safely initialize storage state. Falling back to ephemeral cache.", e);
                return new Set();
            }
        }
        has(id) {
            if (!id) return false;
            return this.cache.has(id);
        }
        add(id) {
            if (!id || this.cache.has(id)) return false;
            this.cache.add(id);
            this.trimToCapacity();
            try {
                GM_setValue(this.storageKey, Array.from(this.cache));
                return true;
            } catch (e) {
                Logger.error(`Write regression error during serialization for token: ${id}`, e);
                return false;
            }
        }
        trimToCapacity() {
            if (this.cache.size <= this.maxTrackedEntries) return;
            const excess = this.cache.size - this.maxTrackedEntries;
            let dropped = 0;
            for (const token of this.cache.keys()) {
                if (dropped >= excess) break;
                this.cache.delete(token);
                dropped++;
            }
        }
        clear() {
            this.cache.clear();
            try {
                GM_setValue(this.storageKey, []);
                return true;
            } catch (e) {
                Logger.error("Failed to clear baseline persistent data.", e);
                return false;
            }
        }
        get size() {
            return this.cache.size;
        }
    }

    class AssetBayStore {
        constructor() {
            this.storageKey = "assetBayItems_v1";
            this.items = [];
            this.capturedIndex = new Set();
            this.maxSessionItems = 200;
            this.persistLimit = 60;
            this.restore();
        }
        restore() {
            try {
                const stored = GM_getValue(this.storageKey, []);
                if (!Array.isArray(stored)) return;
                for (const entry of stored) {
                    if (!entry || typeof entry.src !== 'string') continue;
                    if (!entry.src.startsWith('http')) continue;
                    if (entry.type !== 'video' && entry.type !== 'image') continue;
                    if (this.capturedIndex.has(entry.src)) continue;
                    this.items.push({
                        src: entry.src,
                        type: entry.type,
                        capturedAt: Number(entry.capturedAt) || Date.now()
                    });
                    this.capturedIndex.add(entry.src);
                }
            } catch (e) {
                Logger.warn("Asset bay persisted snapshot could not be restored; starting with an empty bay.", e);
            }
        }
        persist() {
            try {
                const persistable = this.items
                    .filter(item => !item.src.startsWith('blob:'))
                    .slice(-this.persistLimit);
                GM_setValue(this.storageKey, persistable);
            } catch (e) {
                Logger.debug("Asset bay snapshot persistence was rejected by the storage layer.", e);
            }
        }
        has(src) {
            return Boolean(src) && this.capturedIndex.has(src);
        }
        capture(assetObj) {
            if (!assetObj || !assetObj.src) return null;
            const src = assetObj.src;
            /* v6.1.0: the vault admits blob: URLs iff a live clone exists in
             * the interception registry — the site's generated media lands in
             * object URLs, and the clone is what keeps the capture valid. */
            const isHttp = src.startsWith('http');
            const isLiveBlob = src.startsWith('blob:') && interceptPlatform !== null && interceptPlatform.hasClone(src);
            if (!isHttp && !isLiveBlob) return null;
            if (this.capturedIndex.has(assetObj.src)) return null;
            const item = {
                src: assetObj.src,
                type: assetObj.type === 'video' ? 'video' : 'image',
                capturedAt: Date.now()
            };
            this.items.push(item);
            this.capturedIndex.add(assetObj.src);
            while (this.items.length > this.maxSessionItems) {
                const evicted = this.items.shift();
                this.capturedIndex.delete(evicted.src);
            }
            this.persist();
            return item;
        }
        remove(src) {
            if (!src || !this.capturedIndex.has(src)) return;
            this.capturedIndex.delete(src);
            this.items = this.items.filter(item => item.src !== src);
            this.persist();
        }
        clear() {
            this.items = [];
            this.capturedIndex.clear();
            this.persist();
        }
        get size() {
            return this.items.length;
        }
        latest(count) {
            return this.items.slice(-count);
        }
    }

    /* ══════════════════════════════════════════════════════════════════════════
       [ U_Intercept_Platform ] (6.1.0 — round 6, 2-c F02/F03/F04)
       The document-start interception layer. Three hook families, each
       fail-closed per-hook (a throw in one family never disarms the others)
       and installed exactly once per page realm (the __andr0HailuoIntercept
       mark — the MPC double-injection-guard class, ledgered in the global
       census):

       1. URL.createObjectURL wrap — every Blob the page turns into an object
          URL is CLONED (blob.slice(0)) into a bounded registry before the
          page receives its URL. Page-side revokeObjectURL kills the page's
          handle, never our clone: the vault stays valid, SAVE serves the
          clone with zero network, and dead thumbnails re-mint from it.
       2. HTMLCanvasElement toDataURL/toBlob hooks — every canvas buffer
          commit above the noise floor (≥96×96 px AND ≥4 KB payload) is
          captured as a vault image, deduplicated by SHA-256, re-served from
          a minted clone URL.
       3. DOM stalker — a MutationObserver over documentElement watching
          every added <a>/<img>/<video>/<source> node with a target URL;
          media-plausible targets flow into the Asset Bay unconditionally
          (http media extensions, hailuo CDN media paths, or any blob: URL
          with a live clone). Coalesced (400 ms debounce) — the census idiom.

       The orchestrator/HUD engine is unchanged: only the boot readyState
       gate moved (document-start keeps the exact same DOMContentLoaded →
       1500 ms bootstrap sequence; the hooks simply arm before the site's
       own media pipeline can commit anything).
       ══════════════════════════════════════════════════════════════════════════ */
    class InterceptPlatform {
        constructor() {
            this.cloneRegistry = new Map();      // objectUrl -> { blob, mime, size, ts, minted }
            this.maxClones = 120;
            /* v6.1.1 (7b F03): the count bound alone was bookkeeping — 120
             * clones of multi-MB agent media could retain gigabytes on
             * exactly the long sessions the platform targets; the aggregate
             * byte budget evicts (with WARN) before the tab-crash class. */
            this.maxCloneBytes = 224 * 1024 * 1024; // 224 MiB aggregate budget
            this.totalCloneBytes = 0;
            this.canvasHashes = new Set();       // sha256 prefixes already captured
            this.canvasHashOrder = [];           // FIFO order for the bounded hash set
            this.maxCanvasHashes = 500;
            this.minCanvasPixels = 96 * 96;      // noise floor: UI sprites stay out
            this.minCaptureBytes = 4096;         // noise floor: tiny commits stay out
            this.stalkObserver = null;
            this.stalkQueue = new Set();         // elements pending the debounced sweep
            this.stalkDebounceTimer = null;
            this.stalkSweepFloorAt = 0;          // 7b F10: max-latency cap anchor
            this.nativeCreateObjectURL = null;
            this.nativeRevokeObjectURL = null;
            this.nativeToDataURL = null;
            this.nativeToBlob = null;
            this.sink = null;                    // AutomationOrchestrator (uiFactory bay)
            this.armed = false;
            this.mediaExtRe = /\.(mp4|webm|mov|m4v|mkv|avi|jpg|jpeg|png|webp|gif|avif)(?:[?#]|$)/i;
            this.videoExtRe = /\.(mp4|webm|mov|m4v|mkv|avi)(?:[?#]|$)/i;
            this.hailuoHosts = ['cdn.hailuoai.video', 'oss.hailuoai.video', 'hailuoai.video', 'cdn.hailuo.com', 'hailuoai.com'];
        }

        arm(sink) {
            if (this.armed) return false;
            this.armed = true;
            try {
                if (window.__andr0HailuoIntercept) {
                    Logger.debug('Interception platform already armed in this page realm; skipping re-install.');
                    return false;
                }
                window.__andr0HailuoIntercept = '6.2.2';
            } catch (markError) {
                Logger.warn('Realm mark write rejected; installing hooks without the double-injection guard.', markError);
            }
            this.sink = sink;
            this.installObjectUrlWrap();
            this.installCanvasHooks();
            this.installDomStalker();
            this.installPageErrorIsolation();
            Logger.info(`Interception platform armed at document.readyState=${document.readyState} (createObjectURL clone registry, canvas commit hooks, DOM stalker).`);
            return true;
        }

        /* ── clone registry ─────────────────────────────────────────────────── */

        /* v6.1.1 (7b F06): duck-typed Blob admission — `instanceof Blob` is
         * cross-realm fragile (isolated-world managers run the page's Blob in
         * a different realm), which silently disabled the whole clone
         * feature with no error anywhere. */
        isBlobLike(v) {
            return !!v && typeof v === 'object' && typeof v.size === 'number' && typeof v.slice === 'function';
        }

        registerClone(url, clone, mintedByUs = false) {
            if (typeof url !== 'string' || !url || !this.isBlobLike(clone)) return;
            if (this.cloneRegistry.has(url)) return;
            this.cloneRegistry.set(url, { blob: clone, mime: clone.type || '', size: clone.size || 0, ts: Date.now(), minted: !!mintedByUs });
            this.totalCloneBytes += clone.size || 0;
            /* v6.1.1 (7b F02/F03): eviction honors BOTH bounds — count AND the
             * aggregate byte budget — and revokes the object URLs WE minted
             * (canvas captures, re-mints): an un-revoked self-minted URL pins
             * its blob's bytes in the URL store for the document's lifetime,
             * so the 120-entry FIFO bounded bookkeeping only, not memory.
             * Page-owned keys are never revoked (that would break the page).
             * The newest entry always survives (size>1 guard) — one giant
             * capture beats evicting everything to chase the budget. */
            while ((this.cloneRegistry.size > this.maxClones || (this.totalCloneBytes > this.maxCloneBytes && this.cloneRegistry.size > 1))) {
                const oldest = this.cloneRegistry.keys().next().value;
                if (oldest === undefined) break;
                const entry = this.cloneRegistry.get(oldest);
                this.cloneRegistry.delete(oldest);
                this.totalCloneBytes -= (entry && entry.size) || 0;
                if (this.totalCloneBytes < 0) this.totalCloneBytes = 0;
                if (entry && entry.minted && this.nativeRevokeObjectURL) {
                    try { this.nativeRevokeObjectURL.call(URL, oldest); } catch (revokeError) {
                        Logger.debug('Self-minted clone URL revoke rejected.', revokeError);
                    }
                }
                if (this.totalCloneBytes > this.maxCloneBytes) {
                    Logger.warn(`Clone registry byte budget exceeded (${(this.totalCloneBytes / 1048576).toFixed(1)} MiB retained); dropped a ${((entry && entry.size) || 0)}-byte clone aged ${Math.max(0, Date.now() - ((entry && entry.ts) || Date.now()))} ms.`);
                }
            }
        }

        hasClone(url) {
            return typeof url === 'string' && this.cloneRegistry.has(url);
        }

        getClone(url) {
            const entry = typeof url === 'string' ? this.cloneRegistry.get(url) : null;
            return entry ? entry.blob : null;
        }

        /* Re-mint a FRESH object URL for a (possibly dead) one, from the
         * clone — the vault-validity fallback. Uses the saved native so our
         * own wrap never re-enters. */
        remintCloneUrl(url) {
            const entry = typeof url === 'string' ? this.cloneRegistry.get(url) : null;
            if (!entry || !this.nativeCreateObjectURL) return null;
            try {
                const fresh = this.nativeCreateObjectURL.call(URL, entry.blob);
                if (typeof fresh === 'string') {
                    /* v6.1.1 (7b F02): the re-minted URL is OURS — register it
                     * minted so eviction revokes it (an untracked re-mint
                     * leaked its URL entry for the document lifetime). */
                    this.registerClone(fresh, entry.blob, true);
                    /* v6.1.2 (8b F06): the OLD entry retires with the re-mint —
                     * the registry held the same blob TWICE (a transient 2x
                     * byte-budget charge; registerClone's eviction may already
                     * have removed it, so the delete() return decides the
                     * subtraction), and the old URL is the re-mint's dead
                     * premise — its minted-ness decides the revoke. */
                    if (this.cloneRegistry.delete(url)) {
                        this.totalCloneBytes -= entry.size || 0;
                        if (this.totalCloneBytes < 0) this.totalCloneBytes = 0;
                    }
                    if (entry.minted && this.nativeRevokeObjectURL) {
                        try { this.nativeRevokeObjectURL.call(URL, url); } catch (revokeError) {
                            Logger.debug('Retired re-mint source URL revoke rejected.', revokeError);
                        }
                    }
                    return fresh;
                }
                return null;
            } catch (mintError) {
                Logger.debug('Vault clone re-mint rejected by the URL runtime.', mintError);
                return null;
            }
        }

        /* v6.2.0: swap a registry entry's blob for the REPAIRED bytes — budget
         * accounting adjusted so eviction stays honest; the PAGE's own URL
         * still references the original blob (page semantics were never
         * ours to touch) — the vault's SAVE/re-mint serve the clean bytes. */
        repairRegistryEntry(url, repaired) {
            try {
                const entry = typeof url === 'string' ? this.cloneRegistry.get(url) : null;
                if (!entry || !this.isBlobLike(repaired)) return;
                this.totalCloneBytes -= entry.size || 0;
                if (this.totalCloneBytes < 0) this.totalCloneBytes = 0;
                entry.blob = repaired;
                entry.size = repaired.size || 0;
                entry.mime = repaired.type || entry.mime;
                this.totalCloneBytes += entry.size;
                Logger.info(`Vault clone repaired in place (${url}) — the SAVE path now serves clean ${entry.mime} bytes.`);
            } catch (repairError) {
                Logger.debug('Vault entry repair bookkeeping rejected.', repairError);
            }
        }

        /* ── hook family 1: URL.createObjectURL clone-at-create ─────────────── */

        installObjectUrlWrap() {
            try {
                const nativeCreate = URL.createObjectURL;
                if (typeof nativeCreate !== 'function') return;
                this.nativeCreateObjectURL = nativeCreate;
                if (typeof URL.revokeObjectURL === 'function') this.nativeRevokeObjectURL = URL.revokeObjectURL;
                const self = this;
                URL.createObjectURL = function (blobOrMediaSource) {
                    const url = nativeCreate.apply(this, arguments);
                    try {
                        if (self.isBlobLike(blobOrMediaSource) && blobOrMediaSource.size > 0) {
                            const rawClone = blobOrMediaSource.slice(0);
                            self.registerClone(url, rawClone);
                            /* v6.2.0 (round 12): the vault copy is repaired
                             * ASYNCHRONOUSLY — the page's URL and bytes are
                             * untouched (page semantics first); when the site
                             * handed out a double-encoded blob the registry
                             * entry swaps to the clean bytes (the operator's
                             * standing blob-decryption field report — the
                             * samples decode byte-for-byte back to valid
                             * JPEGs). */
                            BlobSanitizer.repairBlob(rawClone)
                                .then((repaired) => { if (repaired) self.repairRegistryEntry(url, repaired); })
                                .catch((repairError) => {
                                    /* G11: the raw clone stays on any repair
                                     * rejection — best-effort, never silent. */
                                    Logger.debug('Vault clone repair rejected; the raw clone stays.', repairError);
                                });
                        }
                    } catch (cloneError) {
                        Logger.debug('Object-URL clone registration rejected; the page URL is unaffected.', cloneError);
                    }
                    return url;
                };
            } catch (installError) {
                Logger.warn('createObjectURL interception was not installed (page sealed the API?).', installError);
            }
        }

        /* ── hook family 2: canvas buffer-commit capture ───────────────────── */

        installCanvasHooks() {
            try {
                if (typeof HTMLCanvasElement === 'undefined') return;
                const proto = HTMLCanvasElement.prototype;
                if (typeof proto.toDataURL !== 'function' || typeof proto.toBlob !== 'function') return;
                this.nativeToDataURL = proto.toDataURL;
                this.nativeToBlob = proto.toBlob;
                const self = this;
                proto.toDataURL = function () {
                    const result = self.nativeToDataURL.apply(this, arguments);
                    try { self.captureCanvasCommit(this, null, result); } catch (hookError) {
                        Logger.debug('Canvas toDataURL capture rejected; the page result is unaffected.', hookError);
                    }
                    return result;
                };
                proto.toBlob = function (callback) {
                    const canvas = this;
                    const args = Array.prototype.slice.call(arguments);
                    if (typeof callback === 'function') {
                        args[0] = function (blob) {
                            try { self.captureCanvasCommit(canvas, blob, null); } catch (hookError) {
                                Logger.debug('Canvas toBlob capture rejected; the page callback is unaffected.', hookError);
                            }
                            callback(blob);
                        };
                    }
                    return self.nativeToBlob.apply(this, args);
                };
            } catch (installError) {
                Logger.warn('Canvas commit hooks were not installed (prototype sealed?).', installError);
            }
        }

        captureCanvasCommit(canvas, blob, dataUrl) {
            try {
                if (!canvas || typeof canvas.width !== 'number' || typeof canvas.height !== 'number') return;
                if (canvas.width * canvas.height < this.minCanvasPixels) return;
            } catch (shapeError) {
                Logger.debug('Canvas shape probe rejected; commit not captured.', shapeError);
                return;
            }
            if (this.isBlobLike(blob) && blob.size >= this.minCaptureBytes) {
                this.ingestCapturedBlob(blob);
                return;
            }
            if (typeof dataUrl === 'string' && dataUrl.length >= Math.ceil(this.minCaptureBytes * 4 / 3) && dataUrl.startsWith('data:')) {
                /* data: URL → Blob via the page fetch API (data: URLs never
                 * hit the network and need no @connect grant). v6.1.1 (7b
                 * F13): the base64 inflation is accounted — the string form
                 * carried a ~25% lower effective byte floor than toBlob's. */
                fetch(dataUrl)
                    .then(res => {
                        if (!res.ok) throw new Error(`data: conversion returned HTTP ${res.status}`);
                        return res.blob();
                    })
                    .then(converted => {
                        if (converted && converted.size >= this.minCaptureBytes) this.ingestCapturedBlob(converted);
                    })
                    .catch(convError => Logger.debug('Canvas dataURL commit conversion rejected.', convError));
            }
        }

        ingestCapturedBlob(blob) {
            if (!this.isBlobLike(blob) || blob.size < this.minCaptureBytes) return;
            let subtle = null;
            try {
                subtle = window.crypto && window.crypto.subtle && typeof window.crypto.subtle.digest === 'function'
                    ? window.crypto.subtle : null;
            } catch (probeError) {
                Logger.debug('crypto.subtle probe rejected; canvas capture skipped.', probeError);
            }
            if (!subtle) {
                Logger.debug('Canvas capture skipped: crypto.subtle unavailable in this context.');
                return;
            }
            blob.arrayBuffer()
                .then(buffer => subtle.digest('SHA-256', buffer))
                .then(digest => {
                    const hash = Array.from(new Uint8Array(digest)).slice(0, 8)
                        .map(b => b.toString(16).padStart(2, '0')).join('');
                    if (this.canvasHashes.has(hash)) return; // already captured
                    const clone = blob.slice(0);
                    if (!this.nativeCreateObjectURL) return;
                    const url = this.nativeCreateObjectURL.call(URL, clone);
                    if (typeof url !== 'string') return;
                    this.registerClone(url, clone, true);
                    this.dispatchVaultCapture({ src: url, type: 'image' });
                    /* v6.1.1 (7b F08): the hash commits only AFTER the capture
                     * entered the vault — a failed mint/register used to mark
                     * the content captured forever, a permanently lost capture
                     * on re-commit. */
                    this.canvasHashes.add(hash);
                    this.canvasHashOrder.push(hash);
                    while (this.canvasHashOrder.length > this.maxCanvasHashes) {
                        this.canvasHashes.delete(this.canvasHashOrder.shift());
                    }
                    Logger.info(`Canvas commit captured into the vault (sha256 ${hash.slice(0, 8)}, ${blob.size} bytes).`);
                })
                .catch(hashError => Logger.debug('Canvas capture hashing rejected.', hashError));
        }

        /* ── hook family 3: DOM stalker ─────────────────────────────────────── */

        installDomStalker() {
            try {
                if (typeof MutationObserver !== 'function') return;
                /* Arrow callbacks bind `this` to the platform instance — no
                 * realm-shaped `self` alias (the global census deliberately
                 * scans the `self` realm; an alias here reads as pollution). */
                this.stalkObserver = new MutationObserver((mutations) => {
                    for (const mutation of mutations) {
                        /* v6.1.1 (7b F04): attribute-only mutations — a lazy
                         * <img> whose src materializes, a React re-render that
                         * only swaps src, a <source> quality switch — never
                         * delivered addedNodes, so the elements were invisible
                         * to the stalker after the baseline sweep. */
                        if (mutation.type === 'attributes') {
                            if (mutation.target && mutation.target.nodeType === 1) this.queueStalkNode(mutation.target);
                            continue;
                        }
                        if (!mutation.addedNodes || mutation.addedNodes.length === 0) continue;
                        for (const node of mutation.addedNodes) {
                            if (!node || node.nodeType !== 1) continue; // ELEMENT_NODE
                            this.queueStalkNode(node);
                        }
                    }
                    if (this.stalkQueue.size === 0) return;
                    if (this.stalkSweepFloorAt === 0) this.stalkSweepFloorAt = Date.now();
                    if (this.stalkDebounceTimer) clearTimeout(this.stalkDebounceTimer);
                    /* v6.1.1 (7b F10): max-latency cap — every mutation batch
                     * reset the 400 ms trailing debounce, so continuous churn
                     * (agent token streaming) postponed the sweep for the
                     * burst duration; 2 s after the FIRST queued node the
                     * sweep fires regardless. */
                    if (Date.now() - this.stalkSweepFloorAt >= 2000) {
                        this.stalkSweepFloorAt = 0;
                        if (this.stalkDebounceTimer) { clearTimeout(this.stalkDebounceTimer); this.stalkDebounceTimer = null; }
                        this.runStalkSweep();
                        return;
                    }
                    this.stalkDebounceTimer = setTimeout(() => {
                        this.stalkDebounceTimer = null;
                        this.stalkSweepFloorAt = 0;
                        this.runStalkSweep();
                    }, 400);
                });
                this.stalkObserver.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'href'] });
                /* Baseline sweep for nodes already in the DOM when the
                 * platform arms late (readyState already interactive) —
                 * v6.1.1 (7b F01): the sweep must ENQUEUE the existing nodes
                 * first; draining an empty queue was a no-op (first install
                 * mid-session, manager update re-injection, bfcache restore
                 * never stalker-captured anything). */
                const enqueueExistingDom = () => {
                    try {
                        if (typeof document.querySelectorAll === 'function') {
                            for (const el of document.querySelectorAll('a[href], img, video, source')) {
                                this.stalkQueue.add(el);
                            }
                        }
                    } catch (baselineError) {
                        Logger.debug('Baseline DOM enqueue rejected.', baselineError);
                    }
                };
                if (document.readyState !== 'loading') {
                    enqueueExistingDom();
                    this.runStalkSweep();
                } else {
                    window.addEventListener('DOMContentLoaded', () => { enqueueExistingDom(); this.runStalkSweep(); }, { once: true });
                }
            } catch (installError) {
                Logger.warn('DOM stalker was not installed (observer API sealed?).', installError);
            }
        }

        queueStalkNode(node) {
            try {
                const tag = node.tagName;
                if (tag === 'A' || tag === 'IMG' || tag === 'VIDEO' || tag === 'SOURCE') {
                    /* v6.1.2 (8b F14): the sweep floor anchors at ENQUEUE time —
                     * the observer callback anchored it at the first mutation
                     * BATCH, and the debounce path reset it to 0 after every
                     * sweep, so alternating quiet/churn phases granted each
                     * burst a fresh 2 s window; the '2 s after the FIRST queued
                     * node' contract holds from the queue's own birth now. */
                    if (this.stalkQueue.size === 0 && this.stalkSweepFloorAt === 0) this.stalkSweepFloorAt = Date.now();
                    this.stalkQueue.add(node);
                } else if (typeof node.querySelectorAll === 'function') {
                    for (const el of node.querySelectorAll('a[href], img, video, source')) {
                        this.stalkQueue.add(el);
                    }
                }
            } catch (queueError) {
                Logger.debug('Stalk queue admission rejected for one node.', queueError);
            }
        }

        runStalkSweep() {
            if (this.stalkQueue.size === 0) return;
            const pending = Array.from(this.stalkQueue);
            this.stalkQueue.clear();
            for (const el of pending) {
                try {
                    if (!el.isConnected) continue;
                    this.captureFromElement(el);
                } catch (elementError) {
                    Logger.debug('Stalk sweep rejected one element capture.', elementError);
                }
            }
        }

        captureFromElement(el) {
            const tag = el.tagName;
            let src = '';
            let type = 'image';
            if (tag === 'VIDEO') {
                src = String(el.currentSrc || el.src || '').trim();
                if (!src) {
                    const source = el.querySelector('source');
                    src = source ? String(source.src || source.getAttribute('src') || '').trim() : '';
                }
                if (!src) src = String(el.getAttribute('data-src') || '').trim();
                type = 'video';
            } else if (tag === 'SOURCE') {
                src = String(el.src || el.getAttribute('src') || '').trim();
                const parent = el.parentElement;
                type = parent && parent.tagName === 'VIDEO' ? 'video' : 'image';
            } else if (tag === 'IMG') {
                src = String(el.currentSrc || el.src || '').trim() || String(el.getAttribute('data-src') || '').trim();
                type = 'image';
            } else if (tag === 'A') {
                src = String(el.href || el.getAttribute('href') || '').trim();
                type = this.videoExtRe.test(src) ? 'video' : 'image';
            }
            if (!src) return;
            if (!this.isVaultWorthy(src, tag)) return;
            this.dispatchVaultCapture({ src, type });
        }

        isVaultWorthy(src, tag) {
            if (src.startsWith('blob:')) return this.hasClone(src); // site-generated media with a live clone
            if (!/^https?:/i.test(src)) return false;               // data: and relatives are UI noise
            if (tag === 'VIDEO' || tag === 'SOURCE') return true;   // every video target is media
            if (this.mediaExtRe.test(src)) return true;             // direct media file URL
            try {
                const parsed = new URL(src, location.href);
                if (this.hailuoHosts.includes(parsed.hostname)) {
                    return /\/(video|image|media|oss|files?)\//i.test(parsed.pathname) || this.mediaExtRe.test(src);
                }
            } catch (urlError) {
                Logger.debug('Vault-worthiness URL parse rejected; target skipped.', urlError);
            }
            return false;
        }

        /* ── stability: page error isolation ────────────────────────────────── */

        installPageErrorIsolation() {
            try {
                /* v6.1.1 (7b F07): observe-only telemetry, debug-gated — the
                 * capture phase sees every failed resource load too, which
                 * doubled the console line count on the site's own documented
                 * noisy upstream whenever devtools Verbose was on; the
                 * rejection reason stringification is guarded (a Symbol reason
                 * used to throw INSIDE the error handler itself). These are
                 * observers, not isolators — nothing is swallowed. */
                window.addEventListener('error', (event) => {
                    if (!Logger.debugEnabled) return;
                    Logger.debug('Page error observed (interception platform remains armed).', event && event.message);
                }, true);
                window.addEventListener('unhandledrejection', (event) => {
                    if (!Logger.debugEnabled) return;
                    let reason = '';
                    try { reason = String(event && event.reason); } catch (stringifyError) { reason = '<unstringifiable>'; }
                    Logger.debug('Unhandled rejection observed (interception platform remains armed).', reason);
                });
            } catch (installError) {
                Logger.warn('Page error isolation listeners were not installed.', installError);
            }
        }

        /* ── sink ───────────────────────────────────────────────────────────── */

        dispatchVaultCapture(assetObj) {
            try {
                if (this.sink && this.sink.uiFactory && this.sink.uiFactory.assetBayStore) {
                    this.sink.uiFactory.captureAssetIntoBay(assetObj);
                }
            } catch (sinkError) {
                Logger.debug('Vault capture dispatch rejected by the bay layer.', sinkError);
            }
        }
    }

    class EngineConfiguration {
        constructor() {
            this.scriptVersion = (typeof GM_info !== 'undefined' && GM_info && GM_info.script && GM_info.script.version)
                ? GM_info.script.version
                : "6.2.1"; // v6.2.1: the direct-paste fallback stays stamped with the release
            this.selectors = {
                videoCardQueries: [
                    "div[class*='group/video-card']",
                    ".grid-video-card",
                    ".media-card-wrapper",
                    "div[data-card-id]",
                    "div[data-feed-id]",
                    "div.relative:has(> div[style*='padding-top'])",
                    "div.mb-2.flex.w-max.max-w-full"
                ],
                createButtonQueries: [
                    ".new-color-btn-bg",
                    ".pink-gradient-btn"
                ],
                queueTextQueries: [
                    "div[class*='content-center'][class*='text-center'][class*='font-medium']",
                    ".relative.h-full.w-full.content-center.text-center.text-\\[13px\\].font-medium"
                ],
                progressTextQueries: [
                    ".ant-progress-text",
                    "[role='progressbar']",
                    "div.loading-text-animation"
                ],
                deleteButton: "absolute right-[10px] top-3 z-[4] cursor-pointer",
                deleteConfirmButton: "ant-btn-color-primary",
                modalContent: "ant-modal-content"
            };
            this.constants = {
                maxQueueSize: 5,
                executionInterval: 2000,
                baseNotificationIcon: "https://registry.npmmirror.com/@lobehub/icons-static-png/1.5.0/files/dark/hailuo-color.png"
            };
            this.violationStrings = [
                "The video generation failed as it does not comply with community policies.",
                "Content generation error, please regenerate",
                "There is an issue with the text content, try using different content",
                "It might not meet our community guidelines, please try a different content.",
                "Text content violated Community Guidelines, please revise and try again.",
                "Generation failed because video content violated Community Guidelines.",
                "Generation failed because content violated Community Guidelines.",
                "Image Generation unknown error"
            ];
            this.censoredStrings = [
                "Failure to pass the review.",
                "This video is not available because it violated Community Guidelines.",
                "This content is not available because it violated Community Guidelines."
            ];
        }
    }

    const config = new EngineConfiguration();
    const stateManager = new PersistentState();

    const runtimeSwitches = {
        autoGen: false,
        autoGrab: false,
        alertCompletion: false,
        purgeAccount: false,
        hideFail: false,
        hoverLinks: false
    };

    class UIComponentFactory {
        constructor() {
            this.host = null;
            this.shadow = null;
            this.hudContainer = null;
            this.orchestrator = null;
            this.documentStyle = null;
            this.assetBayStore = new AssetBayStore();
            this.activeBayHoverPreview = null;
            this.bayRenderScheduled = false;
            this.bayRenderExpandRequested = false;
        }

        init(orchestratorInstance) {
            if (document.getElementById('andr0666-ui-root')) {
                Logger.warn("UI Root initialization intercepted: component already rendered.");
                return;
            }
            if (!document.body) {
                Logger.warn("UI Root initialization deferred: document body is not yet available.");
                return;
            }
            this.orchestrator = orchestratorInstance;
            try {
                this.host = document.createElement('div');
                this.host.id = 'andr0666-ui-root';
                document.body.appendChild(this.host);
                this.shadow = this.host.attachShadow({ mode: 'closed' });
                this.injectGlobalStyles();
                this.buildHUD(orchestratorInstance);
                this.bindDragMechanics();
                Logger.info("Encapsulated execution HUD injected successfully.");
            } catch (e) {
                Logger.error("Fatal exception during layout construction matrix execution.", e);
            }
        }

        injectGlobalStyles() {
            const style = document.createElement('style');
            style.textContent = `
                :host {
                  --bg-dark-base: #050A0F;
                  --bg-glass-panel: rgba(10, 19, 26, 0.9);
                  --accent-cyan: #00E5FF;
                  --text-cyan-active: #67E8F9;
                  --accent-cyan-border-idle: rgba(0, 229, 255, 0.2);
                  --accent-cyan-border-hover: rgba(0, 229, 255, 0.5);
                  --accent-cyan-bg-hover: rgba(0, 229, 255, 0.05);
                  --accent-cyan-bg-active: rgba(0, 229, 255, 0.2);
                  --glow-cyan-active: rgba(0, 229, 255, 0.4);
                  --shadow-glass-base: 0 12px 40px 0 rgba(0, 0, 0, 0.6);
                  --edge-light-top: rgba(255, 255, 255, 0.15);
                  --edge-light-left: rgba(255, 255, 255, 0.15);
                  --text-primary: #67E8F9;
                  --text-secondary: rgba(0,229,255,0.7);
                  --font-body: 'JetBrains Mono', monospace;
                }
                #glass-hud-container {
                  position: fixed;
                  bottom: 25px;
                  right: 25px;
                  z-index: 2147483647;
                  font-family: var(--font-body);
                  width: 350px;
                  background: var(--bg-glass-panel);
                  backdrop-filter: blur(20px);
                  -webkit-backdrop-filter: blur(20px);
                  border: 1px solid var(--accent-cyan-border-idle);
                  border-top: 1px solid var(--edge-light-top);
                  border-left: 1px solid var(--edge-light-left);
                  border-radius: 12px;
                  box-shadow: var(--shadow-glass-base);
                  padding: 16px;
                  color: var(--text-primary);
                  user-select: none;
                }
                .hud-header {
                  display: flex;
                  align-items: center;
                  justify-content: space-between;
                  border-bottom: 1px solid var(--accent-cyan-border-idle);
                  padding-bottom: 10px;
                  margin-bottom: 12px;
                  cursor: move;
                  touch-action: none;
                }
                .hud-title {
                  font-size: 0.75rem;
                  text-transform: uppercase;
                  letter-spacing: 0.12em;
                  color: var(--accent-cyan);
                  display: flex;
                  align-items: center;
                  gap: 8px;
                  font-weight: bold;
                }
                .hud-header-tools {
                  display: flex;
                  align-items: center;
                  gap: 8px;
                }
                .hud-collapse-btn {
                  background: rgba(0, 229, 255, 0.06);
                  border: 1px solid var(--accent-cyan-border-idle);
                  color: var(--text-secondary);
                  width: 20px;
                  height: 20px;
                  border-radius: 4px;
                  cursor: pointer;
                  font-size: 0.72rem;
                  line-height: 1;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  padding: 0;
                  font-family: var(--font-body);
                  transition: all 150ms ease-in-out;
                }
                .hud-collapse-btn:hover {
                  color: var(--accent-cyan);
                  border-color: var(--accent-cyan);
                  background-color: var(--accent-cyan-bg-hover);
                }
                #glass-hud-container.hud-collapsed .telemetry-row,
                #glass-hud-container.hud-collapsed #asset-bay-bar,
                #glass-hud-container.hud-collapsed .action-matrix,
                #glass-hud-container.hud-collapsed #asset-bay-panel {
                  display: none !important;
                }
                .telemetry-row {
                  display: flex;
                  justify-content: space-between;
                  font-size: 0.7rem;
                  color: var(--text-secondary);
                  margin-bottom: 10px;
                  border-bottom: 1px dashed rgba(0, 229, 255, 0.15);
                  padding-bottom: 8px;
                }
                .action-matrix {
                  display: grid;
                  grid-template-columns: repeat(2, 1fr);
                  gap: 8px;
                  margin-top: 12px;
                }
                .mechanical-switch {
                  display: inline-flex;
                  align-items: center;
                  justify-content: space-between;
                  background: rgba(0, 0, 0, 0.6);
                  border: 1px solid var(--accent-cyan-border-idle);
                  border-radius: 6px;
                  padding: 8px 12px;
                  font-size: 0.68rem;
                  text-transform: uppercase;
                  letter-spacing: 0.05em;
                  color: var(--text-secondary);
                  cursor: pointer;
                  transition: all 150ms ease-in-out;
                  position: relative;
                }
                .mechanical-switch:hover {
                  color: var(--accent-cyan);
                  border-color: var(--accent-cyan-border-hover);
                  background-color: var(--accent-cyan-bg-hover);
                }
                .mechanical-switch.active {
                  color: var(--text-cyan-active);
                  background-color: var(--accent-cyan-bg-active);
                  border-color: var(--accent-cyan);
                  box-shadow: 0 0 12px var(--glow-cyan-active);
                }
                .switch-indicator {
                  width: 6px;
                  height: 6px;
                  border-radius: 50%;
                  background: #ff0055;
                  box-shadow: 0 0 6px #ff0055;
                  transition: background 150ms ease-in-out, box-shadow 150ms ease-in-out;
                }
                .mechanical-switch.active .switch-indicator {
                  background: var(--accent-cyan);
                  box-shadow: 0 0 8px var(--accent-cyan);
                }
                .sys-btn {
                  background: rgba(255, 170, 0, 0.1);
                  border: 1px solid rgba(255, 170, 0, 0.3);
                  color: #67E8F9;
                  font-size: 0.68rem;
                  text-transform: uppercase;
                  padding: 8px;
                  border-radius: 6px;
                  cursor: pointer;
                  text-align: center;
                  letter-spacing: 0.06em;
                  font-weight: bold;
                  transition: all 150ms ease-in-out;
                }
                .sys-btn:hover {
                  background: rgba(255, 170, 0, 0.25);
                  border-color: #67E8F9;
                  color: #ffffff;
                }
                .help-btn {
                  background: rgba(0, 229, 255, 0.1);
                  border: 1px solid rgba(0, 229, 255, 0.3);
                  color: var(--accent-cyan);
                }
                .help-btn:hover {
                  background: rgba(0, 229, 255, 0.25);
                  color: #ffffff;
                }
                .mechanical-switch::after {
                  content: attr(data-tooltip);
                  position: absolute;
                  bottom: 135%;
                  left: 50%;
                  transform: translateX(-50%);
                  background: rgba(5, 10, 15, 0.98);
                  border: 1px solid var(--accent-cyan);
                  color: var(--text-primary);
                  padding: 8px 12px;
                  font-size: 0.65rem;
                  border-radius: 6px;
                  white-space: normal;
                  width: 240px;
                  line-height: 1.4;
                  opacity: 0;
                  pointer-events: none;
                  transition: opacity 200ms ease;
                  z-index: 100000;
                  box-shadow: 0 6px 24px rgba(0,0,0,0.9);
                  text-transform: none;
                  letter-spacing: normal;
                }
                .mechanical-switch:hover::after {
                  opacity: 1;
                }
                #help-modal-overlay {
                  position: fixed;
                  top: 0; left: 0; right: 0; bottom: 0;
                  background: rgba(3, 5, 8, 0.85);
                  backdrop-filter: blur(6px);
                  z-index: 2147483646;
                  display: none;
                  align-items: center;
                  justify-content: center;
                }
                .help-card {
                  background: #0A131A;
                  border: 1px solid var(--accent-cyan);
                  border-radius: 12px;
                  width: 440px;
                  max-width: 90vw;
                  padding: 20px;
                  box-shadow: var(--shadow-glass-base);
                  font-family: var(--font-body);
                  color: var(--text-primary);
                }
                .help-card h3 {
                  margin-top: 0;
                  color: var(--accent-cyan);
                  text-transform: uppercase;
                  letter-spacing: 0.1em;
                  border-bottom: 1px solid var(--accent-cyan-border-idle);
                  padding-bottom: 8px;
                }
                .help-content {
                  font-size: 0.72rem;
                  line-height: 1.5;
                  color: var(--text-secondary);
                  max-height: 300px;
                  overflow-y: auto;
                  margin-bottom: 16px;
                }
                .help-item {
                  margin-bottom: 12px;
                }
                .help-item strong {
                  color: var(--text-primary);
                  display: block;
                  margin-bottom: 2px;
                }
                .close-help-btn {
                  width: 100%;
                  background: rgba(0, 229, 255, 0.15);
                  border: 1px solid var(--accent-cyan);
                  color: #ffffff;
                  padding: 8px;
                  border-radius: 6px;
                  cursor: pointer;
                  text-transform: uppercase;
                  font-weight: bold;
                  transition: all 150ms ease-in-out;
                }
                .close-help-btn:hover {
                  background: var(--accent-cyan);
                  color: var(--bg-dark-base);
                }
                #asset-bay-bar {
                  display: none;
                  flex-direction: column;
                  gap: 6px;
                  margin-bottom: 12px;
                  border: 1px solid var(--accent-cyan-border-idle);
                  border-radius: 8px;
                  padding: 8px;
                  background: rgba(0, 0, 0, 0.35);
                }
                #asset-bay-bar.captured-flash {
                  animation: bayCaptureFlash 900ms ease;
                }
                @keyframes bayCaptureFlash {
                  0%, 100% { box-shadow: none; border-color: var(--accent-cyan-border-idle); }
                  30% { box-shadow: 0 0 16px var(--glow-cyan-active); border-color: var(--accent-cyan); }
                }
                .bay-bar-head {
                  display: flex;
                  align-items: center;
                  justify-content: space-between;
                }
                .bay-bar-title {
                  font-size: 0.62rem;
                  text-transform: uppercase;
                  letter-spacing: 0.12em;
                  color: var(--accent-cyan);
                  font-weight: bold;
                }
                #bay-toggle-btn {
                  background: rgba(0, 229, 255, 0.1);
                  border: 1px solid rgba(0, 229, 255, 0.3);
                  color: var(--accent-cyan);
                  font-size: 0.62rem;
                  font-weight: bold;
                  border-radius: 5px;
                  padding: 2px 8px;
                  cursor: pointer;
                  font-family: var(--font-body);
                }
                #bay-toggle-btn:hover {
                  background: rgba(0, 229, 255, 0.25);
                  color: #ffffff;
                }
                .bay-strip {
                  display: flex;
                  gap: 6px;
                  overflow-x: auto;
                  padding-bottom: 2px;
                }
                .bay-strip::-webkit-scrollbar { height: 4px; }
                .bay-strip::-webkit-scrollbar-thumb { background: var(--accent-cyan-border-hover); border-radius: 2px; }
                .bay-thumb {
                  position: relative;
                  flex: 0 0 auto;
                  width: 56px;
                  height: 56px;
                  border-radius: 6px;
                  overflow: hidden;
                  cursor: pointer;
                  border: 1px solid var(--accent-cyan-border-idle);
                  background: #050A0F;
                  transition: border-color 200ms ease, box-shadow 200ms ease;
                }
                .bay-thumb:hover {
                  border-color: var(--accent-cyan);
                  box-shadow: 0 0 10px var(--glow-cyan-active);
                }
                .bay-thumb img, .bay-thumb video {
                  width: 100%;
                  height: 100%;
                  object-fit: cover;
                  display: block;
                }
                .bay-type-badge {
                  position: absolute;
                  bottom: 2px;
                  right: 2px;
                  font-size: 0.5rem;
                  font-weight: bold;
                  letter-spacing: 0.05em;
                  color: var(--text-primary);
                  background: rgba(5, 10, 15, 0.85);
                  border: 1px solid var(--accent-cyan-border-idle);
                  border-radius: 3px;
                  padding: 1px 3px;
                  pointer-events: none;
                }
                .bay-expired img, .bay-expired video { visibility: hidden; }
                .bay-expired::after {
                  content: 'EXPIRED';
                  position: absolute;
                  inset: 0;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  font-size: 0.55rem;
                  letter-spacing: 0.08em;
                  color: var(--text-secondary);
                  background: repeating-linear-gradient(45deg, rgba(158, 158, 158, 0.08) 0 6px, transparent 6px 12px);
                }
                #asset-bay-panel {
                  display: none;
                  margin-top: 12px;
                  border: 1px solid var(--accent-cyan-border-idle);
                  border-radius: 8px;
                  padding: 10px;
                  background: rgba(0, 0, 0, 0.4);
                }
                #asset-bay-panel.open { display: block; }
                .bay-panel-header {
                  display: flex;
                  align-items: center;
                  justify-content: space-between;
                  margin-bottom: 8px;
                  gap: 8px;
                }
                .bay-panel-title {
                  font-size: 0.62rem;
                  text-transform: uppercase;
                  letter-spacing: 0.12em;
                  color: var(--accent-cyan);
                  font-weight: bold;
                }
                .bay-panel-tools { display: flex; gap: 6px; }
                .bay-tool-btn {
                  background: rgba(255, 170, 0, 0.1);
                  border: 1px solid rgba(255, 170, 0, 0.3);
                  color: #67E8F9;
                  font-size: 0.6rem;
                  font-weight: bold;
                  text-transform: uppercase;
                  letter-spacing: 0.06em;
                  border-radius: 5px;
                  padding: 3px 8px;
                  cursor: pointer;
                  font-family: var(--font-body);
                }
                .bay-tool-btn:hover {
                  background: rgba(255, 170, 0, 0.25);
                  border-color: #67E8F9;
                  color: #ffffff;
                }
                .bay-grid {
                  display: grid;
                  grid-template-columns: repeat(3, 1fr);
                  gap: 8px;
                  max-height: 38vh;
                  overflow-y: auto;
                }
                .bay-card {
                  position: relative;
                  aspect-ratio: 1 / 1;
                  border-radius: 8px;
                  overflow: hidden;
                  cursor: pointer;
                  border: 1px solid var(--accent-cyan-border-idle);
                  background: #050A0F;
                  transition: border-color 200ms ease, box-shadow 200ms ease;
                }
                .bay-card:hover {
                  border-color: var(--accent-cyan);
                  box-shadow: 0 0 10px var(--glow-cyan-active);
                }
                .bay-card img, .bay-card video {
                  width: 100%;
                  height: 100%;
                  object-fit: cover;
                  display: block;
                }
                .bay-card-actions {
                  position: absolute;
                  bottom: 0;
                  left: 0;
                  right: 0;
                  display: flex;
                  opacity: 0;
                  transition: opacity 200ms ease;
                }
                .bay-card:hover .bay-card-actions, .bay-card-actions:focus-within { opacity: 1; }
                .bay-action {
                  flex: 1;
                  text-align: center;
                  font-size: 0.58rem;
                  font-weight: bold;
                  letter-spacing: 0.05em;
                  padding: 4px 0;
                  color: var(--text-primary);
                  background: rgba(5, 10, 15, 0.88);
                  border: none;
                  border-top: 1px solid var(--accent-cyan-border-idle);
                  cursor: pointer;
                  font-family: var(--font-body);
                }
                .bay-action:hover { color: var(--accent-cyan); background: rgba(0, 229, 255, 0.12); }
                .bay-empty-note {
                  font-size: 0.62rem;
                  line-height: 1.5;
                  color: var(--text-secondary);
                  display: none;
                }
                .bay-hover-preview {
                  position: fixed;
                  z-index: 2147483646;
                  border: 2px solid var(--accent-cyan);
                  border-radius: 8px;
                  overflow: hidden;
                  background: #050A0F;
                  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.9);
                  pointer-events: none;
                }
                .bay-hover-preview img, .bay-hover-preview video {
                  width: 100%;
                  height: 100%;
                  object-fit: contain;
                  display: block;
                }
            `;
            this.shadow.appendChild(style);

            const documentStyle = document.createElement("style");
            documentStyle.id = "andr0666-doc-style";
            documentStyle.textContent = `
                .linkElClass { color: #00E5FF; position: absolute; top: 10px; left: 10px; height: 18px; width: 48px; font-size: 10px; background-color: rgba(5, 10, 15, 0.9); font-family: 'JetBrains Mono', 'Roboto Mono', monospace;   /* WO-01 round-2 (6-a F01): suite data font leads; Roboto Mono kept as fallback so rendering is unchanged where JetBrains Mono is absent */ font-weight: bold; text-align: center; line-height: 18px; border-radius: 4px; border: 1px solid rgba(0, 229, 255, 0.4); opacity: 0.8; z-index: 50; transition: all 150ms ease-in-out; text-decoration: none; display: block; }
                .linkElClass:hover { opacity: 1.0; border-color: #00E5FF; box-shadow: 0 0 10px rgba(0, 229, 255, 0.6); background-color: #050A0F; }
                .linkElClass a { color: inherit; text-decoration: none; display: block; width: 100%; height: 100%; }
                .videoPreviewElClass { position: absolute; top: 35px; left: 10px; width: 260px; max-width: 480px; max-height: 260px; z-index: 100; border: 2px solid #00E5FF; border-radius: 8px; box-shadow: 0 12px 36px rgba(0,0,0,0.9); background: #050A0F; pointer-events: none; }
                .imagePreviewElClass { position: absolute; top: 35px; left: 10px; width: 260px; max-width: 480px; max-height: 260px; z-index: 100; border: 2px solid #00E5FF; border-radius: 8px; box-shadow: 0 12px 36px rgba(0,0,0,0.9); object-fit: contain; background: #050A0F; pointer-events: none; }
            `;
            (document.head || document.documentElement).appendChild(documentStyle);
            this.documentStyle = documentStyle;
        }

        buildHUD(orchestratorInstance) {
            this.hudContainer = document.createElement('div');
            this.hudContainer.id = 'glass-hud-container';
            /* [R3] element-built HUD shell (was an innerHTML template). */
            const hudHeader = document.createElement('div');
            hudHeader.className = 'hud-header';
            hudHeader.id = 'hud-drag-handle';
            const hudTitle = document.createElement('div');
            hudTitle.className = 'hud-title';
            const hudSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            hudSvg.setAttribute('viewBox', '0 0 128 128');
            hudSvg.setAttribute('style', 'width:14px; height:14px;');
            hudSvg.setAttribute('fill', 'none');
            hudSvg.setAttribute('stroke', 'currentColor');
            hudSvg.setAttribute('stroke-width', '6');
            const hudP1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            hudP1.setAttribute('d', 'M 64,12 A 52,52 0 1 1 63.9,12 Z');
            hudP1.setAttribute('stroke-dasharray', '6 6');
            const hudP2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            hudP2.setAttribute('d', 'M64 30 L91.3 47 L91.3 81 L64 98 L36.7 81 L36.7 47 Z');
            hudSvg.append(hudP1, hudP2);
            const hudTitleText = document.createElement('span');
            hudTitleText.textContent = '4ndr0tools PRO';
            hudTitle.append(hudSvg, hudTitleText);
            const hudTools = document.createElement('div');
            hudTools.className = 'hud-header-tools';
            const hudVer = document.createElement('div');
            hudVer.style.cssText = 'font-size: 0.6rem; color: var(--accent-cyan); font-weight: bold;';
            hudVer.textContent = 'v' + config.scriptVersion;
            const hudCollapse = document.createElement('button');
            hudCollapse.id = 'hud-collapse-btn';
            hudCollapse.className = 'hud-collapse-btn';
            hudCollapse.type = 'button';
            hudCollapse.title = 'Collapse / expand the HUD panel';
            hudCollapse.textContent = '–';
            hudTools.append(hudVer, hudCollapse);
            hudHeader.append(hudTitle, hudTools);
            const telemetryRow = document.createElement('div');
            telemetryRow.className = 'telemetry-row';
            const telemetryLabel = document.createElement('span');
            telemetryLabel.textContent = 'TRACKED ARCHIVE SIZE:';
            const telemetryValue = document.createElement('span');
            telemetryValue.id = 'telemetry-tracker';
            telemetryValue.textContent = '0 ASSETS';
            telemetryRow.append(telemetryLabel, telemetryValue);
            const bayBar = document.createElement('div');
            bayBar.id = 'asset-bay-bar';
            const bayBarHead = document.createElement('div');
            bayBarHead.className = 'bay-bar-head';
            const bayBarTitle = document.createElement('span');
            bayBarTitle.className = 'bay-bar-title';
            bayBarTitle.textContent = 'Asset Bay';
            const bayToggle = document.createElement('button');
            bayToggle.id = 'bay-toggle-btn';
            bayToggle.title = 'Expand / collapse the captured asset gallery';
            bayToggle.textContent = '0';
            bayBarHead.append(bayBarTitle, bayToggle);
            const bayStrip = document.createElement('div');
            bayStrip.className = 'bay-strip';
            bayStrip.id = 'bay-strip';
            bayBar.append(bayBarHead, bayStrip);
            const actionMatrix = document.createElement('div');
            actionMatrix.className = 'action-matrix';
            const mkSwitch = (id, tooltip, label) => {
                const sw = document.createElement('div');
                sw.className = 'mechanical-switch';
                sw.id = id;
                sw.setAttribute('data-tooltip', tooltip);
                const swLabel = document.createElement('span');
                swLabel.textContent = label;
                const swInd = document.createElement('div');
                swInd.className = 'switch-indicator';
                sw.append(swLabel, swInd);
                return sw;
            };
            const sysHelpBtn = document.createElement('button');
            sysHelpBtn.className = 'sys-btn help-btn';
            sysHelpBtn.id = 'sys-help';
            sysHelpBtn.textContent = 'Usage Guide (--help)';
            const sysClearBtn = document.createElement('button');
            sysClearBtn.className = 'sys-btn';
            sysClearBtn.id = 'sys-clear';
            sysClearBtn.textContent = 'Purge Database Cache';
            actionMatrix.append(
                mkSwitch('sw-gen', 'Monitors the generation queue slots. Automatically pushes the primary creation click triggers whenever free space opens up.', 'Auto Queue Click'),
                mkSwitch('sw-dl', 'Scans completed media and hooks native site download pipelines where present; assets without a native control (agent chat) are captured into the Asset Bay as clickable thumbnails. The active session window is never navigated away.', 'Auto Fetch Asset'),
                mkSwitch('sw-notif', 'Issues system-level alerts when generation tracking markers cross 90% parameters on inactive browser configurations.', 'Notify Completion'),
                mkSwitch('sw-del', 'Hard-deletes generation instances that have triggered site guidelines or structural processing anomalies instantly via native API simulation vectors.', 'API Hard Purge'),
                mkSwitch('sw-dom', 'Masks failed cards from your layout locally without throwing trace signals, preserving screen estate context.', 'Mask Fail Cards'),
                mkSwitch('sw-notif-hov', 'Injects non-destructive asset address anchor triggers onto processing matrix modules. Hovering handles automatic floating video view cache playback.', 'Interactive Links'),
                sysHelpBtn,
                sysClearBtn);
            const bayPanel = document.createElement('div');
            bayPanel.id = 'asset-bay-panel';
            const bayPanelHeader = document.createElement('div');
            bayPanelHeader.className = 'bay-panel-header';
            const bayPanelTitle = document.createElement('span');
            bayPanelTitle.className = 'bay-panel-title';
            bayPanelTitle.textContent = 'Captured Assets';
            const bayPanelTools = document.createElement('div');
            bayPanelTools.className = 'bay-panel-tools';
            const bayDownloadAll = document.createElement('button');
            bayDownloadAll.id = 'bay-download-all';
            bayDownloadAll.className = 'bay-tool-btn';
            bayDownloadAll.title = 'Download every bay asset via the blob pipeline (never navigates this window)';
            bayDownloadAll.textContent = 'Save All';
            const bayClear = document.createElement('button');
            bayClear.id = 'bay-clear';
            bayClear.className = 'bay-tool-btn';
            bayClear.title = 'Clear the bay gallery';
            bayClear.textContent = 'Clear';
            bayPanelTools.append(bayDownloadAll, bayClear);
            bayPanelHeader.append(bayPanelTitle, bayPanelTools);
            const bayGrid = document.createElement('div');
            bayGrid.className = 'bay-grid';
            bayGrid.id = 'bay-grid';
            const bayEmptyNote = document.createElement('div');
            bayEmptyNote.className = 'bay-empty-note';
            bayEmptyNote.id = 'bay-empty-note';
            bayEmptyNote.textContent = 'No captures yet. Enable Auto Fetch Asset; completed media will populate here as clickable thumbnails.';
            bayPanel.append(bayPanelHeader, bayGrid, bayEmptyNote);
            this.hudContainer.append(hudHeader, telemetryRow, bayBar, actionMatrix, bayPanel);
            this.shadow.appendChild(this.hudContainer);

            const helpModal = document.createElement('div');
            helpModal.id = 'help-modal-overlay';
            /* [R3] element-built help modal (was an innerHTML template). */
            const helpCard = document.createElement('div');
            helpCard.className = 'help-card';
            const helpTitle = document.createElement('h3');
            helpTitle.textContent = 'Operational Manual (--help)';
            const helpContent = document.createElement('div');
            helpContent.className = 'help-content';
            for (const [label, body] of [["[Auto Queue Click]","Safely loops and triggers asset creation generation execution paths when tracking metrics confirm vacancy slots."],["[Auto Fetch Asset]","Idempotently scans completed media. Where the page exposes a native download control it is clicked directly; otherwise the asset is captured into the Asset Bay as a clickable thumbnail that opens in a new window. The active session window is never navigated away."],["[Asset Bay]","In-HUD thumbnail gallery of auto-captured assets; it persists across page reloads. Click a thumbnail to open the asset in a new window; hover for a playable preview; expand the bay for SAVE (blob download, zero navigation), COPY URL, and REMOVE actions, plus SAVE ALL for the whole strip."],["[Notify Completion]","Requests background system permissions. Dispatches explicit notification packets once asset processing ticks hit 90%."],["[API Hard Purge]","Triggers structural actions to clean failed generation indices entirely from account indexes. The confirmation control is resolved strictly inside the native modal to guarantee the correct button is dispatched."],["[Mask Fail Cards]","Hides workspace modules that match failure conditions to preserve layout clarity."],["[Interactive Links]","Overlays hover-reactive video data triggers, implementing live viewport preview engines safely. Cards rendered inside editable (Slate) contexts are never mutated; their assets are still captured."],["[HUD Controls]","Drag the header to reposition (persisted, viewport-clamped). Use the header \"–\" button to collapse the panel. Ctrl+Alt+H toggles HUD visibility globally; the same toggles are exposed as userscript-manager menu commands."]]) {
                const item = document.createElement('div');
                item.className = 'help-item';
                const strong = document.createElement('strong');
                strong.textContent = label;
                item.append(strong, document.createElement('br'), body);
                helpContent.appendChild(item);
            }
            const closeHelp = document.createElement('button');
            closeHelp.className = 'close-help-btn';
            closeHelp.id = 'close-help';
            closeHelp.textContent = 'Acknowledge Directive';
            helpCard.append(helpTitle, helpContent, closeHelp);
            helpModal.appendChild(helpCard);
            this.shadow.appendChild(helpModal);
            this.bindInteractiveEvents(orchestratorInstance);
        }

        bindInteractiveEvents(orchestratorInstance) {
            const bindSwitch = (id, startState, setter) => {
                const el = this.shadow.getElementById(id);
                if (startState) el.classList.add('active');
                el.addEventListener('click', () => {
                    const active = el.classList.toggle('active');
                    setter(active);
                    orchestratorInstance.safeExecuteLoopIteration();
                });
            };
            bindSwitch('sw-gen', runtimeSwitches.autoGen, (v) => { runtimeSwitches.autoGen = v; });
            bindSwitch('sw-dl', runtimeSwitches.autoGrab, (v) => { runtimeSwitches.autoGrab = v; });
            bindSwitch('sw-notif', runtimeSwitches.alertCompletion, (v) => { runtimeSwitches.alertCompletion = v; if (v) orchestratorInstance.requestNotificationAccess(); });
            bindSwitch('sw-del', runtimeSwitches.purgeAccount, (v) => { runtimeSwitches.purgeAccount = v; });
            bindSwitch('sw-dom', runtimeSwitches.hideFail, (v) => { runtimeSwitches.hideFail = v; });
            bindSwitch('sw-notif-hov', runtimeSwitches.hoverLinks, (v) => { runtimeSwitches.hoverLinks = v; });

            const collapseBtn = this.shadow.getElementById('hud-collapse-btn');
            collapseBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const collapsed = this.hudContainer.classList.toggle('hud-collapsed');
                collapseBtn.textContent = collapsed ? '+' : '–';
                if (!collapsed) this.clampHudToViewport();
            });

            this.shadow.getElementById('sys-clear').addEventListener('click', () => {
                if (confirm("Are you sure you want to clear the entire tracked history cache? This also clears the Asset Bay gallery and its persisted snapshot.")) {
                    stateManager.clear();
                    this.assetBayStore.clear();
                    this.renderAssetBay();
                    orchestratorInstance.syncTelemetryDisplay();
                    Logger.info("Persistent operational database cleared.");
                }
            });

            const overlay = this.shadow.getElementById('help-modal-overlay');
            this.shadow.getElementById('sys-help').addEventListener('click', () => { overlay.style.display = 'flex'; });
            this.shadow.getElementById('close-help').addEventListener('click', () => { overlay.style.display = 'none'; });

            this.shadow.getElementById('bay-toggle-btn').addEventListener('click', () => {
                this.renderAssetBay(true);
                this.shadow.getElementById('asset-bay-panel').classList.toggle('open');
            });
            this.shadow.getElementById('bay-clear').addEventListener('click', () => {
                this.assetBayStore.clear();
                this.renderAssetBay();
                Logger.info("Asset bay gallery cleared by operator directive.");
            });
            this.shadow.getElementById('bay-download-all').addEventListener('click', async () => {
                const pending = this.assetBayStore.items.filter(item => !stateManager.has(item.src));
                if (!pending.length) {
                    Logger.info("Save All directive skipped: every bay asset is already present in the tracked archive.");
                    return;
                }
                Logger.info(`Save All directive accepted for ${pending.length} bay asset(s); dispatching sequential blob downloads.`);
                for (const item of pending) {
                    await this.orchestrator.downloadAssetViaBlob(item);
                    await new Promise(resolve => setTimeout(resolve, 300));
                }
            });
        }

        bindDragMechanics() {
            const container = this.hudContainer;
            const handle = this.shadow.getElementById('hud-drag-handle');
            const safeStorageGet = (key) => {
                try {
                    return localStorage.getItem(key);
                } catch (e) {
                    Logger.warn("HUD persisted geometry unavailable in this storage context.", e);
                    return null;
                }
            };
            const safeStorageSet = (key, value) => {
                try {
                    localStorage.setItem(key, value);
                } catch (e) {
                    Logger.warn("HUD geometry persistence rejected by storage quota policy.", e);
                }
            };
            let active = false;
            let startX = 0, startY = 0;
            let initialX = 0, initialY = 0;
            const storedLeft = safeStorageGet('4ndr0_pro_hud_left');
            const storedTop = safeStorageGet('4ndr0_pro_hud_top');
            if (storedLeft && storedTop) {
                container.style.bottom = 'auto';
                container.style.right = 'auto';
                container.style.left = storedLeft;
                container.style.top = storedTop;
                this.clampHudToViewport();
            }
            const dragHUD = (e) => {
                if (!active) return;
                const dx = e.clientX - startX;
                const dy = e.clientY - startY;
                let targetLeft = initialX + dx;
                let targetTop = initialY + dy;
                const boundsX = Math.max(0, window.innerWidth - container.offsetWidth);
                const boundsY = Math.max(0, window.innerHeight - container.offsetHeight);
                if (targetLeft < 0) targetLeft = 0;
                if (targetLeft > boundsX) targetLeft = boundsX;
                if (targetTop < 0) targetTop = 0;
                if (targetTop > boundsY) targetTop = boundsY;
                container.style.bottom = 'auto';
                container.style.right = 'auto';
                container.style.left = `${targetLeft}px`;
                container.style.top = `${targetTop}px`;
            };
            const dropHUD = () => {
                if (active) {
                    active = false;
                    container.style.transition = 'border-color 200ms ease, box-shadow 200ms ease';
                    safeStorageSet('4ndr0_pro_hud_left', container.style.left);
                    safeStorageSet('4ndr0_pro_hud_top', container.style.top);
                    document.removeEventListener('pointermove', dragHUD);
                    document.removeEventListener('pointerup', dropHUD);
                    document.removeEventListener('pointercancel', dropHUD);
                }
            };
            handle.addEventListener('pointerdown', (e) => {
                if (e.button !== 0) return;
                if (e.target && typeof e.target.closest === 'function' && e.target.closest('button')) return;
                active = true;
                container.style.transition = 'none';
                const box = container.getBoundingClientRect();
                startX = e.clientX;
                startY = e.clientY;
                initialX = box.left;
                initialY = box.top;
                try {
                    handle.setPointerCapture(e.pointerId);
                } catch (captureError) {
                    Logger.debug("Pointer capture unavailable; relying on document-level tracking.", captureError);
                }
                document.addEventListener('pointermove', dragHUD);
                document.addEventListener('pointerup', dropHUD);
                document.addEventListener('pointercancel', dropHUD);
                e.preventDefault();
            });
        }

        clampHudToViewport() {
            if (!this.hudContainer) return;
            if (!this.hudContainer.style.left && !this.hudContainer.style.top) return;
            const box = this.hudContainer.getBoundingClientRect();
            if (box.width === 0 && box.height === 0) return;
            const maxX = Math.max(0, window.innerWidth - box.width);
            const maxY = Math.max(0, window.innerHeight - box.height);
            const clampedLeft = Math.min(Math.max(box.left, 0), maxX);
            const clampedTop = Math.min(Math.max(box.top, 0), maxY);
            this.hudContainer.style.left = `${clampedLeft}px`;
            this.hudContainer.style.top = `${clampedTop}px`;
        }

        toggleHudVisibility() {
            if (!this.host) return;
            const currentlyHidden = this.host.style.display === 'none';
            this.host.style.display = currentlyHidden ? '' : 'none';
            if (currentlyHidden) this.clampHudToViewport();
            Logger.info(currentlyHidden
                ? "HUD interface restored to viewport."
                : "HUD interface concealed (Ctrl+Alt+H or the manager menu restores it).");
        }

        captureAssetIntoBay(assetObj) {
            const item = this.assetBayStore.capture(assetObj);
            if (!item) return false;
            if (!this.shadow) return true;
            this.scheduleAssetBayRender();
            const bar = this.shadow.getElementById('asset-bay-bar');
            if (bar) {
                bar.classList.remove('captured-flash');
                void bar.offsetWidth;
                bar.classList.add('captured-flash');
            }
            Logger.info(`Asset captured into bay (clickable thumbnail ready; opens in a new window): ${item.src}`);
            return true;
        }

        scheduleAssetBayRender(expandPanel) {
            if (expandPanel) this.bayRenderExpandRequested = true;
            if (this.bayRenderScheduled) return;
            this.bayRenderScheduled = true;
            const run = () => {
                this.bayRenderScheduled = false;
                const expand = this.bayRenderExpandRequested;
                this.bayRenderExpandRequested = false;
                this.renderAssetBay(expand);
            };
            if (document.hidden) {
                setTimeout(run, 150);
            } else {
                requestAnimationFrame(run);
            }
        }

        renderAssetBay(expandPanel) {
            if (!this.shadow) return;
            const bar = this.shadow.getElementById('asset-bay-bar');
            const strip = this.shadow.getElementById('bay-strip');
            const grid = this.shadow.getElementById('bay-grid');
            const toggle = this.shadow.getElementById('bay-toggle-btn');
            const emptyNote = this.shadow.getElementById('bay-empty-note');
            const panel = this.shadow.getElementById('asset-bay-panel');
            if (!bar || !strip || !grid) return;
            const store = this.assetBayStore;
            bar.style.display = store.size ? 'flex' : 'none';
            if (toggle) toggle.textContent = String(store.size);
            strip.replaceChildren();
            for (const item of store.latest(12)) strip.appendChild(this.createBayThumbNode(item, false));
            grid.replaceChildren();
            for (const item of store.items) grid.appendChild(this.createBayThumbNode(item, true));
            if (emptyNote) emptyNote.style.display = store.size ? 'none' : 'block';
            if (!store.size && panel) panel.classList.remove('open');
            if (expandPanel && store.size && panel) panel.classList.add('open');
        }

        createBayThumbNode(item, isLargeCard) {
            const thumb = document.createElement('div');
            thumb.className = isLargeCard ? 'bay-card' : 'bay-thumb';
            thumb.title = `${item.type === 'video' ? 'Video' : 'Image'} asset - click opens in a new window${isLargeCard ? '; hover reveals SAVE, COPY and REMOVE' : ''}`;
            let mediaNode;
            if (item.type === 'video') {
                mediaNode = document.createElement('video');
                mediaNode.src = item.src;
                mediaNode.muted = true;
                mediaNode.preload = 'metadata';
                mediaNode.playsInline = true;
                mediaNode.setAttribute('disablepictureinpicture', '');
            } else {
                mediaNode = document.createElement('img');
                mediaNode.src = item.src;
                mediaNode.alt = 'captured asset thumbnail';
                mediaNode.loading = 'lazy';
            }
            mediaNode.addEventListener('error', () => {
                /* v6.1.0: a dead blob: thumb re-mints ONCE from the vault
                 * clone (the page may have revoked the original object URL —
                 * the clone is immune); everything else expires as before. */
                if (!mediaNode.dataset.reminted && interceptPlatform !== null) {
                    const reminted = interceptPlatform.remintCloneUrl(item.src);
                    if (reminted) {
                        mediaNode.dataset.reminted = '1';
                        mediaNode.src = reminted;
                        return;
                    }
                }
                thumb.classList.add('bay-expired');
            });
            thumb.appendChild(mediaNode);
            const badge = document.createElement('span');
            badge.className = 'bay-type-badge';
            badge.textContent = item.type === 'video' ? 'MP4' : 'IMG';
            thumb.appendChild(badge);
            thumb.addEventListener('click', (e) => {
                e.stopPropagation();
                this.openAssetInNewWindow(item.src);
            });
            if (isLargeCard) {
                const actions = document.createElement('div');
                actions.className = 'bay-card-actions';
                const saveBtn = document.createElement('button');
                saveBtn.type = 'button';
                saveBtn.className = 'bay-action';
                saveBtn.textContent = 'SAVE';
                saveBtn.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    saveBtn.textContent = '····';
                    const dispatched = await this.orchestrator.downloadAssetViaBlob(item);
                    saveBtn.textContent = dispatched ? 'SAVED' : 'NEW WIN';
                    setTimeout(() => { saveBtn.textContent = 'SAVE'; }, 2500);
                });
                const copyBtn = document.createElement('button');
                copyBtn.type = 'button';
                copyBtn.className = 'bay-action';
                copyBtn.textContent = 'COPY';
                copyBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.copyAssetUrl(item.src, copyBtn);
                });
                const removeBtn = document.createElement('button');
                removeBtn.type = 'button';
                removeBtn.className = 'bay-action';
                removeBtn.textContent = 'REMOVE';
                removeBtn.title = 'Remove this asset from the bay gallery';
                removeBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.assetBayStore.remove(item.src);
                    this.renderAssetBay();
                    Logger.info(`Asset evicted from bay gallery by operator directive: ${item.src}`);
                });
                actions.appendChild(saveBtn);
                actions.appendChild(copyBtn);
                actions.appendChild(removeBtn);
                thumb.appendChild(actions);
            }
            thumb.addEventListener('mouseenter', () => { this.showBayHoverPreview(thumb, item); });
            thumb.addEventListener('mouseleave', () => { this.hideBayHoverPreview(); });
            return thumb;
        }

        showBayHoverPreview(thumb, item) {
            this.hideBayHoverPreview();
            const preview = document.createElement('div');
            preview.className = 'bay-hover-preview';
            const rect = thumb.getBoundingClientRect();
            const previewWidth = Math.min(320, window.innerWidth - 40);
            const previewHeight = Math.min(240, window.innerHeight - 40);
            let left = rect.left - previewWidth - 12;
            if (left < 10) left = Math.min(rect.right + 12, Math.max(10, window.innerWidth - previewWidth - 10));
            const top = Math.max(10, Math.min(rect.top, window.innerHeight - previewHeight - 10));
            preview.style.left = `${left}px`;
            preview.style.top = `${top}px`;
            preview.style.width = `${previewWidth}px`;
            preview.style.height = `${previewHeight}px`;
            if (item.type === 'video') {
                const videoEl = document.createElement('video');
                videoEl.src = item.src;
                videoEl.autoplay = true;
                videoEl.muted = true;
                videoEl.loop = true;
                videoEl.playsInline = true;
                preview.appendChild(videoEl);
                videoEl.play().catch((e) => { console.debug('HAILUO interceptor:', e); });
            } else {
                const imgEl = document.createElement('img');
                imgEl.src = item.src;
                imgEl.alt = 'captured asset preview';
                preview.appendChild(imgEl);
            }
            this.shadow.appendChild(preview);
            this.activeBayHoverPreview = preview;
        }

        hideBayHoverPreview() {
            if (this.activeBayHoverPreview) {
                this.activeBayHoverPreview.remove();
                this.activeBayHoverPreview = null;
            }
        }

        openAssetInNewWindow(src) {
            if (!src) {
                Logger.warn("Bay dispatch rejected: no asset source present.");
                return;
            }
            let target = src;
            if (src.startsWith('blob:')) {
                /* v6.1.0: blob: bay items open from a FRESH mint of the vault
                 * clone — the page's original object URL may be revoked. */
                const reminted = interceptPlatform !== null ? interceptPlatform.remintCloneUrl(src) : null;
                if (!reminted) {
                    Logger.warn("Bay dispatch rejected: the blob asset no longer has a live clone in the vault.");
                    return;
                }
                target = reminted;
            } else if (!src.startsWith('http')) {
                Logger.warn("Bay dispatch rejected: asset source is not an HTTP location context.");
                return;
            }
            const opened = window.open(target, '_blank', 'noopener,noreferrer');
            if (!opened) Logger.warn("New-window dispatch was blocked by the popup policy; focus the page and click the thumbnail again.");
        }

        copyAssetUrl(src, sourceButton) {
            const reflectResult = (label) => {
                if (sourceButton) {
                    const originalLabel = sourceButton.textContent;
                    sourceButton.textContent = label;
                    setTimeout(() => { sourceButton.textContent = originalLabel; }, 2000);
                }
            };
            const fallbackCopy = () => {
                try {
                    const scratch = document.createElement('textarea');
                    scratch.value = src;
                    scratch.style.position = 'fixed';
                    scratch.style.opacity = '0';
                    document.body.appendChild(scratch);
                    scratch.select();
                    const copied = document.execCommand('copy');
                    document.body.removeChild(scratch);
                    reflectResult(copied ? 'COPIED' : 'BLOCKED');
                } catch (e) {
                    reflectResult('BLOCKED');
                    Logger.warn("Clipboard fallback transcription rejected by the document context.", e);
                }
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(src).then(() => reflectResult('COPIED')).catch(fallbackCopy);
            } else {
                fallbackCopy();
            }
        }

        updateTelemetryTracker(value) {
            const el = this.shadow.getElementById('telemetry-tracker');
            if (el) el.innerText = `${value} ASSETS`;
        }
    }

    class AutomationOrchestrator {
        constructor() {
            this.uiFactory = new UIComponentFactory();
            this.hasRequestedNotifications = false;
            this.observer = null;
            this.observerDebounceTimer = null;
            this.editableSkipCards = new WeakSet();
            this.originalTitle = null;
            this.titleOwned = false;
            this.globalControlsBound = false;
            this.menuCommandsRegistered = false;
        }

        bootstrap() {
            Logger.info(`Bootstrapping core orchestration parameters. Build ${config.scriptVersion}.`);
            this.originalTitle = document.title || "Hailuo";
            this.uiFactory.init(this);
            this.uiFactory.renderAssetBay();
            this.syncTelemetryDisplay();
            this.initMutationDefense();
            this.bindGlobalInterfaceControls();
            this.registerMenuCommands();
            this.loopTimer = setInterval(() => {
                try {
                    this.ensureHudIntegrity();
                    this.executeLoopIteration();
                } catch (e) {
                    Logger.error("Uncaught exception captured inside primary operational orchestration frame.", e);
                }
            }, config.constants.executionInterval);
            window.addEventListener("pagehide", () => {
                if (this.loopTimer) {
                    clearInterval(this.loopTimer);
                    this.loopTimer = null;
                }
            }, { once: true });
        }

        ensureHudIntegrity() {
            if (this.uiFactory.documentStyle && !this.uiFactory.documentStyle.isConnected) {
                try {
                    (document.head || document.documentElement).appendChild(this.uiFactory.documentStyle);
                    Logger.warn("Document-level link stylesheet was evicted by the host page; re-injected.");
                } catch (e) {
                    Logger.error("Document-level link stylesheet re-injection failed.", e);
                }
            }
            if (this.uiFactory.host && this.uiFactory.host.isConnected) return;
            Logger.warn("HUD root was evicted by the host page; re-initializing the encapsulated interface.");
            this.uiFactory.init(this);
            this.uiFactory.renderAssetBay();
            this.syncTelemetryDisplay();
        }

        bindGlobalInterfaceControls() {
            if (this.globalControlsBound) return;
            this.globalControlsBound = true;
            const _hlBusInit = ((typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.__4NDR0_HOTKEY_BUS__) || (typeof window !== 'undefined' && window.__4NDR0_HOTKEY_BUS__));
            if (_hlBusInit && typeof _hlBusInit.announce === 'function') _hlBusInit.announce({ script: 'Hailuo++', id: 'Alt+Ctrl+H', defaultCombo: 'Alt+Ctrl+H', scope: 'fixed' });
            window.addEventListener('keydown', (e) => {
                const _hlBus = ((typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.__4NDR0_HOTKEY_BUS__) || (typeof window !== 'undefined' && window.__4NDR0_HOTKEY_BUS__));
                const _hlHit = (_hlBus && typeof _hlBus.matchesEvent === 'function')
                    ? _hlBus.matchesEvent(e, 'Hailuo++', 'Alt+Ctrl+H', 'Alt+Ctrl+H')
                    : (e.ctrlKey && e.altKey && (e.key === 'h' || e.key === 'H'));
                if (!_hlHit) return;
                const target = e.target;
                if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
                e.preventDefault();
                this.uiFactory.toggleHudVisibility();
            }, true);
            window.addEventListener('resize', () => {
                this.uiFactory.clampHudToViewport();
            });
        }

        registerMenuCommands() {
            if (this.menuCommandsRegistered) return;
            if (typeof GM_registerMenuCommand !== 'function') return;
            this.menuCommandsRegistered = true;
            try {
                GM_registerMenuCommand('Toggle HUD visibility (Ctrl+Alt+H)', () => {
                    this.uiFactory.toggleHudVisibility();
                });
                GM_registerMenuCommand('Purge tracked archive + asset bay', () => {
                    if (confirm('Purge the tracked download archive and the persisted asset bay snapshot?')) {
                        stateManager.clear();
                        this.uiFactory.assetBayStore.clear();
                        this.uiFactory.renderAssetBay();
                        this.syncTelemetryDisplay();
                        Logger.info('Persistent operational database cleared via menu directive.');
                    }
                });
            } catch (e) {
                Logger.warn('Menu command registration rejected by the userscript manager.', e);
            }
        }

        initMutationDefense() {
            if (this.observer) this.observer.disconnect();
            if (this.observerDebounceTimer) {
                clearTimeout(this.observerDebounceTimer);
                this.observerDebounceTimer = null;
            }
            this.observer = new MutationObserver((mutations) => {
                try {
                    let dynamicTriggerNeeded = false;
                    for (const mutation of mutations) {
                        if (mutation.addedNodes.length > 0) {
                            dynamicTriggerNeeded = true;
                            break;
                        }
                    }
                    if (!dynamicTriggerNeeded) return;
                    if (this.observerDebounceTimer) clearTimeout(this.observerDebounceTimer);
                    this.observerDebounceTimer = setTimeout(() => {
                        this.observerDebounceTimer = null;
                        this.safeExecuteLoopIteration();
                    }, 250);
                } catch (e) {
                    Logger.error("Mutation tracking matrix fault captured; observer continues unaffected.", e);
                }
            });
            this.observer.observe(document.body, { childList: true, subtree: true });
            Logger.info("MutationObserver tracking matrix activated.");
        }

        syncTelemetryDisplay() {
            this.uiFactory.updateTelemetryTracker(stateManager.size);
        }

        safeExecuteLoopIteration() {
            try {
                this.executeLoopIteration();
            } catch (e) {
                Logger.error("Uncaught exception captured inside primary operational orchestration frame.", e);
            }
        }

        requestNotificationAccess() {
            if ("Notification" in window && Notification.permission === "default") {
                Notification.requestPermission().then(perm => {
                    Logger.info(`Native alert status clearance level resolved to: ${perm}`);
                }).catch(err => {
                    Logger.warn("Native alert permission probe was rejected by the browser context.", err);
                });
            }
        }

        dispatchNativeAlert() {
            if (runtimeSwitches.alertCompletion && "Notification" in window && Notification.permission === "granted") {
                try {
                    new Notification("Automated Generation Complete", {
                        body: "A queued asset pipeline thread has verified 90%+ target parameters.",
                        icon: config.constants.baseNotificationIcon,
                        tag: "4ndr0tools-hailuo-completion"
                    });
                } catch (e) {
                    Logger.error("Failed to safely dispatch operational system alert packet.", e);
                }
            }
        }

        inspectDocumentTitleState() {
            if (!this.titleOwned && document.title !== this.originalTitle) {
                this.originalTitle = document.title;
            }
            const progressNodes = new Set();
            for (const selector of config.selectors.progressTextQueries) {
                document.querySelectorAll(selector).forEach(node => progressNodes.add(node));
            }
            if (!progressNodes.size) {
                if (this.titleOwned) {
                    document.title = this.originalTitle;
                    this.titleOwned = false;
                }
                return;
            }
            const activePercentages = Array.from(progressNodes).map(node => {
                const ariaValue = Number(node.getAttribute('aria-valuenow'));
                if (!isNaN(ariaValue) && ariaValue > 0) return ariaValue;
                const check = node.textContent?.match(/(\d+)/);
                return check ? Number(check[1]) : null;
            }).filter(num => num !== null && !isNaN(num));
            const maxProgress = activePercentages.sort((a, b) => b - a)[0];
            if (maxProgress !== undefined && !isNaN(maxProgress)) {
                document.title = `[${maxProgress}%] ${this.originalTitle}`;
                this.titleOwned = true;
                if (maxProgress >= 90 && !this.hasRequestedNotifications) {
                    this.dispatchNativeAlert();
                    this.hasRequestedNotifications = true;
                } else if (maxProgress < 90) {
                    this.hasRequestedNotifications = false;
                }
            } else if (this.titleOwned) {
                document.title = this.originalTitle;
                this.titleOwned = false;
            }
        }

        resolveCreateControl() {
            for (const selector of config.selectors.createButtonQueries) {
                const btn = document.querySelector(selector);
                if (btn) return btn;
            }
            const byLabel = Array.from(document.querySelectorAll('button')).find(btn => {
                const label = (btn.innerText || '').trim().toLowerCase();
                return label === 'create' || label === 'generate';
            });
            return byLabel || null;
        }

        isCreateControlDisabled(btn) {
            if (!btn) return true;
            if (btn.disabled === true) return true;
            if (btn.getAttribute('aria-disabled') === 'true') return true;
            if (btn.classList.contains('opacity-60')) return true;
            if (btn.parentElement && btn.parentElement.classList.contains('opacity-60')) return true;
            try {
                if (getComputedStyle(btn).pointerEvents === 'none') return true;
            } catch (e) {
                Logger.debug("Computed style probe rejected by rendering context.", e);
            }
            return false;
        }

        safelyFetchQueueMetrics() {
            for (const selector of config.selectors.queueTextQueries) {
                const el = document.querySelector(selector);
                if (!el) continue;
                const contextText = el.textContent?.trim();
                if (!contextText) continue;
                const match = contextText.match(/(\d+)\s*(?:\/\s*(\d+))?/);
                if (!match) continue;
                const used = Number(match[1]);
                if (match[2] !== undefined) {
                    if (used >= Number(match[2])) return true;
                } else if (used >= config.constants.maxQueueSize) {
                    return true;
                }
            }
            return false;
        }

        isWithinEditableContext(node) {
            try {
                if (!node || typeof node.closest !== 'function') return false;
                return Boolean(node.closest('[contenteditable="true"], [data-slate-editor="true"], [data-slate-node="true"], [role="textbox"]'));
            } catch (e) {
                Logger.debug("Editable-context probe rejected; assuming non-editable.", e);
                return false;
            }
        }

        composeAssetFilename(assetObj, mimeOverride = '') {
            const defaultExtension = assetObj.type === 'video' ? '.mp4' : '.png';
            /* v6.1.1 (7b F05): a blob: src has a UUID pathname — no extension
             * match — so a canvas image/webp or a page video/webm saved with
             * the wrong label; the serving clone's MIME maps to the extension
             * whenever the URL itself can't provide one. */
            const mimeExtension = (() => {
                const mime = String(mimeOverride || '').split(';')[0].trim().toLowerCase();
                return ({
                    'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp',
                    'image/gif': '.gif', 'image/avif': '.avif',
                    'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov',
                })[mime] || '';
            })();
            let stem = assetObj.type ? String(assetObj.type) : 'asset';
            try {
                const parsed = new URL(assetObj.src, location.href);
                const segments = parsed.pathname.split('/').filter(Boolean);
                if (segments.length) {
                    const rawStem = segments[segments.length - 1].replace(/\.[^.]+$/, '');
                    if (rawStem) stem = rawStem;
                }
                const extensionMatch = parsed.pathname.match(/\.(jpe?g|png|webp|gif|mp4|webm|mov)$/i);
                let extension = extensionMatch ? extensionMatch[0].toLowerCase() : (mimeExtension || defaultExtension);
                const ossProcess = parsed.searchParams.get('x-oss-process') || '';
                const formatMatch = ossProcess.match(/format[,/](jpe?g|png|webp|gif)/i);
                if (formatMatch) {
                    const derivedFormat = formatMatch[1].toLowerCase();
                    extension = `.${derivedFormat === 'jpeg' ? 'jpg' : derivedFormat}`;
                }
                stem = stem.replace(/[^A-Za-z0-9_-]+/g, '-').slice(0, 48) || 'asset';
                return `hailuo-${stem}-${Date.now()}${extension}`;
            } catch (e) {
                Logger.debug("Filename derivation rejected; using timestamped generic stem.", e);
                return `hailuo-${stem}-${Date.now()}${defaultExtension}`;
            }
        }

        requestBlobPayload(url) {
            if (typeof GM_xmlhttpRequest === 'function') {
                return new Promise((resolve, reject) => {
                    let settled = false;
                    const settle = (error, blob) => {
                        if (settled) return;
                        settled = true;
                        if (error) reject(error);
                        else resolve(blob);
                    };
                    try {
                        GM_xmlhttpRequest({
                            method: 'GET',
                            url: url,
                            responseType: 'blob',
                            timeout: 60000,
                            onload: (response) => {
                                if (response.status >= 200 && response.status < 300 && response.response instanceof Blob) {
                                    settle(null, response.response);
                                } else {
                                    settle(new Error(`GM transport returned HTTP ${response.status}`));
                                }
                            },
                            onerror: () => settle(new Error('GM transport errored (blocked or offline)')),
                            ontimeout: () => settle(new Error('GM transport timed out')),
                            onabort: () => settle(new Error('GM transport aborted'))
                        });
                    } catch (syncError) {
                        settle(syncError instanceof Error ? syncError : new Error(String(syncError)));
                    }
                });
            }
            /* v6.1.0: the fetch fallback gains a 60 s AbortController timeout —
             * a hung CORS request used to pin the SAVE button forever (the
             * label only reset on the true/false settle paths). */
            const controller = (typeof AbortController === 'function') ? new AbortController() : null;
            const fetchTimer = controller ? setTimeout(() => { controller.abort(); }, 60000) : null;
            return fetch(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller ? controller.signal : undefined })
                .then(response => {
                    if (!response.ok) throw new Error(`Fetch returned HTTP ${response.status}`);
                    return response.blob();
                })
                .finally(() => { if (fetchTimer) clearTimeout(fetchTimer); });
        }

        async downloadAssetViaBlob(assetObj) {
            try {
                let blobPayload = null;
                /* v6.1.0: clone-first — if the vault holds a clone for this
                 * asset (intercepted object URL or canvas capture), SAVE
                 * serves the snapshot directly with ZERO network: page-side
                 * revocation and CDN expiry can no longer kill a vault
                 * capture. */
                const vaultClone = interceptPlatform !== null ? interceptPlatform.getClone(assetObj.src) : null;
                if (vaultClone && typeof vaultClone.size === 'number' && typeof vaultClone.slice === 'function' && vaultClone.size > 0) {
                    blobPayload = vaultClone;
                    Logger.debug('Blob payload served from the interception vault clone; network transport skipped.', assetObj.src);
                } else {
                    try {
                        blobPayload = await this.requestBlobPayload(assetObj.src);
                    } catch (firstAttemptError) {
                        Logger.warn('Blob transport first attempt rejected; retrying once before new-window escalation.',
                            String((firstAttemptError && firstAttemptError.message) || firstAttemptError));
                        await new Promise(resolve => setTimeout(resolve, 800));
                        blobPayload = await this.requestBlobPayload(assetObj.src);
                    }
                }
                /* v6.2.0 (round 12): the LAST line of defense — whatever this
                 * payload is (vault clone or network bytes), a double-encoded
                 * blob is repaired BEFORE the filename and the mint: the CDN
                 * itself serves the mangled form for some assets, and the
                 * wrap's async repair can lose the race against a fast SAVE
                 * click. The repaired MIME rides the filename extension. */
                blobPayload = await BlobSanitizer.ensureClean(blobPayload);
                /* v6.1.1 (7b F05): composed AFTER the payload resolves — the
                 * clone's MIME rides the filename when the URL can't name an
                 * extension (blob: UUID paths). */
                const filename = this.composeAssetFilename(assetObj, blobPayload && blobPayload.type);
                if (!blobPayload || blobPayload.size === 0) {
                    throw new Error('Transport returned an empty payload');
                }
                const objectUrl = (interceptPlatform !== null && typeof interceptPlatform.nativeCreateObjectURL === 'function')
                    /* v6.1.2 (8b F05): mint through the SAVED NATIVE — the
                     * page-visible URL.createObjectURL is OUR wrap, so a SAVE
                     * through it registered a page-owned clone entry charging
                     * the byte budget the blob's size AGAIN (never revoked by
                     * us — dead entries evicted LIVE captures prematurely);
                     * the 30 s revoke below already runs against the native. */
                    ? interceptPlatform.nativeCreateObjectURL.call(URL, blobPayload)
                    : URL.createObjectURL(blobPayload);
                const downloadAnchor = document.createElement('a');
                downloadAnchor.href = objectUrl;
                downloadAnchor.download = filename;
                document.body.appendChild(downloadAnchor);
                downloadAnchor.click();
                document.body.removeChild(downloadAnchor);
                setTimeout(() => { URL.revokeObjectURL(objectUrl); }, 30000);
                stateManager.add(assetObj.src);
                this.syncTelemetryDisplay();
                Logger.info(`Bay asset download dispatched via blob pipeline (zero navigation): ${filename}`);
                return true;
            } catch (transportError) {
                Logger.warn('Blob download pipeline rejected; escalating asset to a new window instead (the active session window is never navigated).', { src: assetObj.src, reason: String((transportError && transportError.message) || transportError) });
                let escalationTarget = assetObj.src;
                if (assetObj.src.startsWith('blob:')) {
                    const reminted = interceptPlatform !== null ? interceptPlatform.remintCloneUrl(assetObj.src) : null;
                    if (!reminted) {
                        Logger.warn('Escalation unavailable: the blob asset has no live vault clone (the reference stays on the bay item for COPY).');
                        return false;
                    }
                    escalationTarget = reminted;
                }
                const opened = window.open(escalationTarget, '_blank', 'noopener,noreferrer');
                if (!opened) Logger.warn('Escalation window was blocked by the popup policy; the asset reference remains on the bay item (COPY still provides the original URL).');
                return false;
            }
        }

        resolveDownloadControl(card) {
            if (!card) return null;
            const legacyPathBtn = card.querySelector('button svg path[d*="5.24473"]')?.closest('button');
            if (legacyPathBtn) return legacyPathBtn;
            const candidates = Array.from(card.querySelectorAll('button, [role="button"]'));
            const labeledBtn = candidates.find(el => {
                const label = `${el.getAttribute('aria-label') || ''} ${el.getAttribute('title') || ''} ${el.dataset.tooltip || ''}`.toLowerCase();
                return label.includes('download');
            });
            if (labeledBtn) return labeledBtn;
            const textBtn = candidates.find(el => (el.textContent || '').trim().toLowerCase() === 'download');
            if (textBtn) return textBtn;
            const classedBtn = candidates.find(el => (el.className || '').toString().toLowerCase().includes('download'));
            return classedBtn || null;
        }

        processAccountTargetPurge(videoCard) {
            if (!runtimeSwitches.purgeAccount) return;
            const targetDeleteBtn = videoCard.getElementsByClassName(config.selectors.deleteButton)?.[0];
            if (targetDeleteBtn) {
                targetDeleteBtn.click();
                setTimeout(() => {
                    try {
                        const modal = document.querySelector(`.${config.selectors.modalContent}`);
                        if (!modal) return;
                        const confirmBtn = modal.querySelector(`.${config.selectors.deleteConfirmButton}`)
                            || modal.querySelector('.ant-btn-dangerous, .ant-btn-primary, button.ant-btn');
                        if (confirmBtn) confirmBtn.click();
                    } catch (e) {
                        Logger.error("Purge confirmation probe failed inside the native modal context.", e);
                    }
                }, document.hidden ? 12000 : 200);
            }
        }

        executeLoopIteration() {
            this.syncTelemetryDisplay();
            this.inspectDocumentTitleState();
            if (runtimeSwitches.autoGen) {
                const targetBtn = this.resolveCreateControl();
                if (targetBtn && !this.safelyFetchQueueMetrics() && !this.isCreateControlDisabled(targetBtn)) {
                    targetBtn.click();
                    Logger.info("Automated queue click transaction triggered successfully.");
                }
            }
            const cardSelectorString = config.selectors.videoCardQueries.join(', ');
            const cards = Array.from(document.querySelectorAll(cardSelectorString));
            let eliminationEventLock = false;
            cards.forEach(card => {
                if (!card || !(card instanceof HTMLElement)) return;
                const normalizedCardText = (card.textContent || '').replace(/\s+/g, ' ');
                let patternMatchA = false;
                let patternMatchB = false;
                if (normalizedCardText) {
                    const violationCandidate = config.violationStrings.some(v => normalizedCardText.includes(v));
                    const censorCandidate = config.censoredStrings.some(c => normalizedCardText.includes(c));
                    if (violationCandidate || censorCandidate) {
                        const textLines = card.innerText ? card.innerText.split("\n").map(l => l.trim()) : [""];
                        patternMatchA = config.violationStrings.some(v => textLines.includes(v) || normalizedCardText.includes(v));
                        patternMatchB = config.censoredStrings.some(c => textLines.includes(c) || normalizedCardText.includes(c));
                    }
                }
                if (patternMatchA) {
                    if (runtimeSwitches.purgeAccount && !eliminationEventLock && !document.querySelector(`.${config.selectors.modalContent}`)) {
                        this.processAccountTargetPurge(card);
                        eliminationEventLock = true;
                    } else if (runtimeSwitches.hideFail && card.style.display !== "none") {
                        card.style.setProperty('display', 'none', 'important');
                    }
                    return;
                }
                const getAssetIdentifier = (mediaCard) => {
                    const video = mediaCard.querySelector('video');
                    if (video) {
                        const videoSource = video.querySelector('source');
                        const videoSrc = String(video.currentSrc || video.src || '').trim()
                            || String(videoSource ? (videoSource.src || videoSource.getAttribute('src') || '') : '').trim()
                            || String(video.getAttribute('data-src') || '').trim();
                        if (videoSrc) return { src: videoSrc, type: 'video' };
                    }
                    const imgNode = mediaCard.querySelector('img');
                    if (imgNode) {
                        const imgSrc = String(imgNode.currentSrc || imgNode.src || '').trim()
                            || String(imgNode.getAttribute('data-src') || '').trim();
                        if (imgSrc) return { src: imgSrc, type: 'image' };
                    }
                    if (mediaCard.dataset.cardId || mediaCard.getAttribute('data-card-id')) return { src: `card-id-${mediaCard.dataset.cardId || mediaCard.getAttribute('data-card-id')}`, type: 'unknown' };
                    if (mediaCard.dataset.feedId || mediaCard.getAttribute('data-feed-id')) return { src: `feed-id-${mediaCard.dataset.feedId || mediaCard.getAttribute('data-feed-id')}`, type: 'unknown' };
                    return null;
                };
                if (card.dataset.linkSet === "true" || this.editableSkipCards.has(card)) {
                    if (runtimeSwitches.autoGrab) {
                        const assetObj = getAssetIdentifier(card);
                        if (assetObj && assetObj.src && !stateManager.has(assetObj.src)) {
                            const nativeBtn = this.resolveDownloadControl(card);
                            if (nativeBtn) {
                                nativeBtn.click();
                                stateManager.add(assetObj.src);
                            } else if (assetObj.src.startsWith('http')) {
                                this.uiFactory.captureAssetIntoBay(assetObj);
                            } else {
                                Logger.warn("Auto Fetch active but no download control resolved for asset; deferring to next sweep.", assetObj.src);
                            }
                        }
                    }
                    const existingOverlay = card.querySelector(".linkElClass");
                    if (existingOverlay) {
                        existingOverlay.style.display = runtimeSwitches.hoverLinks ? "block" : "none";
                    }
                } else {
                    this.bindIdempotentLinkAnchors(card, patternMatchB, getAssetIdentifier);
                }
            });
        }

        bindIdempotentLinkAnchors(card, isCensored, idExtractionFunction) {
            const assetObj = idExtractionFunction(card);
            if (!assetObj || !assetObj.src) return;
            const targetMountContainer = card.querySelector('.relative.isolate') || card.querySelector('.relative') || card.firstElementChild || card;
            if (!targetMountContainer || card.dataset.linkSet === "true") return;
            const lazyVideo = card.querySelector('video:not([src])');
            if (lazyVideo && !document.hidden) {
                const previousMutedState = lazyVideo.muted;
                lazyVideo.muted = true;
                lazyVideo.play().then(() => {
                    setTimeout(() => {
                        try { lazyVideo.pause(); lazyVideo.muted = previousMutedState; } catch (e) {
                            Logger.debug("Lazy video probe cleanup rejected by the media context.", e);
                        }
                    }, 1500);
                }).catch(() => {
                    try { lazyVideo.muted = previousMutedState; } catch (e) { console.debug('HAILUO interceptor:', e); /* playback never started */ }
                });
            }
            if (this.isWithinEditableContext(card)) {
                this.editableSkipCards.add(card);
                if (runtimeSwitches.autoGrab && !stateManager.has(assetObj.src)) {
                    const nativeBtn = this.resolveDownloadControl(card);
                    if (nativeBtn) {
                        nativeBtn.click();
                        stateManager.add(assetObj.src);
                    } else if (assetObj.src.startsWith('http')) {
                        this.uiFactory.captureAssetIntoBay(assetObj);
                    }
                }
                Logger.debug("Link anchor injection skipped for editable (Slate) context; asset capture continues unharmed.", assetObj.src);
                return;
            }
            card.dataset.linkSet = "true";
            try {
                if (runtimeSwitches.autoGrab && !stateManager.has(assetObj.src)) {
                    const directDownloadBtn = this.resolveDownloadControl(card);
                    if (directDownloadBtn) {
                        directDownloadBtn.click();
                        stateManager.add(assetObj.src);
                    } else if (assetObj.src.startsWith('http')) {
                        this.uiFactory.captureAssetIntoBay(assetObj);
                    }
                }
                const interactiveSpan = document.createElement("span");
                interactiveSpan.classList.add("linkElClass");
                interactiveSpan.style.display = runtimeSwitches.hoverLinks ? "block" : "none";
                interactiveSpan.title = isCensored
                    ? "Censored or unavailable asset (link preserved for manual inspection)"
                    : "Asset link - click opens in a new window";
                const customAnchor = document.createElement("a");
                customAnchor.innerText = "LINK";
                customAnchor.href = assetObj.src.startsWith('http') ? assetObj.src : '#';
                interactiveSpan.appendChild(customAnchor);
                targetMountContainer.appendChild(interactiveSpan);
                interactiveSpan.addEventListener("click", (e) => {
                    e.preventDefault();
                    if (assetObj.src.startsWith('http')) {
                        window.open(assetObj.src, "_blank", "noopener,noreferrer");
                    } else {
                        Logger.warn("Target asset source link does not resolve to an HTTP location context.");
                    }
                });
                interactiveSpan.addEventListener("mouseenter", () => {
                    if (runtimeSwitches.hoverLinks && assetObj.src.startsWith('http')) {
                        let floatingCachePreview;
                        if (assetObj.type === 'video') {
                            floatingCachePreview = document.createElement("video");
                            floatingCachePreview.classList.add("videoPreviewElClass");
                            floatingCachePreview.autoplay = true;
                            floatingCachePreview.muted = true;
                            floatingCachePreview.loop = true;
                            floatingCachePreview.playsInline = true;
                            floatingCachePreview.src = assetObj.src;
                        } else {
                            floatingCachePreview = document.createElement("img");
                            floatingCachePreview.classList.add("imagePreviewElClass");
                            floatingCachePreview.src = assetObj.src;
                        }
                        interactiveSpan.appendChild(floatingCachePreview);
                    }
                });
                interactiveSpan.addEventListener("mouseleave", () => {
                    const floatingCachePreview = interactiveSpan.querySelector(".videoPreviewElClass, .imagePreviewElClass");
                    if (floatingCachePreview) floatingCachePreview.remove();
                });
            } catch (err) {
                Logger.error("Error encountered inside target anchor verification compiler pipeline.", err);
                card.dataset.linkSet = "false";
            }
        }
    }

    const applicationAgent = new AutomationOrchestrator();
    /* v6.1.0 (round 6): the interception platform arms BEFORE the engine's
     * deferred bootstrap — at document-start this precedes every page script,
     * so the canvas and createObjectURL hooks are live before the site's
     * media pipeline can commit anything. The orchestrator/HUD boot gate
     * below is byte-identical in behavior to the document-end era. */
    interceptPlatform = new InterceptPlatform();
    interceptPlatform.arm(applicationAgent);
    if (document.readyState === "complete" || document.readyState === "interactive") {
        setTimeout(() => { applicationAgent.bootstrap(); }, 1500);
    } else {
        window.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => { applicationAgent.bootstrap(); }, 1500);
        });
    }
})();
