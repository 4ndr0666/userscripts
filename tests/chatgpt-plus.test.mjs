#!/usr/bin/env node
/**
 * tests/chatgpt-plus.test.mjs — Isolated Unit & E2E Integration Suite for 4ndr0tools - ChatGPT++ (v1.12.0)
 * Validates 2026 ChatGPT DOM selectors (__composer-pill, menuitemradio, data-composer-input,
 * data-message-model-slug, React Fiber recommit), GPT-5.6 protocol lock (/backend-api/f/conversation,
 * /backend-api/conversation/init, /backend-api/models, /backend-api/settings/user_last_used_model_config),
 * idempotency, usage limits, held attachments, clarification replies, and cleanup timers.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DIST_FILE = path.join(ROOT, "dist", "4ndr0tools - ChatGPT++.user.js");
const src = fs.readFileSync(DIST_FILE, "utf8");

function makeEl(tag, attrs = {}, text = "") {
  const listeners = new Map();
  const children = [];
  const classSet = new Set(String(attrs.class || "").split(/\s+/).filter(Boolean));
  const el = {
    tagName: String(tag || "div").toUpperCase(),
    id: attrs.id || "",
    type: attrs.type || "",
    value: attrs.value || "",
    checked: !!attrs.checked,
    disabled: false,
    textContent: text,
    innerHTML: "",
    style: { cssText: "" },
    dataset: {},
    files: [],
    parentElement: null,
    _attrs: { ...attrs },
    _children: children,
    _visible: attrs._visible !== false,
    _clicked: 0,
    classList: {
      add: (...c) => c.forEach((x) => classSet.add(x)),
      remove: (...c) => c.forEach((x) => classSet.delete(x)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classSet.has(c)) classSet.delete(c); else classSet.add(c);
        } else if (force) classSet.add(c); else classSet.delete(c);
      },
      contains: (c) => classSet.has(c),
    },
    getAttribute(k) {
      if (k === "class") return [...classSet].join(" ");
      return k in this._attrs ? this._attrs[k] : null;
    },
    setAttribute(k, v) { this._attrs[k] = String(v); },
    getClientRects() { return this._visible ? [{ width: 40, height: 24 }] : []; },
    appendChild(child) {
      if (child) { child.parentElement = this; children.push(child); }
      return child;
    },
    replaceChildren(...nodes) {
      children.length = 0;
      for (const n of nodes) this.appendChild(n);
    },
    contains(target) {
      if (target === this) return true;
      return children.some((c) => c && typeof c.contains === "function" && c.contains(target));
    },
    closest(sel) {
      let cur = this.parentElement;
      while (cur) {
        if (sel === 'form' && cur.tagName === 'FORM') return cur;
        cur = cur.parentElement;
      }
      return null;
    },
    focus() {},
    click() { this._clicked += 1; },
    addEventListener(ev, fn) {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev).push(fn);
    },
    dispatchEvent(ev) {
      const fns = listeners.get(ev.type) || [];
      for (const fn of fns) fn(ev);
    },
    attachShadow() {
      const shadowElements = new Map();
      const mkShadowEl = (sel) => {
        if (!shadowElements.has(sel)) {
          const e = makeEl(sel.startsWith("#") ? "input" : "div");
          e.selectedOptions = [{ textContent: "" }];
          shadowElements.set(sel, e);
        }
        return shadowElements.get(sel);
      };
      return {
        innerHTML: "",
        querySelector: (sel) => mkShadowEl(sel),
        querySelectorAll(sel) {
      if (sel === 'button') return children.filter((c) => c.tagName === 'BUTTON');
      if (sel.includes('button[type="submit"]')) return children.filter((c) => c.tagName === 'BUTTON' && (c.type === 'submit' || c.getAttribute('type') === 'submit'));
      return [];
    },
        addEventListener: () => {},
      };
    },
    querySelector(sel) {
      if (sel === "span.truncate") {
        return children.find((c) => c.classList && c.classList.contains("truncate")) || null;
      }
      return null;
    },
    querySelectorAll(sel) {
      if (sel === 'button') return children.filter((c) => c.tagName === 'BUTTON');
      if (sel.includes('button[type="submit"]')) return children.filter((c) => c.tagName === 'BUTTON' && (c.type === 'submit' || c.getAttribute('type') === 'submit'));
      return [];
    },
  };
  return el;
}

function createHarness({ initialStorage = {}, domRegistry = {}, mockFetchImpl = null, realTimers = false } = {}) {
  const storage = new Map(Object.entries(initialStorage));
  const localStorage = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => { storage.set(k, String(v)); },
    removeItem: (k) => { storage.delete(k); },
  };
  const winListeners = {};
  const docListeners = {};
  const intervals = [];
  const clearedIntervals = [];
  const timeouts = [];
  let cookieJar = "";
  let observerDisconnected = false;

  const queryMatches = (selector) => {
    const out = [];
    for (const [key, nodes] of Object.entries(domRegistry)) {
      if (selector.includes(key)) out.push(...nodes);
    }
    return [...new Set(out)];
  };

  const body = makeEl("body");
  const doc = {
    readyState: "complete",
    hidden: false,
    body,
    activeElement: null,
    get cookie() { return cookieJar; },
    set cookie(v) { cookieJar = String(v); },
    getElementById: () => null,
    createElement: (tag) => makeEl(tag),
    querySelector: (sel) => queryMatches(sel)[0] || null,
    querySelectorAll: (sel) => queryMatches(sel),
    addEventListener: (ev, fn) => { docListeners[ev] = fn; },
    execCommand: () => true,
  };

  const fetchCalls = [];
  const baseFetch = async (input, init = {}) => {
    fetchCalls.push({ input, init });
    if (mockFetchImpl) return mockFetchImpl(input, init);
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } });
  };

  class MockMutationObserver {
    constructor(cb) { this.cb = cb; }
    observe() {}
    disconnect() { observerDisconnected = true; }
  }

  class MockOption {
    constructor(text, value) { this.text = text; this.textContent = text; this.value = value; }
  }

  const sandbox = {
    console: { log: () => {}, warn: () => {}, error: () => {} },
    location: { href: "https://chatgpt.com/c/11111111-2222-3333-4444-555555555555", pathname: "/c/11111111-2222-3333-4444-555555555555" },
    navigator: { language: "en-US" },
    document: doc,
    localStorage,
    URL,
    Request,
    Response,
    Headers,
    TextDecoder,
    ReadableStream,
    Option: MockOption,
    MutationObserver: MockMutationObserver,
    CSS: { escape: (s) => String(s) },
    Event: class Event { constructor(type, opts) { this.type = type; Object.assign(this, opts); } },
    InputEvent: class InputEvent { constructor(type, opts) { this.type = type; Object.assign(this, opts); } },
    setTimeout: (fn, ms) => { if (realTimers) return globalThis.setTimeout(fn, Math.min(ms || 0, 10)); const id = timeouts.length + 1; timeouts.push({ id, fn, ms }); return id; },
    clearTimeout: (id) => { if (realTimers) globalThis.clearTimeout(id); },
    setInterval: (fn, ms) => { const id = intervals.length + 1; intervals.push({ id, fn, ms }); return id; },
    clearInterval: (id) => { clearedIntervals.push(id); },
    addEventListener: (ev, fn) => { winListeners[ev] = fn; },
    fetch: baseFetch,
    open: () => {},
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.unsafeWindow = sandbox;

  vm.createContext(sandbox);
  vm.runInContext(src, sandbox, { filename: "4ndr0tools - ChatGPT++.user.js", timeout: 15000 });

  return {
    sandbox,
    api: sandbox.__bulkimgApi,
    storage,
    fetchCalls,
    winListeners,
    doc,
    getCookie: () => cookieJar,
    isObserverDisconnected: () => observerDisconnected,
    intervals,
    clearedIntervals,
  };
}

let passed = 0;
function test(name, fn) {
  return Promise.resolve().then(fn).then(
    () => { passed += 1; console.log(`  ✓ ${name}`); },
    (err) => { console.error(`  ✗ ${name}: ${err.stack || err.message}`); process.exitCode = 1; }
  );
}

console.log("── tests/chatgpt-plus.test.mjs (v1.12.0) ──────────────────────────");

await test("1. Isolated pure helpers (IDs, escaping, reset ISO, assetExt, effort normalization)", () => {
  const { api } = createHarness();
  assert.equal(api.VERSION, "1.12.0");
  assert.equal(api.projectIdOf("/g/g-p-6af8b01abd548191a09277a2c3a6f0bc-images/c/11111111-2222-3333-4444-555555555555"), "g-p-6af8b01abd548191a09277a2c3a6f0bc-images");
  assert.equal(api.baseProjectIdOf("g-p-6af8b01abd548191a09277a2c3a6f0bc-images"), "g-p-6af8b01abd548191a09277a2c3a6f0bc");
  assert.equal(api.convIdOf("/c/11111111-2222-3333-4444-555555555555"), "11111111-2222-3333-4444-555555555555");
  assert.equal(api.assetExt("https://cdn.example/img.webp?sig=abc"), "webp");
  assert.equal(api.assetExt("https://cdn.example/noext"), "png");
  assert.equal(api.esc('<img src="x" onerror=\'y\'>&'), "&lt;img src=&quot;x&quot; onerror=&#39;y&#39;&gt;&amp;");
  assert.equal(api.normalizeEffortValue("Extra High"), "extended");
  assert.equal(api.normalizeEffortValue("Light"), "low");
  assert.equal(api.normalizeEffortValue("Max"), "max");
  assert.equal(api.getAlternatePinned56Slug("gpt-5-6-thinking"), "gpt-5-6");
  assert.equal(api.getAlternatePinned56Slug("gpt-5-6"), "gpt-5-6-thinking");
  assert.ok(api.normalizeResetIso(3600).endsWith("Z"));
});

await test("2. resolvePinnedModel56 handles live 5.6 presets AND retired/omitted 5.6 fallback", () => {
  const { api } = createHarness();
  // Case A: retired/omitted from /backend-api/models
  const fallback = api.resolvePinnedModel56([], "Extra High");
  assert.equal(fallback.slug, "gpt-5-6-thinking");
  assert.equal(fallback.effortSlug, "extended");
  // Case B: present in /backend-api/models with multiple presets
  const liveVersions = [
    { id: "gpt-6", name: "GPT-6 Sol", slugs: ["gpt-6"], presets: [{ title: "Medium", model: "gpt-6", effort: "medium" }] },
    {
      id: "gpt-5-6-sol",
      name: "GPT-5.6 Sol",
      slugs: ["gpt-5-6", "gpt-5-6-thinking"],
      presets: [
        { title: "High", model: "gpt-5-6-thinking", effort: "high" },
        { title: "Max", model: "gpt-5-6-thinking", effort: "max" },
      ],
    },
  ];
  const matched = api.resolvePinnedModel56(liveVersions, "Max");
  assert.equal(matched.version, "gpt-5-6-sol");
  assert.equal(matched.slug, "gpt-5-6-thinking");
  assert.equal(matched.effortSlug, "max");
});

await test("3. Current 2026 DOM selectors (__composer-pill, open Radix guard, data-message-model-slug, menuitemradio)", () => {
  const pill = makeEl("button", { class: "__composer-pill __composer-pill--neutral", "aria-haspopup": "menu", "aria-expanded": "false", "data-state": "closed" });
  const trunc = makeEl("span", { class: "truncate" }, "5.6High");
  pill.appendChild(trunc);

  const msgNode = makeEl("div", { "data-message-model-slug": "gpt-5-6-thinking" });
  const radio56 = makeEl("div", { role: "menuitemradio", "aria-checked": "false" }, "GPT-5.6 Sol");

  const { api } = createHarness({
    domRegistry: {
      "__composer-pill": [pill],
      "data-message-model-slug": [msgNode],
      "menuitemradio": [radio56],
    },
  });

  const read = api.readActiveDomModel();
  assert.equal(read.label, "5.6High");
  assert.equal(read.messageSlug, "gpt-5-6-thinking");
  assert.equal(read.is56, true);

  // Open Radix popover state must skip label readback (button text becomes localized "推理強度")
  pill.setAttribute("aria-expanded", "true");
  trunc.textContent = "推理強度";
  const readOpen = api.readActiveDomModel();
  assert.equal(readOpen.label, "");

  // ensureDomModel56 clicks unchecked menuitemradio once, then respects aria-checked="true"
  const res1 = api.ensureDomModel56("gpt-5-6-thinking", "high");
  assert.equal(res1.clickedMenuItem, true);
  assert.equal(radio56._clicked, 1);

  radio56.setAttribute("aria-checked", "true");
  const res2 = api.ensureDomModel56("gpt-5-6-thinking", "high");
  assert.equal(res2.clickedMenuItem, false);
  assert.equal(radio56._clicked, 1);
});

await test("4. React Fiber recommitComposerModelViaFiber updates selectedModel idempotently", () => {
  const editor = makeEl("div", { contenteditable: "true", role: "textbox" });
  const calls = [];
  const fiberProps = {
    conversationId: "local-chatgpt:abc",
    selectedModel: { slug: "gpt-6", thinkingEffort: "medium" },
    onModelChange(next) {
      calls.push(next);
      this.selectedModel = next;
    },
  };
  editor.__reactFiber$test123 = {
    memoizedProps: {},
    return: { memoizedProps: fiberProps, return: null },
  };

  const { api } = createHarness({
    domRegistry: { "[data-composer-input]": [editor] },
  });

  const first = api.recommitComposerModelViaFiber("gpt-5-6-thinking", "high");
  assert.equal(first.ok, true);
  assert.equal(first.via, "fiber-recommit");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].slug, "gpt-5-6-thinking");
  assert.equal(calls[0].thinkingEffort, "high");

  // Second call is strictly idempotent
  const second = api.recommitComposerModelViaFiber("gpt-5-6-thinking", "high");
  assert.equal(second.ok, true);
  assert.equal(second.via, "fiber-already-matched");
  assert.equal(calls.length, 1);
});

await test("5. E2E patchedFetch: /conversation/init, /models, PATCH user_last_used_model_config, /f/conversation lock + 404 retry + 429 guard", async () => {
  const calls = [];
  const { sandbox, api, storage, getCookie } = createHarness({
    initialStorage: {
      "bulkimg:settings": JSON.stringify({ modelSwitchMode: "pin-5.6", effort: "High" }),
    },
    mockFetchImpl: async (input, init) => {
      const url = typeof input === "string" ? input : input.url;
      calls.push({ url, method: init?.method || "GET", body: init?.body ? JSON.parse(init.body) : null });
      if (url.includes("/backend-api/conversation/init")) {
        return new Response(JSON.stringify({
          default_model_slug: "gpt-6",
          intended_default_model_slug: "gpt-6",
          limits_progress: [{ feature_name: "image_gen", remaining: 12, max: 50, reset_after: 1800 }],
        }), { status: 200, headers: { "content-type": "application/json" } });
      }
      if (url.includes("/backend-api/models")) {
        return new Response(JSON.stringify({
          versions: [{ id: "gpt-6", display_text_full: "GPT-6 Sol", enabled: true, slugs: ["gpt-6"], intelligence_presets: [] }],
          models: [{ slug: "gpt-6", title: "GPT-6 Sol", enabled: true, tags: [] }],
        }), { status: 200, headers: { "content-type": "application/json" } });
      }
      if (url.includes("/backend-api/settings/user_last_used_model_config")) {
        return new Response(JSON.stringify({ success: false, message: "Failed to meet eligibility criteria" }), { status: 200 });
      }
      if (url.includes("/backend-api/f/conversation")) {
        const b = JSON.parse(init.body);
        if (b.trigger404 && b.model === "gpt-5-6-thinking") {
          return new Response(JSON.stringify({ detail: "Model not found" }), { status: 404 });
        }
        if (b.trigger429) {
          return new Response(JSON.stringify({ detail: { type: "rate_limit", model_slug: "gpt-5-6-thinking", message: "Too many requests" } }), { status: 429 });
        }
        return new Response(JSON.stringify({ ok: true, model: b.model }), { status: 200 });
      }
      return new Response("{}", { status: 200 });
    },
  });

  // Startup immediately armed permanentOverride & synced localStorage/cookie
  assert.equal(api.getState().permanentOverride.pinnedSlug, "gpt-5-6-thinking");
  assert.ok(storage.get(api.CHATGPT_PICKER_STORAGE_KEY).includes("gpt-5-6-thinking"));
  assert.ok(getCookie().includes("gpt-5-6-thinking"));

  // A. POST /backend-api/conversation/init overrides outgoing requested_default_model & response default_model_slug
  const initRes = await sandbox.fetch("/backend-api/conversation/init", {
    method: "POST",
    body: JSON.stringify({ requested_default_model: "gpt-6" }),
  });
  const initJson = await initRes.json();
  assert.equal(calls[0].body.requested_default_model, "gpt-5-6-thinking");
  assert.equal(initJson.default_model_slug, "gpt-5-6-thinking");
  assert.equal(initJson.intended_default_model_slug, "gpt-5-6-thinking");
  assert.equal(api.getState().limits.imagesLeft, 12);

  // B. GET /backend-api/models injects synthetic GPT-5.6 when OpenAI hides it
  const modelsRes = await sandbox.fetch("/backend-api/models", { method: "GET" });
  const modelsJson = await modelsRes.json();
  assert.ok(modelsJson.versions.some((v) => v.id === "gpt-5-6-thinking"));
  assert.ok(modelsJson.models.some((m) => m.slug === "gpt-5-6-thinking"));

  // C. PATCH /backend-api/settings/user_last_used_model_config keeps local picker pinned to 5.6
  await sandbox.fetch("/backend-api/settings/user_last_used_model_config?model_slug=gpt-6&thinking_effort=medium", { method: "PATCH" });
  assert.ok(storage.get(api.CHATGPT_PICKER_STORAGE_KEY).includes("gpt-5-6-thinking"));

  // D. POST /backend-api/f/conversation rewrites gpt-6 -> gpt-5-6-thinking with one_off_model_override
  const convRes = await sandbox.fetch("/backend-api/f/conversation", {
    method: "POST",
    body: JSON.stringify({ model: "gpt-6", thinking_effort: "medium", messages: [] }),
  });
  const convJson = await convRes.json();
  assert.equal(convJson.model, "gpt-5-6-thinking");
  const lastConvCall = calls[calls.length - 1].body;
  assert.equal(lastConvCall.requested_default_model, "gpt-6");
  assert.equal(lastConvCall.one_off_model_override, true);
  assert.equal(lastConvCall.thinking_effort, "high");

  // E. 429 must NOT retry or downgrade to gpt-6
  const before429 = calls.length;
  const res429 = await sandbox.fetch("/backend-api/f/conversation", {
    method: "POST",
    body: JSON.stringify({ model: "gpt-6", trigger429: true, messages: [] }),
  });
  assert.equal(res429.status, 429);
  assert.equal(calls.length, before429 + 1);

  // F. 404 on gpt-5-6-thinking retries with alternate 5.6 slug (gpt-5-6), NEVER downgrades to gpt-6
  const res404 = await sandbox.fetch("/backend-api/f/conversation", {
    method: "POST",
    body: JSON.stringify({ model: "gpt-6", trigger404: true, messages: [] }),
  });
  const json404 = await res404.json();
  assert.equal(res404.status, 200);
  assert.equal(json404.model, "gpt-5-6");
});

await test("6. lockFor detects 5.6 rate-limit lock even when versions omits 5.6, and alternateModelOnFailure respects pin-5.6", async () => {
  const { api } = createHarness({
    initialStorage: { "bulkimg:settings": JSON.stringify({ modelSwitchMode: "pin-5.6", effort: "High" }) },
  });
  api.setTestState({
    versions: [],
    limits: { imagesLeft: 5, lockedModels: [{ slug: "gpt-5-6-thinking", until: "2026-12-05T00:00:00Z" }], notes: [], checkedOk: true },
  });
  const lock = api.lockFor("gpt-5-6", "");
  assert.ok(lock);
  assert.equal(lock.slug, "gpt-5-6-thinking");

  // alternateModelOnFailure with null settings still honors pin-5.6
  const alt = await api.alternateModelOnFailure(null, null);
  assert.equal(alt, null);
  assert.equal(api.getState().override.pinnedSlug, "gpt-5-6-thinking");
});

await test("7. Held attachments, clarification detection, thread traversal, and pagehide cleanup", () => {
  const { api, winListeners, isObserverDisconnected, clearedIntervals } = createHarness();
  api.setTestState({ holdEnabled: true });

  const body1 = {
    messages: [{
      author: { role: "user" },
      content: { content_type: "multimodal_text", parts: [{ content_type: "image_asset_pointer", asset_pointer: "sediment://file_123" }, "draw a cat"] },
      metadata: { attachments: [{ id: "file_123", name: "ref.png", mime_type: "image/png" }] },
    }],
  };
  assert.equal(api.captureAttachmentsFromBody(body1), true);
  assert.equal(api.getState().heldPointersCount, 1);

  const body2 = { messages: [{ author: { role: "user" }, content: { content_type: "text", parts: ["draw another"] } }] };
  assert.equal(api.injectHeldAttachmentsIntoBody(body2), true);
  assert.equal(body2.content, undefined);
  assert.equal(body2.messages[0].content.content_type, "multimodal_text");
  assert.equal(body2.messages[0].content.parts[0].asset_pointer, "sediment://file_123");
  // Idempotent on second call (already has pointer)
  assert.equal(api.injectHeldAttachmentsIntoBody(body2), false);

  api.removeHeldImageAt(0);
  assert.equal(api.getState().heldPointersCount, 0);

  // Clarification detection & reply
  assert.equal(api.isAssistantClarificationQuestion("How many panels would you like in the grid?"), true);
  assert.equal(api.isAssistantClarificationQuestion("This violates our content policy."), false);
  assert.ok(api.buildClarificationReply("How many panels?", "Go ahead.").includes("4-panel"));

  // Thread traversal (cycle-safe)
  const conv = {
    current_node: "n2",
    mapping: {
      n1: { parent: "n2", message: { id: "m1" } },
      n2: { parent: "n1", message: { id: "m2" } },
    },
  };
  assert.equal(api.thread(conv).length, 2);

  // pagehide cleanup disconnects observer & clears interval
  assert.equal(typeof winListeners.pagehide, "function");
  winListeners.pagehide();
  assert.equal(isObserverDisconnected(), true);
  assert.ok(clearedIntervals.length >= 1);
});


await test("8. Fiber recommit re-locks after React revert (no stale-cache lie) and throttles honestly on stuck no-op", () => {
  const editor = makeEl("div", { contenteditable: "true", role: "textbox" });
  const calls = [];
  const fiberProps = {
    conversationId: "local-chatgpt:revert-test",
    selectedModel: { slug: "gpt-6", thinkingEffort: "medium" },
    onModelChange(next) {
      calls.push(next);
      this.selectedModel = next;
    },
  };
  editor.__reactFiber$rev = { memoizedProps: {}, return: { memoizedProps: fiberProps, return: null } };
  const { api } = createHarness({ domRegistry: { "[data-composer-input]": [editor] } });

  const r1 = api.recommitComposerModelViaFiber("gpt-5-6-thinking", "high");
  assert.equal(r1.ok, true);
  assert.equal(r1.via, "fiber-recommit");
  assert.equal(calls.length, 1);

  // Confirm matched state clears attempt counter
  const r2 = api.recommitComposerModelViaFiber("gpt-5-6-thinking", "high");
  assert.equal(r2.via, "fiber-already-matched");

  // Simulate ChatGPT server sync reverting React state back to gpt-6
  fiberProps.selectedModel = { slug: "gpt-6", thinkingEffort: "medium" };
  const r3 = api.recommitComposerModelViaFiber("gpt-5-6-thinking", "high");
  assert.equal(r3.ok, true);
  assert.equal(r3.via, "fiber-recommit");
  assert.equal(calls.length, 2);
  assert.equal(fiberProps.selectedModel.slug, "gpt-5-6-thinking");
  assert.equal(api.recommitComposerModelViaFiber("gpt-5-6-thinking", "high").via, "fiber-already-matched");

  // Simulate broken/no-op onModelChange: must throttle after 3 attempts with ok:false (never lie ok:true)
  fiberProps.selectedModel = { slug: "gpt-6", thinkingEffort: "medium" };
  fiberProps.onModelChange = () => {};
  assert.equal(api.recommitComposerModelViaFiber("gpt-5-6-thinking", "high").via, "fiber-recommit");
  assert.equal(api.recommitComposerModelViaFiber("gpt-5-6-thinking", "high").via, "fiber-recommit");
  assert.equal(api.recommitComposerModelViaFiber("gpt-5-6-thinking", "high").via, "fiber-recommit");
  const throttled = api.recommitComposerModelViaFiber("gpt-5-6-thinking", "high");
  assert.equal(throttled.ok, false);
  assert.equal(throttled.via, "fiber-throttled");
});

await test("9. patchedFetch rewrites Request-object POSTs and server-side PATCH user_last_used_model_config query", async () => {
  const seen = [];
  const { sandbox } = createHarness({
    initialStorage: {
      "bulkimg:settings": JSON.stringify({ modelSwitchMode: "pin-5.6", effort: "High" }),
    },
    mockFetchImpl: async (input, init) => {
      const url = typeof input === "string" ? input : input.url;
      const body = init && typeof init.body === "string" ? JSON.parse(init.body) : null;
      seen.push({ url, method: (init && init.method) || (input && input.method) || "GET", body });
      return new Response(JSON.stringify({ ok: true, model: body?.model || null }), { status: 200, headers: { "content-type": "application/json" } });
    },
  });

  // A. Request object without init must still have body rewritten to gpt-5-6-thinking
  const req = new Request("https://chatgpt.com/backend-api/f/conversation", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model: "gpt-6", thinking_effort: "medium", messages: [] }),
  });
  const res = await sandbox.fetch(req);
  const data = await res.json();
  assert.equal(data.model, "gpt-5-6-thinking");
  assert.equal(seen[0].body.requested_default_model, "gpt-6");
  assert.equal(seen[0].body.one_off_model_override, true);
  assert.equal(seen[0].body.thinking_effort, "high");

  // B. PATCH user_last_used_model_config rewrites server-bound model_slug & thinking_effort
  await sandbox.fetch("/backend-api/settings/user_last_used_model_config?model_slug=gpt-6&thinking_effort=medium", { method: "PATCH" });
  const patchCall = seen[seen.length - 1];
  assert.ok(patchCall.url.includes("model_slug=gpt-5-6-thinking"), `expected rewritten model_slug, got ${patchCall.url}`);
  assert.ok(patchCall.url.includes("thinking_effort=high"), `expected rewritten thinking_effort, got ${patchCall.url}`);
});

await test("10. Passive SSE text/event-stream observer tracks active stream, [DONE], convId, and inline rate limits", async () => {
  const convUuid = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
  const sseChunks = [
    `data: {"conversation_id":"${convUuid}","v":"delta1"}\n\n`,
    `data: {"error":{"type":"rate_limit","model_slug":"gpt-5-6-thinking","message":"Image rate limit reached"}}\n\n`,
    `data: [DONE]\n\n`,
  ];
  const { sandbox, api } = createHarness({
    mockFetchImpl: async () => {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        start(controller) {
          for (const c of sseChunks) controller.enqueue(encoder.encode(c));
          controller.close();
        },
      });
      return new Response(stream, { status: 200, headers: { "content-type": "text/event-stream" } });
    },
  });

  const res = await sandbox.fetch("/backend-api/f/conversation", {
    method: "POST",
    body: JSON.stringify({ model: "gpt-5-6-thinking", messages: [] }),
  });
  // Caller can still read its own untouched stream
  const callerText = await res.text();
  assert.ok(callerText.includes("[DONE]"));
  // Wait a microtask tick for passive observer to finish
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(api.isStreamActive(), false);
  assert.equal(api.getLastSseConvId(), convUuid);
  assert.equal(api.getState().limits.imagesLeft, 0);
  assert.ok(api.getState().limits.lockedModels.some((m) => m.slug === "gpt-5-6-thinking"));
});

await test("11. findComposerSendButton localized submit fallback, dismissRateLimitModal, and sendPrompt instant cancel", async () => {
  const form = makeEl("form");
  const editor = makeEl("div", { contenteditable: "true", role: "textbox" });
  const submitBtn = makeEl("button", { type: "submit" }, "送信");
  form.appendChild(editor);
  form.appendChild(submitBtn);

  const rlDialog = makeEl("div", { role: "dialog" }, "Too many requests in 1 hour. Try again later.");
  const gotItBtn = makeEl("button", {}, "Got it");
  rlDialog.appendChild(gotItBtn);

  const otherDialog = makeEl("div", { role: "dialog" }, "Settings");
  const closeBtn = makeEl("button", {}, "Close");
  otherDialog.appendChild(closeBtn);

  const { api } = createHarness({
    domRegistry: {
      "[data-composer-input]": [editor],
      '[role="dialog"]': [otherDialog, rlDialog],
    },
  });

  assert.equal(api.findComposerSendButton(), submitBtn);
  assert.equal(api.dismissRateLimitModal(), true);
  assert.equal(gotItBtn._clicked, 1);
  assert.equal(closeBtn._clicked, 0);

  // sendPrompt respects immediate cancellation without hanging
  const t0 = Date.now();
  const res = await api.sendPrompt("test prompt", () => true, true, true);
  assert.equal(res, null);
  assert.ok(Date.now() - t0 < 1000);
});

await test("12. api() retries once on 401 token rotation and backs off on transient 503 GETs (never POST)", async () => {
  let sessionCount = 0;
  let get401Calls = 0;
  let get503Calls = 0;
  let post503Calls = 0;
  const { api } = createHarness({
    realTimers: true,
    mockFetchImpl: async (url, init) => {
      if (String(url).includes("/api/auth/session")) {
        sessionCount += 1;
        return new Response(JSON.stringify({ accessToken: `tok_${sessionCount}` }), { status: 200 });
      }
      if (String(url).includes("/backend-api/test-401")) {
        get401Calls += 1;
        if (get401Calls === 1) return new Response("Unauthorized", { status: 401 });
        return new Response(JSON.stringify({ ok: true, auth: init.headers.Authorization }), { status: 200 });
      }
      if (String(url).includes("/backend-api/test-503-get")) {
        get503Calls += 1;
        if (get503Calls < 2) return new Response("Unavailable", { status: 503 });
        return new Response(JSON.stringify({ recovered: true }), { status: 200 });
      }
      if (String(url).includes("/backend-api/test-503-post")) {
        post503Calls += 1;
        return new Response("Unavailable", { status: 503 });
      }
      return new Response("{}", { status: 200 });
    },
  });

  const r401 = await api.api("/backend-api/test-401");
  assert.equal(r401.ok, true);
  assert.equal(r401.auth, "Bearer tok_2");
  assert.equal(get401Calls, 2);

  const r503 = await api.api("/backend-api/test-503-get");
  assert.equal(r503.recovered, true);
  assert.equal(get503Calls, 2);

  let postFailed = false;
  try {
    await api.api("/backend-api/test-503-post", { method: "POST", body: "{}" });
  } catch {
    postFailed = true;
  }
  assert.equal(postFailed, true);
  assert.equal(post503Calls, 1);
});

await test("13. extractPointerIdsFromMessage handles sediment://, query params, estuary/content?id=, and image_gen_async", () => {
  const { api } = createHarness();
  const msg = {
    content: {
      parts: [
        { content_type: "image_asset_pointer", asset_pointer: "sediment://file_abc123?sig=xyz" },
        { image_url: { url: "https://chatgpt.com/backend-api/estuary/content?id=file_est456&ts=1" } },
      ],
    },
    metadata: {
      image_gen_async: { file_id: "file-service://file_async789" },
    },
  };
  const ids = api.extractPointerIdsFromMessage(msg);
  assert.deepEqual([...ids], ["file_abc123", "file_est456", "file_async789"]);
});

if (process.exitCode && process.exitCode !== 0) {
  console.error("CHATGPT++ TEST SUITE: FAILED");
  process.exit(1);
}
console.log(`CHATGPT++ TEST SUITE: PASS (${passed}/13 suites)`);
