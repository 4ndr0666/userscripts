#!/usr/bin/env node
/**
 * tests/gofile.test.mjs — Isolated Unit & Behavioral Verification for Gofile++ v3.0.0
 * Verifies: size parsing, Gofile /contents API multi-page auto-loading with
 * deduplication, default largest-file-first auto-sort (DOM + data), lossless
 * original sort restore, visited dim/hide/show/unmark/restore/export/import,
 * session URL ledger copy, sandboxed unsafeWindow.appdata access, and
 * __4NDR0_HOTKEY_BUS__ integration on the delivered dist/ artifact.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST_FILE = path.join(ROOT, "dist", "4ndr0tools - Gofile++.user.js");
const distCode = fs.readFileSync(DIST_FILE, "utf8");

assert.ok(distCode.includes("@version     3.3.2"), "dist Gofile++ must be v3.3.2");
assert.ok(!/\.innerHTML\s*=/.test(distCode), "dist Gofile++ must contain zero innerHTML sink assignments");
assert.ok(distCode.includes("__4NDR0_HOTKEY_BUS__"), "dist Gofile++ must wire __4NDR0_HOTKEY_BUS__");
assert.ok(distCode.includes("gfKernelLessGmFetch"), "dist Gofile++ must retain gfKernelLessGmFetch kernel-less fallback");

/* ── Minimal DOM + Gofile appdata + GM sandbox ────────────────────────────── */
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
  get className() { return this._attrs.get("class") || ""; }
  set className(v) { this._attrs.set("class", String(v)); this.classList._syncFromAttr(v); }
  get id() { return this._attrs.get("id") || ""; }
  set id(v) { this._attrs.set("id", String(v)); }
  get href() { return this._attrs.get("href") || ""; }
  set href(v) { this._attrs.set("href", String(v)); }
  get textContent() { return this.children.length === 0 ? this._text : this._text + this.children.map((c) => c.textContent || "").join(""); }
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
    if (node.nodeType === 11) {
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
  click() {}
  matches(sel) {
    return sel.split(",").some((part) => {
      const s = part.trim();
      if (!s) return false;
      if (s.startsWith("#")) return this.id === s.slice(1);
      if (s.startsWith(".")) return this.classList.contains(s.slice(1));
      const attrM = s.match(/^\[([a-z-]+)="([^"]+)"\]$/);
      if (attrM) return this.getAttribute(attrM[1]) === attrM[2];
      if (s === "[data-item-id]") return this._attrs.has("data-item-id");
      if (s === "[data-id]") return this._attrs.has("data-id");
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
}

function makeRow(id, name, sizeStr) {
  const row = new FakeNode("div");
  row.setAttribute("data-item-id", id);
  row.setAttribute("data-name", name);
  const s = new FakeNode("span");
  s.textContent = `${name} (${sizeStr})`;
  row.appendChild(s);
  return row;
}

const itemsList = new FakeNode("div");
itemsList.setAttribute("id", "filemanager_itemslist");
itemsList.appendChild(makeRow("f_small", "clip_small.mp4", "12 MB"));
itemsList.appendChild(makeRow("f_huge", "archive_huge.mp4", "1.2 GB"));
itemsList.appendChild(makeRow("f_mid", "video_mid.mp4", "340 MB"));

const fakeHead = new FakeNode("head");
const fakeBody = new FakeNode("body");
fakeBody.appendChild(itemsList);
const fakeRoot = new FakeNode("html");
fakeRoot.appendChild(fakeHead);
fakeRoot.appendChild(fakeBody);

const docListeners = new Map();
const fakeDoc = {
  head: fakeHead,
  body: fakeBody,
  documentElement: fakeRoot,
  forms: {},
  createElement: (t) => new FakeNode(t),
  createTextNode: (t) => ({ nodeType: 3, textContent: String(t) }),
  createDocumentFragment: () => ({ nodeType: 11, children: [], appendChild(n) { this.children.push(n); return n; } }),
  getElementById: (id) => fakeRoot.querySelector(`#${id}`),
  querySelectorAll: (sel) => fakeRoot.querySelectorAll(sel),
  querySelector: (sel) => fakeRoot.querySelector(sel),
  addEventListener: (t, fn) => { if (!docListeners.has(t)) docListeners.set(t, []); docListeners.get(t).push(fn); },
  removeEventListener: (t, fn) => {
    const arr = docListeners.get(t);
    if (!arr) return;
    const i = arr.indexOf(fn);
    if (i >= 0) arr.splice(i, 1);
  },
};

const appdata = {
  wt: "4fd6sg89d7s6",
  fileManager: {
    contentsSelected: {},
    mainContent: {
      data: {
        id: "folder_demo",
        name: "DemoFolder",
        type: "folder",
        hasNextPage: true,
        totalPages: 2,
        childrenCount: 3,
        children: {
          f_small: { id: "f_small", name: "clip_small.mp4", type: "file", size: 12_000_000, link: "https://store1.gofile.io/download/web/f_small/clip_small.mp4" },
          f_huge: { id: "f_huge", name: "archive_huge.mp4", type: "file", size: 1_200_000_000, link: "https://store1.gofile.io/download/web/f_huge/archive_huge.mp4" },
          f_mid: { id: "f_mid", name: "video_mid.mp4", type: "file", size: 340_000_000, link: "https://store1.gofile.io/download/web/f_mid/video_mid.mp4" },
        },
      },
    },
  },
};

const gmStore = new Map();
let lastCopied = "";
const gmDownloads = [];
const mpvBridgeHits = [];
const announcedKeys = [];
const fakeBus = {
  version: 2,
  announce: (m) => announcedKeys.push(m),
  getOverrides: () => ({}),
  matchesEvent: () => false,
};

const fakeGmXhr = (req) => {
  const u = String(req.url || "");
  setTimeout(() => {
    if (u.includes("/accounts")) {
      req.onload({ status: 200, statusText: "OK", finalUrl: u, responseText: JSON.stringify({ status: "ok", data: { token: "guest_tok_999" } }) });
    } else if (u.includes("/contents/folder_demo") && u.includes("page=2")) {
      req.onload({
        status: 200,
        statusText: "OK",
        finalUrl: u,
        responseText: JSON.stringify({
          status: "ok",
          data: {
            hasNextPage: false,
            totalPages: 2,
            children: {
              f_mega2: { id: "f_mega2", name: "mega_4k_page2.mp4", type: "file", size: 2_800_000_000, link: "https://store2.gofile.io/download/web/f_mega2/mega_4k_page2.mp4" },
              f_huge: { id: "f_huge", name: "archive_huge.mp4", type: "file", size: 1_200_000_000, link: "https://store1.gofile.io/download/web/f_huge/archive_huge.mp4" },
            },
          },
        }),
      });
    } else if (u.includes("127.0.0.1:19999")) {
      mpvBridgeHits.push(req.data || "");
      req.onload({ status: 200, statusText: "OK", finalUrl: u, responseText: "OK" });
    } else {
      req.onload({ status: 404, statusText: "Not Found", finalUrl: u, responseText: "{}" });
    }
  }, 5);
};

const fakeWindow = {
  location: { href: "https://gofile.io/d/folder_demo", pathname: "/d/folder_demo", hostname: "gofile.io", origin: "https://gofile.io" },
  document: fakeDoc,
  navigator: { language: "en-US" },
  Node: FakeNode,
  URL,
  AbortController,
  getComputedStyle: () => ({ position: "static" }),
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  appdata,
  __4NDR0_HOTKEY_BUS__: fakeBus,
  setTimeout,
  clearTimeout,
};
fakeWindow.window = fakeWindow;
fakeWindow.unsafeWindow = fakeWindow;

const sandbox = {
  ...fakeWindow,
  console: { log: () => {}, warn: () => {}, debug: () => {}, error: () => {} },
  MutationObserver: class { observe() {} disconnect() {} },
  GM_getValue: (k, d) => (gmStore.has(k) ? gmStore.get(k) : d),
  GM_setValue: (k, v) => gmStore.set(k, v),
  GM_deleteValue: (k) => gmStore.delete(k),
  GM_setClipboard: (t) => { lastCopied = String(t); },
  GM_registerMenuCommand: () => {},
  GM_download: (opts) => { gmDownloads.push(opts); if (opts.onload) opts.onload(); },
  GM_xmlhttpRequest: fakeGmXhr,
};

vm.runInNewContext(distCode, sandbox, { filename: "Gofile++.user.js" });
const gfApi = fakeWindow.__4NDR0_GOFILE__;
assert.ok(gfApi && gfApi.version === "3.3.2", "__4NDR0_GOFILE__ v3.3.2 diagnostic surface must be exposed");

// Wait for boot autoLoadAllPages (page 2) to settle
await new Promise((r) => setTimeout(r, 90));

// 1. Size parsing & formatting
assert.equal(gfApi.parseSizeToBytes("2048"), 2048, "parseSizeToBytes parses integer strings");
assert.equal(gfApi.parseSizeToBytes("1.2 GB"), 1_200_000_000, "parseSizeToBytes parses GB strings");
assert.equal(gfApi.formatBytes(1024 * 1024 * 1024), "1.00 GB", "formatBytes formats GB cleanly");

// 2. Auto-load page 2 via Gofile /contents API + deduplication + default Largest-First sort
const sorted = gfApi.sortDirectoryItems();
assert.equal(sorted.length, 4, "autoLoadAllPages must merge page 2 and deduplicate f_huge (4 unique files)");
assert.deepEqual(
  Array.from(sorted, (i) => i.id),
  ["f_mega2", "f_huge", "f_mid", "f_small"],
  "default sort must order Largest File First across all merged pages"
);
assert.deepEqual(
  Array.from(itemsList.children, (n) => n.getAttribute("data-item-id")),
  ["f_huge", "f_mid", "f_small"],
  "DOM rows in #filemanager_itemslist must be sorted Largest File First"
);

// 3. Sort modes (Smallest First + Original lossless restore)
gfApi.sortDirectoryItems("size-asc");
assert.deepEqual(
  Array.from(itemsList.children, (n) => n.getAttribute("data-item-id")),
  ["f_small", "f_mid", "f_huge"],
  "size-asc must sort DOM rows Smallest File First"
);
gfApi.sortDirectoryItems("original");
assert.deepEqual(
  Array.from(itemsList.children, (n) => n.getAttribute("data-item-id")),
  ["f_small", "f_huge", "f_mid"],
  "original sort must restore original DOM order losslessly"
);
gfApi.sortDirectoryItems("size-desc");

// 4. Visited tracking: dim / hide / show / unmark / restore / export / import
gfApi.addVisited("f_huge");
assert.equal(gfApi.isVisited("f_huge"), true, "addVisited must persist visited id");
const hugeRow = itemsList.querySelector('[data-item-id="f_huge"]');
assert.equal(hugeRow.classList.contains("psi-gf-visited"), true, "visited row must have psi-gf-visited class");
assert.equal(hugeRow.classList.contains("psi-gf-mode-dim"), true, "default visited mode must apply psi-gf-mode-dim");

gfApi.setVisitedMode("hide", false);
assert.equal(hugeRow.classList.contains("psi-gf-mode-hide"), true, "hide mode must apply psi-gf-mode-hide");
gfApi.setVisitedMode("show", false);
assert.equal(hugeRow.classList.contains("psi-gf-mode-hide"), false, "show mode must clear psi-gf-mode-hide");

const exported = gfApi.exportVisitedRegistry();
assert.ok(exported.includes('"f_huge"'), "exportVisitedRegistry must include visited id");
gfApi.unmarkVisited("f_huge");
assert.equal(gfApi.isVisited("f_huge"), false, "unmarkVisited must clear id");

const imp = gfApi.importVisitedRegistry(exported);
assert.equal(imp.added, 1, "importVisitedRegistry must restore exported id");
assert.throws(
  () => gfApi.importVisitedRegistry(JSON.stringify({ "__proto__": 1, "bad id!": 2 })),
  /no valid item IDs/,
  "importVisitedRegistry must reject payloads with zero valid IDs"
);

const restored = gfApi.restoreCurrentFolderVisited();
assert.equal(restored, 1, "restoreCurrentFolderVisited must restore visited items in folder");
assert.equal(gfApi.isVisited("f_huge"), false, "f_huge must be unvisited after folder restore");

// 5. URL Ledger copy
await gfApi.copyUrlLedger();
assert.ok(lastCopied.includes("mega_4k_page2.mp4"), "copyUrlLedger must include page-2 merged direct link");

// 6. NetHook m3u8 sniffing + Copy m3u8 URLs Only + m3u8-first URL ledger ordering
const sniffed = gfApi.sniffResponseBodyText('{"hls":"https://cdn.gofile.io/hls/f_huge/master.m3u8?token=xyz"}');
assert.equal(sniffed, 1, "sniffResponseBodyText must extract m3u8 playlist URLs");
assert.equal(gfApi.latestPlaylistFromLedger(), "https://cdn.gofile.io/hls/f_huge/master.m3u8?token=xyz", "latestPlaylistFromLedger must return captured m3u8");
await gfApi.copyM3u8Urls();
assert.equal(lastCopied, "https://cdn.gofile.io/hls/f_huge/master.m3u8?token=xyz", "copyM3u8Urls must copy m3u8 playlists only");
await gfApi.copyUrlLedger();
assert.ok(lastCopied.startsWith("https://cdn.gofile.io/hls/f_huge/master.m3u8?token=xyz"), "copyUrlLedger must order m3u8 playlists BEFORE CDN file URLs");

// 7. Authenticated Direct Download (GM_download with Cookie: accountToken=...) + Per-Item Glyphs
const dlOk = await gfApi.nativeDownload("https://store1.gofile.io/download/web/f_huge/archive_huge.mp4", "archive_huge.mp4");
assert.equal(dlOk, true, "nativeDownload must succeed via GM_download");
assert.equal(gmDownloads.length, 1, "nativeDownload must invoke GM_download");
assert.equal(gmDownloads[0].headers.Cookie, "accountToken=guest_tok_999", "nativeDownload must attach guest accountToken cookie");
assert.ok(hugeRow.querySelector(".psi-gf-dl-glyph"), "file row must inject per-item Direct DL glyph");
assert.ok(hugeRow.querySelector(".psi-gf-stream-glyph"), "file row must inject per-item Stream/m3u8 glyph");

// 8. Bulk Direct Download Queue + Stream Aggregation Queue + MPV Bridge + Diagnostic Probe
const streamRes = await gfApi.processStreamQueue();
assert.ok(streamRes.count >= 4 && streamRes.playlists >= 1, "processStreamQueue must aggregate m3u8 and CDN streams");
gfApi.restoreCurrentFolderVisited();
const bulkRes = await gfApi.processBulkQueue();
assert.equal(bulkRes.completed, 4, "processBulkQueue must direct-download all 4 unvisited items");
const mpvOk = await gfApi.streamToLocalMpv("https://cdn.gofile.io/hls/f_huge/master.m3u8?token=xyz");
assert.equal(mpvOk, true, "streamToLocalMpv must dispatch to local MPV bridge");
assert.equal(mpvBridgeHits.length, 1, "MPV bridge at 127.0.0.1:19999 must receive POST payload");
const probe = gfApi.executeDiagnosticProbe();
assert.equal(probe.version, "3.3.2", "executeDiagnosticProbe must report v3.3.2");
assert.ok(probe.ledgerM3u8 >= 1 && probe.ledgerFiles >= 4, "diagnostic probe must report ledger m3u8 and CDN counts");

// 9. Full Bunkr++ Hotkey bus announcement parity (V/B/S/U/M/K/L/R)
assert.deepEqual(
  Array.from(announcedKeys, (a) => a.id),
  ["V", "B", "S", "U", "M", "K", "L", "R"],
  "Gofile++ must announce V/B/S/U/M/K/L/R on __4NDR0_HOTKEY_BUS__"
);

// 10. R20 Regression: strict API/blob rejection, JSON-escaped response sniffing, directLink/serverSelected extraction
assert.equal(gfApi.isApiEndpointUrl("https://api.gofile.io/contents/f_root"), true, "isApiEndpointUrl must reject api.gofile.io URLs");
assert.equal(gfApi.isApiEndpointUrl("https://gofile.io/d/f_root"), true, "isApiEndpointUrl must reject gofile.io/d/ folder URLs");
assert.equal(gfApi.isApiEndpointUrl("blob:https://gofile.io/abc-123"), true, "isApiEndpointUrl must reject blob: URLs");
assert.equal(gfApi.isGofileMediaUrl("https://api.gofile.io/contents/f_root"), false, "isGofileMediaUrl must reject api.gofile.io URLs");
assert.equal(gfApi.recordLedger("https://api.gofile.io/contents/f_root"), false, "recordLedger must reject api.gofile.io URLs");
assert.equal(gfApi.recordLedger("blob:https://gofile.io/abc-123"), false, "recordLedger must reject blob: URLs");

const escCount = gfApi.sniffResponseBodyText('{"api":"https:\/\/api.gofile.io\/contents\/x","link":"https:\/\/store-eu-par-2.gofile.io\/download\/web\/v99\/clip.mp4","hls":"https:\u002F\u002Fcdn.gofile.io\u002Fhls\u002Fv99\u002Findex.m3u8?t=9"}');
assert.equal(escCount, 2, "sniffResponseBodyText must unescape JSON slashes BEFORE matching and skip api.gofile.io");
assert.equal(gfApi.latestPlaylistFromLedger(), "https://cdn.gofile.io/hls/v99/index.m3u8?t=9", "latestPlaylistFromLedger must capture \u002F-escaped m3u8");

assert.equal(
  gfApi.extractDirectFileLink({
    id: "id1",
    name: "vid.mp4",
    link: "https://gofile.io/d/folder_page_not_media",
    directLink: "https://store5.gofile.io/download/direct/id1/vid.mp4",
  }),
  "https://store5.gofile.io/download/direct/id1/vid.mp4",
  "extractDirectFileLink must prefer directLink over folder page URL"
);
assert.equal(
  gfApi.extractDirectFileLink({
    id: "id2",
    name: "movie 01.mp4",
    link: "https://api.gofile.io/contents/bad",
    serverSelected: "store-na-phx-1",
  }),
  "https://store-na-phx-1.gofile.io/download/web/id2/movie%2001.mp4",
  "extractDirectFileLink must synthesize store*.gofile.io/download/web/ from serverSelected when link is invalid"
);
assert.equal(
  gfApi.extractDirectFileLink({ id: "id3", name: "x.mp4", link: "https://api.gofile.io/contents/bad" }),
  "",
  "extractDirectFileLink must return empty string rather than API URL"
);

// resolveStreamUrlForItem must never return blob: or api.gofile.io
const resolvedBad = await gfApi.resolveStreamUrlForItem({ id: "nonexistent_99", name: "x.mp4", link: "https://api.gofile.io/contents/bad" });
assert.equal(resolvedBad, "", "resolveStreamUrlForItem must never return api.gofile.io URL");

// 11. R21 Live-Site Regression: thumbnail rejection (/thumb_*), structured /contents/ JSON ingestion without appdata & page-1 hydration
const LIVE_THUMB = "https://store-na-phx-5.gofile.io/download/web/2bf06f64-f942-4797-a5ff-60ef3c5c92fc/thumb_e335b98427cabdef228d8a0c0142fde1";
assert.equal(gfApi.isThumbnailUrl(LIVE_THUMB), true, "isThumbnailUrl must detect Gofile /thumb_* URLs");
assert.equal(gfApi.isGofileMediaUrl(LIVE_THUMB), false, "isGofileMediaUrl must reject Gofile /thumb_* URLs");
assert.equal(gfApi.recordLedger(LIVE_THUMB), false, "recordLedger must refuse to store /thumb_* thumbnail URLs");
assert.equal(
  gfApi.sniffResponseBodyText(`{"thumb":"${LIVE_THUMB}","real":"https://store-na-phx-5.gofile.io/download/web/2bf06f64-f942-4797-a5ff-60ef3c5c92fc/full_video.mp4"}`),
  1,
  "sniffResponseBodyText must ignore /thumb_* URL and capture only the real video URL"
);
assert.ok(!gfApi.getUrlLedger().includes(LIVE_THUMB), "urlLedger must never contain /thumb_* thumbnail URLs");

// Simulate modern Gofile where unsafeWindow.appdata is completely absent, hydrated via sniffed /contents/ JSON
const savedAppdata = fakeWindow.appdata;
fakeWindow.appdata = null;
sandbox.appdata = null;
fakeWindow.location.pathname = "/d/P4mIqs9P";
const ingested = gfApi.ingestContentsPayload({
  status: "ok",
  data: {
    id: "uuid-folder-p4m",
    code: "P4mIqs9P",
    children: {
      "2bf06f64-f942-4797-a5ff-60ef3c5c92fc": {
        id: "2bf06f64-f942-4797-a5ff-60ef3c5c92fc",
        type: "file",
        name: "real_clip_4k.mp4",
        size: 524288000,
        link: "https://store-na-phx-5.gofile.io/download/web/2bf06f64-f942-4797-a5ff-60ef3c5c92fc/real_clip_4k.mp4"
      }
    }
  }
}, "P4mIqs9P");
assert.equal(ingested, 1, "ingestContentsPayload must ingest file children from /contents/ JSON");
const sniffedItems = gfApi.collectFolderItems();
assert.equal(sniffedItems.length, 1, "collectFolderItems must return hydrated items even when appdata is null");
assert.equal(sniffedItems[0].name, "real_clip_4k.mp4", "hydrated item must preserve filename");
assert.equal(sniffedItems[0].link, "https://store-na-phx-5.gofile.io/download/web/2bf06f64-f942-4797-a5ff-60ef3c5c92fc/real_clip_4k.mp4", "hydrated item must carry direct CDN link");
fakeWindow.appdata = savedAppdata;
sandbox.appdata = savedAppdata;

// 12. R22 Regression: Opening Bulk Panel + sortDirectoryItems must NOT cause RangeError stack overflow
gfApi.toggleBulkPanel(true);
const bulkPanelEl = sandbox.document.getElementById("psi-gf-bulk-panel");
assert.ok(bulkPanelEl && bulkPanelEl.classList.contains("psi-open"), "toggleBulkPanel(true) must open bulk panel");
const sortedWhileOpen = gfApi.sortDirectoryItems("size-desc");
assert.equal(sortedWhileOpen.length, 4, "sortDirectoryItems while Bulk Panel is open must complete without RangeError");
gfApi.renderBulkList();
gfApi.toggleBulkPanel(false);
assert.equal(bulkPanelEl.classList.contains("psi-open"), false, "toggleBulkPanel(false) must close bulk panel cleanly");

// 13. R23 Regression: @connect gofile.io + nativeDownload falls back to browser-native anchor when GM_download & gmFetch throw NetError
assert.ok(distCode.includes("@connect     gofile.io"), "dist Gofile++ must declare @connect gofile.io");
assert.ok(distCode.includes("@connect     127.0.0.1"), "dist Gofile++ must declare @connect 127.0.0.1");
const savedGmDl = sandbox.GM_download;
const savedGmXhr = sandbox.GM_xmlhttpRequest;
sandbox.GM_download = (opts) => { if (opts.onerror) opts.onerror({ error: "network" }); };
sandbox.GM_xmlhttpRequest = (opts) => { if (opts.onerror) opts.onerror(new Error("network error")); };
const fallbackOk = await gfApi.nativeDownload("https://store-na-phx-5.gofile.io/download/web/vid77/large_clip.mp4", "large_clip.mp4");
assert.equal(fallbackOk, true, "nativeDownload must fall back cleanly to browser-native anchor when GM_download & gmFetch fail with NetError");
sandbox.GM_download = savedGmDl;
sandbox.GM_xmlhttpRequest = savedGmXhr;

console.log("GOFILE++ TEST: ALL PASS (65 assertions)");
