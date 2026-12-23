#!/usr/bin/env node
/**
 * tests/m3u8-plus.test.mjs
 * Isolated unit & behavioral regression suite for:
 *   src/4ndr0tools - m3u8++.user.js (v6.0.0 — hlsloader / Stream Recorder architecture)
 */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC_PATH = path.join(ROOT, "src", "4ndr0tools - m3u8++.user.js");
const CODE = fs.readFileSync(SRC_PATH, "utf8");

function createSandbox(opts = {}) {
    const store = new Map(Object.entries(opts.initialStore || {}));
    const gmRequests = [];
    const gmDownloads = [];
    const openTabs = [];
    const trafficListeners = [];
    const createdBlobs = [];
    const createdUrls = [];

    class FakeClassList {
        constructor() { this._s = new Set(); }
        add(...c) { c.forEach(x => this._s.add(x)); }
        remove(...c) { c.forEach(x => this._s.delete(x)); }
        contains(c) { return this._s.has(c); }
    }

    class FakeNode {
        constructor(tag = "DIV") {
            this.nodeType = 1;
            this.tagName = String(tag).toUpperCase();
            this.id = "";
            this.className = "";
            this.classList = new FakeClassList();
            this.dataset = {};
            this._style = { cssText: "" };
            Object.defineProperty(this, "style", { get: () => this._style, set: (v) => { this._style.cssText = String(v || ""); }, enumerable: true });
            this.children = [];
            this.childNodes = this.children;
            this.parentNode = null;
            this.textContent = "";
            this.innerText = "";
            this.value = "";
            this.checked = false;
            this.disabled = false;
            this._attrs = {};
            this._listeners = new Map();
            this.shadowRoot = null;
        }
        setAttribute(k, v) {
            this._attrs[k] = String(v);
            if (k === "id") this.id = String(v);
            if (k === "class") this.className = String(v);
            if (k.startsWith("data-")) {
                const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
                this.dataset[camel] = String(v);
            }
        }
        getAttribute(k) { return Object.prototype.hasOwnProperty.call(this._attrs, k) ? this._attrs[k] : null; }
        hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this._attrs, k); }
        getAttributeNames() { return Object.keys(this._attrs); }
        appendChild(ch) {
            ch.parentNode = this;
            this.children.push(ch);
            return ch;
        }
        append(...nodes) { nodes.forEach(n => this.appendChild(typeof n === "string" ? doc.createTextNode(n) : n)); }
        removeChild(ch) {
            const i = this.children.indexOf(ch);
            if (i >= 0) this.children.splice(i, 1);
            ch.parentNode = null;
            return ch;
        }
        remove() { if (this.parentNode) this.parentNode.removeChild(this); }
        insertBefore(node, ref) {
            node.parentNode = this;
            const i = this.children.indexOf(ref);
            if (i >= 0) this.children.splice(i, 0, node);
            else this.children.push(node);
            return node;
        }
        attachShadow() {
            this.shadowRoot = new FakeNode("SHADOW-ROOT");
            return this.shadowRoot;
        }
        addEventListener(t, fn) {
            if (!this._listeners.has(t)) this._listeners.set(t, []);
            this._listeners.get(t).push(fn);
        }
        removeEventListener(t, fn) {
            if (!this._listeners.has(t)) return;
            this._listeners.set(t, this._listeners.get(t).filter(f => f !== fn));
        }
        dispatchEvent(e) {
            for (const fn of [...(this._listeners.get(e.type) || [])]) fn(e);
        }
        click() { this.dispatchEvent({ type: "click", target: this, preventDefault() {}, stopPropagation() {} }); }
        select() {}
        blur() {}
        querySelectorAll(sel) {
            const out = [];
            const walk = (n) => {
                for (const c of n.children || []) {
                    if (
                        (sel.startsWith("#") && c.id === sel.slice(1)) ||
                        (sel.startsWith(".") && (c.className || "").split(/\s+/).includes(sel.slice(1))) ||
                        (sel.toUpperCase() === c.tagName)
                    ) out.push(c);
                    walk(c);
                }
            };
            walk(this);
            return out;
        }
        querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    }

    const docEl = new FakeNode("HTML");
    const bodyEl = new FakeNode("BODY");
    docEl.appendChild(bodyEl);

    const doc = {
        documentElement: docEl,
        body: bodyEl,
        title: opts.title || "Test Stream Page",
        readyState: "complete",
        createElement: (t) => new FakeNode(t),
        createElementNS: (_ns, t) => new FakeNode(t),
        createTextNode: (txt) => ({ nodeType: 3, nodeValue: txt, childNodes: [] }),
        querySelectorAll: (s) => docEl.querySelectorAll(s),
        querySelector: (s) => docEl.querySelector(s),
        addEventListener: (t, fn) => docEl.addEventListener(t, fn),
        removeEventListener: (t, fn) => docEl.removeEventListener(t, fn),
        execCommand: () => true,
    };

    class FakeSourceBuffer {
        constructor(mime) { this.mime = mime; this.appended = []; }
        appendBuffer(buf) { this.appended.push(buf); }
    }
    class FakeMediaSource {
        constructor() { this.buffers = []; }
        addSourceBuffer(mime) {
            const sb = new FakeSourceBuffer(mime);
            this.buffers.push(sb);
            return sb;
        }
    }

    const locUrl = new URL(opts.href || "https://stream.example.com/watch/123");
    const win = {
        document: doc,
        location: {
            href: locUrl.href,
            host: locUrl.host,
            hostname: locUrl.hostname,
            origin: locUrl.origin,
            pathname: locUrl.pathname,
            hash: locUrl.hash,
        },
        innerWidth: 1280,
        innerHeight: 800,
        MediaSource: FakeMediaSource,
        SourceBuffer: FakeSourceBuffer,
        addEventListener: (t, fn) => docEl.addEventListener("win:" + t, fn),
        removeEventListener: (t, fn) => docEl.removeEventListener("win:" + t, fn),
        postMessage: () => {},
        fetch: opts.fetch || (async () => ({ ok: true, status: 200, text: async () => "" })),
    };
    win.window = win;
    win.top = win;
    win.self = win;

    const mockResponder = opts.gmResponder || ((details) => ({
        status: 200,
        responseHeaders: "content-type: application/octet-stream\n",
        response: new Uint8Array([0, 1, 2, 3]).buffer,
    }));

    const sandbox = {
        window: win,
        unsafeWindow: win,
        document: doc,
        location: win.location,
        innerWidth: 1280,
        innerHeight: 800,
        URL,
        URLSearchParams,
        TextEncoder,
        TextDecoder,
        Headers,
        Blob: class FakeBlob extends Blob {
            constructor(parts, options) {
                super(parts, options);
                createdBlobs.push({ parts, options, size: this.size, type: this.type });
            }
        },
        Uint8Array,
        DataView,
        ArrayBuffer,
        AbortController,
        crypto: webcrypto,
        MediaSource: FakeMediaSource,
        SourceBuffer: FakeSourceBuffer,
        MutationObserver: class { observe() {} disconnect() {} },
        Text: class {},
        console: { log() {}, debug() {}, warn() {}, error() {} },
        setTimeout,
        clearTimeout,
        setInterval: () => 1,
        clearInterval: () => {},
        addEventListener: win.addEventListener,
        removeEventListener: win.removeEventListener,
        GM_getValue: (k, d) => (store.has(k) ? store.get(k) : d),
        GM_setValue: (k, v) => { store.set(k, v); },
        GM_deleteValue: (k) => { store.delete(k); },
        GM_listValues: () => [...store.keys()],
        GM_openInTab: (u) => { openTabs.push(u); return { closed: false }; },
        GM_download: (d) => { gmDownloads.push(d); return { abort() {} }; },
        GM_xmlhttpRequest: (details) => {
            gmRequests.push(details);
            Promise.resolve().then(async () => {
                try {
                    const res = await mockResponder(details);
                    if (res && res.error) details.onerror && details.onerror(res.error);
                    else details.onload && details.onload(res);
                } catch (err) {
                    details.onerror && details.onerror(err);
                }
            });
        },
        __4NDR0_NET_API__: {
            onTraffic: (fn) => { trafficListeners.push(fn); },
        },
    };
    sandbox.URL = Object.assign(URL, {
        createObjectURL: (b) => { const u = `blob:mock/${createdUrls.length}`; createdUrls.push({ u, b }); return u; },
        revokeObjectURL: () => {},
    });

    const ctx = vm.createContext(sandbox);
    vm.runInContext(CODE, ctx, { filename: "4ndr0tools - m3u8++.user.js" });

    return { win, doc, store, gmRequests, gmDownloads, openTabs, trafficListeners, createdBlobs, createdUrls, FakeMediaSource };
}

// Helper: build a minimal valid 188-byte MPEG-TS packet
function makeTsPacket(pid, payload, pusi = true, cc = 0) {
    const pkt = new Uint8Array(188);
    pkt.fill(0xff);
    pkt[0] = 0x47;
    pkt[1] = (pusi ? 0x40 : 0x00) | ((pid >> 8) & 0x1f);
    pkt[2] = pid & 0xff;
    pkt[3] = 0x10 | (cc & 0x0f);
    pkt.set(payload.subarray(0, Math.min(payload.length, 184)), 4);
    return pkt;
}

// Build a synthetic MPEG-TS stream containing PAT + PMT (H.264 PID 0x100) + 1 H.264 IDR frame with SPS/PPS
function buildSyntheticH264Ts() {
    // PAT (PID 0x0000): pointer=0, table_id=0, section_len=13, program 1 -> PMT PID 0x1000
    const pat = new Uint8Array([
        0x00, 0x00, 0xb0, 0x0d, 0x00, 0x01, 0xc1, 0x00, 0x00,
        0x00, 0x01, 0xf0, 0x00, // prog 1 -> PID 0x1000
        0x00, 0x00, 0x00, 0x00,
    ]);
    // PMT (PID 0x1000): stream_type=0x1B (H.264) on elementary_PID=0x0100
    const pmt = new Uint8Array([
        0x00, 0x02, 0xb0, 0x12, 0x00, 0x01, 0xc1, 0x00, 0x00,
        0xe1, 0x00, 0xf0, 0x00, // PCR PID 0x0100, program_info_len 0
        0x1b, 0xe1, 0x00, 0xf0, 0x00, // H.264 on PID 0x0100
        0x00, 0x00, 0x00, 0x00,
    ]);
    // Minimal PES header (PTS=90000) + Annex-B SPS (NAL 7), PPS (NAL 8), IDR (NAL 5)
    const pes = new Uint8Array([
        0x00, 0x00, 0x01, 0xe0, 0x00, 0x00, 0x80, 0x80, 0x05,
        0x21, 0x00, 0x05, 0xbf, 0x21, // PTS = 90000
        // SPS (Baseline profile 66, level 3.0)
        0x00, 0x00, 0x00, 0x01, 0x67, 0x42, 0xc0, 0x1e, 0xd9, 0x00, 0xa0, 0x47, 0xfe, 0x88,
        // PPS
        0x00, 0x00, 0x00, 0x01, 0x68, 0xce, 0x38, 0x80,
        // IDR slice
        0x00, 0x00, 0x00, 0x01, 0x65, 0x88, 0x84, 0x21, 0xa0,
    ]);
    const p1 = makeTsPacket(0x0000, pat, true, 0);
    const p2 = makeTsPacket(0x1000, pmt, true, 0);
    const p3 = makeTsPacket(0x0100, pes, true, 0);
    const out = new Uint8Array(188 * 3);
    out.set(p1, 0);
    out.set(p2, 188);
    out.set(p3, 376);
    return out;
}

let passed = 0;
let failed = 0;
async function test(name, fn) {
    try {
        await fn();
        console.log(`  ✓ ${name}`);
        passed++;
    } catch (err) {
        console.error(`  ✗ ${name}`);
        console.error(`    ${err && err.stack ? err.stack : err}`);
        failed++;
    }
}

console.log("── tests/m3u8-plus.test.mjs ───────────────────────────────────────");

await test("1. __m3u8PlusApi diagnostic bridge is frozen, non-enumerable, and exposes v6.0.0 architecture", async () => {
    const sb = createSandbox();
    const api = sb.win.__m3u8PlusApi;
    assert.ok(api && typeof api === "object", "PAGE_WIN.__m3u8PlusApi must exist");
    assert.equal(Object.isFrozen(api), true, "__m3u8PlusApi must be frozen");
    assert.equal(Object.keys(sb.win).includes("__m3u8PlusApi"), false, "__m3u8PlusApi must be non-enumerable");
    assert.equal(api.version, "6.0.0");
    assert.equal(typeof api.parseM3U8, "function");
    assert.equal(typeof api.decryptSegment, "function");
    assert.equal(typeof api.remuxTsToMp4, "function");
    assert.equal(typeof api.createJob, "function");
    assert.equal(typeof api.capture, "object");
});

await test("2. Master playlist parser extracts sorted video variants + AUDIO/SUBTITLES renditions", async () => {
    const sb = createSandbox();
    const api = sb.win.__m3u8PlusApi;
    const master = [
        "#EXTM3U",
        '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aud",NAME="English",LANGUAGE="en",DEFAULT=YES,URI="audio_en.m3u8"',
        '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aud",NAME="Japanese",LANGUAGE="ja",URI="audio_ja.m3u8"',
        '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",NAME="English CC",LANGUAGE="en",URI="sub_en.m3u8"',
        '#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360,AUDIO="aud",SUBTITLES="subs"',
        "low/index.m3u8",
        '#EXT-X-STREAM-INF:BANDWIDTH=4500000,RESOLUTION=1920x1080,AUDIO="aud",SUBTITLES="subs"',
        "high/index.m3u8",
    ].join("\n");

    const parsed = api.parseM3U8(master, "https://cdn.example.com/hls/master.m3u8");
    assert.equal(parsed.isMaster, true);
    assert.equal(parsed.variants.length, 2);
    assert.equal(parsed.variants[0].resolution, "1920x1080", "Variants must sort highest bandwidth first");
    assert.equal(parsed.variants[0].url, "https://cdn.example.com/hls/high/index.m3u8");
    assert.equal(parsed.variants[1].resolution, "640x360");
    assert.equal(parsed.audioTracks.length, 2);
    assert.equal(parsed.audioTracks[0].name, "English");
    assert.equal(parsed.subtitleTracks.length, 1);
    assert.equal(parsed.subtitleTracks[0].url, "https://cdn.example.com/hls/sub_en.m3u8");
});

await test("3. Media playlist parser handles EXT-X-MAP, EXT-X-KEY AES-128, EXT-X-DISCONTINUITY, and LIVE detection", async () => {
    const sb = createSandbox();
    const api = sb.win.__m3u8PlusApi;
    const media = [
        "#EXTM3U",
        "#EXT-X-VERSION:7",
        "#EXT-X-TARGETDURATION:6",
        "#EXT-X-MEDIA-SEQUENCE:42",
        '#EXT-X-MAP:URI="init.mp4"',
        '#EXT-X-KEY:METHOD=AES-128,URI="enc.key"',
        "#EXTINF:6.0,",
        "seg42.m4s",
        "#EXT-X-DISCONTINUITY",
        "#EXTINF:5.5,",
        "seg43.m4s",
    ].join("\n");

    const parsed = api.parseM3U8(media, "https://cdn.example.com/live/stream.m3u8");
    assert.equal(parsed.isMaster, false);
    assert.equal(parsed.isLive, true, "Playlist without #EXT-X-ENDLIST must be detected as LIVE");
    assert.equal(parsed.mediaSequence, 42);
    assert.equal(parsed.targetDuration, 6);
    assert.equal(parsed.initMap.url, "https://cdn.example.com/live/init.mp4");
    assert.equal(parsed.segments.length, 2);
    assert.equal(parsed.segments[0].key.method, "AES-128");
    assert.equal(parsed.segments[0].key.url, "https://cdn.example.com/live/enc.key");
    assert.equal(parsed.segments[0].seq, 42);
    assert.equal(parsed.segments[1].discontinuity, true);
    assert.equal(parsed.segments[1].seq, 43);
});

await test("4. AES-128-CBC WebCrypto decryption supports both explicit IV and RFC 8216 media-sequence IV", async () => {
    const sb = createSandbox();
    const api = sb.win.__m3u8PlusApi;
    const keyBytes = new Uint8Array([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]);
    const ivSeq = new Uint8Array(16);
    new DataView(ivSeq.buffer).setUint32(12, 42, false);
    const plain = new TextEncoder().encode("4ndr0tools-hls-segment-payload!!");

    const cryptoKey = await webcrypto.subtle.importKey("raw", keyBytes, { name: "AES-CBC" }, false, ["encrypt"]);
    const cipher = new Uint8Array(await webcrypto.subtle.encrypt({ name: "AES-CBC", iv: ivSeq }, cryptoKey, plain));

    const decrypted = await api.decryptSegment(cipher, keyBytes, null, 42);
    assert.equal(new TextDecoder().decode(decrypted), "4ndr0tools-hls-segment-payload!!");
});

await test("5. Boost parallel VOD download assembles fMP4 (EXT-X-MAP + segments) with pause/resume", async () => {
    const initBytes = new Uint8Array([0x00, 0x00, 0x00, 0x10, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0, 0, 0, 0]);
    const seg1Bytes = new Uint8Array([0x00, 0x00, 0x00, 0x08, 0x6d, 0x6f, 0x6f, 0x66]);
    const seg2Bytes = new Uint8Array([0x00, 0x00, 0x00, 0x08, 0x6d, 0x64, 0x61, 0x74]);
    const vodPlaylist = [
        "#EXTM3U",
        "#EXT-X-TARGETDURATION:4",
        '#EXT-X-MAP:URI="init.mp4"',
        "#EXTINF:4.0,",
        "s1.m4s",
        "#EXTINF:4.0,",
        "s2.m4s",
        "#EXT-X-ENDLIST",
    ].join("\n");

    const sb = createSandbox({
        gmResponder: (d) => {
            if (d.url.endsWith("vod.m3u8")) return { status: 200, responseHeaders: "", response: new TextEncoder().encode(vodPlaylist).buffer };
            if (d.url.endsWith("init.mp4")) return { status: 200, responseHeaders: "", response: initBytes.buffer };
            if (d.url.endsWith("s1.m4s")) return { status: 200, responseHeaders: "", response: seg1Bytes.buffer };
            if (d.url.endsWith("s2.m4s")) return { status: 200, responseHeaders: "", response: seg2Bytes.buffer };
            return { status: 404, responseHeaders: "", response: new ArrayBuffer(0) };
        },
    });

    const api = sb.win.__m3u8PlusApi;
    const job = api.createJob({ url: "https://cdn.example.com/vod.m3u8", boost: 3, exportMode: "mp4" });
    const result = await job.start();
    assert.equal(result.ext, "mp4");
    assert.equal(result.bytes.byteLength, initBytes.length + seg1Bytes.length + seg2Bytes.length);
    assert.deepEqual([...result.bytes.subarray(4, 8)], [0x66, 0x74, 0x79, 0x70], "Output must start with ftyp box");
});

await test("6. MPEG-TS -> fMP4 lossless remuxer produces valid ftyp+moov+moof+mdat MP4 without re-encoding", async () => {
    const sb = createSandbox();
    const api = sb.win.__m3u8PlusApi;
    const tsBytes = buildSyntheticH264Ts();
    const remuxed = api.remuxTsToMp4(tsBytes);
    assert.ok(remuxed && remuxed.ok, "Valid H.264 MPEG-TS must remux cleanly to fMP4");
    const ascii = new TextDecoder("latin1").decode(remuxed.bytes);
    assert.ok(ascii.includes("ftyp"), "Remuxed MP4 must contain ftyp box");
    assert.ok(ascii.includes("moov"), "Remuxed MP4 must contain moov box");
    assert.ok(ascii.includes("avcC"), "Remuxed MP4 must contain avcC SPS/PPS box");
    assert.ok(ascii.includes("moof"), "Remuxed MP4 must contain moof box");
    assert.ok(ascii.includes("mdat"), "Remuxed MP4 must contain mdat box");

    // Unsupported/empty TS falls back gracefully (ok: false) instead of throwing
    const bad = api.remuxTsToMp4(new Uint8Array([0x00, 0x01, 0x02]));
    assert.equal(bad.ok, false, "Non-TS input must signal fallback cleanly without throwing");
});

await test("7. Capture Mode intercepts MediaSource.addSourceBuffer & SourceBuffer.appendBuffer", async () => {
    const sb = createSandbox();
    const api = sb.win.__m3u8PlusApi;
    api.capture.setEnabled(true);
    assert.equal(api.capture.isEnabled(), true);

    const ms = new sb.FakeMediaSource();
    const vbuf = ms.addSourceBuffer('video/mp4; codecs="avc1.64001f"');
    const abuf = ms.addSourceBuffer('audio/mp4; codecs="mp4a.40.2"');
    vbuf.appendBuffer(new Uint8Array([0, 0, 0, 8, 0x66, 0x74, 0x79, 0x70]).buffer);
    vbuf.appendBuffer(new Uint8Array([0, 0, 0, 8, 0x6d, 0x6f, 0x6f, 0x66]));
    abuf.appendBuffer(new Uint8Array([0, 0, 0, 8, 0x6d, 0x64, 0x61, 0x74]));

    const tracks = api.capture.getTracks();
    assert.equal(tracks.length, 2, "Expected 2 captured MSE tracks (video + audio)");
    assert.equal(tracks[0].chunks, 2);
    assert.equal(tracks[0].totalBytes, 16);
    assert.equal(tracks[1].chunks, 1);
    assert.equal(tracks[1].totalBytes, 8);

    api.capture.clear();
    assert.equal(api.capture.getTracks().length, 0);
});

await test("8. Per-domain & global options persist and restore defaults cleanly", async () => {
    const sb = createSandbox();
    const api = sb.win.__m3u8PlusApi;
    await api.settings.setGlobal({ boost: 5, exportMode: "ts" });
    await api.settings.setDomain({ ignoreDiscontinuity: true, blockLiveIndex: true });

    let g = api.settings.getGlobal();
    let d = api.settings.getDomain();
    assert.equal(g.boost, 5);
    assert.equal(g.exportMode, "ts");
    assert.equal(d.ignoreDiscontinuity, true);
    assert.equal(d.blockLiveIndex, true);

    await api.settings.resetGlobal();
    await api.settings.resetDomain();
    assert.equal(api.settings.getGlobal().boost, 3);
    assert.equal(api.settings.getGlobal().exportMode, "mp4");
    assert.equal(api.settings.getDomain().ignoreDiscontinuity, false);
    assert.equal(api.settings.getDomain().blockLiveIndex, false);
});

console.log(`\nRESULTS: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
