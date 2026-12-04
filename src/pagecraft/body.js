/* ═══════════════════════════════════════════════════════════════════════════
 * PageCraft — consolidated all-sites utility belt (superset of 4 legacy scripts)
 * ----------------------------------------------------------------------------
 * Absorbs, with zero feature loss (GUP superset gate):
 *   • SelectAllCheckboxes v1.2     → checkboxes module. The jQuery @require
 *     (the suite's ONLY runtime dependency) is eliminated: selection,
 *     range-selection via common-ancestor indices, and alt-hover activation
 *     are re-implemented natively with identical interaction semantics.
 *   • BrokenImgFixer v1.2          → imgfix module. The :-moz-broken feature
 *     probe, cache-bust idempotency (delete-then-set), hash-append
 *     fallback, and one-hop frame broadcast are preserved verbatim.
 *   • Collapse All Images v1.2.0   → collapse module. The hover-expand CSS
 *     (200px → 100% on hover) is preserved; now toggleable without reload
 *     and with a configurable thumbnail size (additive).
 *   • InfiniteBrave v1.0           → brave module. Offset paging, snippet
 *     cloning, insertion-point strategy, and hasMore detection preserved.
 *
 * New capabilities (additive): glass settings console; per-module toggles;
 * Alt+R wired through the collision-aware hotkey registry.
 * ═══════════════════════════════════════════════════════════════════════ */

const store = Ψ.store.ns('pagecraft');
if (typeof SUITE_HOTKEY_CATALOG !== 'undefined' && Ψ.hotkeys && typeof Ψ.hotkeys.setCatalog === 'function') {
    Ψ.hotkeys.setCatalog(SUITE_HOTKEY_CATALOG);
}
const legacyHostwarpStore = Ψ.store.ns('hostwarp');
const { $, $$, $new, waitFor } = Ψ.core;

/* Delimiter-free RegExp source for SearXNG sticky preferences (merged from HostWarp). */
const SEARXNG_PATTERN_DEFAULT = '^http://192\\.168\\.1\\.1(:\\d+)?/?$';

const MODULES = [
    { key: 'checkboxes', label: 'Bulk checkbox control', dflt: true,
      hint: 'Ctrl+Alt+Click / Alt+Shift+A = select all · Shift+Click = range · Alt+Hover = paint (ARIA + Shadow DOM)' },
    { key: 'imgfix', label: 'Broken-image auto-repair', dflt: true,
      hint: 'Detects failed images, reloads with cache-bust (Alt+R)' },
    { key: 'collapse', label: 'Collapse images (I/O governor)', dflt: false,
      hint: 'Thumbnails at 200px, full-size on hover — reduces page I/O' },
    { key: 'brave', label: 'Brave infinite scroll', dflt: true,
      hint: 'Auto-appends search result pages while scrolling' },
    { key: 'imagehosts', label: 'Image-host interstitial bypass', dflt: true,
      hint: 'imagetwist, imgspice, turboimagehost, acidimg, imx.to, pixhost, imagebam, imgbox, kropic, vipr.im, imagevenue' },
    { key: 'mega', label: 'MEGA embed redirect + autoplay', dflt: true,
      hint: 'mega.nz/file → /embed with autoplay + fullscreen' },
    { key: 'planetsuzy', label: 'PlanetSuzy mobile skin', dflt: true,
      hint: 'Forces styleid=4 (faster skin)' },
    { key: 'telegram', label: 't.me "Open in Web" button', dflt: true,
      hint: 'Glass button + hides desktop-only banner' },
    { key: 'searxng', label: 'SearXNG sticky preferences', dflt: true,
      hint: 'Applies your preferences hash on every visit' },
    { key: 'gemini', label: 'Gemini Answer Now', dflt: true,
      hint: 'Restores immediate-response control (Ctrl+Shift+A)' },
];

/* Migrate legacy HostWarp store keys transparently on first read. */
for (const k of ['mod:imagehosts', 'mod:mega', 'mod:planetsuzy', 'mod:telegram', 'mod:searxng', 'mod:gemini', 'searxng:pattern', 'searxng:hash']) {
    if (store.get(k, null) === null) {
        const legacyVal = legacyHostwarpStore.get(k, null);
        if (legacyVal !== null) store.set(k, legacyVal);
    }
}

const enabled = (key) => store.get(`mod:${key}`, MODULES.find((m) => m.key === key)?.dflt ?? true);

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: checkboxes — superset of SelectAllCheckboxes v1.2 (de-jQueryed)
 * ═══════════════════════════════════════════════════════════════════════ */

(function checkboxesModule() {
    const CHECKBOX_SELECTOR = 'input[type="checkbox"], [role="checkbox"], [role="menuitemcheckbox"], .checkbox';
    const NATIVE_OR_ARIA_SELECTOR = 'input[type="checkbox"], [role="checkbox"], [role="menuitemcheckbox"]';
    const OWN_HUD_SELECTOR = '#pagecraft-settings, .a4-scope';
    let previousElement = null;
    let suppressedClickTarget = null;
    let suppressTimer = null;

    const isCheckboxInput = (el) => Boolean(el && el.tagName === 'INPUT' && el.type === 'checkbox');
    const isAriaCheckbox = (el) => {
        if (!el || typeof el.getAttribute !== 'function') return false;
        const role = (el.getAttribute('role') || '').toLowerCase();
        return role === 'checkbox' || role === 'menuitemcheckbox';
    };

    function isOwnHudElement(el) {
        if (!el || typeof el.closest !== 'function') return false;
        return Boolean(el.closest(OWN_HUD_SELECTOR));
    }

    function isDisabled(el) {
        if (!el) return true;
        if (el.disabled === true) return true;
        if (typeof el.hasAttribute === 'function' && el.hasAttribute('disabled')) return true;
        if (typeof el.getAttribute === 'function' && el.getAttribute('aria-disabled') === 'true') return true;
        if (el.classList && (el.classList.contains('disabled') || el.classList.contains('is-disabled'))) return true;
        if (typeof el.closest === 'function' && el.closest('fieldset:disabled')) return true;
        return false;
    }

    function getAssociatedLabel(inputEl) {
        if (!isCheckboxInput(inputEl)) return null;
        if (inputEl.labels && inputEl.labels.length > 0) return inputEl.labels[0];
        const parentLabel = typeof inputEl.closest === 'function' ? inputEl.closest('label') : null;
        if (parentLabel) return parentLabel;
        if (inputEl.id) {
            const root = typeof inputEl.getRootNode === 'function' ? inputEl.getRootNode() : document;
            if (root && typeof root.querySelector === 'function') {
                const escaped = typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
                    ? CSS.escape(inputEl.id)
                    : inputEl.id.replace(/["\\]/g, '\\$&');
                return root.querySelector(`label[for="${escaped}"]`);
            }
        }
        return null;
    }

    function isNodeVisible(el) {
        if (!el || !el.isConnected) return false;
        if (el.hidden === true) return false;
        if (typeof el.closest === 'function' && el.closest('[hidden], [aria-hidden="true"]')) return false;
        if (typeof window.getComputedStyle === 'function') {
            try {
                const cs = window.getComputedStyle(el);
                if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
            } catch (_) { /* non-Element or detached */ }
        }
        return true;
    }

    function isInteractable(el) {
        if (!el || isDisabled(el) || isOwnHudElement(el)) return false;
        if (isNodeVisible(el)) return true;
        /* Visually-hidden / sr-only native checkboxes controlled by a visible <label>. */
        if (isCheckboxInput(el)) {
            const lbl = getAssociatedLabel(el);
            if (lbl && isNodeVisible(lbl)) return true;
        }
        return false;
    }

    /** Resolve a clicked/hovered node or wrapper to its canonical checkbox control. */
    function canonicalizeCheckbox(node) {
        if (!node || node.nodeType !== 1) return null;
        if (isOwnHudElement(node)) return null;

        if (node.tagName === 'LABEL') {
            if (node.control && isCheckboxInput(node.control)) return node.control;
            const htmlFor = node.getAttribute('for');
            if (htmlFor) {
                const root = typeof node.getRootNode === 'function' ? node.getRootNode() : document;
                const linked = root && typeof root.getElementById === 'function'
                    ? root.getElementById(htmlFor)
                    : document.getElementById(htmlFor);
                if (linked && isCheckboxInput(linked)) return linked;
            }
            const inner = node.querySelector(NATIVE_OR_ARIA_SELECTOR);
            if (inner) return inner;
        }

        const matched = typeof node.closest === 'function' ? node.closest(CHECKBOX_SELECTOR) : null;
        if (!matched || isOwnHudElement(matched)) return null;

        /* Deduplicate wrapper `.checkbox` divs that wrap a native/ARIA checkbox. */
        if (!isCheckboxInput(matched) && !isAriaCheckbox(matched) && typeof matched.querySelector === 'function') {
            const inner = matched.querySelector(NATIVE_OR_ARIA_SELECTOR);
            if (inner) return inner;
        }
        return matched;
    }

    /** Resolve event target across Shadow DOM boundaries via composedPath(). */
    function resolveEventCheckbox(event) {
        if (typeof event.composedPath === 'function') {
            for (const node of event.composedPath()) {
                if (node && node.nodeType === 1) {
                    const resolved = canonicalizeCheckbox(node);
                    if (resolved) return resolved;
                }
            }
        }
        return canonicalizeCheckbox(event.target);
    }

    function isChecked(el) {
        if (!el) return false;
        if (isCheckboxInput(el)) return Boolean(el.checked);
        if (typeof el.getAttribute === 'function') {
            const aria = el.getAttribute('aria-checked');
            if (aria === 'true') return true;
            if (aria === 'false' || aria === 'mixed') return false;
            const dataState = el.getAttribute('data-state');
            if (dataState === 'checked') return true;
            if (dataState === 'unchecked') return false;
            const dataChecked = el.getAttribute('data-checked');
            if (dataChecked === 'true') return true;
            if (dataChecked === 'false') return false;
        }
        if (el.classList) {
            return el.classList.contains('checked') ||
                el.classList.contains('is-checked') ||
                el.classList.contains('selected');
        }
        return false;
    }

    function dispatchPointerClick(el) {
        const opts = { bubbles: true, cancelable: true, composed: true, button: 0 };
        if (typeof PointerEvent === 'function') {
            el.dispatchEvent(new PointerEvent('pointerdown', opts));
            el.dispatchEvent(new PointerEvent('pointerup', opts));
        }
        if (typeof MouseEvent === 'function') {
            el.dispatchEvent(new MouseEvent('mousedown', opts));
            el.dispatchEvent(new MouseEvent('mouseup', opts));
            el.dispatchEvent(new MouseEvent('click', opts));
        }
    }

    function forceNativeChecked(inputEl, desired) {
        try {
            const proto = window.HTMLInputElement && window.HTMLInputElement.prototype;
            const desc = proto ? Object.getOwnPropertyDescriptor(proto, 'checked') : null;
            if (desc && typeof desc.set === 'function') {
                desc.set.call(inputEl, desired);
            } else {
                inputEl.checked = desired;
            }
            inputEl.indeterminate = false;
            inputEl.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
            inputEl.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
        } catch (err) {
            console.error('[PageCraft] native checkbox setter fallback failed:', err, inputEl);
        }
    }

    /** Idempotently set a native, ARIA, or custom checkbox to `desired` (true/false). */
    function setCheckboxState(element, desired) {
        if (!element || isDisabled(element)) return false;
        try {
            const alreadyDesired = isChecked(element) === desired &&
                !(isCheckboxInput(element) && element.indeterminate);
            if (alreadyDesired) return false;

            /* Layer 1: natural click (via visible <label> if native input is visually hidden). */
            let clickTarget = element;
            if (isCheckboxInput(element) && !isNodeVisible(element)) {
                const lbl = getAssociatedLabel(element);
                if (lbl && isNodeVisible(lbl)) clickTarget = lbl;
            }
            if (typeof clickTarget.click === 'function') {
                clickTarget.click();
            }
            if (isChecked(element) === desired && !(isCheckboxInput(element) && element.indeterminate)) {
                return true;
            }

            /* Layer 2: native setter + input/change events (React/Vue/Angular controlled inputs). */
            if (isCheckboxInput(element)) {
                forceNativeChecked(element, desired);
                return isChecked(element) === desired;
            }

            /* Layer 3: pointer/mouse sequence + Space key for custom ARIA widgets. */
            dispatchPointerClick(element);
            if (isChecked(element) === desired) return true;

            if (typeof KeyboardEvent === 'function') {
                const kOpts = { key: ' ', code: 'Space', bubbles: true, cancelable: true, composed: true };
                element.dispatchEvent(new KeyboardEvent('keydown', kOpts));
                element.dispatchEvent(new KeyboardEvent('keyup', kOpts));
            }
            return isChecked(element) === desired;
        } catch (error) {
            console.error('[PageCraft] check element failed:', error, element);
            return false;
        }
    }

    /** Click/activate an element if it is unchecked (legacy API preserved). */
    function checkElementIfNeeded(element) {
        return setCheckboxState(element, true);
    }

    /** Collect all unique, interactable checkboxes across light DOM, open Shadow DOM, and same-origin iframes. */
    function collectCheckboxes(root = document) {
        const results = [];
        const seenControls = new Set();
        const visitedRoots = new Set();

        function walkRoot(currentRoot) {
            if (!currentRoot || visitedRoots.has(currentRoot)) return;
            visitedRoots.add(currentRoot);

            if (typeof currentRoot.querySelectorAll === 'function') {
                for (const raw of currentRoot.querySelectorAll(CHECKBOX_SELECTOR)) {
                    const ctrl = canonicalizeCheckbox(raw);
                    if (!ctrl || seenControls.has(ctrl)) continue;
                    seenControls.add(ctrl);
                    if (isInteractable(ctrl)) results.push(ctrl);
                }

                /* Traverse open shadow roots and same-origin iframes. */
                for (const el of currentRoot.querySelectorAll('*')) {
                    if (el.shadowRoot && !isOwnHudElement(el)) {
                        walkRoot(el.shadowRoot);
                    }
                    if (el.tagName === 'IFRAME') {
                        try {
                            if (el.contentDocument) walkRoot(el.contentDocument);
                        } catch (_) { /* cross-origin iframe — skip silently */ }
                    }
                }
            }
        }

        walkRoot(root);
        return results;
    }

    function notifyResult(changed, total, verb) {
        if (typeof Ψ === 'undefined' || !Ψ.glass || typeof Ψ.glass.toast !== 'function') return;
        try {
            if (total === 0) {
                Ψ.glass.toast('No interactable checkboxes found', { type: 'info' });
            } else if (changed === 0) {
                Ψ.glass.toast(`All ${total} checkbox(es) already ${verb}`, { type: 'info' });
            } else {
                Ψ.glass.toast(`${verb} ${changed} of ${total} checkbox(es)`, { type: 'success' });
            }
        } catch (err) {
            console.debug('[PageCraft] toast skipped:', err && err.message ? err.message : err);
        }
    }

    function selectAll(scope = document) {
        try {
            const boxes = collectCheckboxes(scope);
            let changed = 0;
            for (const el of boxes) {
                if (setCheckboxState(el, true)) changed++;
            }
            notifyResult(changed, boxes.length, 'Selected');
            return { changed, total: boxes.length };
        } catch (error) {
            console.error('[PageCraft] selectAll failed:', error);
            return { changed: 0, total: 0 };
        }
    }

    function deselectAll(scope = document) {
        try {
            const boxes = collectCheckboxes(scope);
            let changed = 0;
            for (const el of boxes) {
                if (setCheckboxState(el, false)) changed++;
            }
            notifyResult(changed, boxes.length, 'Deselected');
            return { changed, total: boxes.length };
        } catch (error) {
            console.error('[PageCraft] deselectAll failed:', error);
            return { changed: 0, total: 0 };
        }
    }

    function invertSelection(scope = document) {
        try {
            const boxes = collectCheckboxes(scope);
            let changed = 0;
            for (const el of boxes) {
                if (setCheckboxState(el, !isChecked(el))) changed++;
            }
            notifyResult(changed, boxes.length, 'Inverted');
            return { changed, total: boxes.length };
        } catch (error) {
            console.error('[PageCraft] invertSelection failed:', error);
            return { changed: 0, total: 0 };
        }
    }

    /** Nearest common ancestor of two elements (crosses Shadow DOM host boundaries). */
    function commonAncestor(a, b) {
        const parentOf = (n) => {
            if (!n) return null;
            if (n.parentElement) return n.parentElement;
            const root = typeof n.getRootNode === 'function' ? n.getRootNode() : null;
            return root && root.host ? root.host : null;
        };
        const seen = new Set();
        for (let n = a; n; n = parentOf(n)) seen.add(n);
        for (let n = b; n; n = parentOf(n)) {
            if (seen.has(n)) return n;
        }
        return null;
    }

    function selectRange(startElem, endElem) {
        if (!startElem || !endElem || startElem === endElem) return;

        const parent = commonAncestor(startElem, endElem);
        if (!parent) {
            console.warn('[PageCraft] no common parent — checking endpoints only.');
            checkElementIfNeeded(startElem);
            checkElementIfNeeded(endElem);
            return;
        }

        const inScope = collectCheckboxes(parent);
        const startIndex = inScope.indexOf(startElem);
        const endIndex = inScope.indexOf(endElem);
        if (startIndex === -1 || endIndex === -1) {
            console.warn('[PageCraft] range markers not found in common parent.');
            checkElementIfNeeded(startElem);
            checkElementIfNeeded(endElem);
            return;
        }
        const lo = Math.min(startIndex, endIndex), hi = Math.max(startIndex, endIndex);
        for (const el of inScope.slice(lo, hi + 1)) checkElementIfNeeded(el);
    }

    function armClickSuppression(target) {
        suppressedClickTarget = target;
        if (suppressTimer) clearTimeout(suppressTimer);
        suppressTimer = setTimeout(() => {
            suppressedClickTarget = null;
            suppressTimer = null;
        }, 0);
    }

    /* Prevent the browser's follow-up click from immediately unchecking the box
     * that Ctrl+Alt+mousedown or Shift+mousedown just checked. */
    document.addEventListener('click', (event) => {
        if (!suppressedClickTarget) return;
        const resolved = resolveEventCheckbox(event);
        if (resolved === suppressedClickTarget) {
            suppressedClickTarget = null;
            if (suppressTimer) { clearTimeout(suppressTimer); suppressTimer = null; }
            event.preventDefault();
            event.stopImmediatePropagation();
        }
    }, true);

    /* Delegated mousedown — capture interaction semantics across light & Shadow DOM. */
    document.addEventListener('mousedown', (event) => {
        if (!enabled('checkboxes')) return;
        if (event.button !== 0) return;
        const target = resolveEventCheckbox(event);
        if (!target || isDisabled(target)) return;

        try {
            if (event.ctrlKey && event.altKey && !event.shiftKey) {
                event.preventDefault();
                armClickSuppression(target);
                selectAll();
            } else if (event.shiftKey && !event.ctrlKey && !event.altKey && previousElement) {
                event.preventDefault();
                armClickSuppression(target);
                selectRange(previousElement, target);
            }
        } catch (error) {
            console.error('[PageCraft] mousedown handler failed:', error);
        }
        previousElement = target;
    }, true);

    /* Alt+hover paint (mouseover across light & Shadow DOM). */
    document.addEventListener('mouseover', (event) => {
        if (!enabled('checkboxes')) return;
        if (!(event.altKey && !event.shiftKey && !event.ctrlKey)) return;
        const target = resolveEventCheckbox(event);
        if (!target || isDisabled(target)) return;
        try { checkElementIfNeeded(target); }
        catch (error) { console.error('[PageCraft] hover activation failed:', error); }
    }, true);

    /* Collision-free hotkey for Select All (Alt+Shift+A). */
    Ψ.hotkeys.register('Alt+Shift+A', () => {
        if (!enabled('checkboxes')) return;
        selectAll();
    }, { id: 'checkboxes-select-all', script: 'PageCraft' });

    if (typeof GM_registerMenuCommand === 'function') {
        const isZh = (navigator.language || 'en').startsWith('zh');
        GM_registerMenuCommand(isZh ? 'Ψ PageCraft — 全选' : 'Ψ PageCraft — Select All', () => selectAll());
        GM_registerMenuCommand(isZh ? 'Ψ PageCraft — 取消全选' : 'Ψ PageCraft — Deselect All', () => deselectAll());
        GM_registerMenuCommand(isZh ? 'Ψ PageCraft — 反选' : 'Ψ PageCraft — Invert Selection', () => invertSelection());
    }
})();

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: imgfix — superset of BrokenImgFixer v1.2
 * ═══════════════════════════════════════════════════════════════════════ */

(function imgfixModule() {
    /* Debug hook (legacy BrokenImgFixer capability preserved): ship silent;
     * toggle in DevTools console — `window.__BIF_DEBUG = true` (legacy name
     * honored) or `window.__PAGECRAFT_DEBUG = true`. */
    const dbg = (...args) => {
        if (window.__BIF_DEBUG || window.__PAGECRAFT_DEBUG) {
            console.log('[PageCraft]', ...args);
        }
    };

    /* Feature-detect: `:-moz-broken` throws SyntaxError in Chromium. */
    let MOZ_BROKEN_SUPPORTED = false;
    try {
        document.querySelectorAll('[src]:-moz-broken');
        MOZ_BROKEN_SUPPORTED = true;
    } catch (e) {
        MOZ_BROKEN_SUPPORTED = false;
    }

    function isBroken(img) {
        if (!img.hasAttribute('src') || img.src === '') return false;
        if (img.complete && img.naturalWidth === 0) return true;
        if (MOZ_BROKEN_SUPPORTED) {
            try { if (img.matches('[src]:-moz-broken')) return true; }
            catch (e) { console.debug('PBJ interceptor:', e); /* feature-detect false positive — suppressed */ }
        }
        return false;
    }

    function reloadImages() {
        const bustValue = String(Date.now());
        let count = 0;
        for (const img of document.images) {
            if (!isBroken(img)) continue;
            try {
                const url = new URL(img.src, window.location.href);
                url.searchParams.delete('_cache_bust');   // idempotent bust
                url.searchParams.set('_cache_bust', bustValue);
                img.src = url.toString();
                count++;
            } catch (error) {
                console.warn('[PageCraft] src parse failed; hash-append fallback.',
                    { src: img.src, error: error.message });
                const stripped = img.src.replace(/#.*$/, '');
                if (stripped) { img.src = stripped + '#'; count++; }
            }
        }
        dbg(`reloadImages: repaired ${count} broken image(s)`);
        return count;
    }

    function broadcastEvent() {
        for (const win of window.frames) {
            try {
                win.postMessage('RELOAD_BROKEN_IMAGES', '*');
            } catch (error) {
                if (error instanceof DOMException) {
                    if (error.name !== 'SecurityError') {
                        console.warn('[PageCraft] frame broadcast DOMException:', error.name, error.message);
                    }
                } else {
                    console.error('[PageCraft] unexpected frame broadcast error:', error);
                }
            }
        }
    }

    const initialScan = () => {
        dbg(`imgfix initial scan starting`);
        if (enabled('imgfix')) reloadImages();
    };

    /* Alt+R manual retrigger — now through the collision-aware registry
     * (legacy hard-bind collided with Recon's Alt+R when co-installed). */
    Ψ.hotkeys.register('Alt+R', () => {
        if (!enabled('imgfix')) return;
        const n = reloadImages();
        broadcastEvent();
        Ψ.glass.toast(n > 0 ? `Repaired ${n} broken image(s)` : 'No broken images found', { type: 'info' });
    }, { id: 'imgfix-reload', script: 'PageCraft' });

    window.addEventListener('message', (e) => {
        /* WO-01 round-1 (2-b F-22): lineage guard — broadcastEvent posts
         * DOWN to child frames only, so the only legitimate sources for this
         * message are this window itself and its parent. A hostile embedded
         * frame posting UP, or any unrelated window, is rejected. */
        if ((e.source === window || e.source === window.parent) && e.data === 'RELOAD_BROKEN_IMAGES' && enabled('imgfix')) {
            reloadImages();
            broadcastEvent();
        }
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialScan, { once: true });
    } else {
        initialScan();
    }
})();

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: collapse — superset of Collapse All Images v1.2.0
 * Legacy behavior: fixed 200px thumbnails expanding to full size on hover.
 * Additive: size configurable (100–480px), live toggle without reload.
 * ═══════════════════════════════════════════════════════════════════════ */

(function collapseModule() {
    const STYLE_ID = 'a4-pagecraft-collapse';

    function applyCollapse() {
        document.getElementById(STYLE_ID)?.remove();
        if (!enabled('collapse')) return;
        const size = store.get('collapse:size', 200);
        const style = $new('style', { id: STYLE_ID });
        style.textContent = `
img {
    transition: max-width 0.4s ease-in-out, max-height 0.4s ease-in-out;
    max-width: ${Number(size) || 200}px;
    max-height: ${Number(size) || 200}px;
    object-fit: contain;
}
img:hover { max-width: 100%; max-height: 100%; }`;
        (document.head || document.documentElement).append(style);
    }

    store.watch('mod:collapse', applyCollapse);
    store.watch('collapse:size', applyCollapse);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyCollapse, { once: true });
    } else {
        applyCollapse();
    }
})();

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: brave — superset of InfiniteBrave v1.0
 * ═══════════════════════════════════════════════════════════════════════ */

(function braveModule() {
    if (!/^(www\.)?search\.brave\.com$/.test(window.location.hostname)) return;

    const currentUrlParams = new URLSearchParams(window.location.search);
    const currentOffset = parseInt(currentUrlParams.get('offset') || '0', 10);
    let pageNumber = currentOffset + 1;
    let isLoading = false;
    let hasMore = true;

    const fetchNextPage = async () => {
        const baseUrl = new URL(window.location.href);
        baseUrl.searchParams.set('offset', pageNumber);
        try {
            const response = await fetch(baseUrl.toString());
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const text = await response.text();
            /* v1.4.2: TT-safe parse — Ψ.core.parseHTML policy-wraps the
             * string when the host enforces require-trusted-types-for. */
            const newDoc = Ψ.core.parseHTML(text);

            const container = $new('div', { id: `page-${pageNumber}`, style: { marginTop: '20px' } });
            const results = newDoc.querySelectorAll('#results > .snippet');
            if (results.length === 0) { hasMore = false; return; }
            for (const result of results) container.append(result.cloneNode(true));

            const insertionPoint = document.querySelector('#pagination-snippet') ||
                (document.querySelector('#results') || {}).lastElementChild;
            if (insertionPoint) {
                insertionPoint.before(container);
            } else {
                const resultsContainer = document.querySelector('#results');
                if (resultsContainer) resultsContainer.append(container);
            }

            hasMore = !!newDoc.querySelector('a[href*="offset="]:not([disabled])');
            if (hasMore) pageNumber++;
        } catch (error) {
            console.error('[PageCraft] next page fetch failed:', error);
            hasMore = false;
        }
    };

    const onScroll = Ψ.core.throttle(async () => {
        if (!enabled('brave')) return;
        if (document.documentElement.scrollHeight <= window.innerHeight) return;
        const scrollThreshold = 1000;
        const scrollPosition = window.innerHeight + window.scrollY;
        const scrollMax = document.documentElement.scrollHeight - scrollThreshold;
        if (!isLoading && hasMore && scrollPosition >= scrollMax) {
            isLoading = true;
            try { await fetchNextPage(); } finally { isLoading = false; }
        }
    }, 200);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('beforeunload', onScroll.cancel, { once: true });
})();

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: imagehosts — superset of HDImgsOnly v1.1
 * Every selector and click-through flow preserved verbatim; the 100 ms
 * polling `waitForElement` is replaced by the kernel's MutationObserver-
 * based `waitFor` (identical 3 s budget, zero idle CPU).
 * ═══════════════════════════════════════════════════════════════════════ */

/** Redirect to the raw image behind an interstitial selector. */
function redirectToImage(selector) {
    const img = document.querySelector(selector);
    if (img && typeof img.src === 'string' && img.src.length > 0) {
        window.location.href = img.src;
        return true;
    }
    return false;
}

const IMAGE_HOST_HANDLERS = [
    /* WO-01 round-18 (R18-F01): every handler returns a completion signal —
     * `true` = acted (redirect armed / continue clicked), `false` = nothing
     * found in the current DOM (the dispatcher re-offers the handler at
     * DOMContentLoaded instead of latching a document-start no-op). The
     * acidimg/imx click-throughs return synchronously once the button is
     * clicked (the waitFor chain is time-based, not dispatch-based) — the
     * async bodies became sync-signaling .then chains for exactly that. */
    ['imagetwist.com', () => {
        if (redirectToImage('.pic')) return true;
        const continueButton = $$('a').find((el) => el.innerText === 'Continue to your image');
        if (continueButton) { continueButton.click(); return true; }
        return false;
    }],
    ['imgspice.com', () => redirectToImage('#imgpreview')],
    ['turboimagehost.com', () => redirectToImage('.uImage')],
    ['acidimg.cc', () => {
        const submitButton = $('input[type=\'submit\']');
        if (!submitButton) return redirectToImage('.centred');
        submitButton.click();
        waitFor('.centred', { timeout: 3000 })
            .then(() => { redirectToImage('.centred'); })
            .catch((error) => { console.error('Ψ-PageCraft:', error.message); });
        return true;
    }],
    ['imx.to', () => {
        const blueButton = $('.button') || $('#continuebutton');
        if (!blueButton) return redirectToImage('.centred');
        blueButton.click();
        waitFor('.centred', { timeout: 3000 })
            .then(() => { redirectToImage('.centred'); })
            .catch((error) => { console.error('Ψ-PageCraft:', error.message); });
        return true;
    }],
    ['pixhost.to', () => redirectToImage('img#image')],
    ['imagebam.com', () => {
        if (redirectToImage('img.main-image')) return true;
        const anchor = $('#continue > a');
        if (anchor) { anchor.click(); return true; }
        return false;
    }],
    ['imgbox.com', () => redirectToImage('img.image-content')],
    ['kropic.com', () => {
        if (redirectToImage('img.pic')) return true;
        const continueButton = $$('input[type=\'submit\']').find((el) => el.value === 'Continue to image...');
        if (continueButton) { continueButton.click(); return true; }
        return false;
    }],
    ['vipr.im', () => redirectToImage('.img-responsive')],
    ['imagevenue.com', () => redirectToImage('#main-image')],
];

for (const [domain, handler] of IMAGE_HOST_HANDLERS) {
    Ψ.hosts.on(domain, () => {
        if (!enabled('imagehosts')) return;
        /* The handler's completion signal rides through — `false` tells the
         * dispatcher "DOM not ready / nothing found — re-dispatch me at
         * DOMContentLoaded" (the r18 retry contract). */
        return handler();
    }, { id: `imagehosts:${domain}`, script: 'PageCraft' });
}

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: mega — superset of MegaEmbedRedirector v1.0.0
 * ═══════════════════════════════════════════════════════════════════════ */

Ψ.hosts.on('mega.nz', () => {
    if (!enabled('mega')) return;

    /* Redirect standard file URLs to embed URLs (regex preserved). */
    const url = window.location.href;
    const fileRegex = /^https:\/\/mega\.nz\/file\/([a-zA-Z0-9_-]+)(#[\w-]+)?$/;
    const match = url.match(fileRegex);
    if (match) {
        window.location.replace(`https://mega.nz/embed/${match[1]}${match[2] || ''}`);
        return;
    }

    if (!url.startsWith('https://mega.nz/embed/')) return;

    /* Enhance playback on embed pages: autoplay + cross-vendor fullscreen. */
    const enhance = () => {
        const video = document.querySelector('video');
        if (!video) return false;
        video.addEventListener('loadedmetadata', () => {
            const playPromise = video.play();
            if (playPromise === undefined) return;
            playPromise.then(() => {
                /* WO-01 round-5 (5-b F01): the 1.1.5 commit message claimed this
                 * catch but only its toast half landed — requestFullscreen()
                 * rejects without user activation on every muted-autoplay embed
                 * and the dropped promise surfaced as uncaught-in-promise console
                 * noise per page-load. Every vendor form now routes through tryFs
                 * (legacy non-promise forms return undefined and pass through). */
                const tryFs = (p) => { if (p && typeof p.catch === 'function') p.catch(function (e) { console.debug('[HostWarp] fullscreen request deferred:', e && e.message ? e.message : e); }); };
                if (video.requestFullscreen) tryFs(video.requestFullscreen());
                else if (video.mozRequestFullScreen) tryFs(video.mozRequestFullScreen());
                else if (video.webkitRequestFullscreen) tryFs(video.webkitRequestFullscreen());
                else if (video.msRequestFullscreen) tryFs(video.msRequestFullscreen());
            }).catch((e) => { console.debug('[HostWarp] autoplay deferred until user gesture:', e && e.message ? e.message : e); });
        });
        return true;
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            if (!enhance()) waitFor('video', { timeout: 15000 }).then(enhance).catch((e) => { console.debug('[HostWarp] mega video wait timed out:', e.message); });
        }, { once: true });
    } else if (!enhance()) {
        waitFor('video', { timeout: 15000 }).then(enhance).catch((e) => { console.debug('[HostWarp] mega video wait timed out:', e.message); });
    }
}, { id: 'mega', script: 'PageCraft' });

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: planetsuzy — superset of PlanetsuzyMobileSkinRedirect v1.2.0
 * ═══════════════════════════════════════════════════════════════════════ */

Ψ.hosts.on('planetsuzy.org', () => {
    if (!enabled('planetsuzy')) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get('styleid') !== '4') {
        url.searchParams.set('styleid', '4');
        window.location.replace(url.toString());
    }
}, { id: 'planetsuzy', script: 'PageCraft' });

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: telegram — superset of Telegram Web Redirect v1.0.0
 * The legacy glass button CSS is preserved (it predates the kernel and is
 * already 3lectric-Glass compliant); the channel-id parser, the fragment
 * encoding bug-fix, and the observer flow are carried over verbatim.
 * ═══════════════════════════════════════════════════════════════════════ */

const TELEGRAM_CSS = `
.tg4-web-action { margin-top: 12px; }
.tg4-web-btn {
    display: inline-flex; align-items: center; justify-content: center;
    padding: 0.55rem 1.4rem; gap: 8px;
    font-family: 'JetBrains Mono', monospace; font-size: 0.875rem; font-weight: 500;
    letter-spacing: 0.05em; text-transform: uppercase; text-decoration: none; cursor: pointer;
    background: rgba(10, 19, 26, 0.25);
    backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(0, 229, 255, 0.2);
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    border-left: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 6px;
    box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37), 0 8px 32px 0 rgba(0, 229, 255, 0.15);
    color: rgba(0,229,255,0.7);
    transition: all 300ms ease-in-out;
}
@supports not (backdrop-filter: blur(1px)) { .tg4-web-btn { background: rgba(10, 19, 26, 0.92); } }
.tg4-web-btn:hover {
    color: #00E5FF; border-color: rgba(0, 229, 255, 0.5);
    background-color: rgba(0, 229, 255, 0.05);
    box-shadow: 0 0 15px rgba(0, 229, 255, 0.4), 0 8px 32px 0 rgba(0, 0, 0, 0.37);
}
.tg4-web-btn:active {
    color: #67E8F9; background-color: rgba(0, 229, 255, 0.2);
    border-color: #00E5FF; box-shadow: 0 0 20px rgba(0, 229, 255, 0.4);
}
.tg4-web-btn:focus-visible { outline: 2px solid #00E5FF; outline-offset: 2px; }
.tg4-web-btn svg { width: 16px; height: 16px; flex-shrink: 0; stroke: currentColor; fill: none;
    stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
`;

function telegramChannelId(url) {
    let decoded;
    try { decoded = decodeURIComponent(url); } catch (e) { decoded = url; }
    const m = decoded.match(/t\.me\/(?:s\/)?(\+?[^&?/]+)/);
    return m ? m[1] : null;
}

Ψ.hosts.on('t.me', () => {
    if (!enabled('telegram')) return;

    Ψ.glass.injectStyles();
    const style = $new('style');
    style.textContent = TELEGRAM_CSS;
    (document.head || document.documentElement).append(style);

    const channelId = telegramChannelId(window.location.href);
    if (!channelId) return;

    const injectWebButton = () => {
        const desktopCta = document.querySelector('.tgme_page_action');
        if (!desktopCta) return false;
        if (document.querySelector('.tg4-web-action')) return true;

        const wrapper = $new('div', { class: 'tgme_page_action tg4-web-action' });
        /* Fragment content is never percent-decoded by Telegram Web's router
         * (legacy bug-fix preserved): pass channelId as-is after the anchor. */
        const anchor = channelId.startsWith('+')
            ? `https://web.telegram.org/a/#${channelId}`
            : `https://web.telegram.org/a/#@${channelId}`;
        const link = $new('a', {
            class: 'tg4-web-btn', href: anchor, target: '_blank',
            rel: 'noopener noreferrer', 'aria-label': 'Open channel in Telegram Web',
        });
        const NS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        const circle = document.createElementNS(NS, 'circle');
        circle.setAttribute('cx', '12'); circle.setAttribute('cy', '12'); circle.setAttribute('r', '9');
        const p1 = document.createElementNS(NS, 'path');
        p1.setAttribute('d', 'M12 3 C9 7 9 17 12 21 M12 3 C15 7 15 17 12 21');
        const p2 = document.createElementNS(NS, 'path');
        p2.setAttribute('d', 'M3 12 h18');
        const p3 = document.createElementNS(NS, 'path');
        p3.setAttribute('d', 'M4.5 7.5 h15 M4.5 16.5 h15');
        svg.append(circle, p1, p2, p3);
        link.append(svg, $new('span', null, 'Open in Web'));
        wrapper.append(link);
        desktopCta.insertAdjacentElement('afterend', wrapper);

        const banner = document.querySelector('.tgme_page_context_link_wrap');
        if (banner) banner.style.display = 'none';
        return true;
    };

    if (injectWebButton()) return;
    waitFor('.tgme_page_action', { timeout: 15000 }).then(injectWebButton).catch((e) => { console.debug('[HostWarp] telegram action wait timed out:', e.message); });
}, { id: 'telegram', script: 'PageCraft' });

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: searxng — superset of Searxng Sticky Settings v1.1
 * The legacy script shipped `const settingsHash = "PLACEHOLDER"` — a hard
 * gap. HostWarp promotes both the host pattern and the preferences hash to
 * first-class persisted settings, editable from the glass console.
 * ═══════════════════════════════════════════════════════════════════════ */

/* WO-01 round-1 (2-b F-20): the module no longer registers the literal
 * current hostname as a hosts handler — that made the searxng body execute
 * (dormant) on EVERY page and polluted the hosts registry + the settings
 * console's About tab with every page's own hostname. The module is now
 * top-level pattern-gated, exactly like its dormant-by-configuration
 * semantics always were. */
(() => {
    const patternSrc = store.get('searxng:pattern', SEARXNG_PATTERN_DEFAULT);
    let pattern;
    try {
        pattern = new RegExp(patternSrc);
    } catch (e) {
        console.debug('[HostWarp] searxng pattern invalid:', e.message);
        return;
    }
    if (!pattern.test(window.location.origin + '/')) return;   /* not a SearXNG host per the configured pattern */
    Ψ.hosts.on(window.location.hostname, () => {
        if (!enabled('searxng')) return;
        const hash = store.get('searxng:hash', '');
        if (!hash) return; // nothing configured — module dormant
        if (!window.location.hash.startsWith('#/preferences?preferences=')) {
            window.location.hash = hash;
            window.location.reload();
        }
    }, { id: 'searxng', script: 'PageCraft' });
})();

/* ═══════════════════════════════════════════════════════════════════════
 * MODULE: gemini — superset of Gemini Answer Now v1.0
 * Fixes carried in: (1) `button[contains("Stop")]` and `div:contains(...)`
 * are invalid CSS that threw SyntaxError on every invocation — replaced
 * with valid selectors only; (2) dead `thinking` selector removed;
 * (3) hotkey now runs through the collision-aware registry.
 * ═══════════════════════════════════════════════════════════════════════ */

Ψ.hosts.on('gemini.google.com', () => {
    if (!enabled('gemini')) return;

    const GEMINI_SELECTORS = {
        input: 'textarea[placeholder*="Ask Gemini"], div[role="textbox"], [data-placeholder*="Ask"]',
        sendButton: 'button[aria-label*="Send"], button[data-test-id*="send"]',
        stopButton: 'button[aria-label*="Stop"], button svg path[d*="pause"]',
    };

    let answerNowBtn = null;

    const forceImmediateAnswer = () => {
        const input = document.querySelector(GEMINI_SELECTORS.input);
        if (!input) return;

        const hasValueProp = typeof input.value === 'string';
        const promptText = (hasValueProp ? input.value : (input.textContent || '')).trim();
        if (promptText) {
            const forceText = '\n\nAnswer immediately. No thinking steps. Output only the final answer right now.';
            if (!promptText.endsWith(forceText)) {
                if (hasValueProp) input.value = promptText + forceText;
                else input.textContent = promptText + forceText;
            }
        }

        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));

        setTimeout(() => {
            for (const btn of document.querySelectorAll(GEMINI_SELECTORS.sendButton)) {
                if (btn.offsetParent !== null) btn.click();
            }
        }, 50);

        setTimeout(() => {
            for (const btn of document.querySelectorAll(GEMINI_SELECTORS.stopButton)) {
                btn.click();
            }
        }, 150);

        Ψ.glass.toast('⚡ Answer Now — immediate response forced', { type: 'success' });
    };

    const createAnswerNowButton = () => {
        if (answerNowBtn && answerNowBtn.isConnected) return;
        const container = document.querySelector('main') || document.body;
        if (!container) return;

        Ψ.glass.injectStyles();
        answerNowBtn = $new('button', { class: 'a4-btn', id: 'a4-answer-now-btn' }, '⚡ Answer Now');
        Object.assign(answerNowBtn.style, {
            position: 'fixed', bottom: '24px', right: '120px', zIndex: '2147483647',
        });
        answerNowBtn.classList.add('a4-scope');
        answerNowBtn.addEventListener('click', forceImmediateAnswer);
        container.append(answerNowBtn);
    };

    /* Ctrl/Cmd+Shift+A — registered through the collision-aware registry. */
    Ψ.hotkeys.register('Ctrl+Shift+A', forceImmediateAnswer, {
        id: 'gemini-answer-now', script: 'PageCraft',
        allowInEditable: true, // the whole point is firing from the prompt box
    });

    const stopWatch = Ψ.core.watchDOM(document.documentElement, createAnswerNowButton, { debounceMs: 400 });
    window.addEventListener('beforeunload', stopWatch, { once: true });
    setTimeout(createAnswerNowButton, 800);
    setTimeout(createAnswerNowButton, 2500);
}, { id: 'gemini', script: 'PageCraft' });

/* ═══════════════════════════════════════════════════════════════════════
 * Settings console (3lectric-Glass, toggleable) + manager menu
 * ═══════════════════════════════════════════════════════════════════════ */

function buildSettingsHud() {
    Ψ.glass.injectStyles();
    return Ψ.glass.hud({
        id: 'pagecraft-settings',
        title: 'PAGECRAFT',
        subtitle: 'unified utility belt + host warp — ' + Ψ.brand.SUITE,
        width: 440, height: 420,
        tabs: [
            {
                id: 'modules', label: 'MODULES',
                render: (contentEl) => {
                    const schema = MODULES.map((m) => ({
                        key: `mod:${m.key}`, type: 'bool', label: m.label, default: m.dflt, hint: m.hint,
                    }));
                    schema.push({
                        key: 'collapse:size', type: 'number', label: 'Collapse thumbnail size (px)',
                        default: 200, min: 100, max: 480, hint: 'Applies live',
                    });
                    Ψ.glass.settingsConsole(contentEl, 'pagecraft', schema, (key) => {
                        if (key.startsWith('mod:')) {
                            Ψ.glass.toast(`${key.slice(4)} toggled`, { type: 'info' });
                        }
                    });
                },
            },
            {
                id: 'searxng', label: 'SEARXNG',
                render: (contentEl) => {
                    Ψ.glass.settingsConsole(contentEl, 'pagecraft', [
                        { key: 'searxng:pattern', type: 'text', label: 'Host pattern (RegExp source)',
                          default: SEARXNG_PATTERN_DEFAULT,
                          hint: 'Tested against location.origin + "/"' },
                        { key: 'searxng:hash', type: 'text', label: 'Preferences hash',
                          default: '', hint: 'e.g. #/preferences?preferences=…' },
                    ], () => Ψ.glass.toast('SearXNG settings saved — reload to apply the host pattern', { type: 'success' }));
                },
            },
            {
                id: 'hotkeys', label: 'KEYS',
                render: (contentEl) => {
                    let query = '';
                    let mode = 'all'; // 'all' | 'active' | 'modified'
                    const listWrap = $new('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '240px', overflowY: 'auto' } });
                    const summaryEl = $new('div', { style: { fontSize: '11px', opacity: '0.8', marginBottom: '6px' } });

                    const filterInput = $new('input', {
                        type: 'text',
                        placeholder: 'Filter script, action, or combo…',
                        style: {
                            flex: '1', padding: '5px 8px', fontSize: '11px',
                            background: 'rgba(10,19,26,0.75)', color: '#E2F8FF',
                            border: '1px solid rgba(0,229,255,0.28)', borderRadius: '4px',
                            fontFamily: "'JetBrains Mono', monospace",
                        },
                    });

                    const modeSelect = $new('select', {
                        style: {
                            padding: '5px 6px', fontSize: '11px',
                            background: 'rgba(10,19,26,0.9)', color: '#00E5FF',
                            border: '1px solid rgba(0,229,255,0.28)', borderRadius: '4px',
                            fontFamily: "'JetBrains Mono', monospace",
                        },
                    });
                    for (const [val, lbl] of [['all', 'All Suite'], ['active', 'Active Here'], ['modified', 'Modified']]) {
                        modeSelect.append($new('option', { value: val }, lbl));
                    }

                    const renderList = () => {
                        while (listWrap.firstChild) listWrap.removeChild(listWrap.firstChild);
                        const all = typeof Ψ.hotkeys.listSuiteBindings === 'function'
                            ? Ψ.hotkeys.listSuiteBindings()
                            : Ψ.hotkeys.listBindings();
                        const q = query.trim().toLowerCase();
                        const filtered = all.filter((b) => {
                            if (mode === 'active' && !b.activeOnPage) return false;
                            if (mode === 'modified' && !b.overridden) return false;
                            if (!q) return true;
                            return (b.script || '').toLowerCase().includes(q) ||
                                (b.id || '').toLowerCase().includes(q) ||
                                (b.combo || '').toLowerCase().includes(q) ||
                                (b.defaultCombo || '').toLowerCase().includes(q);
                        });
                        const modCount = all.filter((b) => b.overridden).length;
                        const activeCount = all.filter((b) => b.activeOnPage).length;
                        summaryEl.textContent = `Suite: ${all.length} bindings · ${activeCount} active on page · ${modCount} overridden (click combo to rebind, Esc cancels, Backspace disables)`;

                        if (!filtered.length) {
                            listWrap.append($new('div', { class: 'a4-panel', style: { fontSize: '11px', opacity: '0.75' } }, 'No matching bindings.'));
                            return;
                        }

                        for (const b of filtered) {
                            const row = $new('div', {
                                class: 'a4-panel',
                                style: {
                                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                    gap: '8px', padding: '6px 8px', fontSize: '11px',
                                },
                            });

                            const info = $new('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: '0', flex: '1' } });
                            const titleLine = $new('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } });
                            titleLine.append($new('strong', { style: { color: '#67E8F9' } }, b.script));
                            if (b.activeOnPage) {
                                titleLine.append($new('span', {
                                    style: {
                                        fontSize: '9px', padding: '1px 5px', borderRadius: '3px',
                                        border: '1px solid rgba(0,229,255,0.45)', color: '#00E5FF',
                                    },
                                }, 'LIVE'));
                            }
                            if (b.overridden) {
                                titleLine.append($new('span', {
                                    style: {
                                        fontSize: '9px', padding: '1px 5px', borderRadius: '3px',
                                        border: '1px solid rgba(52,211,153,0.5)', color: '#34D399',
                                    },
                                }, 'CUSTOM'));
                            }
                            info.append(titleLine, $new('span', { style: { fontSize: '10px', opacity: '0.72' } }, b.id));

                            const controls = $new('div', { style: { display: 'flex', alignItems: 'center', gap: '4px', flexShrink: '0' } });
                            const comboLabel = b.disabled ? 'DISABLED' : (b.combo || b.defaultCombo || 'UNSET');
                            const captureBtn = $new('button', {
                                class: 'a4-btn',
                                type: 'button',
                                title: `Default: ${b.defaultCombo || 'none'} — Click to record new shortcut`,
                                style: { padding: '3px 8px', fontSize: '10px', minWidth: '88px' },
                            }, comboLabel);

                            let capturing = false;
                            captureBtn.addEventListener('click', () => {
                                if (capturing) return;
                                capturing = true;
                                captureBtn.textContent = 'Press keys…';
                                captureBtn.focus();
                            });
                            captureBtn.addEventListener('blur', () => {
                                if (!capturing) return;
                                capturing = false;
                                captureBtn.textContent = comboLabel;
                            });
                            captureBtn.addEventListener('keydown', (e) => {
                                if (!capturing) return;
                                e.preventDefault();
                                e.stopPropagation();
                                if (e.key === 'Escape') {
                                    capturing = false;
                                    captureBtn.textContent = comboLabel;
                                    captureBtn.blur();
                                    return;
                                }
                                if (e.key === 'Backspace' || e.key === 'Delete') {
                                    capturing = false;
                                    Ψ.hotkeys.rebind(b.script, b.id, '');
                                    Ψ.glass.toast(`Disabled ${b.script} → ${b.id}`, { type: 'info' });
                                    renderList();
                                    return;
                                }
                                const next = Ψ.hotkeys.comboFromEvent(e);
                                if (!next) return; // bare modifier — wait for trigger key
                                capturing = false;
                                const conflicts = Ψ.hotkeys.findConflicts(next, b.script, b.id);
                                if (conflicts.length > 0) {
                                    const who = conflicts.map((c) => `${c.script}#${c.id}`).join(', ');
                                    Ψ.glass.toast(`Conflict: ${next} is used by ${who}`, { type: 'error' });
                                    captureBtn.textContent = comboLabel;
                                    return;
                                }
                                Ψ.hotkeys.rebind(b.script, b.id, next);
                                Ψ.glass.toast(`Bound ${b.script} → ${next}`, { type: 'success' });
                                renderList();
                            });
                            controls.append(captureBtn);

                            if (b.overridden) {
                                const resetBtn = $new('button', {
                                    class: 'a4-btn',
                                    type: 'button',
                                    title: `Reset to default (${b.defaultCombo})`,
                                    style: { padding: '3px 6px', fontSize: '10px' },
                                }, '↺');
                                resetBtn.addEventListener('click', () => {
                                    Ψ.hotkeys.reset(b.script, b.id);
                                    Ψ.glass.toast(`Reset ${b.script} → ${b.defaultCombo}`, { type: 'info' });
                                    renderList();
                                });
                                controls.append(resetBtn);
                            }

                            row.append(info, controls);
                            listWrap.append(row);
                        }
                    };

                    filterInput.addEventListener('input', () => { query = filterInput.value; renderList(); });
                    modeSelect.addEventListener('change', () => { mode = modeSelect.value; renderList(); });

                    const topBar = $new('div', { style: { display: 'flex', gap: '6px', marginBottom: '6px' } }, filterInput, modeSelect);

                    const exportBtn = $new('button', { class: 'a4-btn', type: 'button', style: { padding: '4px 8px', fontSize: '10px' } }, 'Export JSON');
                    exportBtn.addEventListener('click', () => {
                        const payload = Ψ.hotkeys.exportOverrides();
                        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                            navigator.clipboard.writeText(payload)
                                .then(() => Ψ.glass.toast('Keymap overrides copied to clipboard', { type: 'success' }))
                                .catch(() => { console.log('[PageCraft KEYS export]\n' + payload); Ψ.glass.toast('Keymap logged to console', { type: 'info' }); });
                        } else {
                            console.log('[PageCraft KEYS export]\n' + payload);
                            Ψ.glass.toast('Keymap logged to console', { type: 'info' });
                        }
                    });

                    const importBtn = $new('button', { class: 'a4-btn', type: 'button', style: { padding: '4px 8px', fontSize: '10px' } }, 'Import JSON');
                    importBtn.addEventListener('click', () => {
                        const raw = typeof prompt === 'function' ? prompt('Paste exported PageCraft keymap JSON:') : null;
                        if (!raw) return;
                        try {
                            const imported = Ψ.hotkeys.importOverrides(raw);
                            const count = imported ? Object.keys(imported).length : 0;
                            Ψ.glass.toast(`Imported ${count} keybind override(s)`, { type: 'success' });
                            renderList();
                        } catch (err) {
                            Ψ.glass.toast(`Import failed: ${err && err.message ? err.message : err}`, { type: 'error' });
                        }
                    });

                    const resetAllBtn = $new('button', { class: 'a4-btn', type: 'button', style: { padding: '4px 8px', fontSize: '10px' } }, 'Reset All');
                    resetAllBtn.addEventListener('click', () => {
                        Ψ.hotkeys.resetAll();
                        Ψ.glass.toast('All suite keybind overrides cleared', { type: 'info' });
                        renderList();
                    });

                    const footer = $new('div', { style: { display: 'flex', gap: '6px', marginTop: '8px', justifyContent: 'flex-end' } }, exportBtn, importBtn, resetAllBtn);

                    contentEl.append(topBar, summaryEl, listWrap, footer);
                    if (typeof Ψ.hotkeys.subscribe === 'function') {
                        const unsubKeys = Ψ.hotkeys.subscribe(() => {
                            if (!listWrap.isConnected) { unsubKeys(); return; }
                            renderList();
                        });
                    }
                    renderList();
                },
            },
            {
                id: 'about', label: 'Ψ',
                render: (contentEl) => {
                    contentEl.append($new('div', { class: 'a4-panel' },
                        $new('p', { style: { fontSize: '11px', lineHeight: '1.6' } },
                            'PageCraft v2.2.2 unifies PageCraft + HostWarp (10 modules + Suite Keybind Broker). ' +
                            'Active host rules on this page: ' + (Ψ.hosts.resolve()
                                ? 'matched — ' + Ψ.hosts.listDomains().filter((d) => location.hostname === d || location.hostname.endsWith('.' + d)).join(', ')
                                : 'none') +
                            '.')));
                },
            },
        ],
    });
}

function toggleSettings() {
    try {
        const existing = typeof Ψ.glass.getHud === 'function' ? Ψ.glass.getHud('pagecraft-settings') : null;
        if (existing) {
            existing.toggle();
            return existing;
        }
        const hud = buildSettingsHud();
        hud.show();
        return hud;
    } catch (e) {
        console.error('[Ψ PageCraft] settings console failed:', e);
        try { Ψ.glass.toast(`Settings console error: ${e && e.message ? e.message : e}`, { type: 'error' }); }
        catch (_) { alert(`Ψ PageCraft — settings console error:\n${e && e.message ? e.message : e}`); }
        return null;
    }
}

function openSettings() {
    return toggleSettings();
}

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const existing = typeof Ψ.glass.getHud === 'function' ? Ψ.glass.getHud('pagecraft-settings') : null;
    if (existing && typeof existing.isOpen === 'function' && existing.isOpen()) {
        existing.hide();
    }
});

if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('Ψ PageCraft — toggle settings console', toggleSettings);
}

/* Boot host-warp rules: dispatch at document-start, retry once at DOMContentLoaded
 * for late-registered or DOM-incomplete handlers (r18 retry contract). */
Ψ.hosts.run();
document.addEventListener('DOMContentLoaded', () => Ψ.hosts.run(), { once: true });
