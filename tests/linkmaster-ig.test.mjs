#!/usr/bin/env node
/**
 * tests/linkmaster-ig.test.mjs
 * Isolated unit & behavioral regression suite for:
 *   src/4ndr0tools - LinkMasterΨ.user.js (v6.6.0 — Ψ IG Info API Resolver)
 */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC_PATH = path.join(ROOT, "src", "4ndr0tools - LinkMasterΨ.user.js");
const CODE = fs.readFileSync(SRC_PATH, "utf8");

function createSandbox(opts = {}) {
  const urlStr = opts.url || "https://www.instagram.com/p/B/";
  const u = new URL(urlStr);
  const scripts = (opts.scripts || []).map((s) => ({
    type: s.type || "",
    textContent: s.textContent || "",
    _attrs: {},
    hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this._attrs, k); },
    setAttribute(k, v) { this._attrs[k] = String(v); },
    getAttribute(k) { return this._attrs[k] || null; },
  }));

  const fetchCalls = [];
  const gmXhrCalls = [];

  class FakeNode {
    constructor(tag = "DIV") {
      this.nodeType = 1;
      this.tagName = String(tag).toUpperCase();
      this.id = "";
      this.className = "";
      this.style = {};
      this.children = [];
      this.childNodes = this.children;
      this.parentNode = null;
      this.textContent = "";
      this.value = "";
      this.disabled = false;
      this._attrs = {};
    }
    setAttribute(k, v) {
      this._attrs[k] = String(v);
      if (k === "id") this.id = String(v);
      if (k === "class") this.className = String(v);
    }
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this._attrs, k) ? this._attrs[k] : null; }
    hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this._attrs, k); }
    removeAttribute(k) { delete this._attrs[k]; }
    appendChild(child) {
      if (child && typeof child === "object") {
        child.parentNode = this;
        this.children.push(child);
      }
      return child;
    }
    replaceChildren(...nodes) {
      this.children = [];
      this.childNodes = this.children;
      for (const n of nodes) if (n != null) this.appendChild(n);
    }
    addEventListener() {}
    removeEventListener() {}
    querySelector() { return null; }
    querySelectorAll() { return []; }
    closest() { return null; }
    remove() {}
  }

  const body = new FakeNode("BODY");
  const head = new FakeNode("HEAD");
  const docEl = new FakeNode("HTML");
  docEl.outerHTML = "";

  const document = {
    readyState: "complete",
    location: {
      href: u.href,
      hostname: u.hostname,
      pathname: u.pathname,
      origin: u.origin,
      protocol: u.protocol,
      search: u.search,
      hash: u.hash,
    },
    head,
    body,
    documentElement: docEl,
    createElement(tag) { return new FakeNode(tag); },
    createElementNS(_ns, tag) { return new FakeNode(tag); },
    createTextNode(t) { return { nodeType: 3, textContent: String(t) }; },
    createDocumentFragment() { return new FakeNode("FRAGMENT"); },
    getElementById() { return null; },
    querySelector(sel) {
      if (sel.includes("script")) return scripts[0] || null;
      return null;
    },
    querySelectorAll(sel) {
      if (sel.includes('script[type="application/json"]')) {
        return scripts.filter((s) => s.type === "application/json");
      }
      if (sel === "script" || sel === "body > script") {
        return scripts;
      }
      return [];
    },
    addEventListener() {},
    removeEventListener() {},
  };

  const fakeFetch = async (url, init = {}) => {
    fetchCalls.push({ url, init });
    if (typeof opts.fetchImpl === "function") {
      return opts.fetchImpl(url, init);
    }
    return {
      ok: true,
      status: 200,
      headers: { get: () => "application/json" },
      async text() { return JSON.stringify({ items: [] }); },
      async json() { return { items: [] }; },
    };
  };

  class FakeDOMParser {
    parseFromString(str) {
      const reps = [];
      const re = /<Representation([^>]*)>[\s\S]*?<BaseURL>([\s\S]*?)<\/BaseURL>[\s\S]*?<\/Representation>/gi;
      let m;
      while ((m = re.exec(String(str))) !== null) {
        const attrs = m[1] || "";
        const qm = attrs.match(/FBQualityLabel="([^"]*)"/i);
        const label = (qm && qm[1]) || "?";
        const base = m[2] || "";
        reps.push({
          getAttribute(k) { return k === "FBQualityLabel" ? label : null; },
          getElementsByTagName(t) { return t === "BaseURL" ? [{ textContent: base }] : []; },
        });
      }
      return {
        getElementsByTagName(t) { return t === "Representation" ? reps : []; },
      };
    }
  }

  class FakeMutationObserver {
    observe() {}
    disconnect() {}
  }

  const sandbox = {
    console: { log() {}, debug() {}, warn() {}, error() {}, info() {} },
    URL,
    URLSearchParams,
    AbortController,
    BigInt,
    Set,
    Map,
    Promise,
    JSON,
    Math,
    Date,
    RegExp,
    Error,
    TypeError,
    RangeError,
    Object,
    Array,
    String,
    Number,
    Boolean,
    Symbol,
    encodeURIComponent,
    decodeURIComponent,
    setTimeout,
    clearTimeout,
    setInterval() { return 0; },
    clearInterval() {},
    fetch: fakeFetch,
    DOMParser: FakeDOMParser,
    MutationObserver: FakeMutationObserver,
    document,
    location: document.location,
    navigator: { userAgent: "Mozilla/5.0", clipboard: { writeText: async () => {} } },
    localStorage: {
      _m: new Map(),
      getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
      setItem(k, v) { this._m.set(k, String(v)); },
      removeItem(k) { this._m.delete(k); },
    },
    GM_setValue() {},
    GM_getValue(_k, d) { return d; },
    GM_deleteValue() {},
    GM_registerMenuCommand() {},
    GM_setClipboard() {},
    GM_xmlhttpRequest(req) {
      gmXhrCalls.push(req);
      if (typeof opts.gmXhrImpl === "function") return opts.gmXhrImpl(req);
      if (req.onerror) req.onerror(new Error("no gmXhrImpl"));
      return null;
    },
    confirm: () => false,
    open: () => null,
    getComputedStyle: () => ({}),
    addEventListener() {},
    removeEventListener() {},
  };

  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.top = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.unsafeWindow = sandbox;

  vm.createContext(sandbox);
  vm.runInContext(CODE, sandbox, { filename: "4ndr0tools - LinkMasterΨ.user.js" });

  return { sandbox, api: sandbox.__linkMasterIgApi, fetchCalls, gmXhrCalls };
}

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL  ${name}\n        ${err && err.stack ? err.stack : err}`);
    failed++;
  }
}

console.log("── LinkMasterΨ IG Info API Resolver Suite ──");

await test("1. Exposes frozen __linkMasterIgApi on Instagram host", () => {
  const { api } = createSandbox({ url: "https://www.instagram.com/p/B/" });
  assert.ok(api && typeof api === "object", "__linkMasterIgApi must be exposed");
  assert.ok(Object.isFrozen(api), "__linkMasterIgApi must be frozen");
  assert.equal(typeof api.shortcodeToMediaId, "function");
  assert.equal(typeof api.resolveMediaId, "function");
  assert.equal(typeof api.getAppId, "function");
  assert.equal(typeof api.extractInfoItems, "function");
  assert.equal(typeof api.resolveCurrentMedia, "function");
});

await test("2. shortcodeToMediaId decodes Instagram base64-URL shortcodes via BigInt", () => {
  const { api } = createSandbox();
  // Known IG vectors: "B" = 1, "BA" = 64, "C0x" = 2*64^2 + 52*64 + 49 = 11569
  // Real IG shortcode "CxYz1234567" -> deterministic BigInt
  assert.equal(api.shortcodeToMediaId("B"), "1");
  assert.equal(api.shortcodeToMediaId("BA"), "64");
  assert.equal(api.shortcodeToMediaId("C0x"), "11569");
  // Real Instagram 11-char shortcode check: "B_9" -> 1*4096 + 63*64 + 61 = 8189
  assert.equal(api.shortcodeToMediaId("B_9"), "8189");
  // Long 11-char shortcode exceeds Number.MAX_SAFE_INTEGER; BigInt must preserve exact digits
  const expected = (
    BigInt(2) * (64n ** 10n) +
    BigInt(63) * (64n ** 9n) +
    BigInt(0)
  ).toString();
  assert.equal(api.shortcodeToMediaId("C_AAAAAAAAA"), expected);
  // Reject invalid characters and empty/oversized inputs fail-closed
  assert.equal(api.shortcodeToMediaId(""), "");
  assert.equal(api.shortcodeToMediaId("abc!def"), "");
  assert.equal(api.shortcodeToMediaId("A".repeat(40)), "");
});

await test("3. resolveMediaId handles /p/, /reel/, /reels/, /tv/, /stories/<user>/<id>, ignores /stories/highlights/<id>", () => {
  const { api } = createSandbox({ url: "https://www.instagram.com/p/C0x/" });
  assert.equal(api.resolveMediaId("https://www.instagram.com/p/C0x/"), "11569");
  assert.equal(api.resolveMediaId("https://www.instagram.com/reel/C0x/?igsh=123"), "11569");
  assert.equal(api.resolveMediaId("https://www.instagram.com/reels/C0x/"), "11569");
  assert.equal(api.resolveMediaId("https://www.instagram.com/tv/C0x/"), "11569");
  assert.equal(api.resolveMediaId("https://www.instagram.com/stories/alice/3312345678901234567/"), "3312345678901234567");
  // Highlights ID is NOT a media_id — must not return it directly
  assert.equal(api.resolveMediaId("https://www.instagram.com/stories/highlights/17899999999999999/"), "");
  // Fallback from application/json script when URL is a profile/highlight
  const sb2 = createSandbox({
    url: "https://www.instagram.com/stories/highlights/17899999999999999/",
    scripts: [{ type: "application/json", textContent: '{"data":{"media_id":"3398765432109876543"}}' }],
  });
  assert.equal(sb2.api.resolveMediaId(), "3398765432109876543");
});

await test("4. getAppId extracts X-IG-App-ID from inline scripts with canonical fallback", () => {
  const sb1 = createSandbox({
    scripts: [{ type: "", textContent: 'window.__cfg = {"X-IG-App-ID":"1217981644879628"};' }],
  });
  assert.equal(sb1.api.getAppId(), "1217981644879628");

  const sb2 = createSandbox({ scripts: [] });
  assert.equal(sb2.api.getAppId(), "936619743392459");
});

await test("5. extractInfoItems parses single video, single photo (max resolution), and mixed carousel_media", () => {
  const { api } = createSandbox();
  const payload = {
    items: [
      {
        code: "C0xTest",
        carousel_media: [
          {
            media_type: 2,
            video_versions: [
              { type: 103, url: "https://scontent.cdninstagram.com/v/low.mp4" },
              { type: 101, url: "https://scontent.cdninstagram.com/v/high.mp4" },
            ],
            video_dash_manifest: '<MPD><Representation FBQualityLabel="1080p"><BaseURL>https://scontent.cdninstagram.com/v/dash1080.mp4?a=1&amp;b=2</BaseURL></Representation></MPD>',
          },
          {
            media_type: 1,
            image_versions2: {
              candidates: [
                { width: 640, height: 640, url: "https://scontent.cdninstagram.com/p/640.jpg" },
                { width: 1440, height: 1800, url: "https://scontent.cdninstagram.com/p/1440.jpg" },
                { width: 1080, height: 1350, url: "https://scontent.cdninstagram.com/p/1080.jpg" },
              ],
            },
          },
        ],
      },
    ],
  };

  const out = api.extractInfoItems(payload, "FALLBACK");
  assert.ok(out.length >= 4, `expected >=4 entries, got ${out.length}`);
  // Progressive sorted by type asc (101 before 103)
  assert.equal(out[0].kind, "progressive");
  assert.equal(out[0].url, "https://scontent.cdninstagram.com/v/high.mp4");
  assert.equal(out[0].code, "C0xTest #1");
  assert.equal(out[1].url, "https://scontent.cdninstagram.com/v/low.mp4");
  // DASH manifest unescaped
  const dashEntry = out.find((e) => e.kind === "dash");
  assert.ok(dashEntry, "expected DASH entry");
  assert.equal(dashEntry.url, "https://scontent.cdninstagram.com/v/dash1080.mp4?a=1&b=2");
  assert.equal(dashEntry.label, "1080p");
  // Image selects single highest-res candidate (1440x1800)
  const imgEntries = out.filter((e) => e.kind === "image");
  assert.equal(imgEntries.length, 1);
  assert.equal(imgEntries[0].url, "https://scontent.cdninstagram.com/p/1440.jpg");
  assert.equal(imgEntries[0].label, "1440x1800");
  assert.equal(imgEntries[0].code, "C0xTest #2");
});

await test("6. resolveCurrentMedia calls i.instagram.com/api/v1/media/<id>/info/, merges into vault, and guards concurrent calls", async () => {
  let resolveFetch;
  const sb = createSandbox({
    url: "https://www.instagram.com/reel/C0x/",
    scripts: [{ type: "", textContent: '{"X-IG-App-ID":"936619743392459"}' }],
    fetchImpl: () => new Promise((res) => {
      resolveFetch = () => res({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        async text() {
          return JSON.stringify({
            items: [{
              code: "C0x",
              video_versions: [{ type: 101, url: "https://scontent.cdninstagram.com/v/reel.mp4" }],
            }],
          });
        },
      });
    }),
  });

  const p1 = sb.api.resolveCurrentMedia();
  const p2 = sb.api.resolveCurrentMedia(); // concurrent call must be rejected/deduped by in-flight lock
  resolveFetch();
  const [r1, r2] = await Promise.all([p1, p2]);

  assert.equal(sb.fetchCalls.length, 1, "in-flight lock must prevent duplicate network calls");
  assert.equal(sb.fetchCalls[0].url, "https://i.instagram.com/api/v1/media/11569/info/");
  assert.equal(sb.fetchCalls[0].init.credentials, "include");
  assert.equal(sb.fetchCalls[0].init.headers["X-IG-App-ID"], "936619743392459");
  assert.equal(r1.ok, true);
  assert.equal(r1.added, 1);
  assert.equal(r2.ok, false);
  assert.equal(r2.reason, "in-flight");
  assert.equal(sb.api.getEntries().length, 1);
  assert.equal(sb.api.getEntries()[0].url, "https://scontent.cdninstagram.com/v/reel.mp4");
});

await test("7. resolveCurrentMedia fails closed on HTTP 401 and passive ingest() still ignores image_versions2", async () => {
  const sb = createSandbox({
    url: "https://www.instagram.com/p/C0x/",
    fetchImpl: async () => ({
      ok: false,
      status: 401,
      headers: { get: () => "application/json" },
      async text() { return '{"message":"login_required"}'; },
    }),
  });

  const res = await sb.api.resolveCurrentMedia();
  assert.equal(res.ok, false);
  assert.equal(res.status, 401);
  assert.equal(sb.api.getEntries().length, 0);

  // Passive ingest must NOT flood vault with feed photos
  sb.api.ingest(JSON.stringify({
    items: [{ image_versions2: { candidates: [{ width: 1080, height: 1080, url: "https://scontent.cdninstagram.com/p/feed.jpg" }] } }],
  }));
  assert.equal(sb.api.getEntries().length, 0, "passive ingest must stay video-only to avoid feed photo spam");
});

await test("8. IG.walk depth guard handles deeply nested payloads without RangeError", () => {
  const { api } = createSandbox();
  let deep = { video_versions: [{ type: 101, url: "https://scontent.cdninstagram.com/v/deep.mp4" }] };
  for (let i = 0; i < 60; i++) deep = { nested: deep };
  assert.doesNotThrow(() => api.ingest(JSON.stringify(deep)));
});

console.log(`── Result: ${passed} passed, ${failed} failed ──`);
process.exit(failed > 0 ? 1 : 0);
