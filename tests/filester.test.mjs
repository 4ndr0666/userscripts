#!/usr/bin/env node
/**
 * tests/filester.test.mjs — Isolated Unit & Behavioral Verification for Filester++ v8.1.1
 * Verifies: size parsing, v2 public ticket builder/resolver, default largest-first
 * auto-sort, lossless original sort restore, auto-load all directory pages with
 * deduplication, visited dim/hide/show/unmark/restore/export/import, URL ledger,
 * and __4NDR0_HOTKEY_BUS__ integration on the delivered dist/ artifact.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST_FILE = path.join(ROOT, "dist", "4ndr0tools - Filester++.user.js");
const distCode = fs.readFileSync(DIST_FILE, "utf8");

assert.ok(distCode.includes("@version      8.1.1"), "dist Filester++ must be v8.1.1");
assert.ok(!/\.innerHTML\s*=/.test(distCode), "dist Filester++ must contain zero innerHTML sink assignments");
assert.ok(distCode.includes("__4NDR0_HOTKEY_BUS__"), "dist Filester++ must wire __4NDR0_HOTKEY_BUS__");
assert.ok(distCode.includes("https://filester.me/v2/api/public"), "dist Filester++ must target Filester v2 public API");

/* ── Minimal DOM + Fetch + GM sandbox ─────────────────────────────────────── */
class FakeClassList {
  constructor(el) { this._el = el; this._set = new Set(); }
  _syncFromAttr(str) { this._set = new Set(String(str || "").split(/\s+/).filter(Boolean)); }
  _syncToAttr() { this._el._attrs.set("class", [...this._set].join(" ")); }
  add(...names) { names.forEach((n) => this._set.add(n)); this._syncToAttr(); }
  remove(...names) { names.forEach((n) => this._set.delete(n)); this._syncToAttr(); }
  contains(n) { return this._set.has(n); }
  toggle(n, force) {
    const on = typeof force === "boolean" ? force : !this._set.has(n);
    if (on) this._set.add(n); else this._set.delete(n);
    this._syncToAttr();
    return on;
  }
}

class FakeNode {
  constructor(tag) {
    this.nodeType = 1;
    this.tagName = String(tag).toUpperCase();
    this._attrs = new Map();
    this.dataset = {};
    this.style = {};
    this.children = [];
    this.parentElement = null;
    this._listeners = new Map();
    this.classList = new FakeClassList(this);
    this._text = "";
    this.checked = false;
    this.value = "";
  }
  get isConnected() {
    let cur = this;
    while (cur) { if (cur === fakeDoc.body || cur === fakeDoc.documentElement) return true; cur = cur.parentElement; }
    return false;
  }
  get className() { return this._attrs.get("class") || ""; }
  set className(v) { this._attrs.set("class", String(v)); this.classList._syncFromAttr(v); }
  get id() { return this._attrs.get("id") || ""; }
  set id(v) { this._attrs.set("id", String(v)); }
  get href() { return this._attrs.get("href") || ""; }
  set href(v) { this._attrs.set("href", String(v)); }
  get textContent() {
    if (this.children.length === 0) return this._text;
    return this._text + this.children.map((c) => c.textContent || "").join("");
  }
  set textContent(v) { this._text = String(v); this.children = []; }
  setAttribute(k, v) {
    const s = String(v);
    this._attrs.set(k, s);
    if (k === "class") this.classList._syncFromAttr(s);
    if (k.startsWith("data-")) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      this.dataset[camel] = s;
    }
  }
  getAttribute(k) { return this._attrs.has(k) ? this._attrs.get(k) : null; }
  appendChild(node) {
    if (node.nodeType === 11) { // DocumentFragment
      for (const ch of [...node.children]) this.appendChild(ch);
      node.children = [];
      return node;
    }
    if (node.parentElement) {
      const idx = node.parentElement.children.indexOf(node);
      if (idx >= 0) node.parentElement.children.splice(idx, 1);
    }
    node.parentElement = this;
    this.children.push(node);
    return node;
  }
  append(...nodes) {
    for (const n of nodes) {
      if (n && typeof n === "object" && (n.nodeType === 1 || n.nodeType === 3 || n.nodeType === 11)) this.appendChild(n);
    }
  }
  replaceChildren(...nodes) {
    for (const ch of this.children) ch.parentElement = null;
    this.children = [];
    this.append(...nodes);
  }
  remove() {
    if (this.parentElement) {
      const idx = this.parentElement.children.indexOf(this);
      if (idx >= 0) this.parentElement.children.splice(idx, 1);
      this.parentElement = null;
    }
  }
  addEventListener(t, fn) { if (!this._listeners.has(t)) this._listeners.set(t, []); this._listeners.get(t).push(fn); }
  click() {
    if (typeof this.onclick === "function") this.onclick({ preventDefault() {}, stopImmediatePropagation() {}, target: this });
    for (const fn of (this._listeners.get("click") || [])) fn({ preventDefault() {}, stopImmediatePropagation() {}, target: this });
  }
  matches(sel) {
    return sel.split(",").some((part) => {
      const s = part.trim();
      if (!s) return false;
      if (s.startsWith("#")) return this.id === s.slice(1);
      if (s === "[data-name][data-size]") return this._attrs.has("data-name") && this._attrs.has("data-size");
      if (s === ".file-item") return this.classList.contains("file-item");
      if (s === ".psi-liberator-glyph") return this.classList.contains("psi-liberator-glyph");
      if (s === ".psi-folder-glyph") return this.classList.contains("psi-folder-glyph");
      if (s === ".psi-fs-visited-badge") return this.classList.contains("psi-fs-visited-badge");
      if (s === ".psi-unmark-glyph") return this.classList.contains("psi-unmark-glyph");
      if (s === 'a[href*="/d/"]') return this.tagName === "A" && this.href.includes("/d/");
      if (s === 'a[href*="/file/"]') return this.tagName === "A" && this.href.includes("/file/");
      if (s === 'a[href*="/f/"]') return this.tagName === "A" && this.href.includes("/f/");
      if (s === 'a[href*="/folder/"]') return this.tagName === "A" && this.href.includes("/folder/");
      if (s === 'a.page-link[href*="page="]') return this.tagName === "A" && this.classList.contains("page-link") && this.href.includes("page=");
      if (s === '[data-file-id]') return this._attrs.has("data-file-id");
      if (s === '[data-slug]') return this._attrs.has("data-slug");
      if (s === '.pagination') return this.classList.contains("pagination");
      if (s === "div") return this.tagName === "DIV";
      return false;
    });
  }
  closest(sel) {
    let cur = this;
    while (cur) { if (cur.matches && cur.matches(sel)) return cur; cur = cur.parentElement; }
    return null;
  }
  querySelectorAll(sel) {
    const res = [];
    const walk = (n) => {
      for (const c of n.children) {
        if (c.nodeType === 1) {
          if (c.matches(sel)) res.push(c);
          walk(c);
        }
      }
    };
    walk(this);
    return res;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  cloneDeep() {
    const copy = new FakeNode(this.tagName);
    for (const [k, v] of this._attrs) copy.setAttribute(k, v);
    copy._text = this._text;
    for (const c of this.children) {
      if (c.nodeType === 1) copy.appendChild(c.cloneDeep());
      else copy.appendChild({ nodeType: 3, textContent: c.textContent });
    }
    return copy;
  }
}

function makeCard(slug, name, sizeBytes) {
  const card = new FakeNode("div");
  card.setAttribute("class", "file-item");
  card.setAttribute("data-name", name);
  card.setAttribute("data-size", String(sizeBytes));
  const a = new FakeNode("a");
  a.setAttribute("href", `/d/${slug}`);
  a.textContent = name;
  card.appendChild(a);
  return card;
}

const grid = new FakeNode("div");
grid.setAttribute("id", "file-grid");
grid.appendChild(makeCard("small1", "small_clip.mp4", 15_000_000));
grid.appendChild(makeCard("huge1", "huge_archive.mp4", 950_000_000));
grid.appendChild(makeCard("mid1", "medium_vid.mp4", 220_000_000));

const nav = new FakeNode("nav");
nav.setAttribute("class", "pagination");
const nextLink = new FakeNode("a");
nextLink.setAttribute("class", "page-link");
nextLink.setAttribute("href", "?page=2");
nextLink.textContent = "→";
nav.appendChild(nextLink);

const fakeBody = new FakeNode("body");
fakeBody.appendChild(grid);
fakeBody.appendChild(nav);
const fakeRoot = new FakeNode("html");
fakeRoot.appendChild(fakeBody);

const docListeners = new Map();
const fakeDoc = {
  readyState: "complete",
  documentElement: fakeRoot,
  body: fakeBody,
  createElement: (t) => new FakeNode(t),
  createTextNode: (t) => ({ nodeType: 3, textContent: String(t) }),
  createDocumentFragment: () => ({ nodeType: 11, children: [], appendChild(n) { this.children.push(n); return n; } }),
  importNode: (n) => n.cloneDeep(),
  getElementById: (id) => fakeRoot.querySelector(`#${id}`),
  querySelectorAll: (sel) => fakeRoot.querySelectorAll(sel),
  querySelector: (sel) => fakeRoot.querySelector(sel),
  addEventListener: (t, fn) => { if (!docListeners.has(t)) docListeners.set(t, []); docListeners.get(t).push(fn); },
};

// Mock pages 2 & 3 for autoLoadAllPages + Filester v2 ticket API
const page2Doc = new FakeNode("html");
const p2Body = new FakeNode("body");
p2Body.appendChild(makeCard("mega2", "mega_4k.mp4", 2_400_000_000));
p2Body.appendChild(makeCard("huge1", "huge_archive.mp4", 950_000_000)); // duplicate slug must be skipped
const p2Nav = new FakeNode("nav");
p2Nav.setAttribute("class", "pagination");
const p2Next = new FakeNode("a");
p2Next.setAttribute("class", "page-link");
p2Next.setAttribute("href", "?page=3");
p2Next.textContent = "→";
p2Nav.appendChild(p2Next);
p2Body.appendChild(p2Nav);
page2Doc.appendChild(p2Body);

const page3Doc = new FakeNode("html");
const p3Body = new FakeNode("body");
p3Body.appendChild(makeCard("tiny3", "readme.txt", 4096));
page3Doc.appendChild(p3Body);

class FakeDOMParser {
  parseFromString(html) {
    if (html === "PAGE2_HTML") return page2Doc;
    if (html === "PAGE3_HTML") return page3Doc;
    return new FakeNode("html");
  }
}

const gmStore = new Map();
let lastCopied = "";
const announcedKeys = [];
const fakeBus = {
  version: 2,
  announce: (m) => announcedKeys.push(m),
  getOverrides: () => ({}),
  matchesEvent: () => false,
};

const fakeFetch = async (url, opts = {}) => {
  const u = String(url);
  if (u.includes("?page=2")) return { ok: true, status: 200, text: async () => "PAGE2_HTML", headers: { get: () => "text/html" } };
  if (u.includes("?page=3")) return { ok: true, status: 200, text: async () => "PAGE3_HTML", headers: { get: () => "text/html" } };
  if (u.includes("/v2/api/public/")) {
    const body = JSON.parse(opts.body || "{}");
    if (body.slug === "unresolvable_slug_999" || body.slug === "redir_slug_1" || body.slug === "api_only_slug_1") {
      return { ok: false, status: 404, headers: { get: () => "application/json" }, json: async () => ({}) };
    }
    return {
      ok: true,
      status: 200,
      headers: { get: () => "application/json" },
      json: async () => ({ server: "https://cdn9.filester.me/", file: `media/${body.slug}.mp4`, token: "tok_abc123" }),
    };
  }
  if (opts.method === "HEAD" && u.includes("/api/v1/file/redir_slug_1/stream")) {
    return { ok: true, status: 200, url: "https://fsc2.cdn.cr/v2/redir.mp4?token=r1", headers: { get: () => "video/mp4" } };
  }
  if (opts.method === "HEAD" && u.includes("/api/v1/file/api_only_slug_1/")) {
    return { ok: true, status: 200, url: u, headers: { get: () => "text/html" } };
  }
  return { ok: false, status: 404, headers: { get: () => "" }, text: async () => "" };
};

const fakeWindow = {
  location: { href: "https://filester.me/f/demoFolder", pathname: "/f/demoFolder", hostname: "filester.me", origin: "https://filester.me" },
  document: fakeDoc,
  fetch: fakeFetch,
  DOMParser: FakeDOMParser,
  Node: FakeNode,
  URL,
  AbortController,
  getComputedStyle: () => ({ position: "static" }),
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  __4NDR0_HOTKEY_BUS__: fakeBus,
  setTimeout,
  clearTimeout,
};
fakeWindow.window = fakeWindow;
fakeWindow.unsafeWindow = fakeWindow;

const sandbox = {
  ...fakeWindow,
  console: { log: () => {}, warn: () => {}, debug: () => {}, table: () => {}, error: () => {} },
  MutationObserver: class { observe() {} disconnect() {} },
  GM_addStyle: () => {},
  GM_getValue: (k, d) => (gmStore.has(k) ? gmStore.get(k) : d),
  GM_setValue: (k, v) => gmStore.set(k, v),
  GM_deleteValue: (k) => gmStore.delete(k),
  GM_registerMenuCommand: () => {},
  GM_setClipboard: (t) => { lastCopied = String(t); },
};

vm.runInNewContext(distCode, sandbox, { filename: "Filester++.user.js" });
const fsApi = fakeWindow.__4NDR0_FILESTER__;
assert.ok(fsApi && fsApi.version === "8.1.1", "__4NDR0_FILESTER__ v8.1.1 diagnostic surface must be exposed");

// Wait for boot autoLoadAllPages (pages 2 & 3) to settle
await new Promise((r) => setTimeout(r, 80));

// 1. Size parsing & formatting
assert.equal(fsApi.parseSizeToBytes("1048576"), 1048576, "parseSizeToBytes must parse exact integer byte strings");
assert.equal(fsApi.parseSizeToBytes("1.5 GB"), 1_500_000_000, "parseSizeToBytes must parse GB strings");
assert.equal(fsApi.parseSizeToBytes("2 MiB"), 2 * 1024 * 1024, "parseSizeToBytes must parse MiB strings");
assert.equal(fsApi.formatBytes(1024 * 1024), "1.00 MB", "formatBytes must format MB cleanly");

// 2. Auto-load all pages + deduplication + default Largest-First auto-sort
const items = fsApi.collectDirectoryItems();
assert.equal(items.length, 5, "autoLoadAllPages must merge pages 2 & 3 and deduplicate huge1 (5 unique files)");
assert.deepEqual(
  Array.from(items, (i) => i.slug),
  ["mega2", "huge1", "mid1", "small1", "tiny3"],
  "default sort must order Largest File First across all merged pages"
);

// 3. Sort modes (Smallest First + Original lossless restore)
fsApi.sortDirectoryItems("size-asc");
assert.deepEqual(
  Array.from(fsApi.collectDirectoryItems(), (i) => i.slug),
  ["tiny3", "small1", "mid1", "huge1", "mega2"],
  "size-asc must order Smallest File First"
);
fsApi.sortDirectoryItems("original");
assert.deepEqual(
  Array.from(fsApi.collectDirectoryItems(), (i) => i.slug),
  ["small1", "huge1", "mid1", "mega2", "tiny3"],
  "original sort must restore exact discovery order losslessly"
);
fsApi.sortDirectoryItems("size-desc");

// 4. Visited tracking: dim / hide / show / unmark / restore / export / import
fsApi.addVisited("huge1");
assert.equal(fsApi.isVisited("huge1"), true, "addVisited must persist visited slug");
const hugeCard = fsApi.collectDirectoryItems().find((i) => i.slug === "huge1").el;
assert.equal(hugeCard.classList.contains("psi-fs-visited"), true, "visited card must carry psi-fs-visited class");
assert.equal(hugeCard.classList.contains("psi-fs-mode-dim"), true, "default visited mode must apply psi-fs-mode-dim");

fsApi.setVisitedMode("hide", false);
assert.equal(hugeCard.classList.contains("psi-fs-mode-hide"), true, "hide mode must apply psi-fs-mode-hide");
fsApi.setVisitedMode("show", false);
assert.equal(hugeCard.classList.contains("psi-fs-mode-hide"), false, "show mode must clear psi-fs-mode-hide");
assert.equal(hugeCard.classList.contains("psi-fs-mode-dim"), false, "show mode must clear psi-fs-mode-dim");

const exportedJson = fsApi.exportVisitedRegistry();
assert.ok(exportedJson.includes('"huge1"'), "exportVisitedRegistry must include visited slug");
fsApi.unmarkVisited("huge1");
assert.equal(fsApi.isVisited("huge1"), false, "unmarkVisited must remove slug");

const impRes = fsApi.importVisitedRegistry(exportedJson);
assert.equal(impRes.added, 1, "importVisitedRegistry must restore exported slug");
assert.equal(fsApi.isVisited("huge1"), true, "imported slug must be marked visited");
assert.throws(
  () => fsApi.importVisitedRegistry(JSON.stringify({ "__proto__": 1, "bad slug!": 2 })),
  /no valid file slugs/,
  "importVisitedRegistry must reject payloads with zero valid slugs"
);

const restoredCount = fsApi.restoreCurrentFolderVisited();
assert.equal(restoredCount, 1, "restoreCurrentFolderVisited must clear visited slugs in current folder");
assert.equal(fsApi.isVisited("huge1"), false, "huge1 must be unvisited after folder restore");

// 5. Filester v2 public ticket resolver + URL ledger copy
assert.equal(
  fsApi.buildV2TicketUrl({ server: "https://cdn1.filester.me/", file: "/a/b c.mp4", token: "t1" }, true),
  "https://cdn1.filester.me/v2/a/b%20c.mp4?token=t1&download=true",
  "buildV2TicketUrl must construct properly encoded download ticket URL"
);
const resolved = await fsApi.resolveMedia("mega2", null, { download: true });
assert.equal(resolved.streamUrl, "https://cdn9.filester.me/v2/media/mega2.mp4?token=tok_abc123&download=true", "resolveMedia must resolve Filester v2 download ticket");
await fsApi.copyUrlLedger();
assert.ok(lastCopied.includes("mega2.mp4?token=tok_abc123&download=true"), "copyUrlLedger must copy resolved URL to clipboard");

// 6. Hotkey bus announcement parity (V/B/S/U/M/K/L/R)
assert.deepEqual(
  Array.from(announcedKeys, (a) => a.id),
  ["V", "B", "S", "U", "M", "K", "L", "R"],
  "Filester++ must announce V/B/S/U/M/K/L/R on __4NDR0_HOTKEY_BUS__"
);

// 7. R20 Regression: API-endpoint-as-media rejection, logo <img> non-matching, real CDN/m3u8 sniffing & fail-visible unresolved
const REAL_FS_CDN = "https://fsc2.cdn.cr/v2/f5116547-0c5b-499d-a7cc-78e7ceaa41d1.mp4?token=66353131363534372d306335622d343939642d613763632d3738653763656161343164317c313739363337353632347c3130372e3230382e3132362e313330.c772d61790b2f2c15a496cbb5e10fd827b974e582c8b6f33fb7a36d3837ef8be";
const BOGUS_API = "https://u1.filester.me/api/v1/file/filester/download";

assert.equal(fsApi.isApiEndpointUrl(BOGUS_API), true, "isApiEndpointUrl must reject u1.filester.me/api/v1/file/*/download");
assert.equal(fsApi.isApiEndpointUrl("https://filester.me/v2/api/public/download"), true, "isApiEndpointUrl must reject /v2/api/public/download");
assert.equal(fsApi.isApiEndpointUrl("https://filester.me/d/abc123"), true, "isApiEndpointUrl must reject filester.me/d/ page URLs");
assert.equal(fsApi.isApiEndpointUrl("blob:https://filester.me/abc"), true, "isApiEndpointUrl must reject blob: URLs");
assert.equal(fsApi.isDirectMediaUrl(BOGUS_API), false, "isDirectMediaUrl must reject API endpoint URLs");
assert.equal(fsApi.isDirectMediaUrl(REAL_FS_CDN), true, "isDirectMediaUrl must accept real fsc2.cdn.cr/v2/*.mp4?token=... CDN URL");
assert.equal(fsApi.recordLedger(BOGUS_API), false, "recordLedger must refuse to store API endpoint URLs");

// Site logo <img> must NEVER yield slug "filester"
const fakeLogo = { tagName: "IMG", src: "https://filester.me/assets/filester.png", getAttribute: () => null, matches: () => false, querySelector: () => null, querySelectorAll: () => [] };
assert.equal(fsApi.extractSlugFromEl(fakeLogo), "", "extractSlugFromEl must not extract 'filester' slug from bare <img> logo src");

// Fail-visible unresolved: never fabricate u1.filester.me/api/v1/file/*/download
const unresolved = await fsApi.resolveMedia("unresolvable_slug_999", null, {});
assert.equal(unresolved.type, "unresolved", "resolveMedia must return type='unresolved' when all tiers fail");
assert.equal(unresolved.streamUrl, "", "resolveMedia must never fabricate u1.filester.me/api/v1/file/*/download");

// HEAD redirect to real CDN res.url succeeds; non-redirecting API 200 is rejected
const redirRes = await fsApi.resolveMedia("redir_slug_1", null, {});
assert.equal(redirRes.streamUrl, "https://fsc2.cdn.cr/v2/redir.mp4?token=r1", "resolveMedia must use redirected res.url from HEAD probe");
const apiOnlyRes = await fsApi.resolveMedia("api_only_slug_1", null, {});
assert.equal(apiOnlyRes.type, "unresolved", "resolveMedia must reject non-redirecting API 200 URL");
assert.equal(apiOnlyRes.streamUrl, "", "resolveMedia must never return raw API probe URL");

// Sniff v2 ticket JSON & JSON-escaped CDN/m3u8 URLs from response bodies
const sniffTicket = fsApi.sniffResponseBodyText(JSON.stringify({
  server: "https://fsc2.cdn.cr",
  file: "f5116547-0c5b-499d-a7cc-78e7ceaa41d1.mp4",
  token: "tok_real_v2"
}), "slug_v2_live");
assert.ok(sniffTicket >= 1, "sniffResponseBodyText must parse Filester v2 ticket JSON into CDN URL");
const sniffEscaped = fsApi.sniffResponseBodyText('{"hls":"https:\/\/fsc2.cdn.cr\/v2\/stream_01\/master.m3u8?token=hls123","api":"https:\/\/u1.filester.me\/api\/v1\/file\/filester\/download"}', "slug_hls");
assert.equal(sniffEscaped, 1, "sniffResponseBodyText must capture JSON-escaped m3u8 while rejecting API endpoint");
assert.equal(fsApi.latestPlaylistFromLedger(), "https://fsc2.cdn.cr/v2/stream_01/master.m3u8?token=hls123", "latestPlaylistFromLedger must return captured m3u8");
await fsApi.copyM3u8Urls();
assert.equal(lastCopied, "https://fsc2.cdn.cr/v2/stream_01/master.m3u8?token=hls123", "copyM3u8Urls must copy only m3u8 playlists");
await fsApi.copyUrlLedger();
assert.ok(lastCopied.startsWith("https://fsc2.cdn.cr/v2/stream_01/master.m3u8?token=hls123"), "copyUrlLedger must sort m3u8 playlists BEFORE CDN file URLs");
assert.ok(!lastCopied.includes("/api/v1/file/"), "copyUrlLedger must never contain API endpoint URLs");

// 8. R21 Regression: thumbnail rejection
assert.equal(fsApi.isThumbnailUrl("https://fsc2.cdn.cr/v2/thumb_abc123.jpg"), true, "isThumbnailUrl must detect /thumb_* URLs");
assert.equal(fsApi.isDirectMediaUrl("https://fsc2.cdn.cr/v2/thumb_abc123.jpg"), false, "isDirectMediaUrl must reject /thumb_* thumbnail URLs");

console.log("FILESTER++ TEST: ALL PASS (47 assertions)");
