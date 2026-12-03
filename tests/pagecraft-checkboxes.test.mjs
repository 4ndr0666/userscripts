import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST_FILE = path.join(ROOT, "dist", "4ndr0tools - PageCraft.user.js");

class FakeEvent {
  constructor(type, opts = {}) {
    this.type = type;
    this.bubbles = Boolean(opts.bubbles);
    this.cancelable = Boolean(opts.cancelable);
    this.composed = Boolean(opts.composed);
    this.button = opts.button ?? 0;
    this.ctrlKey = Boolean(opts.ctrlKey);
    this.altKey = Boolean(opts.altKey);
    this.shiftKey = Boolean(opts.shiftKey);
    this.key = opts.key || "";
    this.code = opts.code || "";
    this.defaultPrevented = false;
    this._stoppedImmediate = false;
    this.target = opts.target || null;
    this._path = opts.path || null;
  }
  preventDefault() {
    this.defaultPrevented = true;
  }
  stopImmediatePropagation() {
    this._stoppedImmediate = true;
  }
  composedPath() {
    return this._path ? this._path : (this.target ? [this.target] : []);
  }
}

class FakeElement {
  constructor(tag, attrs = {}) {
    this.nodeType = 1;
    this.tagName = tag.toUpperCase();
    this.attrs = new Map();
    this.children = [];
    this.parentElement = null;
    this.shadowRoot = null;
    this.isConnected = true;
    this.hidden = false;
    this.disabled = false;
    this.checked = false;
    this.indeterminate = false;
    this.type = "";
    this.id = "";
    this.style = {};
    this._listeners = new Map();
    this._root = null;
    this.classList = {
      _set: new Set(),
      add(...cls) { cls.forEach((c) => this._set.add(c)); },
      remove(...cls) { cls.forEach((c) => this._set.delete(c)); },
      contains(c) { return this._set.has(c); },
    };
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") {
        String(v).split(/\s+/).filter(Boolean).forEach((c) => this.classList.add(c));
      } else if (k === "id") {
        this.id = String(v);
        this.attrs.set("id", String(v));
      } else if (k === "type") {
        this.type = String(v);
        this.attrs.set("type", String(v));
      } else if (k === "disabled") {
        this.disabled = Boolean(v);
        if (v) this.attrs.set("disabled", "");
      } else if (k === "hidden") {
        this.hidden = Boolean(v);
        if (v) this.attrs.set("hidden", "");
      } else if (k === "checked") {
        this.checked = Boolean(v);
      } else if (k === "indeterminate") {
        this.indeterminate = Boolean(v);
      } else {
        this.attrs.set(k, String(v));
      }
    }
  }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); if (k === "id") this.id = String(v); }
  hasAttribute(k) { return this.attrs.has(k); }
  remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter((c) => c !== this); this.isConnected = false; }
  append(...nodes) {
    for (const n of nodes) {
      if (typeof n === "string" || !n || n.nodeType !== 1) continue;
      n.parentElement = this;
      n._root = this._root;
      this.children.push(n);
    }
  }
  appendChild(n) { this.append(n); return n; }
  addEventListener(type, fn) {
    if (!this._listeners.has(type)) this._listeners.set(type, []);
    this._listeners.get(type).push(fn);
  }
  dispatchEvent(ev) {
    ev.target = ev.target || this;
    for (const fn of this._listeners.get(ev.type) || []) {
      fn(ev);
      if (ev._stoppedImmediate) break;
    }
    return !ev.defaultPrevented;
  }
  click() {
    const ev = new FakeEvent("click", { bubbles: true, cancelable: true, target: this });
    this.dispatchEvent(ev);
    if (!ev.defaultPrevented && this.tagName === "INPUT" && this.type === "checkbox" && !this.disabled) {
      this.checked = !this.checked;
      this.indeterminate = false;
    }
  }
  getRootNode() { return this._root || this; }
  matches(sel) {
    return sel.split(",").map((s) => s.trim()).some((part) => {
      if (part === "*") return true;
      if (part === 'input[type="checkbox"]') return this.tagName === "INPUT" && this.type === "checkbox";
      if (part === '[role="checkbox"]') return this.getAttribute("role") === "checkbox";
      if (part === '[role="menuitemcheckbox"]') return this.getAttribute("role") === "menuitemcheckbox";
      if (part === ".checkbox") return this.classList.contains("checkbox");
      if (part === "#pagecraft-settings") return this.id === "pagecraft-settings";
      if (part === ".a4-scope") return this.classList.contains("a4-scope");
      if (part === "[hidden]") return this.hidden || this.hasAttribute("hidden");
      if (part === '[aria-hidden="true"]') return this.getAttribute("aria-hidden") === "true";
      if (part === "fieldset:disabled") return this.tagName === "FIELDSET" && this.disabled;
      if (part === "label") return this.tagName === "LABEL";
      return false;
    });
  }
  closest(sel) {
    for (let cur = this; cur; cur = cur.parentElement) {
      if (cur.matches(sel)) return cur;
    }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const visit = (node) => {
      for (const ch of node.children) {
        if (ch.matches(sel)) out.push(ch);
        visit(ch);
      }
    };
    visit(this);
    return out;
  }
  querySelector(sel) {
    return this.querySelectorAll(sel)[0] || null;
  }
}

// Build realistic multi-site DOM fixture
const docRoot = new FakeElement("html");
const head = new FakeElement("head");
const body = new FakeElement("body");
docRoot.append(head, body);

// 1. Standard native checkboxes (unchecked, already checked, indeterminate, disabled, hidden)
const cbNative1 = new FakeElement("input", { type: "checkbox", id: "n1" });
const cbNativeAlready = new FakeElement("input", { type: "checkbox", id: "n2", checked: true });
const cbNativeIndet = new FakeElement("input", { type: "checkbox", id: "n3", checked: true, indeterminate: true });
const cbDisabled = new FakeElement("input", { type: "checkbox", id: "n4", disabled: true });
const hiddenWrap = new FakeElement("div", { hidden: true });
const cbHidden = new FakeElement("input", { type: "checkbox", id: "n5" });
hiddenWrap.append(cbHidden);

// 2. Bootstrap/SemanticUI `.checkbox` wrapper containing an inner `<input type="checkbox">`
//    (In v2.0.0 this caused double-click cancellation! Here clicking wrapper toggles inner input.)
const bsWrapper = new FakeElement("div", { class: "checkbox", id: "bs-wrap" });
const cbInsideBs = new FakeElement("input", { type: "checkbox", id: "bs-in" });
bsWrapper.click = () => { cbInsideBs.click(); };
bsWrapper.append(cbInsideBs);

// 3. WAI-ARIA checkboxes (unchecked, already checked, disabled, and Space-key-only widget)
const ariaUnchecked = new FakeElement("div", { role: "checkbox", "aria-checked": "false", id: "a1" });
ariaUnchecked.addEventListener("click", () => {
  ariaUnchecked.setAttribute("aria-checked", ariaUnchecked.getAttribute("aria-checked") === "true" ? "false" : "true");
});
const ariaAlready = new FakeElement("div", { role: "checkbox", "aria-checked": "true", id: "a2" });
ariaAlready.addEventListener("click", () => {
  ariaAlready.setAttribute("aria-checked", ariaAlready.getAttribute("aria-checked") === "true" ? "false" : "true");
});
const ariaDisabled = new FakeElement("div", { role: "checkbox", "aria-checked": "false", "aria-disabled": "true", id: "a3" });
const ariaSpaceOnly = new FakeElement("div", { role: "menuitemcheckbox", "aria-checked": "false", id: "a4" });
ariaSpaceOnly.addEventListener("keydown", (e) => {
  if (e.key === " ") ariaSpaceOnly.setAttribute("aria-checked", ariaSpaceOnly.getAttribute("aria-checked") === "true" ? "false" : "true");
});

// 4. React-style controlled checkbox (click prevented, updates via native setter + change event)
const cbReact = new FakeElement("input", { type: "checkbox", id: "react1" });
let reactChangeFired = 0;
cbReact.addEventListener("click", (e) => { e.preventDefault(); });
cbReact.addEventListener("change", () => { reactChangeFired++; });

// 5. Open Shadow DOM checkbox
const shadowHost = new FakeElement("div", { id: "shadow-host" });
const shadowRoot = new FakeElement("shadow-root");
shadowRoot.host = shadowHost;
const cbShadow = new FakeElement("input", { type: "checkbox", id: "sh1" });
cbShadow._root = shadowRoot;
shadowRoot.append(cbShadow);
shadowHost.shadowRoot = shadowRoot;

// 6. PageCraft's own HUD checkbox (MUST be excluded!)
const hud = new FakeElement("div", { id: "pagecraft-settings", class: "a4-scope" });
const cbHud = new FakeElement("input", { type: "checkbox", id: "hud-cb" });
hud.append(cbHud);

body.append(cbNative1, cbNativeAlready, cbNativeIndet, cbDisabled, hiddenWrap, bsWrapper, ariaUnchecked, ariaAlready, ariaDisabled, ariaSpaceOnly, cbReact, shadowHost, hud);

const docListeners = new Map();
const winListeners = new Map();
const menuCommands = new Map();
const toasts = [];
const gmStore = new Map();

const fakeDocument = {
  readyState: "complete",
  documentElement: docRoot,
  head,
  body,
  images: [],
  createElement: (tag) => new FakeElement(tag),
  createElementNS: (_ns, tag) => new FakeElement(tag),
  createTextNode: (txt) => ({ nodeType: 3, textContent: String(txt) }),
  getElementById: (id) => docRoot.querySelectorAll("*").find((el) => el.id === id) || null,
  querySelectorAll: (sel) => docRoot.querySelectorAll(sel),
  querySelector: (sel) => docRoot.querySelector(sel),
  addEventListener: (type, fn) => {
    if (!docListeners.has(type)) docListeners.set(type, []);
    docListeners.get(type).push(fn);
  },
  dispatchEvent: (ev) => {
    for (const fn of docListeners.get(ev.type) || []) {
      fn(ev);
      if (ev._stoppedImmediate) break;
    }
  },
};

const fakeWindow = {
  location: { href: "https://example.test/list", hostname: "example.test", origin: "https://example.test", search: "", hash: "" },
  frames: [],
  parent: null,
  document: fakeDocument,
  navigator: { language: "en-US" },
  Event: FakeEvent,
  MouseEvent: FakeEvent,
  PointerEvent: FakeEvent,
  KeyboardEvent: FakeEvent,
  Node: FakeElement,
  HTMLInputElement: { prototype: {} },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  getComputedStyle: () => ({ display: "block", visibility: "visible" }),
  addEventListener: (type, fn) => {
    if (!winListeners.has(type)) winListeners.set(type, []);
    winListeners.get(type).push(fn);
  },
  setTimeout,
  clearTimeout,
  requestAnimationFrame: (fn) => setTimeout(fn, 0),
};
fakeWindow.window = fakeWindow;
fakeWindow.self = fakeWindow;
fakeWindow.parent = fakeWindow;

const sandbox = {
  ...fakeWindow,
  console,
  URL,
  URLSearchParams,
  MutationObserver: class { observe() {} disconnect() {} },
  GM_getValue: (k, d) => (gmStore.has(k) ? gmStore.get(k) : d),
  GM_setValue: (k, v) => gmStore.set(k, v),
  GM_deleteValue: (k) => gmStore.delete(k),
  GM_listValues: () => [...gmStore.keys()],
  GM_addValueChangeListener: () => 0,
  GM_registerMenuCommand: (label, fn) => menuCommands.set(label, fn),
};

const code = fs.readFileSync(DIST_FILE, "utf8");
vm.runInNewContext(code, sandbox, { filename: "PageCraft.user.js" });

// Verify GM menu commands registered
assert.ok(menuCommands.has("Ψ PageCraft — Select All"), "Select All menu command registered");
assert.ok(menuCommands.has("Ψ PageCraft — Deselect All"), "Deselect All menu command registered");
assert.ok(menuCommands.has("Ψ PageCraft — Invert Selection"), "Invert Selection menu command registered");

// Execute Select All
menuCommands.get("Ψ PageCraft — Select All")();

assert.equal(cbNative1.checked, true, "unchecked native checkbox must be checked");
assert.equal(cbNativeAlready.checked, true, "already-checked native checkbox must remain checked");
assert.equal(cbNativeIndet.checked, true, "indeterminate native checkbox must be checked");
assert.equal(cbNativeIndet.indeterminate, false, "indeterminate flag must be cleared");
assert.equal(cbDisabled.checked, false, "disabled native checkbox must be skipped");
assert.equal(cbHidden.checked, false, "hidden checkbox must be skipped");
assert.equal(cbInsideBs.checked, true, "Bootstrap .checkbox wrapper + inner input must NOT double-click cancel");
assert.equal(ariaUnchecked.getAttribute("aria-checked"), "true", "ARIA unchecked checkbox must flip to true");
assert.equal(ariaAlready.getAttribute("aria-checked"), "true", "ARIA already-checked checkbox must NOT be unchecked");
assert.equal(ariaDisabled.getAttribute("aria-checked"), "false", "ARIA disabled checkbox must be skipped");
assert.equal(ariaSpaceOnly.getAttribute("aria-checked"), "true", "ARIA Space-key-only menuitemcheckbox must flip via Space fallback");
assert.equal(cbReact.checked, true, "React controlled checkbox (click prevented) must flip via native setter fallback");
assert.ok(reactChangeFired >= 1, "React controlled checkbox must receive change event");
assert.equal(cbShadow.checked, true, "Open Shadow DOM checkbox must be discovered and checked");
assert.equal(cbHud.checked, false, "PageCraft HUD checkbox must be excluded");

// Idempotency: running Select All a second time leaves all checked boxes checked
menuCommands.get("Ψ PageCraft — Select All")();
assert.equal(cbNative1.checked, true);
assert.equal(cbInsideBs.checked, true);
assert.equal(ariaUnchecked.getAttribute("aria-checked"), "true");
assert.equal(ariaAlready.getAttribute("aria-checked"), "true");
assert.equal(cbShadow.checked, true);

// Deselect All
menuCommands.get("Ψ PageCraft — Deselect All")();
assert.equal(cbNative1.checked, false, "Deselect All unchecks native checkbox");
assert.equal(cbInsideBs.checked, false, "Deselect All unchecks Bootstrap wrapped checkbox");
assert.equal(ariaUnchecked.getAttribute("aria-checked"), "false", "Deselect All unchecks ARIA checkbox");
assert.equal(ariaAlready.getAttribute("aria-checked"), "false", "Deselect All unchecks previously-checked ARIA checkbox");
assert.equal(cbReact.checked, false, "Deselect All unchecks React controlled checkbox");
assert.equal(cbShadow.checked, false, "Deselect All unchecks Shadow DOM checkbox");

// Ctrl+Alt+mousedown -> follow-up click suppression (clicked box MUST stay checked!)
const mdEv = new FakeEvent("mousedown", { ctrlKey: true, altKey: true, button: 0, target: cbNative1 });
fakeDocument.dispatchEvent(mdEv);
assert.equal(cbNative1.checked, true, "Ctrl+Alt+mousedown selects all");
const followUpClick = new FakeEvent("click", { button: 0, target: cbNative1 });
fakeDocument.dispatchEvent(followUpClick);
assert.equal(followUpClick.defaultPrevented, true, "Follow-up native click after Ctrl+Alt+mousedown must be suppressed");
assert.equal(cbNative1.checked, true, "Clicked checkbox stays checked after follow-up click");

// Invert Selection
menuCommands.get("Ψ PageCraft — Invert Selection")();
assert.equal(cbNative1.checked, false, "Invert flips checked -> unchecked");
assert.equal(cbShadow.checked, false, "Invert flips Shadow DOM checked -> unchecked");

console.log("PAGECRAFT CHECKBOXES TEST: ALL PASS (15 assertions)");
