import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST_FILE = path.join(ROOT, "dist", "4ndr0tools - PageCraft.user.js");

const docListeners = new Map();
const winListeners = new Map();
const gmStore = new Map();
let gmGetCalls = 0;
const dispatchedEvents = [];

class FakeEvent {
  constructor(type, opts = {}) {
    this.type = type;
    this.detail = opts.detail;
    this.key = opts.key || "";
    this.code = opts.code || "";
    this.ctrlKey = Boolean(opts.ctrlKey);
    this.altKey = Boolean(opts.altKey);
    this.shiftKey = Boolean(opts.shiftKey);
    this.metaKey = Boolean(opts.metaKey);
    this.repeat = Boolean(opts.repeat);
    this.isComposing = Boolean(opts.isComposing);
    this._composedPath = opts.composedPath || null;
    this.target = opts.target || { tagName: "BODY" };
    this.defaultPrevented = false;
  }
  preventDefault() { this.defaultPrevented = true; }
  stopPropagation() {}
  composedPath() { return this._composedPath || [this.target]; }
}

class FakeEl {
  constructor(tag) {
    this.nodeType = 1;
    this.tagName = String(tag).toUpperCase();
    this.style = {};
    this.children = [];
    this.classList = { _s: new Set(), add(...a) { a.forEach((x) => this._s.add(x)); }, remove(...a) { a.forEach((x) => this._s.delete(x)); }, contains(x) { return this._s.has(x); } };
    this.attrs = new Map();
    this._listeners = new Map();
  }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  append(...nodes) { for (const n of nodes) if (n && n.nodeType === 1) this.children.push(n); }
  appendChild(n) { this.append(n); return n; }
  removeChild(n) { this.children = this.children.filter((c) => c !== n); }
  get firstChild() { return this.children[0] || null; }
  addEventListener(t, fn) { if (!this._listeners.has(t)) this._listeners.set(t, []); this._listeners.get(t).push(fn); }
  querySelectorAll() { return []; }
  querySelector() { return null; }
  remove() {}
}

const head = new FakeEl("head");
const body = new FakeEl("body");
const docRoot = new FakeEl("html");
docRoot.append(head, body);

const fakeDocument = {
  readyState: "complete",
  documentElement: docRoot,
  head,
  body,
  images: [],
  createElement: (t) => new FakeEl(t),
  createElementNS: (_ns, t) => new FakeEl(t),
  createTextNode: (t) => ({ nodeType: 3, textContent: String(t) }),
  getElementById: () => null,
  querySelectorAll: () => [],
  querySelector: () => null,
  addEventListener: (t, fn) => {
    if (!docListeners.has(t)) docListeners.set(t, []);
    docListeners.get(t).push(fn);
  },
};

const fakeWindow = {
  location: { href: "https://example.test/", hostname: "example.test", origin: "https://example.test", search: "", hash: "" },
  frames: [],
  document: fakeDocument,
  navigator: { language: "en-US" },
  Event: FakeEvent,
  CustomEvent: FakeEvent,
  Node: FakeEl,
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  addEventListener: (t, fn) => {
    if (!winListeners.has(t)) winListeners.set(t, []);
    winListeners.get(t).push(fn);
  },
  dispatchEvent: (ev) => { dispatchedEvents.push(ev); return true; },
  setTimeout,
  clearTimeout,
  requestAnimationFrame: (fn) => setTimeout(fn, 0),
};
fakeWindow.window = fakeWindow;
fakeWindow.self = fakeWindow;
fakeWindow.parent = fakeWindow;
fakeWindow.unsafeWindow = fakeWindow;

// Expose Ψ.hotkeys from PageCraft boot by evaluating kernel/hotkeys.js directly AND verifying dist PageCraft publishes the realm bus
const distCode = fs.readFileSync(DIST_FILE, "utf8");
assert.ok(distCode.includes("const SUITE_HOTKEY_CATALOG = ["), "dist PageCraft must contain build-time SUITE_HOTKEY_CATALOG");
assert.ok(distCode.includes("LinkMaster"), "SUITE_HOTKEY_CATALOG must include sibling suite scripts");

const sandbox = {
  ...fakeWindow,
  console,
  URL,
  URLSearchParams,
  MutationObserver: class { observe() {} disconnect() {} },
  GM_getValue: (k, d) => { if (k === "a4::hotkeys::overrides") gmGetCalls++; return gmStore.has(k) ? gmStore.get(k) : d; },
  GM_setValue: (k, v) => gmStore.set(k, v),
  GM_deleteValue: (k) => gmStore.delete(k),
  GM_listValues: () => [...gmStore.keys()],
  GM_addValueChangeListener: () => 0,
  GM_registerMenuCommand: () => {},
};

vm.runInNewContext(distCode, sandbox, { filename: "PageCraft.user.js" });

// 1. Verify cross-script realm bus published on unsafeWindow
const bus = fakeWindow.__4NDR0_HOTKEY_BUS__;
assert.ok(bus && bus.version === 2, "__4NDR0_HOTKEY_BUS__ v2 must be published on realm");
assert.equal(Object.isFrozen(bus), true, "realm bus must be frozen (read/announce/subscribe only)");
assert.equal(typeof bus.getEffectiveCombo, "function");
assert.equal(typeof bus.subscribe, "function");
assert.equal(typeof bus.announce, "function");
assert.equal(bus.getEffectiveCombo("LinkMasterΨ", "Alt+L", "Alt+L"), "Alt+L");

// 2. Direct unit test of kernel/hotkeys.js v2.0 live rebind, conflict detection, reset, export/import, and bus broadcast
const hkSandbox = {
  ...fakeWindow,
  Ψ: {},
  console,
  GM_getValue: (k, d) => (gmStore.has(k) ? gmStore.get(k) : d),
  GM_setValue: (k, v) => gmStore.set(k, v),
  GM_registerMenuCommand: () => {},
};
// Fresh document listener list for isolated hotkeys kernel test
const hkDocListeners = new Map();
hkSandbox.document = {
  ...fakeDocument,
  addEventListener: (t, fn) => {
    if (!hkDocListeners.has(t)) hkDocListeners.set(t, []);
    hkDocListeners.get(t).push(fn);
  },
};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "kernel", "hotkeys.js"), "utf8"), hkSandbox, { filename: "kernel/hotkeys.js" });
const hk = hkSandbox.Ψ.hotkeys;

hk.setCatalog([
  { script: "LinkMasterΨ", id: "Alt+L", combo: "Alt+L", scope: "fixed", note: "fixed" },
  { script: "Recon", id: "Alt+Shift+R", combo: "Alt+Shift+R", scope: "fixed", note: "fixed" },
]);

let hits = 0;
hk.register("Alt+R", () => { hits++; }, { id: "imgfix-reload", script: "PageCraft" });

const busEvents = [];
const unsub = hk.subscribe((ev) => busEvents.push(ev));

// Fire default Alt+R
for (const fn of hkDocListeners.get("keydown") || []) {
  fn(new FakeEvent("keydown", { key: "r", altKey: true }));
}
assert.equal(hits, 1, "default Alt+R must fire");

// Live rebind PageCraft#imgfix-reload -> Alt+Shift+Z (no reload!)
hk.rebind("PageCraft", "imgfix-reload", "alt+shift+z");
assert.equal(busEvents.length, 1, "rebind must notify subscribers");
assert.equal(busEvents[0].combo, "Alt+Shift+Z");

// Old combo Alt+R must NOT fire anymore
for (const fn of hkDocListeners.get("keydown") || []) {
  fn(new FakeEvent("keydown", { key: "r", altKey: true }));
}
assert.equal(hits, 1, "old combo Alt+R must not fire after live rebind");

// New combo Alt+Shift+Z MUST fire
for (const fn of hkDocListeners.get("keydown") || []) {
  fn(new FakeEvent("keydown", { key: "Z", altKey: true, shiftKey: true }));
}
assert.equal(hits, 2, "new combo Alt+Shift+Z must fire immediately");

// Conflict detection against suite catalog
const conflicts = hk.findConflicts("Alt+L", "PageCraft", "imgfix-reload");
assert.equal(conflicts.length, 1, "findConflicts must detect LinkMasterΨ Alt+L in suite catalog");
assert.equal(conflicts[0].script, "LinkMasterΨ");

// Rebind sibling script via broker & verify getEffectiveCombo reflects it
hk.rebind("LinkMasterΨ", "Alt+L", "Alt+Shift+L");
assert.equal(hk.getEffectiveCombo("LinkMasterΨ", "Alt+L", "Alt+L"), "Alt+Shift+L");

// Export -> resetAll -> Import round-trip
const exported = hk.exportOverrides();
hk.resetAll();
assert.equal(hk.getEffectiveCombo("LinkMasterΨ", "Alt+L", "Alt+L"), "Alt+L", "resetAll restores sibling default");
hk.importOverrides(exported);
assert.equal(hk.getEffectiveCombo("LinkMasterΨ", "Alt+L", "Alt+L"), "Alt+Shift+L", "importOverrides restores sibling override");

// Disable (empty string)
hk.rebind("PageCraft", "imgfix-reload", "");
for (const fn of hkDocListeners.get("keydown") || []) {
  fn(new FakeEvent("keydown", { key: "Z", altKey: true, shiftKey: true }));
}
assert.equal(hits, 2, "disabled binding must not fire");

unsub();
// 3. Verify bus.matchesEvent live matching for Wave A scripts + dist wiring parity
assert.equal(typeof bus.matchesEvent, "function", "realm bus must expose matchesEvent");
assert.equal(
  hk.matchesEvent(new FakeEvent("keydown", { key: "r", altKey: true, shiftKey: true }), "Recon", "Alt+Shift+R", "Alt+Shift+R"),
  true,
  "matchesEvent matches Wave A default Alt+Shift+R"
);
hk.rebind("Recon", "Alt+Shift+R", "Alt+Shift+Q");
assert.equal(
  hk.matchesEvent(new FakeEvent("keydown", { key: "r", altKey: true, shiftKey: true }), "Recon", "Alt+Shift+R", "Alt+Shift+R"),
  false,
  "matchesEvent rejects old Alt+Shift+R after rebind"
);
assert.equal(
  hk.matchesEvent(new FakeEvent("keydown", { key: "q", altKey: true, shiftKey: true }), "Recon", "Alt+Shift+R", "Alt+Shift+R"),
  true,
  "matchesEvent matches new Alt+Shift+Q after rebind"
);
hk.rebind("Recon", "Alt+Shift+R", "");
assert.equal(
  hk.matchesEvent(new FakeEvent("keydown", { key: "q", altKey: true, shiftKey: true }), "Recon", "Alt+Shift+R", "Alt+Shift+R"),
  false,
  "matchesEvent returns false when binding is disabled"
);

const WAVE_A_FILES = [
  "4ndr0tools - LinkMasterΨ.user.js",
  "4ndr0tools - Recon.user.js",
  "4ndr0tools - Website Control Panel.user.js",
  "4ndr0tools - Maximize_Any_Media.user.js",
  "4ndr0tools - ModelSearch.user.js",
  "4ndr0tools - Instagram++.user.js",
  "4ndr0tools - Blob2URL.user.js",
  "4ndr0tools - Hailuo++.user.js",
  "4ndr0tools - Akasha Silence.user.js",
  "4ndr0tools - YouTubeEmbedRedirectButton.user.js",
];
for (const f of WAVE_A_FILES) {
  const txt = fs.readFileSync(path.join(ROOT, "dist", f), "utf8");
  assert.ok(txt.includes("__4NDR0_HOTKEY_BUS__"), `${f} must wire __4NDR0_HOTKEY_BUS__`);
  assert.ok(txt.includes("matchesEvent"), `${f} must use bus.matchesEvent`);
}

const WAVE_B_FILES = [
  "4ndr0tools - Prompt Master.user.js",
  "4ndr0tools - YouTube Playlist Master.user.js",
  "4ndr0tools - GooglePhotosandDrive++.user.js",
  "4ndr0tools - Bunkr++.user.js",
  "4ndr0tools - YandexImageSearch++.user.js",
];
for (const f of WAVE_B_FILES) {
  const txt = fs.readFileSync(path.join(ROOT, "dist", f), "utf8");
  assert.ok(txt.includes("__4NDR0_HOTKEY_BUS__"), `${f} must wire __4NDR0_HOTKEY_BUS__`);
  assert.ok(txt.includes("matchesEvent"), `${f} must use bus.matchesEvent`);
}

const WAVE_C_FILES = [
  "4ndr0tools - Media Player Controller.user.js",
];
for (const f of WAVE_C_FILES) {
  const txt = fs.readFileSync(path.join(ROOT, "dist", f), "utf8");
  assert.ok(txt.includes("__4NDR0_HOTKEY_BUS__"), `${f} must wire __4NDR0_HOTKEY_BUS__`);
  assert.ok(txt.includes("matchesEvent"), `${f} must use bus.matchesEvent`);
}

// PF-005 hot-path cache verification: 50 consecutive matchesEvent + bus.getOverrides calls must execute 0 extra GM_getValue reads
const callsBeforeHotLoop = gmGetCalls;
for (let i = 0; i < 50; i++) {
  bus.getOverrides();
  bus.matchesEvent(new FakeEvent("keydown", { key: "m", altKey: true }), "Media Player Controller", "Alt+M", "Alt+M");
}
assert.equal(gmGetCalls, callsBeforeHotLoop, "hot-path overridesCache must avoid GM_getValue reads per keydown");
assert.equal(bus.getOverrides(), bus.getOverrides(), "bus.getOverrides must return stable frozen overridesSnapshot between writes");

// Cross-layout Alt+<letter> e.code fallback (macOS Option+M -> 'µ', AltGr Dead key -> 'Dead')
assert.equal(
  bus.matchesEvent(new FakeEvent("keydown", { key: "µ", code: "KeyM", altKey: true }), "Media Player Controller", "Alt+M", "Alt+M"),
  true,
  "Alt+M composed glyph 'µ' with code KeyM must match Alt+M"
);
assert.equal(
  bus.matchesEvent(new FakeEvent("keydown", { key: "Dead", code: "KeyS", altKey: true }), "ModelSearch", "Alt+S", "Alt+S"),
  true,
  "Alt+S Dead key with code KeyS must match Alt+S"
);

// 4. Round 13 single-embedder authority invariant (H-1): the broker module must
//    ship in exactly ONE dist installable — the KEYS-tab catalog holder. The realm
//    bus is first-installer-wins and the override table persists in the embedding
//    script's per-script GM namespace, so a second embedder would silently strand
//    KEYS-tab rebinds. tools/build.mjs guards this fail-closed at build time; this
//    block asserts the invariant holds on the delivered bytes.
{
  const distDir = path.join(ROOT, "dist");
  const embedders = [];
  for (const f of fs.readdirSync(distDir)) {
    if (!f.endsWith(".user.js")) continue;
    const txt = fs.readFileSync(path.join(distDir, f), "utf8");
    if (txt.includes("collision-aware suite keybind broker")) embedders.push(f);
  }
  assert.equal(embedders.length, 1, `kernel/hotkeys.js must ship in exactly one installable (found: ${embedders.join(", ") || "none"}) — single-embedder authority contract (Round 13 H-1)`);
  assert.ok(embedders[0].includes("PageCraft"), `the hotkeys broker embedder must be the KEYS-tab catalog holder (found: ${embedders[0]})`);
  const embedderSrc = fs.readFileSync(path.join(distDir, embedders[0]), "utf8");
  assert.ok(!/\bfunction\s+getCatalog\s*\(|\bgetCatalog\s*[,:]/.test(embedderSrc), "dead export getCatalog (zero consumers, Round 13 census) must not ship as code in dist (prose references in the v2.1 header comment are documentation, not surface)");
}

// 5. Round 13 H-2 editable-context guarantee on the bus path: typing never
//    triggers — matchesEvent must refuse events targeted at INPUT/TEXTAREA/
//    SELECT/contentEditable unless the caller opts in with allowInEditable.
//    (The 070c466 Alt+code fallback made Option/Alt-composed glyphs like 'µ'
//    synthesize matching combos — before this guard those fired while typing.)
assert.equal(
  bus.matchesEvent(new FakeEvent("keydown", { key: "µ", code: "KeyM", altKey: true, target: { tagName: "INPUT" } }), "Media Player Controller", "Alt+M", "Alt+M"),
  false,
  "Alt+M composed glyph typed inside an INPUT must NOT fire (typing never triggers)"
);
assert.equal(
  bus.matchesEvent(new FakeEvent("keydown", { key: "m", altKey: true, target: { tagName: "TEXTAREA" } }), "Media Player Controller", "Alt+M", "Alt+M"),
  false,
  "plain Alt+M inside a TEXTAREA must NOT fire via the bus path"
);
assert.equal(
  bus.matchesEvent(new FakeEvent("keydown", { key: "m", altKey: true, target: { tagName: "TEXTAREA" } }), "Media Player Controller", "Alt+M", "Alt+M", { allowInEditable: true }),
  true,
  "allowInEditable opt-in must re-enable matching inside editables"
);
assert.equal(
  bus.matchesEvent(new FakeEvent("keydown", { key: "m", altKey: true, target: { isContentEditable: true } }), "Media Player Controller", "Alt+M", "Alt+M"),
  false,
  "contentEditable targets are guarded too"
);
assert.equal(
  bus.matchesEvent(new FakeEvent("keydown", { key: "m", altKey: true }), "Media Player Controller", "Alt+M", "Alt+M"),
  true,
  "non-editable targets keep matching (regression guard)"
);

// 6. Round 14 R14-2: register() idempotency — re-registering same (script, id) must
//    detach the prior handler so stale closures never remain stuck at bindings[combo][0].
{
  let firstFired = 0;
  let secondFired = 0;
  hk.register("Alt+Shift+F9", () => { firstFired++; }, { script: "IdemTest", id: "idem-action" });
  const unreg2 = hk.register("Alt+Shift+F9", () => { secondFired++; }, { script: "IdemTest", id: "idem-action" });
  const sameCombo = hk.listBindings().filter((b) => b.script === "IdemTest" && b.id === "idem-action");
  assert.equal(sameCombo.length, 1, "re-registering same (script, id) must keep exactly 1 live binding");
  for (const fn of (hkDocListeners.get("keydown") || [])) {
    fn(new FakeEvent("keydown", { key: "F9", altKey: true, shiftKey: true }));
  }
  assert.equal(firstFired, 0, "stale overwritten handler must NOT fire");
  assert.equal(secondFired, 1, "replacement handler must fire");
  unreg2();
}

// 7. Round 14 R14-3: reset() restores announced-only defaultCombo when not in registry/catalog
{
  hk.announce({ script: "AnnouncedOnly", id: "live-act", defaultCombo: "Alt+Shift+Q", scope: "fixed" });
  hk.rebind("AnnouncedOnly", "live-act", "Ctrl+Shift+Q");
  const restored = hk.reset("AnnouncedOnly", "live-act");
  assert.equal(restored, "Alt+Shift+Q", "reset() must restore defaultCombo from announced table");
}

// 8. Round 14 R14-4 & R14-5: open Shadow-DOM composedPath()[0] editable guard + IME isComposing guard
{
  const shadowEv = new FakeEvent("keydown", {
    key: "m",
    altKey: true,
    target: { tagName: "DIV" },
    composedPath: [{ tagName: "INPUT" }, { tagName: "DIV" }],
  });
  assert.equal(
    bus.matchesEvent(shadowEv, "Media Player Controller", "Alt+M", "Alt+M"),
    false,
    "open Shadow-DOM INPUT in composedPath()[0] must be blocked by matchesEvent"
  );
  assert.equal(
    bus.matchesEvent(shadowEv, "Media Player Controller", "Alt+M", "Alt+M", { allowInEditable: true }),
    true,
    "allowInEditable must still opt in for Shadow-DOM INPUT events"
  );
  assert.equal(
    bus.matchesEvent(new FakeEvent("keydown", { key: "m", altKey: true, isComposing: true }), "Media Player Controller", "Alt+M", "Alt+M"),
    false,
    "IME isComposing events must never trigger matchesEvent"
  );
  // Prototype-pollution & malformed-value hardening in importOverrides()
  const imported = hk.importOverrides({
    "__proto__::bad": "Alt+X",
    "constructor::bad": "Alt+Y",
    "ValidScript::badVal": 12345,
    "ValidScript::ok": "Alt+K",
  });
  assert.equal(Object.prototype.hasOwnProperty.call(imported, "__proto__::bad"), false, "importOverrides must reject __proto__ keys");
  assert.equal(Object.prototype.hasOwnProperty.call(imported, "ValidScript::badVal"), false, "importOverrides must reject non-string values");
  assert.equal(imported["ValidScript::ok"], "Alt+K", "importOverrides must keep valid entries");
  hk.resetAll();
}

// 9. Round 14 R14-1 & R14-6: delivered-bytes parity for allowInEditable opt-ins and Bunkr++ dead-var removal
{
  const pmDist = fs.readFileSync(path.join(ROOT, "dist", "4ndr0tools - Prompt Master.user.js"), "utf8");
  assert.ok(pmDist.includes('matchesEvent(e, "Prompt Master", _pmMeta[0], _pmMeta[1], { allowInEditable: true })'), "Prompt Master must pass allowInEditable: true for prompt-box shortcuts");
  const mamDist = fs.readFileSync(path.join(ROOT, "dist", "4ndr0tools - Maximize_Any_Media.user.js"), "utf8");
  assert.ok(mamDist.includes('matchesEvent(e, "Maximize_Any_Media", "Alt+Shift+M", "Alt+Shift+M", { allowInEditable: true })'), "Maximize_Any_Media must pass allowInEditable: true for Alt+Shift+M");
  const mpcDist = fs.readFileSync(path.join(ROOT, "dist", "4ndr0tools - Media Player Controller.user.js"), "utf8");
  assert.ok(mpcDist.includes("matchesEvent(e, 'Media Player Controller', 'Alt+M', 'Alt+M', { allowInEditable: true })"), "Media Player Controller must pass allowInEditable: true for Alt+M HUD toggle");
  const bkDist = fs.readFileSync(path.join(ROOT, "dist", "4ndr0tools - Bunkr++.user.js"), "utf8");
  assert.ok(!bkDist.includes("_bkAction"), "Bunkr++ dead variable _bkAction must not ship in dist");
}

// 10. Round 15 R15-3 & R15-4: importOverrides non-wipe guard + multi-handler collision dispatch + PageCraft KEYS live subscribe
{
  // Non-empty payload with zero valid script::id entries must throw instead of wiping existing overrides
  hk.rebind("LinkMasterΨ", "Alt+L", "Alt+Shift+L");
  assert.throws(
    () => hk.importOverrides({ unrelated: "foo", "__proto__::x": "Alt+X" }),
    /no valid script::id overrides/,
    "importOverrides must reject non-empty payloads with 0 valid script::id keys instead of wiping overrides"
  );
  assert.equal(hk.getEffectiveCombo("LinkMasterΨ", "Alt+L", "Alt+L"), "Alt+Shift+L", "existing overrides must remain intact after rejected import");
  hk.resetAll();

  // Multi-handler collision dispatch: both colliding handlers on the same combo must fire (matching register() warning contract)
  let hA = 0, hB = 0;
  const uA = hk.register("Alt+Shift+F10", () => { hA++; }, { script: "CollideA", id: "act-a" });
  const uB = hk.register("Alt+Shift+F10", () => { hB++; }, { script: "CollideB", id: "act-b" });
  for (const fn of (hkDocListeners.get("keydown") || [])) {
    fn(new FakeEvent("keydown", { key: "F10", altKey: true, shiftKey: true }));
  }
  assert.equal(hA, 1, "first colliding handler must fire");
  assert.equal(hB, 1, "second colliding handler must also fire (no silent drop)");
  uA(); uB();

  // PageCraft KEYS tab live-subscribe + imported count toast
  const pcDistLatest = fs.readFileSync(DIST_FILE, "utf8");
  assert.ok(pcDistLatest.includes("Imported ${count} keybind override(s)"), "PageCraft KEYS import toast must report imported count");
  assert.ok(pcDistLatest.includes("const unsubKeys = Ψ.hotkeys.subscribe("), "PageCraft KEYS tab must subscribe to live hotkey updates");
}

console.log("HOTKEYS BROKER TEST: ALL PASS (73 assertions)");
