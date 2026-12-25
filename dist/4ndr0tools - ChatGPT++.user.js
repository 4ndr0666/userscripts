// ==UserScript==
// @name         4ndr0tools - ChatGPT++
// @namespace    https://github.com/4ndr0666/userscripts
// @author       4ndr0666
// @version      1.12.0
// @description  Send one image prompt (with held reference images, smart stop, auto-model alternation, auto-clarification, failed-thread cleanup, and accurate live usage limits) to ChatGPT many times, pick model/effort, watch usage limits, and see the images in a live gallery.
// @icon         data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%20128%20128%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20stroke%3D%22%2300E5FF%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M%2064%2C12%20A%2052%2C52%200%201%201%2063.9%2C12%20Z%22%20stroke-dasharray%3D%2221.78%2021.78%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M%2064%2C20%20A%2044%2C44%200%201%201%2063.9%2C20%20Z%22%20stroke-dasharray%3D%2210%2010%22%20stroke-width%3D%221.5%22%20opacity%3D%220.7%22%2F%3E%3Cpath%20d%3D%22M64%2030%20L91.3%2047%20L91.3%2081%20L64%2098%20L36.7%2081%20L36.7%2047%20Z%22%2F%3E%3Ctext%20x%3D%2264%22%20y%3D%2267%22%20text-anchor%3D%22middle%22%20dominant-baseline%3D%22middle%22%20fill%3D%22%2300E5FF%22%20stroke%3D%22none%22%20font-size%3D%2256%22%20font-weight%3D%22700%22%20font-family%3D%22Cinzel%20Decorative%2C%20serif%22%3E%CE%A8%3C%2Ftext%3E%3C%2Fsvg%3E
// @downloadURL  https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20ChatGPT++.user.js
// @updateURL    https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20ChatGPT++.user.js
// @match        https://chatgpt.com/*
// @grant        none
// @inject-into  page
// @run-at       document-start
// @noframes
// @license      MIT
// ==/UserScript==

(() => {
  'use strict';

  const pageWin = typeof unsafeWindow !== 'undefined' && unsafeWindow ? unsafeWindow : window;

  // Double-injection guard: a second copy (two userscript managers, or a re-inject)
  // would stack a second panel and double-patch window.fetch.
  if (pageWin.__bulkimgLoaded) return;
  pageWin.__bulkimgLoaded = true;

  const TAG = '[BulkImg]';
  const VERSION = '1.12.0';
  const STORE_KEY = 'bulkimg:settings';
  const HELD_ATTACH_KEY = 'bulkimg:held-attachments';
  const HELD_FILES_KEY = 'bulkimg:held-files';
  const KEEP = '';
  const CURRENT_PROJECT = '__current__';
  const MAX_DL_RETRIES = 3;
  const MAX_HELD_IMAGES = 10;
  const MAX_CLARIFY_RETRIES = 2;
  const DEFAULT_CLARIFY_REPLY = 'Use a 4-panel (2x2) grid composite layout and your best creative judgment. Proceed immediately and generate the image now without asking further questions.';

  // ---------- small helpers ----------
  const SEL = {
    editor: '[data-composer-input] [contenteditable="true"][role="textbox"], div.ProseMirror[contenteditable="true"], #prompt-textarea, textarea[data-id="root"]',
    send: 'button[data-testid="send-button"], button[aria-label="Send prompt"], button[aria-label="Send"], button[aria-label^="Send"], form button[type="submit"]',
    stop: 'button[data-testid="stop-button"], button[aria-label="Stop streaming"], button[aria-label="Stop generating"], button[aria-label="Stop"], button[aria-label^="Stop"]',
    fileInput: 'form input[type="file"], main input[type="file"], input[type="file"][accept*="image"], input[type="file"]',
    uploading: 'form [role="progressbar"], form [data-testid*="upload"], main [role="progressbar"]',
    modelPicker: 'button.__composer-pill[aria-haspopup="menu"], button[class*="__composer-pill"][aria-haspopup="menu"], button[data-testid="model-switcher-dropdown-button"], header#page-header button[aria-haspopup="menu"], button[aria-label*="Model selector" i], button[aria-label*="Select model" i]',
    modelMenuItem: '[role="menuitemradio"], [data-testid^="model-switcher-"], [role="menuitem"]',
    modelMessageSlug: '[data-message-model-slug]',
  };
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const visible = (el) => !!el && el.getClientRects().length > 0;
  const firstVisible = (s) => $$(s).find(visible);
  // Sleep that a Stop press can cut short: the inter-job delay must never hold the run
  // hostage for its full duration (the input allows up to 600 s).
  const sleepUnless = async (ms, isCancelled) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (isCancelled()) return;
      await sleep(Math.min(250, end - Date.now()));
    }
  };
  // ChatGPT leaves a hidden Stop button in the DOM after a reply ends, so only a visible one means "generating".
  const generating = () => $$(SEL.stop).some(visible);

  // Passive SSE stream tracker for POST /backend-api/f/conversation text/event-stream responses.
  const SSE_STALE_MS = 180_000;
  let activeSseStreams = 0;
  let sseLastActivity = 0;
  const activeSseControllers = new Set();
  let lastSseConv = { id: null, at: 0 };
  const isStreamActive = () => {
    if (activeSseStreams <= 0) return false;
    if (sseLastActivity > 0 && Date.now() - sseLastActivity > SSE_STALE_MS) {
      activeSseStreams = 0;
      return false;
    }
    return true;
  };
  const getLastSseConvId = () => lastSseConv.id;
  const getRecentSseConvId = (sinceMs) => (lastSseConv.id && lastSseConv.at >= sinceMs ? lastSseConv.id : null);

  function findComposerSendButton() {
    const primary = $$(SEL.send).find((b) => visible(b) && !b.disabled);
    if (primary) return primary;
    const ed = $(SEL.editor);
    const form = ed && typeof ed.closest === 'function' ? ed.closest('form') : null;
    if (form && typeof form.querySelectorAll === 'function') {
      const formBtn = [...form.querySelectorAll('button[type="submit"], button[data-testid="send-button"]')].find((b) => visible(b) && !b.disabled);
      if (formBtn) return formBtn;
    }
    return null;
  }

  function dismissRateLimitModal() {
    const dialogs = $$('[role="dialog"], [role="alertdialog"]').filter(visible);
    for (const dlg of dialogs) {
      const txt = String(dlg.textContent || '');
      if (!/too many requests|rate limit|usage cap|try again later/i.test(txt)) continue;
      const btns = typeof dlg.querySelectorAll === 'function' ? [...dlg.querySelectorAll('button')] : [];
      const okBtn = btns.find((b) => visible(b) && /^(?:got it|ok|dismiss|close|continue)$/i.test(String(b.textContent || '').trim()));
      if (okBtn) {
        try { okBtn.click(); return true; } catch {}
      }
    }
    return false;
  }
  // ChatGPT project URLs include an optional slug suffix after the 32-hex ID
  // (e.g. /g/g-p-6af8b01abd548191a09277a2c3a6f0bc-images/c/...). Preserve the full
  // segment while also providing baseProjectIdOf() for prefix matching against sidebar links.
  const projectIdOf = (path) => (String(path || '').match(/\/g\/(g-p-[0-9a-f]{32}(?:-[a-zA-Z0-9_-]+)*)/i) || [])[1] || null;
  const baseProjectIdOf = (idOrPath) => (String(idOrPath || '').match(/(g-p-[0-9a-f]{32})/i) || [])[1] || null;
  const convIdOf = (path) => (String(path || '').match(/\/c\/([0-9a-f]{8}-[0-9a-f-]{27})/i) || [])[1] || null;
  // API-derived strings reach a couple of innerHTML templates; escape them so a hostile or
  // malformed backend payload can never inject markup into the panel.
  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC_MAP[c]);

  async function waitFor(fn, timeoutMs, stepMs = 250) {
    const t0 = Date.now();
    for (;;) {
      const v = fn();
      if (v) return v;
      if (Date.now() - t0 > timeoutMs) return null;
      await sleep(stepMs);
    }
  }

  // Normalizes any backend reset timestamp (ISO-8601 string, Unix epoch seconds, Unix epoch ms,
  // or relative duration in seconds) into a valid ISO-8601 string or epoch-ms Date.
  function normalizeResetIso(raw) {
    if (raw == null || raw === '') return null;
    if (typeof raw === 'number' && isFinite(raw)) {
      if (raw <= 0) return new Date(Date.now()).toISOString();
      if (raw < 1e9) return new Date(Date.now() + raw * 1000).toISOString();
      if (raw < 1e11) return new Date(raw * 1000).toISOString();
      return new Date(raw).toISOString();
    }
    const str = String(raw).trim();
    if (!str) return null;
    if (/^\d+(?:\.\d+)?$/.test(str)) {
      return normalizeResetIso(parseFloat(str));
    }
    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) return parsed.toISOString();
    return str;
  }

  function rel(iso) {
    if (!iso) return '';
    const normIso = normalizeResetIso(iso);
    const d = new Date(normIso || iso);
    if (isNaN(d.getTime())) return String(iso);
    const ms = d.getTime() - Date.now();
    if (ms <= 0) return 'now';
    const m = Math.round(ms / 60000), h = Math.floor(m / 60), days = Math.floor(h / 24);
    return days >= 1 ? `in ${days}d ${h % 24}h` : h >= 1 ? `in ${h}h ${m % 60}m` : `in ${m}m`;
  }
  const when = (iso) => {
    if (!iso) return 'an unknown time';
    const normIso = normalizeResetIso(iso);
    const d = new Date(normIso || iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  };
  const resets = (iso) => (!iso ? 'later' : rel(iso));
  // (R6-3) Signed asset URLs carry an extension; derive it honestly instead
  // of hardcoding .png (webp/jpeg assets used to download named *.png).
  const assetExt = (url, fallback = 'png') => {
    const s = String(url || '');
    const [pathPart, queryPart = ''] = s.split('?');
    const pathMatch = pathPart.match(/\.(jpe?g|png|webp|gif|bmp|avif)$/i);
    if (pathMatch) return pathMatch[1].toLowerCase();
    const qMatch = queryPart.match(/(?:^|&)(?:format|fmt)=(jpe?g|png|webp|gif|bmp|avif)(?:&|$)/i);
    return qMatch ? qMatch[1].toLowerCase() : fallback;
  };

  // ---------- Model Switcher Mode & Permanent 5.6 Pin (2026 DOM + Protocol Lock) ----------
  const MODEL_SWITCH_MODES = Object.freeze(['auto', 'pin-5.6', 'off']);
  const PINNED_56_SLUG = 'gpt-5-6-thinking';
  const PINNED_56_FALLBACK_SLUGS = Object.freeze(['gpt-5-6-thinking', 'gpt-5-6', 'gpt-5-6-sol', 'gpt-5-6-pro']);
  const PINNED_56_RE = /(?:^|[^0-9])5[._-]6(?:[^0-9]|$)/i;
  const CHATGPT_PICKER_STORAGE_KEY = 'codex:persisted-atom:chatgpt-last-selected-model-v1';
  const CHATGPT_PICKER_COOKIE_NAME = 'oai-last-model-config';
  const EFFORT_TITLE_TO_SLUG = Object.freeze({
    none: 'none',
    instant: 'none',
    light: 'low',
    low: 'low',
    medium: 'medium',
    standard: 'medium',
    high: 'high',
    extended: 'extended',
    'extra high': 'extended',
    xhigh: 'extended',
    max: 'max',
    heavy: 'max',
    pro: 'max',
  });
  const SYNTHETIC_56_PRESETS = Object.freeze([
    { title: 'Light', model_slug: 'gpt-5-6-thinking', thinking_effort: 'low' },
    { title: 'Medium', model_slug: 'gpt-5-6-thinking', thinking_effort: 'medium' },
    { title: 'High', model_slug: 'gpt-5-6-thinking', thinking_effort: 'high' },
    { title: 'Extra High', model_slug: 'gpt-5-6-thinking', thinking_effort: 'extended' },
    { title: 'Max', model_slug: 'gpt-5-6-thinking', thinking_effort: 'max' },
  ]);

  function normalizeModelSwitchMode(mode, legacyAutoAlt = true) {
    if (MODEL_SWITCH_MODES.includes(mode)) return mode;
    return legacyAutoAlt === false ? 'off' : 'auto';
  }

  function normalizeEffortValue(effort) {
    const raw = String(effort || '').trim().toLowerCase();
    if (!raw) return null;
    if (Object.prototype.hasOwnProperty.call(EFFORT_TITLE_TO_SLUG, raw)) {
      return EFFORT_TITLE_TO_SLUG[raw];
    }
    return raw;
  }

  function getAlternatePinned56Slug(currentSlug) {
    const cur = String(currentSlug || '').trim().toLowerCase();
    if (cur === 'gpt-5-6-thinking') return 'gpt-5-6';
    if (cur === 'gpt-5-6') return 'gpt-5-6-thinking';
    return PINNED_56_SLUG;
  }

  function resolvePinnedModel56(versionsList, requestedEffort = KEEP) {
    const list = Array.isArray(versionsList) ? versionsList : [];
    const reqEffortNorm = normalizeEffortValue(requestedEffort);
    const hit = list.find((v) => v && (
      PINNED_56_RE.test(String(v.id || '')) ||
      PINNED_56_RE.test(String(v.name || '')) ||
      (Array.isArray(v.slugs) && v.slugs.some((sl) => PINNED_56_RE.test(String(sl || '')))) ||
      (Array.isArray(v.presets) && v.presets.some((p) => PINNED_56_RE.test(String(p && p.model || ''))))
    ));
    if (hit) {
      const presets = Array.isArray(hit.presets) ? hit.presets : [];
      const presets56 = presets.filter((p) => p && PINNED_56_RE.test(String(p.model || '')));
      const pool = presets56.length ? presets56 : presets;
      let matchedPreset = null;
      if (requestedEffort) {
        matchedPreset = pool.find((p) =>
          String(p.title || '').toLowerCase() === String(requestedEffort).trim().toLowerCase() ||
          normalizeEffortValue(p.effort) === reqEffortNorm
        ) || null;
      }
      if (!matchedPreset) {
        matchedPreset = pool.find((p) => /thinking/i.test(String(p.model || ''))) || pool[0] || null;
      }
      const slugs56 = (hit.slugs || []).filter((sl) => PINNED_56_RE.test(String(sl || '')));
      const matchedSlug = slugs56.find((sl) => /thinking/i.test(String(sl))) || slugs56[0] || (hit.slugs || [])[0];
      return {
        version: hit.id,
        name: hit.name || 'GPT-5.6 Sol',
        slug: (matchedPreset && matchedPreset.model) || matchedSlug || PINNED_56_SLUG,
        effort: requestedEffort || ((matchedPreset && matchedPreset.effort) ? matchedPreset.title : KEEP),
        effortSlug: (matchedPreset && matchedPreset.effort) || reqEffortNorm || null,
      };
    }
    return {
      version: PINNED_56_SLUG,
      name: 'GPT-5.6 Sol',
      slug: PINNED_56_SLUG,
      effort: requestedEffort || KEEP,
      effortSlug: reqEffortNorm || null,
    };
  }

  function findModelPickerButton() {
    const vis = firstVisible(SEL.modelPicker);
    if (vis) return vis;
    return $(SEL.modelPicker);
  }

  function readActiveDomModel() {
    const pickerEl = findModelPickerButton();
    let label = '';
    if (pickerEl) {
      const expanded = pickerEl.getAttribute?.('aria-expanded') === 'true' || pickerEl.getAttribute?.('data-state') === 'open';
      if (!expanded) {
        const trunc = typeof pickerEl.querySelector === 'function' ? pickerEl.querySelector('span.truncate') : null;
        label = String((trunc ? trunc.textContent : pickerEl.textContent) || '').replace(/\s+/g, ' ').trim();
      }
    }
    const msgNodes = $$(SEL.modelMessageSlug);
    const lastMsgNode = msgNodes.length ? msgNodes[msgNodes.length - 1] : null;
    const messageSlug = lastMsgNode ? String(lastMsgNode.getAttribute?.('data-message-model-slug') || '').trim() : '';
    const is56 = PINNED_56_RE.test(label) || PINNED_56_RE.test(messageSlug);
    return { label, messageSlug, is56, pickerEl };
  }

  function syncChatGPTLocalModelState(slug, effort = null) {
    if (!slug) return false;
    const effortSlug = normalizeEffortValue(effort);
    let synced = false;
    try {
      const payload = effortSlug ? { slug, thinkingEffort: effortSlug } : { slug };
      localStorage.setItem(CHATGPT_PICKER_STORAGE_KEY, JSON.stringify(payload));
      synced = true;
    } catch {}
    try {
      if (typeof document !== 'undefined' && typeof document.cookie === 'string') {
        const cookieVal = effortSlug ? { model: slug, effort: effortSlug } : { model: slug };
        document.cookie = `${CHATGPT_PICKER_COOKIE_NAME}=${encodeURIComponent(JSON.stringify(cookieVal))}; path=/; SameSite=Lax`;
        synced = true;
      }
    } catch {}
    return synced;
  }

  const fiberCommitAttempts = new Map();
  const FIBER_MAX_ATTEMPTS = 3;
  const FIBER_COOLDOWN_MS = 5000;
  function recommitComposerModelViaFiber(targetSlug, targetEffort = null) {
    if (!targetSlug) return { ok: false, via: 'none', slug: null };
    const editors = $$(SEL.editor).filter((el) => {
      if (!el) return false;
      if (typeof el.closest === 'function' && el.closest('[hidden],[inert],[aria-hidden="true"]')) return false;
      return visible(el) || editorsFallbackAllowed(el);
    });
    const active = editors.find((el) => el === document.activeElement || (typeof el.contains === 'function' && el.contains(document.activeElement)));
    const ordered = active ? [active, ...editors.filter((e) => e !== active)] : editors;
    const effortSlug = normalizeEffortValue(targetEffort);
    const currentConvId = convIdOf(location.pathname);
    const now = Date.now();
    for (const editor of ordered) {
      let el = editor;
      let fiber = null;
      while (el) {
        const key = Object.getOwnPropertyNames(el).find((k) => k.startsWith('__reactFiber$'));
        if (key && el[key]) { fiber = el[key]; break; }
        el = el.parentElement;
      }
      while (fiber) {
        for (const f of [fiber, fiber.alternate]) {
          const p = f && f.memoizedProps;
          if (p && typeof p.onModelChange === 'function' && p.selectedModel && typeof p.selectedModel.slug === 'string') {
            if (typeof p.conversationId === 'string' && /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(p.conversationId) && currentConvId && p.conversationId.toLowerCase() !== currentConvId.toLowerCase()) continue;
            const convKey = `${p.conversationId || location.pathname}:${targetSlug}:${effortSlug || ''}`;
            const alreadyMatched = p.selectedModel.slug === targetSlug &&
              (!effortSlug || (p.selectedModel.thinkingEffort || p.selectedModel.thinking_effort) === effortSlug);
            if (alreadyMatched) {
              fiberCommitAttempts.delete(convKey);
              return { ok: true, via: 'fiber-already-matched', slug: targetSlug };
            }
            const prev = fiberCommitAttempts.get(convKey);
            if (prev && now - prev.lastAt < FIBER_COOLDOWN_MS && prev.count >= FIBER_MAX_ATTEMPTS) {
              return { ok: false, via: 'fiber-throttled', slug: targetSlug };
            }
            const nextCount = (prev && now - prev.lastAt < FIBER_COOLDOWN_MS) ? prev.count + 1 : 1;
            if (fiberCommitAttempts.size >= 100 && !fiberCommitAttempts.has(convKey)) {
              const oldestKey = fiberCommitAttempts.keys().next().value;
              if (oldestKey !== undefined) fiberCommitAttempts.delete(oldestKey);
            }
            fiberCommitAttempts.set(convKey, { count: nextCount, lastAt: now });
            try {
              const nextModel = {
                ...p.selectedModel,
                slug: targetSlug,
                ...(effortSlug ? { thinkingEffort: effortSlug, thinking_effort: effortSlug } : {}),
              };
              p.onModelChange(nextModel);
              return { ok: true, via: 'fiber-recommit', slug: targetSlug };
            } catch (err) {
              console.warn(TAG, 'fiber model recommit skipped', err);
              return { ok: false, via: 'fiber-error', slug: targetSlug };
            }
          }
        }
        fiber = fiber.return;
      }
    }
    return { ok: false, via: 'fiber-unavailable', slug: targetSlug };
  }

  function editorsFallbackAllowed(el) {
    return !!el && typeof el.getClientRects === 'function' && el.getClientRects().length === 0 && !document.body;
  }

  function ensureDomModel56(targetSlug = PINNED_56_SLUG, targetEffort = null) {
    const slug = targetSlug || PINNED_56_SLUG;
    const syncedLocal = syncChatGPTLocalModelState(slug, targetEffort);
    const fiberRes = recommitComposerModelViaFiber(slug, targetEffort);
    let clickedMenuItem = false;
    try {
      const openItems = $$(SEL.modelMenuItem).filter(visible);
      if (openItems.length > 0) {
        const hit = openItems.find((item) => {
          const tid = String(item.getAttribute?.('data-testid') || '');
          const txt = String(item.textContent || '').trim();
          return PINNED_56_RE.test(tid) || PINNED_56_RE.test(txt);
        });
        if (hit && hit.getAttribute?.('aria-checked') !== 'true' && hit.getAttribute?.('data-state') !== 'checked') {
          hit.click();
          clickedMenuItem = true;
        }
      }
    } catch (e) {
      console.warn(TAG, 'menu radio select skipped', e);
    }
    return {
      ok: syncedLocal || fiberRes.ok || clickedMenuItem,
      slug,
      syncedLocal,
      fiber: fiberRes,
      clickedMenuItem,
      dom: readActiveDomModel(),
    };
  }

  function ensureModelsPayloadIncludes56(payload) {
    if (!payload || typeof payload !== 'object') return false;
    let mutated = false;
    if (Array.isArray(payload.versions)) {
      const existing = payload.versions.find((v) => v && (
        PINNED_56_RE.test(String(v.id || '')) ||
        PINNED_56_RE.test(String(v.display_text_full || v.display_text || v.title || '')) ||
        (Array.isArray(v.slugs) && v.slugs.some((sl) => PINNED_56_RE.test(String(sl || ''))))
      ));
      if (existing) {
        if (existing.enabled === false) { existing.enabled = true; mutated = true; }
      } else {
        payload.versions.push({
          id: PINNED_56_SLUG,
          display_text: 'GPT-5.6',
          display_text_full: 'GPT-5.6 Sol',
          enabled: true,
          slugs: ['gpt-5-6-thinking', 'gpt-5-6'],
          intelligence_presets: SYNTHETIC_56_PRESETS.map((p) => ({ ...p })),
        });
        mutated = true;
      }
    }
    if (Array.isArray(payload.models)) {
      const existingModel = payload.models.find((m) => m && PINNED_56_RE.test(String(m.slug || m.id || m.title || '')));
      if (existingModel) {
        if (existingModel.enabled === false) { existingModel.enabled = true; mutated = true; }
        if (Array.isArray(existingModel.tags) && existingModel.tags.includes('hidden')) {
          existingModel.tags = existingModel.tags.filter((t) => t !== 'hidden');
          mutated = true;
        }
      } else {
        payload.models.push({
          slug: PINNED_56_SLUG,
          title: 'GPT-5.6 Sol',
          enabled: true,
          tags: [],
        });
        mutated = true;
      }
    }
    return mutated;
  }

  // ---------- settings & persistent JSON helpers ----------
  const defaults = {
    prompt: '',
    count: 4,
    mode: 'new',
    delay: 3,
    version: KEEP,
    effort: KEEP,
    project: CURRENT_PROJECT,
    wait: false,
    force: false,
    holdImages: true,
    smartStop: true,
    autoAltModel: true,
    modelSwitchMode: 'auto',
    autoCleanFailed: true,
    autoClarify: true,
    clarifyReply: DEFAULT_CLARIFY_REPLY,
  };
  const loadJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const saveJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const load = () => {
    const s = { ...defaults, ...loadJSON(STORE_KEY, {}) };
    if (s.mode !== 'same' && s.mode !== 'new') s.mode = 'new';
    if (typeof s.holdImages !== 'boolean') s.holdImages = true;
    if (typeof s.smartStop !== 'boolean') s.smartStop = true;
    if (typeof s.autoAltModel !== 'boolean') s.autoAltModel = true;
    s.modelSwitchMode = normalizeModelSwitchMode(s.modelSwitchMode, s.autoAltModel);
    s.autoAltModel = s.modelSwitchMode === 'auto';
    if (typeof s.autoCleanFailed !== 'boolean') s.autoCleanFailed = true;
    if (typeof s.autoClarify !== 'boolean') s.autoClarify = true;
    if (typeof s.clarifyReply !== 'string' || !s.clarifyReply.trim()) s.clarifyReply = DEFAULT_CLARIFY_REPLY;
    return s;
  };

  // ---------- Stateless Held Input Images (zero cross-session / library snowballing) ----------
  function purgeLegacyHeldStorage() {
    try {
      if (typeof localStorage.removeItem === 'function') {
        localStorage.removeItem(HELD_ATTACH_KEY);
        localStorage.removeItem(HELD_FILES_KEY);
      } else {
        localStorage.setItem(HELD_ATTACH_KEY, 'null');
        localStorage.setItem(HELD_FILES_KEY, 'null');
      }
    } catch {}
  }
  purgeLegacyHeldStorage();

  const heldFiles = []; // [{ key, name, type, size, file, dataUrl }]
  let heldAttachments = { pointers: [], attachments: [] }; // locked to the single user-input batch
  let isInternalAttach = false;
  let holdEnabled = load().holdImages !== false;
  let onHeldChange = () => {};
  let running = false;
  let cancelled = false;
  let limits = null;
  let onLimitsUpdated = () => {};
  const sessionStats = { promptsSent: 0, imagesGenerated: 0 };

  function findComposerFileInput() {
    const ed = $(SEL.editor);
    const form = ed && typeof ed.closest === 'function' ? ed.closest('form') : null;
    if (form && typeof form.querySelectorAll === 'function') {
      const formInputs = [...form.querySelectorAll('input[type="file"]')];
      const visFormInp = formInputs.find(visible);
      if (visFormInp) return visFormInp;
      if (formInputs.length) return formInputs[0];
    } else if (form && typeof form.querySelector === 'function') {
      const formInp = form.querySelector('input[type="file"]');
      if (formInp) return formInp;
    }
    const candidates = $$(SEL.fileInput).filter((inp) => {
      if (!inp || inp.id === 'refInput') return false;
      const aria = String(inp.getAttribute?.('aria-label') || '').toLowerCase();
      if (aria.includes('project') || aria.includes('library') || aria.includes('knowledge')) return false;
      return true;
    });
    const visCandidate = candidates.find(visible);
    return visCandidate || candidates[candidates.length - 1] || null;
  }

  function dataUrlToFile(dataUrl, name, mimeType) {
    try {
      const parts = String(dataUrl || '').split(',');
      if (parts.length < 2) return null;
      const mime = mimeType || (parts[0].match(/:(.*?);/) || [])[1] || 'image/png';
      const bin = typeof atob === 'function' ? atob(parts[1]) : '';
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      if (typeof File === 'function') {
        return new File([arr], name || 'held-image.png', { type: mime });
      }
      return { name: name || 'held-image.png', type: mime, size: arr.length, dataUrl };
    } catch {
      return null;
    }
  }

  function fileToDataUrl(file) {
    return new Promise((resolve) => {
      if (!file) return resolve('');
      if (typeof file.dataUrl === 'string' && file.dataUrl) return resolve(file.dataUrl);
      if (typeof FileReader !== 'function') return resolve('');
      try {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      } catch {
        resolve('');
      }
    });
  }

  async function ingestHeldFiles(fileList, replaceExisting = false) {
    if (!fileList || isInternalAttach) return;
    const items = [...fileList].filter((f) => f && (!f.type || String(f.type).startsWith('image/') || /\.(?:png|jpe?g|webp|gif|bmp|svg|avif)$/i.test(f.name || '')));
    if (!items.length) return;
    if (replaceExisting) {
      heldFiles.length = 0;
    }
    let changed = false;
    for (const f of items) {
      if (heldFiles.length >= MAX_HELD_IMAGES) break;
      const name = f.name || `image-${heldFiles.length + 1}.png`;
      const size = Number(f.size) || 0;
      const type = f.type || 'image/png';
      const key = `${name}:${size}:${type}`;
      if (heldFiles.some((x) => x.key === key)) continue;
      const dataUrl = await fileToDataUrl(f);
      heldFiles.push({ key, name, type, size, file: f, dataUrl });
      changed = true;
    }
    if (changed) {
      heldAttachments = { pointers: [], attachments: [] };
      purgeLegacyHeldStorage();
      onHeldChange();
    }
  }

  function capturePageComposerFiles() {
    if (running || isInternalAttach) return;
    const inp = findComposerFileInput();
    if (inp && inp.files && inp.files.length > 0) {
      ingestHeldFiles(inp.files, false);
    }
  }

  function clearComposerFileInputs() {
    for (const inp of $$(SEL.fileInput)) {
      if (!inp) continue;
      try { inp.value = ''; } catch {}
      try {
        if (typeof DataTransfer === 'function') {
          inp.files = new DataTransfer().files;
        } else {
          inp.files = [];
        }
      } catch {}
    }
  }

  function clearHeldImages() {
    heldFiles.length = 0;
    heldAttachments = { pointers: [], attachments: [] };
    clearComposerFileInputs();
    purgeLegacyHeldStorage();
    onHeldChange();
  }

  function removeHeldImageAt(index) {
    const hadFiles = index >= 0 && index < heldFiles.length;
    const removedFile = hadFiles ? heldFiles.splice(index, 1)[0] : null;
    if (removedFile && heldAttachments.attachments.length) {
      const matchIdx = heldAttachments.attachments.findIndex((a) => a && a.name === removedFile.name);
      if (matchIdx >= 0) {
        const matchAtt = heldAttachments.attachments.splice(matchIdx, 1)[0];
        if (matchAtt && matchAtt.id) {
          heldAttachments.pointers = heldAttachments.pointers.filter((p) => !String(p.asset_pointer || '').includes(matchAtt.id));
        } else if (matchIdx < heldAttachments.pointers.length) {
          heldAttachments.pointers.splice(matchIdx, 1);
        }
      } else if (index < heldAttachments.pointers.length) {
        heldAttachments.pointers.splice(index, 1);
        heldAttachments.attachments.splice(index, 1);
      }
    } else if (!hadFiles && index >= 0 && index < heldAttachments.pointers.length) {
      heldAttachments.pointers.splice(index, 1);
      if (index < heldAttachments.attachments.length) {
        heldAttachments.attachments.splice(index, 1);
      }
    }
    if (heldFiles.length === 0 && (!hadFiles ? heldAttachments.pointers.length === 0 : true)) {
      heldAttachments = { pointers: [], attachments: [] };
      clearComposerFileInputs();
    }
    purgeLegacyHeldStorage();
    onHeldChange();
  }

  function captureAttachmentsFromBody(b) {
    if (!holdEnabled || !b || !Array.isArray(b.messages) || !b.messages.length) return false;
    if (heldAttachments.pointers.length > 0) return false;

    const userMsgs = b.messages.filter((m) => m && (!m.author?.role || m.author.role === 'user'));
    const msg = userMsgs[userMsgs.length - 1];
    if (!msg) return false;

    const parts = Array.isArray(msg.content?.parts) ? msg.content.parts : [];
    const pointers = parts.filter((p) => p && typeof p === 'object' && p.content_type === 'image_asset_pointer' && p.asset_pointer);
    const atts = Array.isArray(msg.metadata?.attachments)
      ? msg.metadata.attachments.filter((a) => a && (String(a.mime_type || a.mimeType || '').startsWith('image/') || a.width || a.height || /\.(?:png|jpe?g|webp|gif|bmp|svg|avif)$/i.test(a.name || '')))
      : [];

    if (!pointers.length && !atts.length) return false;

    const maxBatch = heldFiles.length > 0
      ? Math.min(MAX_HELD_IMAGES, heldFiles.length)
      : Math.min(MAX_HELD_IMAGES, Math.max(pointers.length, atts.length));

    heldAttachments = {
      pointers: pointers.slice(0, maxBatch).map((p) => JSON.parse(JSON.stringify(p))),
      attachments: atts.slice(0, maxBatch).map((a) => JSON.parse(JSON.stringify(a))),
    };
    onHeldChange();
    return true;
  }

  function injectHeldAttachmentsIntoBody(b) {
    if (!holdEnabled || !b || !Array.isArray(b.messages) || !b.messages.length) return false;
    if (!heldAttachments.pointers.length && !heldAttachments.attachments.length) return false;
    const userMsgs = b.messages.filter((m) => m && (!m.author?.role || m.author.role === 'user'));
    const msg = userMsgs[userMsgs.length - 1] || b.messages[b.messages.length - 1];
    if (!msg) return false;

    const currentParts = Array.isArray(msg.content?.parts) ? msg.content.parts : [];
    const existingPtrCount = currentParts.filter((p) => p && typeof p === 'object' && p.content_type === 'image_asset_pointer').length;
    if (existingPtrCount > 0) return false;

    let mutated = false;
    const cap = heldFiles.length > 0 ? Math.min(MAX_HELD_IMAGES, heldFiles.length) : MAX_HELD_IMAGES;

    if (heldAttachments.pointers.length > 0) {
      if (!msg.content || typeof msg.content !== 'object') {
        msg.content = { content_type: 'multimodal_text', parts: [] };
      }
      if (!Array.isArray(msg.content.parts)) {
        msg.content.parts = [];
      }
      const ptrsToInject = heldAttachments.pointers
        .slice(0, cap)
        .map((p) => JSON.parse(JSON.stringify(p)));
      if (ptrsToInject.length > 0) {
        msg.content.content_type = 'multimodal_text';
        msg.content.parts = [...ptrsToInject, ...msg.content.parts];
        mutated = true;
      }
    }

    if (heldAttachments.attachments.length > 0) {
      if (!msg.metadata || typeof msg.metadata !== 'object') {
        msg.metadata = {};
      }
      if (!Array.isArray(msg.metadata.attachments)) {
        msg.metadata.attachments = [];
      }
      if (msg.metadata.attachments.length === 0) {
        const attsToInject = heldAttachments.attachments
          .slice(0, cap)
          .map((a) => JSON.parse(JSON.stringify(a)));
        if (attsToInject.length > 0) {
          msg.metadata.attachments = attsToInject;
          mutated = true;
        }
      }
    }

    return mutated;
  }

  async function attachHeldImagesToComposer(isCancelled = () => false) {
    if (!holdEnabled || !heldFiles.length || isCancelled()) return false;
    const filesToAttach = heldFiles
      .slice(0, MAX_HELD_IMAGES)
      .map((entry) => entry.file || dataUrlToFile(entry.dataUrl, entry.name, entry.type))
      .filter(Boolean);
    if (!filesToAttach.length) return false;

    let attached = false;
    isInternalAttach = true;
    try {
      const fileInput = findComposerFileInput();
      if (fileInput) {
        if (fileInput.files && fileInput.files.length === filesToAttach.length) {
          return true;
        }
        if (typeof DataTransfer === 'function') {
          const dt = new DataTransfer();
          for (const f of filesToAttach) {
            try { dt.items.add(f); } catch {}
          }
          try { fileInput.files = dt.files; } catch {
            Object.defineProperty(fileInput, 'files', { configurable: true, value: dt.files });
          }
        } else {
          try { fileInput.files = filesToAttach; } catch {
            Object.defineProperty(fileInput, 'files', { configurable: true, value: filesToAttach });
          }
        }
        const Evt = typeof Event === 'function' ? Event : function (type) { this.type = type; };
        fileInput.dispatchEvent(new Evt('change', { bubbles: true }));
        attached = true;
      } else {
        const ed = $(SEL.editor);
        if (ed && typeof DataTransfer === 'function' && typeof ClipboardEvent === 'function') {
          const dt = new DataTransfer();
          for (const f of filesToAttach) {
            try { dt.items.add(f); } catch {}
          }
          ed.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt }));
          attached = true;
        }
      }
    } catch (e) {
      console.warn(TAG, 'composer image attach fallback to fetch replay', e);
    } finally {
      isInternalAttach = false;
    }

    if (attached) {
      await sleep(300);
      const uploadDone = await waitFor(() => isCancelled() || !$$(SEL.uploading).some(visible), 30_000, 250);
      if (!uploadDone && !isCancelled()) {
        console.warn(TAG, 'held image upload indicator still visible after 30s; proceeding cautiously');
      }
    }
    return attached;
  }

  // Global passive capture listeners: only capture user-initiated composer uploads while idle (!running)
  try {
    document.addEventListener('change', (e) => {
      const t = e && e.target;
      if (!isInternalAttach && !running && t && t.tagName === 'INPUT' && t.type === 'file' && t.files && t.files.length) {
        const composerInput = findComposerFileInput();
        if (!composerInput || t === composerInput) {
          ingestHeldFiles(t.files, true);
        }
      }
    }, true);
    document.addEventListener('paste', (e) => {
      if (!isInternalAttach && !running && e && e.clipboardData && e.clipboardData.files && e.clipboardData.files.length) {
        ingestHeldFiles(e.clipboardData.files, false);
      }
    }, true);
    document.addEventListener('drop', (e) => {
      if (!isInternalAttach && !running && e && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        ingestHeldFiles(e.dataTransfer.files, false);
      }
    }, true);
  } catch {}

  // ---------- ChatGPT backend (with header harvesting, device-id injection & multi-schema usage limits) ----------
  const pageFetch = pageWin.fetch.bind(pageWin);
  let tok = { t: null, at: 0 };
  const capturedOaiHeaders = {};

  function getDeviceId() {
    if (capturedOaiHeaders['oai-device-id']) return capturedOaiHeaders['oai-device-id'];
    try {
      const lsDid = localStorage.getItem('oai-did');
      if (lsDid) return lsDid.replace(/^"|"$/g, '');
    } catch {}
    try {
      const m = String(document.cookie || '').match(/(?:^|;\s*)oai-did=([^;]+)/);
      if (m && m[1]) return decodeURIComponent(m[1]);
    } catch {}
    return '';
  }

  function harvestHeadersFromInit(init) {
    if (!init || !init.headers) return;
    try {
      const entries = typeof init.headers.entries === 'function'
        ? [...init.headers.entries()]
        : Array.isArray(init.headers)
          ? init.headers
          : Object.entries(init.headers);
      for (const [rawK, rawV] of entries) {
        if (!rawK || rawV == null) continue;
        const k = String(rawK).toLowerCase();
        const v = String(rawV);
        if (k === 'authorization' && /^Bearer\s+\S+/i.test(v)) {
          const bearer = v.replace(/^Bearer\s+/i, '').trim();
          if (bearer) tok = { t: bearer, at: Date.now() };
        } else if (k.startsWith('oai-')) {
          capturedOaiHeaders[k] = v;
        }
      }
    } catch {}
  }

  let tokenRefreshPromise = null;
  async function refreshToken() {
    if (tokenRefreshPromise) return tokenRefreshPromise;
    tokenRefreshPromise = (async () => {
      try {
        const s = await pageFetch('/api/auth/session', { credentials: 'same-origin' }).then((r) => r.json());
        const access = s && (s.accessToken || s.access_token || s.user?.accessToken);
        if (access) {
          tok = { t: access, at: Date.now() };
        }
      } catch (e) {
        if (!tok.t) console.warn(TAG, 'session fetch fallback', e);
      } finally {
        tokenRefreshPromise = null;
      }
    })();
    return tokenRefreshPromise;
  }

  async function api(path, opts = {}) {
    if (!tok.t || Date.now() - tok.at > 4 * 60_000) {
      await refreshToken();
      if (!tok.t) throw new Error('not signed in (no access token from /api/auth/session)');
    }
    const did = getDeviceId();
    const oaiExtra = {
      ...capturedOaiHeaders,
      ...(did ? { 'oai-device-id': did } : {}),
      'oai-language': capturedOaiHeaders['oai-language'] || (typeof navigator !== 'undefined' && navigator.language) || 'en-US',
    };
    const r = await pageFetch(path, {
      credentials: 'same-origin',
      ...opts,
      headers: {
        ...oaiExtra,
        ...(opts.headers || {}),
        ...(tok.t ? { Authorization: `Bearer ${tok.t}` } : {}),
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
    if (r.status === 401) {
      tok.t = null;
      if (!opts._retriedAuth) {
        return api(path, { ...opts, _retriedAuth: true });
      }
    }
    const isIdempotentGet = !opts.method || String(opts.method).toUpperCase() === 'GET';
    const retryCount = opts._retryCount || 0;
    if (!r.ok && isIdempotentGet && (r.status === 502 || r.status === 503 || r.status === 504) && retryCount < 2) {
      const ra = r.headers && typeof r.headers.get === 'function' ? parseInt(r.headers.get('retry-after') || '', 10) : NaN;
      const delayMs = Number.isFinite(ra) && ra > 0 ? Math.min(2000, ra * 1000) : 350 * (retryCount + 1);
      await sleep(delayMs);
      return api(path, { ...opts, _retryCount: retryCount + 1 });
    }
    if (!r.ok) throw new Error(`${path.split('?')[0]} → ${r.status}`);
    return r.json();
  }

  // Model versions and their effort presets ({ title, model_slug, thinking_effort }).
  let versions = null;
  async function loadVersions() {
    const m = await api('/backend-api/models?history_and_training_disabled=false');
    versions = (m.versions || m.models || []).filter((v) => v && v.enabled !== false).map((v) => ({
      id: v.id || v.slug,
      name: v.display_text_full || v.display_text || v.title || v.id || v.slug,
      slugs: v.slugs || (v.slug ? [v.slug] : []),
      presets: (v.intelligence_presets || []).map((p) => ({ title: p.title, model: p.model_slug, effort: p.thinking_effort || null })),
    }));
    return versions;
  }

  // ---------- Accurate Multi-Schema Usage Limits Parser & Passive Live Sniffer ----------
  const IMG_FEATURE_RE = /^(?:image_gen|image_generation|dalle|dall[-_]?e|images?|multimedia|gpt4o_image|oai_image)$/i;
  const IMG_PARTIAL_RE = /image|img|dall[-_]?e/i;

  function extractImageQuotaEntry(j) {
    if (!j || typeof j !== 'object') return null;
    const listCandidates = [
      ...(Array.isArray(j.limits_progress) ? j.limits_progress : []),
      ...(Array.isArray(j.rate_limits) ? j.rate_limits : []),
      ...(Array.isArray(j.feature_limits) ? j.feature_limits : []),
      ...(Array.isArray(j.quotas) ? j.quotas : []),
      ...(Array.isArray(j.usage_limits) ? j.usage_limits : []),
    ];
    let hit = listCandidates.find((x) => x && IMG_FEATURE_RE.test(String(x.feature_name || x.feature || x.name || x.type || x.slug || '')));
    if (!hit) {
      hit = listCandidates.find((x) => x && IMG_PARTIAL_RE.test(String(x.feature_name || x.feature || x.name || x.type || x.slug || '')));
    }
    if (hit) return hit;

    for (const mapObj of [j.limits_progress, j.rate_limits, j.feature_limits, j.quotas, j.usage_limits, j.image_limits]) {
      if (mapObj && typeof mapObj === 'object' && !Array.isArray(mapObj)) {
        if ('remaining' in mapObj || 'max' in mapObj || 'limit' in mapObj) return mapObj;
        for (const [k, v] of Object.entries(mapObj)) {
          if (v && typeof v === 'object' && (IMG_FEATURE_RE.test(k) || IMG_PARTIAL_RE.test(k))) {
            return { feature_name: k, ...v };
          }
        }
      }
    }
    if (typeof j.image_gen_remaining === 'number' || typeof j.remaining_images === 'number') {
      return {
        remaining: j.image_gen_remaining ?? j.remaining_images,
        reset_after: j.image_gen_reset_after ?? j.cap_expires_at ?? null,
      };
    }
    return null;
  }

  function computeRemainingFromEntry(entry) {
    if (!entry || typeof entry !== 'object') return { remaining: null, max: null, reset: null };
    let remaining = entry.remaining ?? entry.remaining_count ?? entry.quota_remaining ?? entry.left ?? entry.available ?? null;
    const max = entry.max ?? entry.max_quota ?? entry.limit ?? entry.quota ?? entry.total ?? null;
    const used = entry.used ?? entry.used_quota ?? entry.count ?? entry.consumed ?? null;
    if (remaining == null && typeof max === 'number' && typeof used === 'number') {
      remaining = Math.max(0, max - used);
    }
    if (typeof remaining === 'string' && /^\d+$/.test(remaining)) {
      remaining = parseInt(remaining, 10);
    }
    const rawReset = entry.reset_after ?? entry.resets_after ?? entry.reset_at ?? entry.resets_at ??
      entry.next_reset_at ?? entry.clears_at ?? entry.clears_in ?? entry.retry_after ?? entry.until ?? null;
    return {
      remaining: typeof remaining === 'number' && isFinite(remaining) ? Math.max(0, remaining) : null,
      max: typeof max === 'number' && isFinite(max) ? max : null,
      reset: normalizeResetIso(rawReset),
    };
  }

  function parseLimitsPayload(j, baseLimits = null) {
    const prev = baseLimits || limits || { imagesLeft: null, imagesMax: null, imagesReset: null, lockedModels: [], notes: [], planTier: null, checkedOk: false };
    if (!j || typeof j !== 'object') return prev;

    const imgEntry = extractImageQuotaEntry(j);
    const imgParsed = computeRemainingFromEntry(imgEntry);

    const lockedMap = new Map();
    const rawModelLimits = Array.isArray(j.model_limits)
      ? j.model_limits
      : (j.model_limits && typeof j.model_limits === 'object')
        ? Object.entries(j.model_limits).map(([k, v]) => (typeof v === 'object' ? { model_slug: k, ...v } : { model_slug: k, resets_after: v }))
        : [];
    for (const x of rawModelLimits) {
      if (!x) continue;
      const slug = x.model_slug || x.slug || x.model || x.feature_name;
      if (!slug) continue;
      const until = normalizeResetIso(x.resets_after ?? x.reset_after ?? x.resets_at ?? x.reset_at ?? x.until ?? x.clears_in ?? null);
      lockedMap.set(slug, { slug, until });
    }
    for (const lp of (Array.isArray(j.limits_progress) ? j.limits_progress : [])) {
      if (lp && lp.remaining === 0 && (lp.model_slug || (lp.feature_name && !IMG_PARTIAL_RE.test(lp.feature_name)))) {
        const slug = lp.model_slug || lp.feature_name;
        const until = normalizeResetIso(lp.reset_after ?? lp.resets_after ?? null);
        if (!lockedMap.has(slug)) lockedMap.set(slug, { slug, until });
      }
    }

    const noteSet = new Set();
    for (const list of [j.blocked_features, j.banners, j.system_hints, j.warnings]) {
      if (!Array.isArray(list)) continue;
      for (const b of list) {
        const text = typeof b === 'string' ? b : (b && (b.description || b.message || b.text || b.title));
        if (text) noteSet.add(String(text).trim());
        if (b && typeof b === 'object' && IMG_PARTIAL_RE.test(String(b.feature_name || b.feature || ''))) {
          if (imgParsed.remaining == null) imgParsed.remaining = 0;
          if (!imgParsed.reset) imgParsed.reset = normalizeResetIso(b.reset_after ?? b.resets_after ?? b.until ?? null);
        }
      }
    }
    if (j.banner_info && typeof j.banner_info === 'object') {
      const bText = j.banner_info.description || j.banner_info.message || j.banner_info.text || j.banner_info.title;
      if (bText) noteSet.add(String(bText).trim());
    }

    let planTier = prev.planTier || null;
    try {
      const acctOrd = j.account_ordering?.[0];
      const acct = (acctOrd && j.accounts?.[acctOrd]) || j.accounts?.default || j.account;
      const rawPlan = acct?.entitlement?.subscription_plan || acct?.plan_type || j.plan_type || j.subscription_plan;
      if (rawPlan) planTier = String(rawPlan).replace(/_/g, ' ');
    } catch {}

    const hasInitFields = ('limits_progress' in j) || ('model_limits' in j) || ('blocked_features' in j) ||
      ('rate_limits' in j) || ('feature_limits' in j) || (imgEntry != null);

    return {
      imagesLeft: imgParsed.remaining !== null ? imgParsed.remaining : (hasInitFields ? null : prev.imagesLeft),
      imagesMax: imgParsed.max !== null ? imgParsed.max : prev.imagesMax,
      imagesReset: imgParsed.reset !== null ? imgParsed.reset : (hasInitFields && imgParsed.remaining === null ? null : prev.imagesReset),
      lockedModels: hasInitFields ? [...lockedMap.values()] : (lockedMap.size ? [...lockedMap.values()] : prev.lockedModels),
      notes: hasInitFields ? [...noteSet] : (noteSet.size ? [...new Set([...prev.notes, ...noteSet])] : prev.notes),
      planTier,
      checkedOk: true,
    };
  }

  function applyRateLimitErrorToLimits(errPayload, status) {
    if (!errPayload || typeof errPayload !== 'object') return;
    const d = errPayload.detail && typeof errPayload.detail === 'object' ? errPayload.detail : errPayload;
    const msg = String(d.message || d.description || (typeof errPayload.detail === 'string' ? errPayload.detail : '') || '').trim();
    const rawReset = d.resets_after ?? d.reset_after ?? d.clears_in ?? d.retry_after ?? d.until ?? null;
    const normReset = normalizeResetIso(rawReset);
    if (!limits) {
      limits = { imagesLeft: null, imagesMax: null, imagesReset: null, lockedModels: [], notes: [], planTier: null, checkedOk: true };
    }
    if (status === 429 || /rate_limit|usage_cap|limit_reached|too many/i.test(String(d.type || d.code || msg))) {
      if (IMG_PARTIAL_RE.test(msg) || IMG_PARTIAL_RE.test(String(d.type || d.feature_name || ''))) {
        limits.imagesLeft = 0;
        if (normReset) limits.imagesReset = normReset;
      }
      if (d.model_slug && !limits.lockedModels.some((m) => m.slug === d.model_slug)) {
        limits.lockedModels.push({ slug: d.model_slug, until: normReset });
      }
      if (msg && !limits.notes.includes(msg)) {
        limits.notes.push(msg);
      }
      onLimitsUpdated(limits);
    }
  }

  async function loadLimits() {
    const tz = new Date().getTimezoneOffset();
    const gizmoId = baseProjectIdOf(location.pathname) || null;
    const convId = convIdOf(location.pathname) || null;
    const activeOvr = override || permanentOverride;
    const reqModel = (activeOvr && (activeOvr.pinnedSlug || activeOvr.version)) || (versions && versions[0]?.slugs?.[0]) || null;

    let initJson = null;
    try {
      initJson = await api('/backend-api/conversation/init', {
        method: 'POST',
        body: JSON.stringify({
          gizmo_id: gizmoId,
          requested_default_model: reqModel,
          conversation_id: convId,
          timezone_offset_min: tz,
        }),
      });
    } catch (firstErr) {
      if (gizmoId || convId || reqModel) {
        try {
          initJson = await api('/backend-api/conversation/init', {
            method: 'POST',
            body: JSON.stringify({
              gizmo_id: null,
              requested_default_model: null,
              conversation_id: null,
              timezone_offset_min: tz,
            }),
          });
        } catch {}
      }
    }

    if (initJson) {
      limits = parseLimitsPayload(initJson, limits);
    } else {
      const acctJson = await api('/backend-api/accounts/check/v4-2023-04-27');
      limits = parseLimitsPayload(acctJson, limits);
    }
    return limits;
  }

  function lockFor(versionId, effort) {
    if (!limits || !Array.isArray(limits.lockedModels) || !limits.lockedModels.length) return null;
    const list = Array.isArray(versions) ? versions : [];
    if (effort) {
      const vers = versionId ? list.filter((v) => v.id === versionId) : list;
      const slugs = vers.flatMap((v) => (v.presets || []).filter((p) => p.title === effort).map((p) => p.model));
      if (!slugs.length && versionId) {
        slugs.push(versionId, ...(PINNED_56_RE.test(String(versionId)) ? PINNED_56_FALLBACK_SLUGS : []));
      }
      return limits.lockedModels.find((l) => slugs.includes(l.slug)) || null;
    }
    if (versionId) {
      const slugs = list.filter((v) => v.id === versionId).flatMap((v) => [...(v.slugs || []), ...(v.presets || []).map((p) => p.model)]);
      if (!slugs.length) {
        slugs.push(versionId, ...(PINNED_56_RE.test(String(versionId)) ? PINNED_56_FALLBACK_SLUGS : []));
      }
      return limits.lockedModels.find((l) => slugs.includes(l.slug)) || null;
    }
    return null;
  }

  // ---------- Nuance 1: Automatic Model Selector Alternation on Failed Run ----------
  let modelAltCursor = 0;
  const failedModelIds = new Set();

  function selectAlternateModel(currentVerId, currentEffort) {
    const avail = (versions || []).filter((v) => v && v.id);
    if (!avail.length) return null;
    const activeVerId = currentVerId || avail[0].id;
    failedModelIds.add(activeVerId);

    const isUnlocked = (v) => !lockFor(v.id, '');
    let pool = avail.filter((v) => v.id !== activeVerId && !failedModelIds.has(v.id) && isUnlocked(v));
    if (!pool.length) {
      failedModelIds.clear();
      failedModelIds.add(activeVerId);
      pool = avail.filter((v) => v.id !== activeVerId && isUnlocked(v));
    }
    if (!pool.length) {
      pool = avail.filter((v) => v.id !== activeVerId);
    }
    if (!pool.length) {
      const only = avail[0];
      const presets = (only.presets || []).map((p) => p.title).filter(Boolean);
      if (presets.length > 1) {
        const curIdx = presets.indexOf(currentEffort);
        const nextEffort = presets[(curIdx + 1) % presets.length];
        return { version: only.id, name: only.name || only.id, effort: nextEffort };
      }
      return { version: only.id, name: only.name || only.id, effort: currentEffort || KEEP };
    }
    const chosen = pool[modelAltCursor % pool.length];
    modelAltCursor += 1;
    const effortStillValid = currentEffort && (chosen.presets || []).some((p) => p.title === currentEffort);
    return {
      version: chosen.id,
      name: chosen.name || chosen.id,
      effort: effortStillValid ? currentEffort : KEEP,
    };
  }

  async function alternateModelOnFailure(s = null, ui = null) {
    const effSettings = s || load();
    if (normalizeModelSwitchMode(effSettings.modelSwitchMode, effSettings.autoAltModel) === 'pin-5.6') {
      const pin56 = resolvePinnedModel56(versions, effSettings.effort || KEEP);
      override = { version: pin56.version, effort: effSettings.effort || KEEP, pinnedSlug: pin56.slug, effortSlug: pin56.effortSlug };
      if (s) s.version = pin56.version;
      ensureDomModel56(pin56.slug, pin56.effortSlug || effSettings.effort || null);
      return null;
    }
    if (!versions || !versions.length) {
      await loadVersions().catch(() => null);
    }
    const curVer = (override && override.version) || (s && s.version) || '';
    const curEffort = (override && override.effort) || (s && s.effort) || '';
    const next = selectAlternateModel(curVer, curEffort);
    if (!next) return null;
    override = { version: next.version, effort: next.effort };
    if (s) {
      s.version = next.version;
      s.effort = next.effort;
    }
    if (ui && typeof ui.setModelSelection === 'function') {
      ui.setModelSelection(next.version, next.effort);
    }
    console.log(TAG, `auto-alternated model → ${next.name}${next.effort ? ' (' + next.effort + ')' : ''}`);
    return next;
  }

  // ---------- Nuance 3: Auto-Answer Assistant Clarification / Open-Ended Questions ----------
  const CLARIFY_KEYWORD_RE = /clarif|how\s+many\s+panel|panel\s+amount|grid\s+composite|layout|aspect\s+ratio|which\s+(?:one|style|version|option|layout)|would\s+you\s+(?:like|prefer)|do\s+you\s+(?:want|prefer)|please\s+(?:specify|confirm|let\s+me\s+know)|before\s+I\s+(?:generate|create|draw)|should\s+I\s+(?:use|make|include)/i;
  const HARD_REFUSAL_RE = /\b(?:violates?\s+our\s+(?:content\s+)?polic(?:y|ies)|cannot\s+generate\s+(?:explicit|nsfw|harmful)|against\s+my\s+safety\s+guidelines)\b/i;

  function isAssistantClarificationQuestion(text) {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    if (!t || t.length > 600) return false;
    if (HARD_REFUSAL_RE.test(t)) return false;
    return t.includes('?') && CLARIFY_KEYWORD_RE.test(t);
  }

  function buildClarificationReply(questionText, customTemplate) {
    const base = (typeof customTemplate === 'string' && customTemplate.trim())
      ? customTemplate.trim()
      : DEFAULT_CLARIFY_REPLY;
    if (/panel|grid|composite/i.test(String(questionText || '')) && !/\b\d+\s*-?\s*panel/i.test(base)) {
      return `Use a 4-panel (2x2) grid composite layout. ${base}`;
    }
    return base;
  }

  // ---------- model/effort + held image attachments: rewrite the page's own send request ----------
  let override = null; // { version, effort, pinnedSlug? } while a run is active
  let permanentOverride = null; // armed whenever modelSwitchMode === 'pin-5.6'

  function syncPermanentOverride(settings) {
    const mode = normalizeModelSwitchMode(settings && settings.modelSwitchMode, settings && settings.autoAltModel);
    if (mode === 'pin-5.6') {
      const reqEffort = (settings && settings.effort) || KEEP;
      const pin56 = resolvePinnedModel56(versions, reqEffort);
      permanentOverride = {
        version: pin56.version,
        effort: reqEffort,
        pinnedSlug: pin56.slug,
        effortSlug: pin56.effortSlug,
      };
      syncChatGPTLocalModelState(pin56.slug, pin56.effortSlug || reqEffort || null);
    } else {
      permanentOverride = null;
    }
    return permanentOverride;
  }

  // Arm permanentOverride immediately at document-start when pin-5.6 is saved
  syncPermanentOverride(load());

  function rewriteBodyDetailed(b) {
    const result = { mutated: false, mutatedModel: false, mutatedAttachments: false, targetSlug: null };
    if (!b || typeof b !== 'object') return result;

    captureAttachmentsFromBody(b);

    if (injectHeldAttachmentsIntoBody(b)) {
      result.mutated = true;
      result.mutatedAttachments = true;
    }

    const activeOverride = override || permanentOverride;
    if (activeOverride && typeof b.model === 'string') {
      const serverDefault = b.model;
      let nextModel = null;
      let nextEffort = undefined; // undefined = preserve existing, null = delete, string = set
      if (versions) {
        const cur = versions.find((v) => v.slugs.includes(b.model) || v.presets.some((p) => p.model === b.model));
        const curPreset = cur?.presets.find((p) => p.model === b.model && (p.effort || null) === (b.thinking_effort || null));
        const ver = activeOverride.version ? versions.find((v) => v.id === activeOverride.version) : cur;
        const title = activeOverride.effort || curPreset?.title;
        const p = ver?.presets.find((x) => x.title === title) || ver?.presets[0] ||
          (ver?.slugs.length ? { model: ver.slugs[0], effort: null } : null);
        if (p) {
          nextModel = p.model;
          nextEffort = p.effort || null;
        }
      }
      if (!nextModel && activeOverride.pinnedSlug) {
        nextModel = activeOverride.pinnedSlug;
        const explicitEffort = activeOverride.effortSlug || normalizeEffortValue(activeOverride.effort);
        if (explicitEffort) {
          nextEffort = explicitEffort;
        } else if (/thinking/i.test(nextModel) && typeof b.thinking_effort === 'string' && b.thinking_effort) {
          nextEffort = b.thinking_effort;
        } else {
          nextEffort = null;
        }
      }
      if (nextModel) {
        const modelChanged = b.model !== nextModel;
        const effortChanged = nextEffort !== undefined && (b.thinking_effort || null) !== (nextEffort || null);
        if (modelChanged) {
          b.requested_default_model = serverDefault;
          b.one_off_model_override = true;
        }
        b.model = nextModel;
        if (nextEffort) {
          b.thinking_effort = nextEffort;
        } else if (nextEffort === null) {
          delete b.thinking_effort;
        }
        result.targetSlug = nextModel;
        if (modelChanged || effortChanged || activeOverride.pinnedSlug) {
          result.mutated = true;
          result.mutatedModel = true;
        }
      }
    }
    return result;
  }

  function rewriteBody(b) {
    return rewriteBodyDetailed(b).mutated;
  }

  async function observeConversationStream(clonedRes, abortSignal = null) {
    if (!clonedRes || !clonedRes.body || typeof clonedRes.body.getReader !== 'function') return;
    if (abortSignal && abortSignal.aborted) return;
    activeSseStreams += 1;
    sseLastActivity = Date.now();
    let reader = null;
    const onAbort = () => {
      if (reader && typeof reader.cancel === 'function') {
        try { reader.cancel(); } catch {}
      }
    };
    if (abortSignal && typeof abortSignal.addEventListener === 'function') {
      abortSignal.addEventListener('abort', onAbort, { once: true });
    }
    try {
      reader = clonedRes.body.getReader();
      const decoder = typeof TextDecoder === 'function' ? new TextDecoder() : null;
      let buf = '';
      for (;;) {
        if (abortSignal && abortSignal.aborted) break;
        const { done, value } = await reader.read();
        if (done) break;
        sseLastActivity = Date.now();
        const chunk = typeof value === 'string'
          ? value
          : (decoder ? decoder.decode(value, { stream: true }) : String(value || ''));
        buf += chunk;
        let nl;
        while ((nl = buf.indexOf('\n')) !== -1) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (!payload) continue;
          if (payload === '[DONE]') return;
          if (payload[0] !== '{') continue;
          try {
            const frame = JSON.parse(payload);
            const cid = frame.conversation_id || frame.v?.conversation_id || frame.message?.conversation_id;
            if (typeof cid === 'string' && /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(cid)) {
              lastSseConv = { id: cid, at: Date.now() };
            }
            if (frame.error || /rate_limit|usage_cap|limit_reached|too many/i.test(String(frame.type || frame.code || frame.detail?.type || ''))) {
              applyRateLimitErrorToLimits(frame.error && typeof frame.error === 'object' ? frame.error : frame, 429);
            }
          } catch {}
        }
      }
    } catch {} finally {
      if (abortSignal && typeof abortSignal.removeEventListener === 'function') {
        try { abortSignal.removeEventListener('abort', onAbort); } catch {}
      }
      activeSseStreams = Math.max(0, activeSseStreams - 1);
      if (reader && typeof reader.releaseLock === 'function') {
        try { reader.releaseLock(); } catch {}
      }
    }
  }

  const patchedFetch = async function (input, init) {
    harvestHeadersFromInit(init || (typeof input === 'object' ? input : null));
    const isRequestObj = typeof input === 'object' && input !== null && typeof input.url === 'string' && typeof input.clone === 'function';
    const originalInput = input;
    const originalInit = init;
    let rewriteInfo = { mutated: false, mutatedModel: false, mutatedAttachments: false, targetSlug: null };
    let path = '';
    let method = 'GET';
    let parsedUrl = null;
    try {
      method = ((init && init.method) || (typeof input === 'object' && input && input.method) || 'GET').toUpperCase();
      const rawUrl = typeof input === 'string' ? input : (input && typeof input.url === 'string' ? input.url : String(input));
      parsedUrl = new URL(rawUrl, location.href);
      path = parsedUrl.pathname;

      const activeOverride = override || permanentOverride;
      const isPin56 = !!(activeOverride && activeOverride.pinnedSlug && PINNED_56_RE.test(String(activeOverride.pinnedSlug)));

      // Extract JSON body text from either init.body or a Request object so Request-based fetches cannot bypass rewriting
      let rawBodyText = (init && typeof init.body === 'string') ? init.body : null;
      if (rawBodyText === null && isRequestObj && method === 'POST' && (path.startsWith('/backend-api/f/conversation') || path === '/backend-api/conversation' || path === '/backend-api/conversation/init')) {
        try { rawBodyText = await input.clone().text(); } catch {}
      }

      // 1. Keep both local picker state AND server-side PATCH user_last_used_model_config locked to 5.6
      if (method === 'PATCH' && path === '/backend-api/settings/user_last_used_model_config' && isPin56) {
        const effTarget = activeOverride.effortSlug || normalizeEffortValue(activeOverride.effort) || parsedUrl.searchParams.get('thinking_effort');
        syncChatGPTLocalModelState(activeOverride.pinnedSlug, effTarget);
        if (parsedUrl.searchParams.has('model_slug') && parsedUrl.searchParams.get('model_slug') !== activeOverride.pinnedSlug) {
          parsedUrl.searchParams.set('model_slug', activeOverride.pinnedSlug);
          if (effTarget && parsedUrl.searchParams.has('thinking_effort')) {
            parsedUrl.searchParams.set('thinking_effort', effTarget);
          }
          const rewrittenUrl = typeof input === 'string' && input.startsWith('/')
            ? `${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`
            : parsedUrl.toString();
          input = isRequestObj && typeof Request === 'function' ? new Request(rewrittenUrl, input) : rewrittenUrl;
        }
      }

      // 2. Ask /backend-api/conversation/init to initialize with the locked 5.6 model
      if (method === 'POST' && path === '/backend-api/conversation/init' && isPin56 && typeof rawBodyText === 'string' && rawBodyText) {
        try {
          const initBody = JSON.parse(rawBodyText);
          if (initBody && typeof initBody === 'object') {
            initBody.requested_default_model = activeOverride.pinnedSlug;
            const nextBody = JSON.stringify(initBody);
            if (isRequestObj && (!init || init.body === undefined)) {
              init = { ...(init || {}), method, headers: (init && init.headers) || input.headers, body: nextBody };
              input = parsedUrl.toString();
            } else {
              init = { ...init, body: nextBody };
            }
          }
        } catch {}
      }

      // 3. Rewrite outgoing conversation payload (model lock + held images)
      if (typeof rawBodyText === 'string' && rawBodyText && method === 'POST') {
        if (path.startsWith('/backend-api/f/conversation') || path === '/backend-api/conversation') {
          const b = JSON.parse(rawBodyText);
          rewriteInfo = rewriteBodyDetailed(b);
          if (rewriteInfo.mutated) {
            const nextBody = JSON.stringify(b);
            if (isRequestObj && (!init || init.body === undefined)) {
              init = { ...(init || {}), method, headers: (init && init.headers) || input.headers, body: nextBody };
              input = parsedUrl.toString();
            } else {
              init = { ...init, body: nextBody };
            }
            console.log(TAG, 'request rewritten →', b.model, b.thinking_effort || '', `held_imgs=${heldAttachments.pointers.length}`);
          }
        }
      }
    } catch (e) { console.warn(TAG, 'rewrite skipped', e); }

    try {
      const res = await pageFetch(input, init);
      const activeOverride = override || permanentOverride;
      const isPin56 = !!(activeOverride && activeOverride.pinnedSlug && PINNED_56_RE.test(String(activeOverride.pinnedSlug)));

      // Harvest usage limits & override server-default model slug on /backend-api/conversation/init
      if (res && res.ok && (path === '/backend-api/conversation/init' || path.startsWith('/backend-api/accounts/check/'))) {
        try {
          if (typeof res.clone === 'function') {
            if (path === '/backend-api/conversation/init' && isPin56 && typeof Response === 'function') {
              const initData = await res.clone().json();
              limits = parseLimitsPayload(initData, limits);
              onLimitsUpdated(limits);
              if (initData && typeof initData === 'object') {
                initData.default_model_slug = activeOverride.pinnedSlug;
                initData.intended_default_model_slug = activeOverride.pinnedSlug;
                return new Response(JSON.stringify(initData), {
                  status: res.status,
                  statusText: res.statusText,
                  headers: res.headers,
                });
              }
            } else {
              res.clone().json().then((j) => {
                limits = parseLimitsPayload(j, limits);
                onLimitsUpdated(limits);
              }).catch(() => {});
            }
          }
        } catch {}
      } else if (res && res.ok && path === '/backend-api/models' && isPin56 && typeof res.clone === 'function' && typeof Response === 'function') {
        // Un-hide or inject GPT-5.6 in /backend-api/models so native & BulkImg pickers retain 5.6
        try {
          const modelsData = await res.clone().json();
          if (ensureModelsPayloadIncludes56(modelsData)) {
            return new Response(JSON.stringify(modelsData), {
              status: res.status,
              statusText: res.statusText,
              headers: res.headers,
            });
          }
        } catch {}
      } else if (res && res.ok && method === 'POST' && (path.startsWith('/backend-api/f/conversation') || path === '/backend-api/conversation')) {
        try {
          const ct = res.headers && typeof res.headers.get === 'function' ? String(res.headers.get('content-type') || '') : '';
          if (ct.includes('text/event-stream') && typeof res.clone === 'function') {
            const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
            if (ctrl) activeSseControllers.add(ctrl);
            observeConversationStream(res.clone(), ctrl ? ctrl.signal : null).finally(() => {
              if (ctrl) activeSseControllers.delete(ctrl);
            });
          }
        } catch {}
      } else if (res && !res.ok && res.status === 429 && (path.startsWith('/backend-api/f/conversation') || path === '/backend-api/conversation')) {
        try {
          if (typeof res.clone === 'function') {
            res.clone().json().then((errJson) => applyRateLimitErrorToLimits(errJson, 429)).catch(() => {});
          }
        } catch {}
        return res;
      }

      // 404 Model Not Found while pin-5.6 is active: retry once with alternate 5.6 slug instead of downgrading to GPT-6
      if (rewriteInfo.mutatedModel && isPin56 && res && res.status === 404 && init && typeof init.body === 'string') {
        try {
          const retryBody = JSON.parse(init.body);
          const altSlug = getAlternatePinned56Slug(retryBody.model);
          if (altSlug && altSlug !== retryBody.model) {
            console.warn(TAG, `404 on ${retryBody.model}; retrying with alternate 5.6 slug → ${altSlug}`);
            retryBody.model = altSlug;
            if (!/thinking/i.test(altSlug)) delete retryBody.thinking_effort;
            if (permanentOverride) permanentOverride.pinnedSlug = altSlug;
            if (override && override.pinnedSlug) override.pinnedSlug = altSlug;
            syncChatGPTLocalModelState(altSlug, retryBody.thinking_effort || null);
            return await pageFetch(input, { ...init, body: JSON.stringify(retryBody) });
          }
        } catch {}
      }

      // Attachment-only 4xx retry (never on 429, never silently dropping an active 5.6 lock)
      if (rewriteInfo.mutatedAttachments && res && !res.ok && (res.status === 400 || res.status === 413 || res.status === 422)) {
        console.warn(TAG, `masked failed rewritten POST (${res.status}); clearing held attachments and retrying`);
        heldAttachments = { pointers: [], attachments: [] };
        onHeldChange();
        if (originalInit && typeof originalInit.body === 'string' && isPin56) {
          try {
            const baseBody = JSON.parse(originalInit.body);
            rewriteBodyDetailed(baseBody);
            return await pageFetch(input, { ...originalInit, body: JSON.stringify(baseBody) });
          } catch {}
        }
        return await pageFetch(originalInput, originalInit);
      }
      return res;
    } catch (fetchErr) {
      if (rewriteInfo.mutatedAttachments && !rewriteInfo.mutatedModel) {
        console.warn(TAG, 'masked fetch exception on rewritten POST; retrying statelessly', fetchErr);
        return await pageFetch(originalInput, originalInit);
      }
      throw fetchErr;
    }
  };
  pageWin.fetch = patchedFetch;
  if (pageWin !== window) window.fetch = patchedFetch;

  // ---------- composer + navigation ----------
  function setPrompt(text) {
    const ed = $(SEL.editor);
    if (!ed) throw new Error('composer not found');
    ed.focus();
    if (ed.tagName === 'TEXTAREA' || ed.tagName === 'INPUT') {
      const proto = ed.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement?.prototype : window.HTMLInputElement?.prototype;
      const setter = proto && Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) setter.call(ed, text); else ed.value = text;
      ed.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }));
      return;
    }
    let ok = false;
    try {
      document.execCommand('selectAll');
      ok = document.execCommand('insertText', false, text);
    } catch { ok = false; }
    if (!ok) {
      ed.textContent = text;
      ed.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }));
    }
  }

  function resetComposerStateless() {
    try {
      const inp = findComposerFileInput();
      if (inp) {
        try { inp.value = ''; } catch {}
      }
    } catch {}
  }

  async function sendPrompt(text, isCancelled, waitForFinish, skipHeldAttach = false) {
    dismissRateLimitModal();
    if (!(await waitFor(() => isCancelled() || ($(SEL.editor) && !generating() && !isStreamActive()), 60_000))) throw new Error('composer never became ready');
    if (isCancelled()) return null;
    if (!skipHeldAttach && holdEnabled && heldFiles.length > 0) {
      await attachHeldImagesToComposer(isCancelled);
      if (isCancelled()) return null;
    }
    setPrompt(text);
    const send = await waitFor(() => isCancelled() || findComposerSendButton(), 10_000);
    if (isCancelled()) return null;
    if (!send) throw new Error('send button not available');
    const clickAt = Date.now();
    send.click();
    await waitFor(() => isCancelled() || generating() || isStreamActive() || dismissRateLimitModal(), 15_000);
    if (isCancelled()) return null;
    const convId = await waitFor(() => isCancelled() || convIdOf(location.pathname) || getRecentSseConvId(clickAt), 30_000);
    if (isCancelled()) return null;
    if (!convId || typeof convId !== 'string') throw new Error('chat was not created');
    if (waitForFinish) {
      if (!(await waitFor(() => isCancelled() || (!generating() && !isStreamActive()), 10 * 60_000, 1000))) throw new Error('timed out waiting for response');
    } else {
      await sleep(500);
    }
    return convId;
  }

  const projectNames = () => $$('button[aria-label^="New chat in "]').map((b) => b.getAttribute('aria-label').slice('New chat in '.length));

  async function newChat(target, isCancelled = () => false) {
    if (isCancelled()) return;
    const path = location.pathname;
    const onBlankPage = !path.includes('/c/');
    let btn;
    if (!target) {
      if (path === '/') return;
      btn = firstVisible('button[aria-label="New chat"], a[aria-label="New chat"], [data-testid="create-new-chat-button"]') ||
        $$('button, a').find((b) => visible(b) && b.textContent.trim() === 'New chat');
    } else if (target.id) {
      const baseId = baseProjectIdOf(target.id) || target.id;
      if (onBlankPage && (projectIdOf(path) === target.id || baseProjectIdOf(path) === baseId)) return;
      const exactSel = `a[href="/g/${CSS.escape(target.id)}/project"], a[href="/g/${CSS.escape(target.id)}"]`;
      const prefixSel = `a[href^="/g/${CSS.escape(baseId)}"][href$="/project"], a[href^="/g/${CSS.escape(baseId)}"]`;
      btn = firstVisible(exactSel) || firstVisible(prefixSel) || $(exactSel) || $(prefixSel);
      if (!btn && target.name) {
        btn = firstVisible(`button[aria-label="New chat in ${CSS.escape(target.name)}"]`) ||
          $(`button[aria-label="New chat in ${CSS.escape(target.name)}"]`);
      }
    } else if (target.name) {
      btn = firstVisible(`button[aria-label="New chat in ${CSS.escape(target.name)}"]`) ||
        $(`button[aria-label="New chat in ${CSS.escape(target.name)}"]`);
    }
    if (!btn) throw new Error('could not find a way to open a new chat there');
    btn.click();
    await sleep(1000);
    const opened = () => !location.pathname.includes('/c/') && (onBlankPage || location.pathname !== path) && $(SEL.editor) && !generating();
    if (!(await waitFor(() => isCancelled() || opened(), 15_000))) throw new Error('new chat did not open');
    if (isCancelled()) return;
    await sleep(500);
  }

  // ---------- gallery: read each chat's images from the API ----------
  const jobs = []; // { n, convId, k, prompt, sentAt, state: 'pending'|'done'|'failed', images: [{ id, url }], dlRetries, clarifyCount, clarifyNorms, pendingClarification, cleanedUp, note }
  let pollTimer = null;
  let polling = false;
  let onGalleryChange = () => {};

  // ---------- Nuance 4: Automatic Cleanup of Failed Run's Thread ----------
  async function cleanupFailedConversation(convId, job = null) {
    if (!convId) return false;
    if (job && job.cleanedUp) return true;
    if (jobs.some((j) => j.convId === convId && (j.state === 'done' || (j.images && j.images.length > 0)))) {
      return false;
    }
    try {
      await api(`/backend-api/conversation/${convId}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_visible: false }),
      });
      if (job) {
        job.cleanedUp = true;
        if (job.note && !job.note.includes('[thread cleaned]')) {
          job.note = `${job.note} [thread cleaned]`;
        }
      }
      console.log(TAG, 'auto-cleaned failed thread →', convId);
      return true;
    } catch (e) {
      console.warn(TAG, 'failed thread cleanup skipped for', convId, e);
      return false;
    }
  }

  function thread(conv) {
    const out = [];
    const seen = new Set();
    if (!conv || !conv.mapping) return out;
    for (let id = conv.current_node; id && !seen.has(id); id = conv.mapping[id]?.parent) {
      seen.add(id);
      const m = conv.mapping[id]?.message;
      if (m) out.unshift(m);
    }
    return out;
  }
  const textOf = (m) => (m?.content?.parts || []).filter((p) => typeof p === 'string').join('').trim();
  const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

  function extractPointerIdsFromMessage(m) {
    if (!m) return [];
    const out = [];
    const pushId = (raw) => {
      if (!raw) return;
      const cleaned = String(raw).replace(/^[a-z-]+:\/\//i, '').replace(/[?#].*$/, '').trim();
      if (cleaned) out.push(cleaned);
    };
    const pushEstuaryUrl = (u) => {
      if (typeof u !== 'string') return;
      const match = u.match(/estuary\/content\?[^#]*\bid=([^&#]+)/i);
      if (match && match[1]) pushId(decodeURIComponent(match[1]));
    };
    const collectPart = (p) => {
      if (!p || typeof p !== 'object') return;
      if (p.content_type === 'image_asset_pointer' && p.asset_pointer) {
        pushId(p.asset_pointer);
      }
      if (p.image_url && typeof p.image_url.url === 'string') pushEstuaryUrl(p.image_url.url);
      if (typeof p.url === 'string') pushEstuaryUrl(p.url);
      if (Array.isArray(p.parts)) {
        for (const sub of p.parts) collectPart(sub);
      }
    };
    for (const p of m.content?.parts || []) collectPart(p);
    for (const att of m.metadata?.attachments || []) {
      if (att?.id && (att.mime_type || att.mimeType || '').startsWith('image/')) {
        pushId(att.id);
      }
    }
    if (m.metadata?.image_gen_async?.file_id) {
      pushId(m.metadata.image_gen_async.file_id);
    }
    return [...new Set(out.filter(Boolean))];
  }

  async function pollGallery() {
    if (polling) return;
    polling = true;
    try {
      const cfg = load();
      const pending = jobs.filter((j) => j.state === 'pending');
      for (const convId of new Set(pending.map((j) => j.convId))) {
        let conv;
        try { conv = await api(`/backend-api/conversation/${convId}`); } catch (e) { console.warn(TAG, e); continue; }
        const msgs = thread(conv);
        const userIdx = [];
        const userNormByIdx = new Map();
        for (let i = 0; i < msgs.length; i++) {
          if (msgs[i].author?.role === 'user') {
            userIdx.push(i);
            userNormByIdx.set(i, norm(textOf(msgs[i])));
          }
        }
        const convJobs = jobs.filter((j) => j.convId === convId && j.state === 'pending');
        for (const job of convJobs) {
          const jobNorm = norm(job.prompt);
          const matchIdx = userIdx.filter((i) => userNormByIdx.get(i) === jobNorm);
          const siblings = jobs.filter((j) => j.convId === convId && norm(j.prompt) === jobNorm).sort((a, b) => a.k - b.k);
          const off = matchIdx.length >= siblings.length ? matchIdx.length - siblings.length + job.k : job.k;
          const ui = off >= 0 && off < matchIdx.length ? matchIdx[off] : undefined;
          if (ui === undefined) continue;
          try {
            const nextUser = userIdx.find((i) => i > ui && !(job.clarifyNorms && job.clarifyNorms.has(userNormByIdx.get(i)))) ?? msgs.length;
            const seg = msgs.slice(ui + 1, nextUser);
            let activeSeg = seg;
            for (let sIdx = seg.length - 1; sIdx >= 0; sIdx--) {
              if (seg[sIdx]?.author?.role === 'user') {
                activeSeg = seg.slice(sIdx + 1);
                break;
              }
            }
            const ids = [
              ...new Set(
                activeSeg
                  .filter((m) => m.status === 'finished_successfully' || m.end_turn === true)
                  .flatMap(extractPointerIdsFromMessage)
              ),
            ];
            let dlFailed = false;
            for (const id of ids) {
              if (job.images.some((x) => x.id === id)) continue;
              try {
                const d = await api(`/backend-api/files/download/${id}?conversation_id=${convId}&inline=false`);
                if (d && d.download_url) {
                  job.images.push({ id, url: d.download_url });
                  sessionStats.imagesGenerated += 1;
                } else {
                  dlFailed = true;
                }
              } catch (e) {
                dlFailed = true;
                console.warn(TAG, e);
              }
            }
            const last = activeSeg[activeSeg.length - 1];
            const lastImg = activeSeg.map((m, i) => (extractPointerIdsFromMessage(m).length > 0 ? i : -1)).reduce((a, b) => Math.max(a, b), -1);
            const movedOn = lastImg >= 0 && activeSeg.slice(lastImg + 1).some((m) => m.author?.role === 'assistant');
            const finishedWithout = lastImg < 0 && last?.author?.role === 'assistant' && textOf(last) && (last.end_turn === true || last.status === 'finished_successfully');
            const ended = movedOn || finishedWithout || activeSeg.some((m) => m.author?.role === 'assistant' && m.end_turn === true);
            if (ended) {
              if (job.images.length > 0 && !dlFailed) {
                job.state = 'done';
                job.pendingClarification = null;
              } else if (ids.length > 0 && job.images.length === 0) {
                job.dlRetries = (job.dlRetries || 0) + 1;
                if (job.dlRetries >= MAX_DL_RETRIES) {
                  job.state = 'failed';
                  job.note = 'Image asset generated, but signed download URL request was blocked or failed.';
                }
              } else if (job.images.length > 0) {
                if (dlFailed && (job.dlRetries || 0) < MAX_DL_RETRIES) {
                  job.dlRetries = (job.dlRetries || 0) + 1;
                } else {
                  job.state = 'done';
                  job.pendingClarification = null;
                }
              } else {
                const assistantText = textOf([...activeSeg].reverse().find((m) => m.author?.role === 'assistant' && textOf(m)) || { content: {} });
                if (
                  cfg.autoClarify !== false &&
                  (job.clarifyCount || 0) < MAX_CLARIFY_RETRIES &&
                  isAssistantClarificationQuestion(assistantText)
                ) {
                  job.pendingClarification = assistantText;
                  maybeAnswerPendingClarification(job, cfg);
                } else {
                  job.state = 'failed';
                  job.note = assistantText.slice(0, 300) || 'No image returned.';
                  if (cfg.autoCleanFailed !== false && !job.cleanedUp) {
                    await cleanupFailedConversation(convId, job);
                  }
                }
              }
            } else if (Date.now() - job.sentAt > 15 * 60_000) {
              if (job.pendingClarification) {
                job.state = 'failed';
                job.note = `Clarification needed (unanswered — open the chat to reply): ${String(job.pendingClarification).slice(0, 200)}`;
              } else {
                job.state = 'failed'; job.note = 'Timed out after 15 minutes.';
                if (cfg.autoCleanFailed !== false && !job.cleanedUp) {
                  await cleanupFailedConversation(convId, job);
                }
              }
            }
          } catch (e) { console.warn(TAG, 'poll failed for job #' + job.n, e); }
        }
      }
    } catch (e) {
      console.warn(TAG, 'gallery poll error', e);
    } finally {
      polling = false;
      onGalleryChange();
      if (limits) onLimitsUpdated(limits);
      if (!jobs.some((j) => j.state === 'pending')) { clearInterval(pollTimer); pollTimer = null; }
    }
  }
  function trackJob(job) {
    jobs.push({ dlRetries: 0, clarifyCount: 0, clarifyNorms: new Set(), pendingClarification: null, cleanedUp: false, ...job });
    onGalleryChange();
    if (!pollTimer) pollTimer = setInterval(pollGallery, 4000);
    return jobs[jobs.length - 1];
  }

  const clarifyInFlight = new Set();
  function maybeAnswerPendingClarification(job, cfg) {
    if (!job || !job.pendingClarification) return;
    if (running || clarifyInFlight.has(job.n)) return;
    if (cfg && cfg.autoClarify === false) return;
    if ((job.clarifyCount || 0) >= MAX_CLARIFY_RETRIES) return;
    if (convIdOf(location.pathname) !== job.convId) return;
    clarifyInFlight.add(job.n);
    (async () => {
      let lastQuestion = null;
      try {
        while (
          !running &&
          job.state === 'pending' &&
          job.pendingClarification &&
          convIdOf(location.pathname) === job.convId &&
          (cfg || load()).autoClarify !== false &&
          (job.clarifyCount || 0) < MAX_CLARIFY_RETRIES
        ) {
          const question = job.pendingClarification;
          lastQuestion = question;
          job.pendingClarification = null;
          job.clarifyCount = (job.clarifyCount || 0) + 1;
          const reply = buildClarificationReply(question, (cfg || load()).clarifyReply);
          if (!job.clarifyNorms) job.clarifyNorms = new Set();
          job.clarifyNorms.add(norm(reply));
          console.log(TAG, `auto-answering clarification (${job.clarifyCount}/${MAX_CLARIFY_RETRIES}) on job #${job.n} (async)`);
          await sendPrompt(reply, () => false, true, true);
          await pollGallery();
        }
      } catch (e) {
        if (job.state === 'pending' && !job.pendingClarification && lastQuestion) {
          job.pendingClarification = lastQuestion;
        }
        console.warn(TAG, 'async clarification failed for job #' + job.n, e);
      } finally {
        clarifyInFlight.delete(job.n);
        onGalleryChange();
      }
    })();
  }

  // ---------- runner (with Smart Stop, Auto-Clarify, Auto-Alternate Model & Failed Thread Cleanup) ----------
  function maskFailedRunStep(stepIndex, totalCount, err) {
    console.warn(TAG, `Masked failed generation/API run ${stepIndex}/${totalCount}:`, err);
    resetComposerStateless();
  }

  async function evaluateJobAfterSend(job, s, ui, isCancelled, stepIdx, totalCount) {
    if (!job || isCancelled()) return;
    await pollGallery();
    while (
      !isCancelled() &&
      job.state === 'pending' &&
      job.pendingClarification &&
      s.autoClarify !== false &&
      (job.clarifyCount || 0) < MAX_CLARIFY_RETRIES
    ) {
      const question = job.pendingClarification;
      job.pendingClarification = null;
      job.clarifyCount = (job.clarifyCount || 0) + 1;
      const reply = buildClarificationReply(question, s.clarifyReply);
      if (!job.clarifyNorms) job.clarifyNorms = new Set();
      job.clarifyNorms.add(norm(reply));
      ui.status(`Auto-answering clarification (${job.clarifyCount}/${MAX_CLARIFY_RETRIES}) on ${stepIdx}/${totalCount}…`);
      await sendPrompt(reply, isCancelled, true, true);
      if (isCancelled()) return;
      await pollGallery();
    }
  }

  async function run(ui) {
    const s = ui.read();
    holdEnabled = !!s.holdImages;
    saveJSON(STORE_KEY, s);
    if (!s.prompt.trim()) return ui.status('Enter a prompt first.');
    capturePageComposerFiles();
    running = true; cancelled = false; ui.setRunning(true);
    let count = s.count;
    let sentOk = 0;
    let maskedFailures = 0;
    let smartStoppedAt = 0;
    const runJobNumbers = new Set();
    try {
      if (!versions) await loadVersions().catch(() => null);
      if ((s.version || s.effort) && !versions) {
        console.warn(TAG, 'masked loadVersions failure; continuing with Keep current');
      }
      limits = await loadLimits().catch(() => limits);
      ui.renderLimits(limits);

      const switchMode = normalizeModelSwitchMode(s.modelSwitchMode, s.autoAltModel);
      s.modelSwitchMode = switchMode;
      s.autoAltModel = switchMode === 'auto';
      const pinned56 = switchMode === 'pin-5.6' ? resolvePinnedModel56(versions, s.effort || KEEP) : null;
      if (pinned56) {
        s.version = pinned56.version;
        if (ui && typeof ui.setModelSelection === 'function') ui.setModelSelection(pinned56.version, s.effort || KEEP);
        ensureDomModel56(pinned56.slug, pinned56.effortSlug || s.effort || null);
      }
      syncPermanentOverride(s);

      const lock = lockFor(s.version, s.effort);
      if (lock && !s.force) {
        if (switchMode === 'auto' && versions && versions.length > 1) {
          await alternateModelOnFailure(s, ui);
        } else {
          throw new Error(`${s.effort || lock.slug || 'That model'} is locked until ${when(lock.until)}. Tick "Send anyway" to try regardless.`);
        }
      }
      if (limits?.imagesLeft === 0) throw new Error(`Image limit reached. Resets ${resets(limits.imagesReset)}.`);
      if (limits?.imagesLeft != null && limits.imagesLeft < count) count = limits.imagesLeft;

      override = pinned56
        ? { version: pinned56.version, effort: s.effort || KEEP, pinnedSlug: pinned56.slug, effortSlug: pinned56.effortSlug }
        : ((s.version || s.effort) && versions ? { version: s.version, effort: s.effort } : null);
      let target = null;
      if (s.mode === 'new') {
        if (s.project === CURRENT_PROJECT) {
          const id = projectIdOf(location.pathname);
          target = id ? { id } : null;
        } else if (s.project) {
          target = { name: s.project };
        }
      }
      for (let i = 1; i <= count && !cancelled; i++) {
        if (s.smartStop !== false && jobs.some((j) => runJobNumbers.has(j.n) && j.images.length > 0)) {
          smartStoppedAt = i - 1;
          break;
        }
        try {
          if (s.mode === 'new') {
            ui.status(`Opening chat ${i}/${count}…`);
            await newChat(target, () => cancelled);
            if (target?.name) {
              const pid = projectIdOf(location.pathname);
              if (pid) target = { id: pid, name: target.name };
            }
            if (pinned56) {
              ensureDomModel56(pinned56.slug, pinned56.effortSlug || s.effort || null);
            }
          }
          const wait = s.mode === 'same' || s.wait;
          const heldCount = heldFiles.length || heldAttachments.pointers.length;
          const heldTag = holdEnabled && heldCount > 0 ? ` (+${heldCount} held img)` : '';
          ui.status(wait ? `Generating ${i}/${count}${heldTag}…` : `Sending ${i}/${count}${heldTag}…`);
          const sentAt = Date.now();
          const convId = await sendPrompt(s.prompt, () => cancelled, wait);
          if (!convId) {
            if (cancelled) break;
            maskedFailures += 1;
            maskFailedRunStep(i, count, new Error('no conversation ID created'));
            if (s.autoAltModel !== false) await alternateModelOnFailure(s, ui);
            continue;
          }
          sentOk += 1;
          sessionStats.promptsSent += 1;
          const trackedJob = trackJob({ n: jobs.length + 1, convId, k: jobs.filter((j) => j.convId === convId && norm(j.prompt) === norm(s.prompt)).length, prompt: s.prompt, sentAt, state: 'pending', images: [], note: '' });
          runJobNumbers.add(trackedJob.n);

          if (s.smartStop !== false || s.autoClarify !== false || s.autoAltModel !== false || s.autoCleanFailed !== false) {
            await evaluateJobAfterSend(trackedJob, s, ui, () => cancelled, i, count);
          }

          if (trackedJob.state === 'failed') {
            maskedFailures += 1;
            if (s.autoCleanFailed !== false && !trackedJob.cleanedUp) {
              await cleanupFailedConversation(convId, trackedJob);
            }
            if (s.autoAltModel !== false) {
              const alt = await alternateModelOnFailure(s, ui);
              if (alt) ui.status(`Run ${i}/${count} failed → alternated model to ${alt.name}`);
            }
          } else if (
            s.smartStop !== false &&
            (trackedJob.images.length > 0 || jobs.some((j) => runJobNumbers.has(j.n) && j.images.length > 0))
          ) {
            smartStoppedAt = i;
            break;
          }

          limits = await loadLimits().catch(() => limits);
          ui.renderLimits(limits);
          if (limits?.imagesLeft === 0 && i < count) { ui.status(`Image limit reached after ${i}. Resets ${resets(limits.imagesReset)}.`); return; }
        } catch (iterErr) {
          if (cancelled) break;
          maskedFailures += 1;
          maskFailedRunStep(i, count, iterErr);
          const failedConvId = convIdOf(location.pathname);
          if (s.mode === 'new' && failedConvId && s.autoCleanFailed !== false) {
            await cleanupFailedConversation(failedConvId);
          }
          if (s.autoAltModel !== false) {
            await alternateModelOnFailure(s, ui);
          }
          if (count === 1) throw iterErr;
        }
        if (i < count && !cancelled) await sleepUnless(s.delay * 1000, () => cancelled);
      }
      if (smartStoppedAt > 0) {
        ui.status(`Smart stop engaged: image generated on run ${smartStoppedAt}/${count}.`);
      } else {
        const capped = count < s.count ? ` (capped at ${count}: that's all the image limit allows)` : '';
        const maskedNote = maskedFailures > 0 ? ` (${maskedFailures} failed run${maskedFailures > 1 ? 's' : ''} masked)` : '';
        const tail = s.mode === 'new' && !s.wait ? ' Images keep generating in their chats.' : '';
        ui.status(cancelled ? 'Stopped.' : `Done: sent ${sentOk || count} prompts${capped}${maskedNote}.${tail}`);
      }
    } catch (e) {
      console.error(TAG, e);
      ui.status(`Error: ${e.message}`);
    } finally {
      override = null;
      resetComposerStateless();
      running = false; ui.setRunning(false);
    }
  }

  // ---------- UI (shadow DOM so ChatGPT's CSS can't touch it) ----------
  function buildUI() {
    if (document.getElementById('bulkimg-host')) return;
    const host = document.createElement('div');
    host.id = 'bulkimg-host';
    host.style.cssText = 'position:fixed;right:16px;bottom:88px;z-index:2147483646;';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { all: initial; }
        * { box-sizing: border-box; font: 13px/1.4 'JetBrains Mono', system-ui, -apple-system, sans-serif; }
        .fab { width: 44px; height: 44px; border-radius: 50%; border: 1px solid #00E5FF; background: rgba(10,19,26,0.92); color: #00E5FF; cursor: pointer; font-size: 18px; box-shadow: 0 4px 14px rgba(0,0,0,.4); transition: all 150ms ease; }
        .panel { display: none; width: 360px; max-height: calc(100vh - 160px); overflow-y: auto; margin-bottom: 8px; padding: 12px; border-radius: 12px; background: rgba(10,19,26,0.94); color: #eee; border: 1px solid #00E5FF; box-shadow: 0 8px 28px rgba(0,0,0,.5); transition: all 150ms ease; }
        .panel.open { display: block; }
        h3 { margin: 0 0 8px; font-size: 14px; font-weight: 600; color: #00E5FF; }
        h4 { margin: 12px 0 6px; font-size: 12px; font-weight: 600; color: #aaa; display: flex; justify-content: space-between; align-items: center; }
        label { display: block; margin: 8px 0 4px; color: #aaa; font-size: 12px; }
        textarea, input, select { width: 100%; padding: 6px 8px; border-radius: 8px; border: 1px solid rgba(0,229,255,0.35); background: rgba(10,19,26,0.85); color: #eee; transition: all 150ms ease; }
        textarea { min-height: 80px; resize: vertical; }
        .row { display: flex; gap: 8px; align-items: flex-end; }
        .row > div { flex: 1; min-width: 0; }
        .check { display: flex; gap: 6px; align-items: center; margin: 8px 0 0; color: #ccc; cursor: pointer; }
        .check input { width: auto; margin: 0; }
        .actions { display: flex; gap: 8px; margin-top: 10px; }
        button.go, button.stop { flex: 1; padding: 8px; border-radius: 8px; border: 0; cursor: pointer; font-weight: 600; transition: all 150ms ease; }
        button.go { background: #00E5FF; color: #0a131a; }
        button.stop { background: #2a343d; color: #eee; }
        button:disabled { opacity: .4; cursor: default; }
        .link { background: none; border: 0; color: #00E5FF; cursor: pointer; padding: 0; font-size: 12px; }
        .hidden { display: none !important; }
        .status { margin-top: 8px; min-height: 18px; color: #00E5FF; font-size: 12px; }
        .limits { font-size: 12px; color: #ccc; background: rgba(10,19,26,0.75); border: 1px solid rgba(0,229,255,0.2); border-radius: 8px; padding: 6px 8px; }
        .limits div { margin: 2px 0; }
        .warn { color: #f0b46c; }
        .ref-box { margin-top: 8px; padding: 8px; border-radius: 8px; border: 1px dashed rgba(0,229,255,0.35); background: rgba(10,19,26,0.7); }
        .ref-head { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #bbb; }
        .ref-actions { display: flex; gap: 8px; align-items: center; }
        .ref-grid { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
        .ref-chip { position: relative; width: 48px; height: 48px; border-radius: 6px; overflow: hidden; border: 1px solid rgba(0,229,255,0.35); background: #0a131a; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #aaa; text-align: center; padding: 2px; }
        .ref-chip img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .ref-rm { position: absolute; right: 2px; top: 2px; width: 16px; height: 16px; border-radius: 50%; border: 0; background: rgba(0,0,0,.75); color: #fff; font-size: 11px; line-height: 16px; padding: 0; cursor: pointer; }
        .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
        .tile { position: relative; aspect-ratio: 1; border-radius: 8px; overflow: hidden; background: rgba(10,19,26,0.85); border: 1px solid rgba(0,229,255,0.2); display: flex; align-items: center; justify-content: center; color: #888; font-size: 12px; cursor: pointer; text-align: center; padding: 4px; }
        .tile img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .tile .n { position: absolute; left: 4px; top: 4px; background: rgba(0,0,0,.6); color: #fff; border-radius: 6px; padding: 0 5px; font-size: 11px; }
        .tile.failed { color: #f0b46c; }
        .spin { width: 18px; height: 18px; border: 2px solid #2a343d; border-top-color: #00E5FF; border-radius: 50%; animation: s 1s linear infinite; }
        @keyframes s { to { transform: rotate(360deg); } }
        .lightbox { position: fixed; inset: 0; background: rgba(0,0,0,.85); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; z-index: 1; }
        .lightbox img { max-width: 90vw; max-height: 80vh; border-radius: 8px; }
        .lightbox .bar { display: flex; gap: 8px; }
        .lightbox a, .lightbox button { background: #00E5FF; color: #0a131a; border: 0; border-radius: 8px; padding: 6px 12px; font-weight: 600; cursor: pointer; text-decoration: none; }
      </style>
      <div class="panel">
        <h3>Ψ Bulk images <span style="color:#777;font-weight:400;font-size:11px">v${typeof GM_info !== 'undefined' ? GM_info.script.version : VERSION}</span></h3>
        <label for="p">Prompt</label>
        <textarea id="p" placeholder="create image of …"></textarea>
        <div class="ref-box" id="refBox">
          <div class="ref-head">
            <span id="refTitle">Held input images (0)</span>
            <div class="ref-actions">
              <button type="button" class="link" id="addRefBtn">+ add images</button>
              <button type="button" class="link hidden" id="clearRef">clear</button>
            </div>
          </div>
          <input id="refInput" type="file" accept="image/*" multiple class="hidden">
          <div class="ref-grid hidden" id="refGrid"></div>
          <label class="check"><input id="holdImages" type="checkbox"> Hold input images for every chat &amp; repeated runs</label>
        </div>
        <div class="row">
          <div><label for="n">How many</label><input id="n" type="number" min="1" max="50"></div>
          <div><label for="d">Delay (s)</label><input id="d" type="number" min="0" max="600"></div>
        </div>
        <div class="row">
          <div><label for="ver">Model</label><select id="ver"></select></div>
          <div><label for="effort">Effort</label><select id="effort"></select></div>
        </div>
        <label class="check hidden" id="forceRow"><input id="force" type="checkbox"> <span id="forceText">Send anyway (ChatGPT says this is locked)</span></label>
        <label for="m">Mode</label>
        <select id="m">
          <option value="new">New chat for each image</option>
          <option value="same">All in this chat</option>
        </select>
        <div id="projRow">
          <label for="proj">Project</label>
          <select id="proj"></select>
          <label class="check"><input id="wait" type="checkbox"> Wait for each image before starting the next chat</label>
        </div>
        <label class="check"><input id="smartStop" type="checkbox"> Smart stop once an image is generated</label>
        <label for="modelSwitchMode">Model switcher</label>
        <select id="modelSwitchMode">
          <option value="auto">Auto-alternate model on failed run</option>
          <option value="pin-5.6">Permanently select 5.6</option>
          <option value="off">Off (keep selected model)</option>
        </select>
        <label class="check"><input id="autoCleanFailed" type="checkbox"> Auto-delete failed run threads</label>
        <label class="check"><input id="autoClarify" type="checkbox"> Auto-answer assistant clarification questions</label>
        <div id="clarifyRow">
          <label for="clarifyReply">Auto-clarification reply</label>
          <input id="clarifyReply" type="text" placeholder="Use a 4-panel (2x2) grid layout and generate now…">
        </div>
        <div class="actions">
          <button class="go">Generate</button>
          <button class="stop" disabled>Stop</button>
        </div>
        <div class="status"></div>
        <h4>Usage limits <button class="link" id="refreshLimits">refresh</button></h4>
        <div class="limits">Loading…</div>
        <div id="gal" class="hidden">
          <h4><span id="galTitle">Images</span> <button class="link" id="clearGal">clear</button></h4>
          <div class="grid"></div>
        </div>
      </div>
      <div style="text-align:right"><button class="fab" title="Ψ Bulk images">🖼</button></div>
      <div class="lightbox hidden"><img alt=""><div class="bar"><button id="lbChat">Open chat</button><a id="lbDl" download>Download</a><button id="lbClose">Close</button></div></div>`;

    const q = (s) => root.querySelector(s);
    const panel = q('.panel');
    const s = load();

    const fill = (sel, options, value) => {
      sel.replaceChildren(...options.map(([v, t]) => new Option(t, v)));
      sel.value = options.some(([v]) => v === value) ? value : options[0][0];
    };
    const fillVersions = (value) => {
      const opts = [[KEEP, 'Keep current'], ...(versions || []).map((v) => [v.id, v.name])];
      const pin56 = resolvePinnedModel56(versions);
      if (!opts.some(([v]) => v === pin56.version)) opts.push([pin56.version, pin56.name]);
      fill(q('#ver'), opts, value);
    };
    const fillEfforts = (value) => {
      const vers = q('#ver').value ? (versions || []).filter((v) => v.id === q('#ver').value) : versions || [];
      const titles = [...new Set(vers.flatMap((v) => v.presets.map((p) => p.title)))];
      const opts = titles.length ? titles.map((t) => [t, t]) : value ? [[value, value]] : [];
      fill(q('#effort'), [[KEEP, 'Keep current'], ...opts], value);
      syncForce();
    };
    const syncForce = () => {
      const lock = lockFor(q('#ver').value, q('#effort').value);
      q('#forceRow').classList.toggle('hidden', !lock);
      if (lock) {
        const verOpt = q('#ver').selectedOptions && q('#ver').selectedOptions[0];
        const label = q('#effort').value || (q('#ver').value && verOpt ? verOpt.textContent : '') || lock.slug || 'this model';
        q('#forceText').textContent = `Send anyway (ChatGPT says ${label} is locked until ${when(lock.until)})`;
      }
    };
    const fillProjects = (value) => {
      const inProject = !!projectIdOf(location.pathname);
      const opts = [[CURRENT_PROJECT, inProject ? 'This project' : 'Where I am (no project)'], ['', 'No project'], ...projectNames().map((p) => [p, p])];
      fill(q('#proj'), opts, value);
    };
    const syncMode = () => q('#projRow').classList.toggle('hidden', q('#m').value !== 'new');
    const syncClarify = () => q('#clarifyRow').classList.toggle('hidden', !q('#autoClarify').checked);
    const syncModelSwitchMode = () => {
      const mode = normalizeModelSwitchMode(q('#modelSwitchMode').value, true);
      const pinned = mode === 'pin-5.6';
      if (pinned) {
        const pin56 = resolvePinnedModel56(versions, q('#effort').value);
        fillVersions(pin56.version);
        fillEfforts(q('#effort').value);
        ensureDomModel56(pin56.slug, pin56.effortSlug || q('#effort').value || null);
      }
      q('#ver').disabled = pinned;
      syncPermanentOverride({ modelSwitchMode: mode, effort: q('#effort').value });
    };

    q('#p').value = s.prompt; q('#n').value = s.count; q('#d').value = s.delay; q('#m').value = s.mode;
    q('#wait').checked = !!s.wait; q('#force').checked = !!s.force;
    q('#holdImages').checked = s.holdImages !== false;
    q('#smartStop').checked = s.smartStop !== false;
    q('#modelSwitchMode').value = normalizeModelSwitchMode(s.modelSwitchMode, s.autoAltModel);
    q('#autoCleanFailed').checked = s.autoCleanFailed !== false;
    q('#autoClarify').checked = s.autoClarify !== false;
    q('#clarifyReply').value = s.clarifyReply || DEFAULT_CLARIFY_REPLY;
    holdEnabled = q('#holdImages').checked;
    fillVersions(s.version); fillEfforts(s.effort); fillProjects(s.project); syncMode(); syncClarify(); syncModelSwitchMode();

    // Render held reference images tray (every chip includes an active × remove button)
    onHeldChange = () => {
      const fileCount = heldFiles.length;
      const ptrCount = heldAttachments.pointers.length;
      const totalHeld = fileCount > 0 ? fileCount : ptrCount;
      q('#refTitle').textContent = `Held input images (${totalHeld})`;
      q('#clearRef').classList.toggle('hidden', totalHeld === 0);
      const refGrid = q('#refGrid');
      refGrid.classList.toggle('hidden', totalHeld === 0);
      if (fileCount > 0) {
        refGrid.replaceChildren(...heldFiles.map((item, idx) => {
          const chip = document.createElement('div');
          chip.className = 'ref-chip';
          chip.title = item.name;
          if (item.dataUrl) {
            chip.innerHTML = `<img alt="${esc(item.name)}"><button type="button" class="ref-rm" title="Remove">×</button>`;
            chip.querySelector('img').src = item.dataUrl;
          } else {
            chip.innerHTML = `<span>${esc(item.name.slice(0, 8))}</span><button type="button" class="ref-rm" title="Remove">×</button>`;
          }
          const rmBtn = chip.querySelector('.ref-rm');
          if (rmBtn) rmBtn.addEventListener('click', (e) => { e.stopPropagation(); removeHeldImageAt(idx); });
          return chip;
        }));
      } else if (ptrCount > 0) {
        refGrid.replaceChildren(...heldAttachments.pointers.map((ptr, idx) => {
          const att = heldAttachments.attachments[idx];
          const label = (att && att.name) ? att.name.slice(0, 8) : `img #${idx + 1}`;
          const chip = document.createElement('div');
          chip.className = 'ref-chip';
          chip.title = (att && att.name) || String(ptr.asset_pointer || '');
          chip.innerHTML = `<span>${esc(label)}</span><button type="button" class="ref-rm" title="Remove">×</button>`;
          const rmBtn = chip.querySelector('.ref-rm');
          if (rmBtn) rmBtn.addEventListener('click', (e) => { e.stopPropagation(); removeHeldImageAt(idx); });
          return chip;
        }));
      } else {
        refGrid.replaceChildren();
      }
    };
    onHeldChange();

    q('#addRefBtn').addEventListener('click', () => q('#refInput').click());
    q('#refInput').addEventListener('change', (e) => {
      if (e.target && e.target.files && e.target.files.length) {
        ingestHeldFiles(e.target.files, false);
        e.target.value = '';
      }
    });
    q('#clearRef').addEventListener('click', () => clearHeldImages());
    q('#holdImages').addEventListener('change', () => {
      holdEnabled = q('#holdImages').checked;
      saveJSON(STORE_KEY, ui.read());
    });
    q('#autoClarify').addEventListener('change', () => {
      syncClarify();
      saveJSON(STORE_KEY, ui.read());
    });
    q('#refBox').addEventListener('dragover', (e) => { e.preventDefault(); });
    q('#refBox').addEventListener('drop', (e) => {
      e.preventDefault();
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        ingestHeldFiles(e.dataTransfer.files, false);
      }
    });

    const ui = {
      read: () => ({
        prompt: q('#p').value,
        count: Math.max(1, Math.min(50, parseInt(q('#n').value, 10) || 1)),
        delay: Math.max(0, Math.min(600, parseFloat(q('#d').value) || 0)),
        mode: q('#m').value,
        version: q('#ver').value,
        effort: q('#effort').value,
        project: q('#proj').value,
        wait: q('#wait').checked,
        force: q('#force').checked,
        holdImages: q('#holdImages').checked,
        smartStop: q('#smartStop').checked,
        modelSwitchMode: normalizeModelSwitchMode(q('#modelSwitchMode').value, true),
        autoAltModel: q('#modelSwitchMode').value === 'auto',
        autoCleanFailed: q('#autoCleanFailed').checked,
        autoClarify: q('#autoClarify').checked,
        clarifyReply: q('#clarifyReply').value.trim() || DEFAULT_CLARIFY_REPLY,
      }),
      setModelSelection: (verId, effortTitle) => {
        fillVersions(verId);
        fillEfforts(effortTitle);
      },
      status: (t) => { q('.status').textContent = t; console.log(TAG, t); },
      setRunning: (on) => { q('.go').disabled = on; q('.stop').disabled = !on; },
      renderLimits: (l) => {
        const box = q('.limits');
        if (!l) {
          if (sessionStats.promptsSent > 0 || sessionStats.imagesGenerated > 0) {
            box.innerHTML = `<div>Session usage: <b>${esc(sessionStats.imagesGenerated)}</b> generated · <b>${esc(sessionStats.promptsSent)}</b> sent</div>`;
          } else {
            box.textContent = 'Could not load limits.';
          }
          return;
        }
        const rows = [];
        if (l.imagesLeft != null) {
          const maxPart = l.imagesMax != null ? ` / ${esc(l.imagesMax)}` : '';
          rows.push([`Images left: <b>${esc(l.imagesLeft)}</b>${maxPart} · resets ${esc(resets(l.imagesReset))}`, l.imagesLeft < 10]);
        } else if (l.checkedOk) {
          const planTag = l.planTier ? ` · ${esc(l.planTier)}` : '';
          rows.push([`Images left: <b>Available</b> (no active cap${planTag})`, false]);
        }
        if (sessionStats.promptsSent > 0 || sessionStats.imagesGenerated > 0) {
          rows.push([`Session usage: <b>${esc(sessionStats.imagesGenerated)}</b> generated · <b>${esc(sessionStats.promptsSent)}</b> sent`, false]);
        }
        for (const m of (l.lockedModels || [])) rows.push([`${esc(m.slug)} locked until ${esc(when(m.until))}${m.until ? ` (${esc(rel(m.until))})` : ''}`, true]);
        if (!l.lockedModels || !l.lockedModels.length) rows.push(['No models locked.', false]);
        for (const n of (l.notes || [])) rows.push([esc(n), true]);
        box.innerHTML = rows.map(([t, w]) => `<div class="${w ? 'warn' : ''}">${t}</div>`).join('');
      },
    };
    onLimitsUpdated = (newLimits) => {
      ui.renderLimits(newLimits);
      syncForce();
    };

    // Gallery
    const lb = q('.lightbox');
    let lbJob = null;
    let lbImg = null;
    const resignLightboxUrl = async () => {
      if (!lbJob || !lbImg) return;
      try {
        const d = await api(`/backend-api/files/download/${lbImg.id}?conversation_id=${lbJob.convId}&inline=false`);
        if (d && d.download_url && d.download_url !== lbImg.url) {
          lbImg.url = d.download_url;
          q('#lbDl').href = d.download_url;
          const shown = lb.querySelector('img');
          if (shown && !lb.classList.contains('hidden')) shown.src = d.download_url;
        }
      } catch (err) { console.warn(TAG, 'signed-URL refresh failed; using last known URL', err); }
    };
    const openLightbox = (job, img) => {
      lbJob = job; lbImg = img;
      const shown = lb.querySelector('img');
      shown.dataset.retried = '';
      shown.onerror = async () => {
        if (shown.dataset.retried === '1') return;
        shown.dataset.retried = '1';
        await resignLightboxUrl();
        if (lbImg && lbImg.url) shown.src = lbImg.url;
      };
      shown.src = img.url;
      q('#lbDl').href = img.url;
      q('#lbDl').download = `bulk-${job.n}-${job.images.indexOf(img) + 1}.${assetExt(img.url)}`;
      lb.classList.remove('hidden');
    };
    const closeLightbox = () => lb.classList.add('hidden');
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLightbox(); });
    q('#lbClose').addEventListener('click', closeLightbox);
    q('#lbChat').addEventListener('click', () => { if (lbJob) window.open(`/c/${lbJob.convId}`, '_blank', 'noopener,noreferrer'); });
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });
    q('#lbDl').addEventListener('click', async (e) => {
      if (!lbImg) return;
      if (q('#lbDl').dataset.resigned === '1') { delete q('#lbDl').dataset.resigned; return; }
      e.preventDefault();
      await resignLightboxUrl();
      q('#lbDl').dataset.resigned = '1';
      q('#lbDl').click();
    });

    let galSnap = null;
    onGalleryChange = () => {
      q('#gal').classList.toggle('hidden', !jobs.length);
      const done = jobs.filter((j) => j.state !== 'pending').length;
      q('#galTitle').textContent = `Images ${done}/${jobs.length}`;
      const snap = JSON.stringify(jobs.map((j) => [j.state, j.note, j.images.map((i) => i.id)]));
      if (snap === galSnap) return;
      galSnap = snap;
      const grid = q('.grid');
      grid.replaceChildren(...jobs.flatMap((job) => {
        if (job.images.length) {
          return job.images.map((img) => {
            const t = document.createElement('div');
            t.className = 'tile';
            t.innerHTML = `<img alt="Image ${job.n}" loading="lazy"><span class="n">${job.n}</span>`;
            const imgEl = t.querySelector('img');
            imgEl.src = img.url;
            imgEl.addEventListener('error', async () => {
              if (imgEl.dataset.retried === '1') return;
              imgEl.dataset.retried = '1';
              try {
                const d = await api(`/backend-api/files/download/${img.id}?conversation_id=${job.convId}&inline=false`);
                if (d && d.download_url) {
                  img.url = d.download_url;
                  imgEl.src = d.download_url;
                }
              } catch (err) { console.warn(TAG, 'image refresh failed', err); }
            });
            t.addEventListener('click', () => openLightbox(job, img));
            return t;
          });
        }
        const t = document.createElement('div');
        t.className = `tile ${job.state}`;
        t.title = job.state === 'failed' ? job.note : 'Generating… click to open the chat';
        t.innerHTML = job.state === 'failed' ? `⚠︎ No image<span class="n">${job.n}</span>` : `<div class="spin"></div><span class="n">${job.n}</span>`;
        t.addEventListener('click', () => window.open(`/c/${job.convId}`, '_blank', 'noopener,noreferrer'));
        return [t];
      }));
    };
    q('#clearGal').addEventListener('click', () => {
      jobs.length = 0;
      galSnap = null;
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      onGalleryChange();
    });

    const refreshLimits = async () => { limits = await loadLimits().catch(() => limits); ui.renderLimits(limits); syncForce(); };
    const refreshVersions = async () => {
      try { await loadVersions(); fillVersions(q('#ver').value); fillEfforts(q('#effort').value); syncModelSwitchMode(); } catch (e) { console.warn(TAG, e); }
    };

    const persistSettings = () => saveJSON(STORE_KEY, ui.read());
    q('.fab').addEventListener('click', () => {
      const opening = !panel.classList.contains('open');
      panel.classList.toggle('open');
      if (!opening) return;
      capturePageComposerFiles();
      fillProjects(q('#proj').value);
      if (!versions) refreshVersions();
      if (!running) refreshLimits();
    });
    q('#refreshLimits').addEventListener('click', refreshLimits);
    q('#ver').addEventListener('change', () => { fillEfforts(q('#effort').value); persistSettings(); });
    q('#effort').addEventListener('change', () => { syncForce(); syncModelSwitchMode(); persistSettings(); });
    q('#modelSwitchMode').addEventListener('change', () => { syncModelSwitchMode(); persistSettings(); });
    q('#m').addEventListener('change', () => { syncMode(); persistSettings(); });
    q('#proj').addEventListener('change', persistSettings);
    q('#wait').addEventListener('change', persistSettings);
    q('#force').addEventListener('change', persistSettings);
    q('#smartStop').addEventListener('change', persistSettings);
    q('#autoCleanFailed').addEventListener('change', persistSettings);
    q('#clarifyReply').addEventListener('change', persistSettings);
    q('.go').addEventListener('click', () => { if (!running) run(ui); });
    q('.stop').addEventListener('click', () => { cancelled = true; ui.status('Stopping after the current one…'); });
    root.addEventListener('keydown', (e) => e.stopPropagation());
    q('#p').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !running) run(ui); });

    // Debounced MutationObserver to re-assert 5.6 DOM/Fiber lock on React SPA route/composer re-renders
    let modelLockObserver = null;
    let modelLockDebounce = null;
    const scheduleModelLockCheck = () => {
      if (!permanentOverride || running) return;
      if (modelLockDebounce) clearTimeout(modelLockDebounce);
      modelLockDebounce = setTimeout(() => {
        modelLockDebounce = null;
        if (!permanentOverride || running) return;
        ensureDomModel56(permanentOverride.pinnedSlug, permanentOverride.effortSlug || permanentOverride.effort || null);
      }, 100);
    };
    const ensureModelLockObserver = () => {
      if (modelLockObserver || typeof MutationObserver !== 'function' || !document.body) return;
      try {
        modelLockObserver = new MutationObserver(scheduleModelLockCheck);
        modelLockObserver.observe(document.body, { childList: true, subtree: true });
      } catch (e) { console.warn(TAG, 'modelLockObserver skipped', e); }
    };

    const attach = () => {
      if (typeof document.hidden === 'boolean' && document.hidden) return;
      try {
        if (document.body && !document.body.contains(host)) document.body.appendChild(host);
        ensureModelLockObserver();
      } catch (e) { console.warn(TAG, 'attach deferred', e); }
    };
    attach();
    const attachTimer = setInterval(attach, 2000);
    if (permanentOverride) {
      ensureDomModel56(permanentOverride.pinnedSlug, permanentOverride.effortSlug || permanentOverride.effort || null);
    }
    if (typeof window.addEventListener === 'function') {
      window.addEventListener('pagehide', () => {
        clearInterval(attachTimer);
        if (modelLockDebounce) { clearTimeout(modelLockDebounce); modelLockDebounce = null; }
        if (modelLockObserver) { try { modelLockObserver.disconnect(); } catch {} modelLockObserver = null; }
        if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
        for (const ctrl of activeSseControllers) {
          try { ctrl.abort(); } catch {}
        }
        activeSseControllers.clear();
      }, { once: true });
    }
  }

  // Expose frozen non-enumerable diagnostic & unit-test bridge (zero global pollution)
  try {
    Object.defineProperty(pageWin, '__bulkimgApi', {
      configurable: true,
      enumerable: false,
      value: Object.freeze({
        VERSION,
        SEL,
        MODEL_SWITCH_MODES,
        PINNED_56_SLUG,
        PINNED_56_FALLBACK_SLUGS,
        PINNED_56_RE,
        CHATGPT_PICKER_STORAGE_KEY,
        CHATGPT_PICKER_COOKIE_NAME,
        normalizeResetIso,
        rel,
        when,
        resets,
        assetExt,
        esc,
        projectIdOf,
        baseProjectIdOf,
        convIdOf,
        normalizeModelSwitchMode,
        normalizeEffortValue,
        getAlternatePinned56Slug,
        resolvePinnedModel56,
        findModelPickerButton,
        readActiveDomModel,
        syncChatGPTLocalModelState,
        recommitComposerModelViaFiber,
        ensureDomModel56,
        ensureModelsPayloadIncludes56,
        extractImageQuotaEntry,
        computeRemainingFromEntry,
        parseLimitsPayload,
        applyRateLimitErrorToLimits,
        lockFor,
        selectAlternateModel,
        alternateModelOnFailure,
        isAssistantClarificationQuestion,
        buildClarificationReply,
        syncPermanentOverride,
        rewriteBodyDetailed,
        rewriteBody,
        captureAttachmentsFromBody,
        injectHeldAttachmentsIntoBody,
        removeHeldImageAt,
        clearHeldImages,
        extractPointerIdsFromMessage,
        thread,
        api,
        findComposerSendButton,
        dismissRateLimitModal,
        observeConversationStream,
        isStreamActive,
        getLastSseConvId,
        sendPrompt,
        getState: () => ({
          versions,
          limits,
          override,
          permanentOverride,
          heldFilesCount: heldFiles.length,
          heldPointersCount: heldAttachments.pointers.length,
          jobsCount: jobs.length,
        }),
        setTestState: (patch = {}) => {
          if ('versions' in patch) versions = patch.versions;
          if ('limits' in patch) limits = patch.limits;
          if ('override' in patch) override = patch.override;
          if ('permanentOverride' in patch) permanentOverride = patch.permanentOverride;
          if ('holdEnabled' in patch) holdEnabled = !!patch.holdEnabled;
        },
      }),
    });
  } catch {}

  if (typeof document !== 'undefined' && document.readyState === 'loading' && typeof document.addEventListener === 'function') {
    document.addEventListener('DOMContentLoaded', () => buildUI(), { once: true });
  } else {
    buildUI();
  }
})();
