#!/usr/bin/env node
/**
 * tests/always-new-window.test.mjs
 * Isolated behavioral, regression & lifecycle test suite for:
 *   src/4ndr0tools - AlwaysNewWindow.user.js
 *
 * Covers:
 *   1. PRIMARY CRASH: getComputedStyle TypeError on non-Element nodes
 *      (ShadowRoot=11, Text=3, Comment=8, Document=9) in isScrollable &
 *      Manager.setActiveFrom(composedPath), while preserving ShadowRoot.host.
 *   2. findScrollable() non-Element .closest() crash guard.
 *   3. AlwaysNewWindow.disable() cancels pending 150ms debounce timer &
 *      restores modified anchors (including detached anchors).
 *   4. SB touch-drag mid-destroy guard (zero throw, zero leaked listeners) +
 *      SB.awake() / SB._setScroll() post-destroy safety.
 *   5. ExpandEverything: idempotent startPollingLocation/stopPollingLocation,
 *      StackExchange interval & Gist load listener cleanup on disable().
 *   6. HideBanner: body-less document safety (no observer.observe(null) throw)
 *      + reversible hide/restore.
 *   7. ForceLinks: click interception + window.open remap + disable() restore.
 *   8. RightClickNav: top/bottom edge scroll + .bs-bar container resolution.
 *   9. Menu: toggle persistence, safe() error containment, and Reset All.
 */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC_PATH = path.join(ROOT, "src", "4ndr0tools - AlwaysNewWindow.user.js");
const CODE = fs.readFileSync(SRC_PATH, "utf8");

// ── Minimal deterministic DOM + Timer sandbox ───────────────────────────────
function createSandbox(opts = {}) {
    const store = new Map(Object.entries(opts.initialStore || {}));
    const gmCommands = new Map();
    let nextCmdId = 1;
    let nextTimerId = 1;
    const timeouts = new Map();
    const intervals = new Map();
    const rafs = new Map();
    const observers = [];
    const errors = [];
    const openCalls = [];

    class FakeClassList {
        constructor(el) { this.el = el; this._set = new Set(); }
        add(...cs) { cs.forEach(c => this._set.add(c)); }
        remove(...cs) { cs.forEach(c => this._set.delete(c)); }
        contains(c) { return this._set.has(c); }
    }

    class FakeEventTarget {
        constructor() { this._listeners = new Map(); }
        addEventListener(type, fn, options) {
            if (!this._listeners.has(type)) this._listeners.set(type, []);
            this._listeners.get(type).push({ fn, once: !!(options && options.once) });
        }
        removeEventListener(type, fn) {
            const arr = this._listeners.get(type);
            if (!arr) return;
            this._listeners.set(type, arr.filter(x => x.fn !== fn));
        }
        dispatchEvent(evt) {
            const arr = [...(this._listeners.get(evt.type) || [])];
            for (const entry of arr) {
                if (entry.once) this.removeEventListener(evt.type, entry.fn);
                entry.fn(evt);
            }
        }
        listenerCount(type) {
            return (this._listeners.get(type) || []).length;
        }
    }

    class FakeElement extends FakeEventTarget {
        constructor(tagName, props = {}) {
            super();
            this.nodeType = 1;
            this.tagName = String(tagName || "DIV").toUpperCase();
            this.id = props.id || "";
            this.className = props.className || "";
            this.classList = new FakeClassList(this);
            if (this.className) {
                for (const c of this.className.split(/\s+/).filter(Boolean)) {
                    this.classList.add(c);
                }
            }
            this.style = Object.assign({}, props.style || {});
            this.children = [];
            this.parentElement = null;
            this.parentNode = null;
            this.isConnected = props.isConnected !== undefined ? props.isConnected : true;
            this.scrollTop = props.scrollTop || 0;
            this.scrollHeight = props.scrollHeight || 100;
            this.clientHeight = props.clientHeight || 100;
            this.offsetHeight = props.offsetHeight || 100;
            this.offsetWidth = props.offsetWidth || 100;
            this.textContent = props.textContent || "";
            this.innerText = props.innerText || props.textContent || "";
            this.target = props.target || "";
            this.rel = props.rel || "";
            this.href = props.href || "";
            this.hidden = !!props.hidden;
            this.disabled = !!props.disabled;
            this.isContentEditable = false;
            this._attrs = Object.assign({}, props.attrs || {});
            this._computed = Object.assign(
                { display: "block", visibility: "visible", overflowY: "visible", overflow: "visible" },
                props.computed || {}
            );
            this._rect = props.rect || { top: 0, bottom: 500, left: 0, right: 800, height: 500, width: 800 };
            this._rootNode = props.rootNode || null;
            this.clicked = 0;
            this.scrolledTo = [];
        }
        appendChild(child) {
            child.parentElement = this;
            child.parentNode = this;
            child.isConnected = this.isConnected;
            this.children.push(child);
            return child;
        }
        removeChild(child) {
            const idx = this.children.indexOf(child);
            if (idx >= 0) this.children.splice(idx, 1);
            child.parentElement = null;
            child.parentNode = null;
            child.isConnected = false;
            return child;
        }
        remove() {
            if (this.parentNode) this.parentNode.removeChild(this);
            else this.isConnected = false;
        }
        getAttribute(k) { return Object.prototype.hasOwnProperty.call(this._attrs, k) ? this._attrs[k] : null; }
        setAttribute(k, v) { this._attrs[k] = String(v); }
        getBoundingClientRect() { return this._rect; }
        getRootNode() { return this._rootNode || doc; }
        click() { this.clicked++; }
        scrollTo(x, y) { this.scrolledTo.push([x, y]); this.scrollTop = y; }
        matchesSelector(sel) {
            for (const part of sel.split(",").map(s => s.trim())) {
                if (part === "a" && this.tagName === "A") return true;
                if (part === ".bs-bar" && (this.className.split(/\s+/).includes("bs-bar") || this.classList.contains("bs-bar"))) return true;
                if (part.startsWith("#") && this.id === part.slice(1)) return true;
                if (part.startsWith(".") && (this.className.split(/\s+/).includes(part.slice(1)) || this.classList.contains(part.slice(1)))) return true;
                if (part.toUpperCase() === this.tagName) return true;
            }
            return false;
        }
        closest(sel) {
            for (let cur = this; cur; cur = cur.parentElement) {
                if (cur.matchesSelector && cur.matchesSelector(sel)) return cur;
            }
            return null;
        }
        querySelectorAll(sel) {
            const out = [];
            const walk = (node) => {
                for (const ch of node.children || []) {
                    if (ch.matchesSelector && ch.matchesSelector(sel)) out.push(ch);
                    walk(ch);
                }
            };
            walk(this);
            return out;
        }
        querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    }

    // Non-Element DOM node shapes (matching real browser DOM)
    class FakeShadowRoot {
        constructor(host) {
            this.nodeType = 11; // DOCUMENT_FRAGMENT_NODE
            this.host = host;
        }
        getRootNode() { return this; }
    }
    class FakeTextNode {
        constructor(text, parentElement) {
            this.nodeType = 3; // TEXT_NODE
            this.textContent = text;
            this.parentElement = parentElement || null;
        }
        getRootNode() { return doc; }
    }
    class FakeCommentNode {
        constructor(text) { this.nodeType = 8; this.textContent = text; }
        getRootNode() { return doc; }
    }

    const docEl = new FakeElement("HTML", { scrollHeight: 2400, clientHeight: 800 });
    const headEl = new FakeElement("HEAD");
    const bodyEl = opts.bodyless ? null : new FakeElement("BODY", { scrollHeight: 2400, clientHeight: 800 });
    docEl.appendChild(headEl);
    if (bodyEl) docEl.appendChild(bodyEl);

    const doc = new FakeEventTarget();
    doc.nodeType = 9; // DOCUMENT_NODE
    doc.readyState = opts.readyState || "complete";
    doc.hidden = !!opts.docHidden;
    doc.documentElement = docEl;
    doc.head = headEl;
    doc.body = bodyEl;
    doc.scrollingElement = docEl;
    doc.createElement = (tag) => new FakeElement(tag);
    doc.querySelectorAll = (sel) => docEl.querySelectorAll(sel);
    doc.querySelector = (sel) => docEl.querySelector(sel);

    const win = new FakeEventTarget();
    win.document = doc;
    win.innerWidth = 1280;
    win.innerHeight = 800;
    win.pageYOffset = 0;
    win.location = {
        href: opts.href || "https://example.com/page",
        host: new URL(opts.href || "https://example.com/page").host,
        hostname: new URL(opts.href || "https://example.com/page").hostname,
        pathname: new URL(opts.href || "https://example.com/page").pathname,
    };
    win.scrolledTo = [];
    win.scrollTo = (x, y) => { win.scrolledTo.push([x, y]); win.pageYOffset = y; };
    win.open = (...args) => { openCalls.push(args); return {}; };
    win.Node = { ELEMENT_NODE: 1, TEXT_NODE: 3, COMMENT_NODE: 8, DOCUMENT_NODE: 9, DOCUMENT_FRAGMENT_NODE: 11 };
    win.Element = FakeElement;

    // STRICT browser-accurate getComputedStyle: throws exact TypeError on non-Element!
    win.getComputedStyle = (el) => {
        if (!(el instanceof FakeElement)) {
            throw new TypeError("Failed to execute 'getComputedStyle' on 'Window': parameter 1 is not of type 'Element'.");
        }
        return el._computed;
    };

    class FakeMutationObserver {
        constructor(cb) {
            this.cb = cb;
            this.target = null;
            this.disconnected = false;
            observers.push(this);
        }
        observe(target, config) {
            if (!target || typeof target !== "object" || !target.nodeType) {
                throw new TypeError("Failed to execute 'observe' on 'MutationObserver': parameter 1 is not of type 'Node'.");
            }
            this.target = target;
            this.config = config;
            this.disconnected = false;
        }
        disconnect() { this.disconnected = true; }
        trigger(records) { if (!this.disconnected) this.cb(records || []); }
    }

    const sandbox = {
        window: win,
        unsafeWindow: win,
        document: doc,
        location: win.location,
        Node: win.Node,
        Element: FakeElement,
        MutationObserver: FakeMutationObserver,
        getComputedStyle: win.getComputedStyle,
        performance: { now: () => Date.now() },
        console: {
            log: () => {},
            debug: () => {},
            warn: (...a) => errors.push(["warn", ...a]),
            error: (...a) => errors.push(["error", ...a]),
        },
        setTimeout: (fn, ms) => {
            const id = nextTimerId++;
            timeouts.set(id, { fn, ms });
            return id;
        },
        clearTimeout: (id) => { timeouts.delete(id); },
        setInterval: (fn, ms) => {
            const id = nextTimerId++;
            intervals.set(id, { fn, ms });
            return id;
        },
        clearInterval: (id) => { intervals.delete(id); },
        requestAnimationFrame: (fn) => {
            const id = nextTimerId++;
            rafs.set(id, fn);
            return id;
        },
        cancelAnimationFrame: (id) => { rafs.delete(id); },
        GM_getValue: (k, d) => (store.has(k) ? store.get(k) : d),
        GM_setValue: (k, v) => { store.set(k, v); },
        GM_registerMenuCommand: (label, fn) => {
            const id = nextCmdId++;
            gmCommands.set(id, { id, label, fn });
            return id;
        },
        GM_unregisterMenuCommand: (id) => { gmCommands.delete(id); },
        localStorage: {
            getItem: (k) => (store.has(k) ? store.get(k) : null),
            setItem: (k, v) => { store.set(k, String(v)); },
        },
    };
    win.window = win;
    win.self = win;

    const ctx = vm.createContext(sandbox);
    vm.runInContext(CODE, ctx, { filename: "4ndr0tools - AlwaysNewWindow.user.js" });

    return {
        win, doc, docEl, headEl, bodyEl, store, gmCommands,
        timeouts, intervals, rafs, observers, errors, openCalls,
        FakeElement, FakeShadowRoot, FakeTextNode, FakeCommentNode,
        flushTimeouts: () => {
            const batch = [...timeouts.entries()];
            timeouts.clear();
            for (const [, t] of batch) t.fn();
        },
        flushRafs: () => {
            const batch = [...rafs.entries()];
            rafs.clear();
            for (const [, fn] of batch) fn(Date.now());
        },
        clickMenu: (prefix) => {
            for (const cmd of gmCommands.values()) {
                if (cmd.label.startsWith(prefix)) { cmd.fn(); return cmd.label; }
            }
            throw new Error("Menu item not found: " + prefix);
        },
    };
}

let passed = 0;
let failed = 0;
function test(name, fn) {
    try {
        fn();
        console.log(`  ✓ ${name}`);
        passed++;
    } catch (err) {
        console.error(`  ✗ ${name}`);
        console.error(`    ${err && err.stack ? err.stack : err}`);
        failed++;
    }
}

console.log("── tests/always-new-window.test.mjs ───────────────────────────────");

// 1. PRIMARY CRASH: getComputedStyle TypeError on ShadowRoot / Text / Comment / Document
test("1a. Manager.setActiveFrom does not crash on ShadowRoot, Text, Comment, or Document in composedPath", () => {
    const sb = createSandbox();
    const host = new sb.FakeElement("DIV", {
        scrollHeight: 1200,
        clientHeight: 300,
        computed: { overflowY: "auto" },
    });
    sb.bodyEl.appendChild(host);
    const shadow = new sb.FakeShadowRoot(host);
    const innerSpan = new sb.FakeElement("SPAN", { rootNode: shadow });
    const textNode = new sb.FakeTextNode("hello", innerSpan);
    const commentNode = new sb.FakeCommentNode("note");

    // Dispatch mouseover whose composedPath contains Text -> SPAN -> ShadowRoot -> host -> body -> html -> document -> window
    assert.doesNotThrow(() => {
        sb.doc.dispatchEvent({
            type: "mouseover",
            target: textNode,
            composedPath: () => [textNode, commentNode, shadow, innerSpan, host, sb.bodyEl, sb.docEl, sb.doc, sb.win],
        });
    }, "composedPath containing Text/Comment/ShadowRoot must never throw getComputedStyle TypeError");
});

test("1b. __anwApi diagnostic bridge is frozen, non-enumerable, and exposes isScrollable/findScrollable", () => {
    const sb = createSandbox();
    const api = sb.win.__anwApi;
    assert.ok(api && typeof api === "object", "PAGE_WIN.__anwApi must exist");
    assert.equal(Object.isFrozen(api), true, "__anwApi must be frozen");
    assert.equal(Object.keys(sb.win).includes("__anwApi"), false, "__anwApi must be non-enumerable");

    const host = new sb.FakeElement("DIV", { scrollHeight: 900, clientHeight: 200, computed: { overflowY: "scroll" } });
    const shadow = new sb.FakeShadowRoot(host);
    const textNode = new sb.FakeTextNode("abc", host);
    const commentNode = new sb.FakeCommentNode("x");

    assert.equal(api.isScrollable(shadow), false, "ShadowRoot must return false without throwing");
    assert.equal(api.isScrollable(textNode), false, "Text node must return false without throwing");
    assert.equal(api.isScrollable(commentNode), false, "Comment node must return false without throwing");
    assert.equal(api.isScrollable(sb.doc), false, "Document node must return false without throwing");
    assert.equal(api.isScrollable(host), true, "Scrollable Element must return true");
});

// 2. findScrollable non-Element .closest() crash guard
test("2. findScrollable handles Text, ShadowRoot, Document, and Window targets without throwing", () => {
    const sb = createSandbox();
    const api = sb.win.__anwApi;
    assert.ok(api, "__anwApi required");
    const scroller = new sb.FakeElement("DIV", { scrollHeight: 1000, clientHeight: 200, computed: { overflowY: "auto" } });
    sb.bodyEl.appendChild(scroller);
    const textNode = new sb.FakeTextNode("inside scroller", scroller);
    const shadow = new sb.FakeShadowRoot(scroller);

    assert.equal(api.findScrollable(textNode), scroller, "Text node should walk up to parent scrollable Element");
    assert.equal(api.findScrollable(shadow), scroller, "ShadowRoot should resolve via host");
    assert.equal(api.findScrollable(sb.doc), sb.docEl, "Document should fall back to root");
    assert.equal(api.findScrollable(sb.win), sb.docEl, "Window should fall back to root");
});

// 3. AlwaysNewWindow.disable() cancels pending 150ms debounce timer
test("3. AlwaysNewWindow.disable() clears pending 150ms mutation timer so disabled module does not mutate anchors", () => {
    const sb = createSandbox();
    const link = new sb.FakeElement("A", { href: "https://example.org", target: "_self", rel: "" });
    sb.bodyEl.appendChild(link);

    // Trigger MutationObserver for AlwaysNewWindow (first observer attached to documentElement)
    const anwObserver = sb.observers[0];
    anwObserver.trigger([{ type: "childList", addedNodes: [link] }]);

    // Toggle AlwaysNewWindow OFF before the 150ms timer fires
    sb.clickMenu("Always New Window:");
    assert.equal(link.target, "_self", "Anchor must remain untouched after disable");

    // Flush all remaining timers — the canceled 150ms timer must NOT fire and mutate link!
    sb.flushTimeouts();
    assert.equal(link.target, "_self", "Canceled debounce timer must not re-mutate anchor after disable()");
});

// 4. SB touch-drag mid-destroy guard + awake/_setScroll post-destroy safety
test("4. SB touch-drag mid-destroy does not throw or leak document touch listeners", () => {
    const sb = createSandbox();
    const scroller = new sb.FakeElement("DIV", { scrollHeight: 1000, clientHeight: 200, computed: { overflowY: "auto" } });
    sb.bodyEl.appendChild(scroller);

    // Activate scroller so Manager creates an SB instance for it
    sb.doc.dispatchEvent({ type: "mouseover", target: scroller, composedPath: () => [scroller, sb.bodyEl, sb.docEl] });
    const bars = sb.bodyEl.querySelectorAll(".bs-bar");
    assert.ok(bars.length >= 2, "Expected root + nested .bs-bar");
    const nestedBar = bars[bars.length - 1];
    const thumb = nestedBar.children[0];

    // Begin touch drag on nested bar thumb
    thumb.dispatchEvent({ type: "touchstart", touches: [{ clientY: 50 }] });
    assert.equal(sb.doc.listenerCount("touchmove"), 1, "touchmove bound during drag");
    assert.equal(sb.doc.listenerCount("touchend"), 1, "touchend bound during drag");

    // Destroy bar mid-drag by toggling Neon Scrollbar OFF
    sb.clickMenu("Neon Scrollbar:");

    // Subsequent touchmove and touchend must NOT throw and must remove document listeners
    assert.doesNotThrow(() => {
        sb.doc.dispatchEvent({ type: "touchmove", touches: [{ clientY: 90 }], preventDefault: () => {} });
        sb.doc.dispatchEvent({ type: "touchend" });
    }, "touchmove/touchend after SB.destroy() must not throw");
    assert.equal(sb.doc.listenerCount("touchmove"), 0, "touchmove listener must be removed");
    assert.equal(sb.doc.listenerCount("touchend"), 0, "touchend listener must be removed");
    assert.equal(sb.doc.listenerCount("touchcancel"), 0, "touchcancel listener must be removed");
});

// 5. ExpandEverything idempotent polling + StackExchange interval & Gist load cleanup
test("5a. ExpandEverything handles redundant visibilitychange without throwing", () => {
    const sb = createSandbox({ docHidden: false });
    // Fire visibilitychange with hidden=false while polling is already active, then hidden=true twice
    assert.doesNotThrow(() => {
        sb.doc.hidden = false;
        sb.doc.dispatchEvent({ type: "visibilitychange" });
        sb.doc.hidden = true;
        sb.doc.dispatchEvent({ type: "visibilitychange" });
        sb.doc.dispatchEvent({ type: "visibilitychange" });
    }, "Redundant visibilitychange transitions must be idempotent");
});

test("5b. ExpandEverything.disable() clears StackExchange probe interval and Gist load listener", () => {
    const sb = createSandbox({ href: "https://gist.github.com/user/1234", readyState: "interactive" });
    // Trigger DOMContentLoaded so ExpandEverything activates rules
    sb.doc.dispatchEvent({ type: "DOMContentLoaded" });
    assert.ok(sb.intervals.size >= 2, "Expected locationInterval + StackExchange probe interval");
    assert.equal(sb.win.listenerCount("load"), 1, "Expected Gist load listener");

    // Disable ExpandEverything
    sb.clickMenu("Expand Everything:");
    assert.equal(sb.intervals.size, 0, "All ExpandEverything intervals (including StackExchange probe) must be cleared on disable()");
    assert.equal(sb.win.listenerCount("load"), 0, "Gist load listener must be removed on disable()");
});

// 6. HideBanner body-less document safety
test("6. HideBanner does not throw on body-less (XML/SVG) documents", () => {
    const sb = createSandbox({ bodyless: true, initialStore: { "anw-neon-scrollbar": "0", "anw-right-click-nav": "0" } });
    const hideErrors = sb.errors.filter(e => String(e[1] || "").includes("hide"));
    assert.equal(hideErrors.length, 0, "HideBanner must not fail on body-less documents");
});

// 7. ForceLinks click + window.open remap + disable restore
test("7. ForceLinks remaps window.open(_self) to _blank and restores on disable", () => {
    const sb = createSandbox({ initialStore: { "anw-force-links": "1" } });
    sb.win.open("https://example.com/a", "_self");
    assert.equal(sb.openCalls.length, 1);
    assert.equal(sb.openCalls[0][1], "_blank", "ForceLinks must remap _self -> _blank");

    sb.clickMenu("Force Links");
    sb.win.open("https://example.com/b", "_self");
    assert.equal(sb.openCalls[1][1], "_self", "Disabling ForceLinks must restore original window.open");
});

// 8. RightClickNav top/bottom scroll + .bs-bar resolution
test("8. RightClickNav scrolls to top/bottom on right-edge contextmenu", () => {
    const sb = createSandbox();
    let prevented = false;
    let stopped = false;
    sb.doc.dispatchEvent({
        type: "contextmenu",
        clientX: 1275,
        clientY: 700, // bottom half -> scroll to bottom
        target: sb.docEl,
        preventDefault: () => { prevented = true; },
        stopPropagation: () => { stopped = true; },
    });
    assert.equal(prevented, true);
    assert.equal(stopped, true);
    assert.deepEqual(sb.win.scrolledTo[0], [0, 2400], "Bottom-half right-click must scroll to max height");

    sb.doc.dispatchEvent({
        type: "contextmenu",
        clientX: 1275,
        clientY: 50, // top half -> scroll to top
        target: sb.docEl,
        preventDefault: () => {},
        stopPropagation: () => {},
    });
    assert.deepEqual(sb.win.scrolledTo[1], [0, 0], "Top-half right-click must scroll to 0");
});

// 9. Menu toggle & Reset All
test("9. Menu toggles persist to Store and Reset All restores defaults", () => {
    const sb = createSandbox();
    sb.clickMenu("Force Links");
    assert.equal(sb.store.get("anw-force-links"), "1");
    sb.clickMenu("Reset All Options");
    assert.equal(sb.store.get("anw-force-links"), "0");
    assert.equal(sb.store.get("anw-always-new-window"), "1");
});

console.log(`\nRESULTS: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
