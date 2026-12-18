// ==UserScript==
// @name         4ndr0tools - Gemini-Agent Reflexive Codeblocks
// @namespace    https://github.com/4ndr0666/userscripts
// @version      2.1.2
// @description  3lectric-Glass v1.1 native DOM styling for Gemini & Gemini Agent (typography, full-width tables, blockquotes, telemetry block framing, full 4NDR0MEDA semantic status/ID chips, streaming-safe O(1) observer) plus narrow split-pane (<= 900px) clipping fixes.
// @author       4ndr0666
// @match        https://gemini.google.com/*
// @icon         data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%20fill%3D%22none%22%20stroke%3D%22%2300E5FF%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M%2064%2C12%20A%2052%2C52%200%201%201%2063.9%2C12%20Z%22%20stroke-dasharray%3D%2221.78%2021.78%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M%2064%2C20%20A%2044%2C44%200%201%201%2063.9%2C20%20Z%22%20stroke-dasharray%3D%2210%2010%22%20stroke-width%3D%221.5%22%20opacity%3D%220.7%22%2F%3E%3Cpath%20d%3D%22M64%2030%20L91.3%2047%20L91.3%2081%20L64%2098%20L36.7%2081%20L36.7%2047%20Z%22%2F%3E%3Ctext%20x%3D%2264%22%20y%3D%2267%22%20text-anchor%3D%22middle%22%20dominant-baseline%3D%22middle%22%20fill%3D%22%2300E5FF%22%20stroke%3D%22none%22%20font-size%3D%2256%22%20font-weight%3D%22700%22%20font-family%3D%22Cinzel%20Decorative%2C%20serif%22%3E%CE%A8%3C%2Ftext%3E%3C%2Fsvg%3E
// @run-at       document-end
// @noframes
// @grant        GM_addStyle
// @downloadURL  https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20Gemini-Agent%20Reflexive%20Codeblocks.user.js
// @updateURL    https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/4ndr0tools%20-%20Gemini-Agent%20Reflexive%20Codeblocks.user.js
// @license      MIT
// ==/UserScript==
// 2.1.2: Fix queueNode() hostPre/hostCode streaming race for telemetry blocks; match MEDA BOOT RECEIPT and TRANSMISSION wrappers; expand CHIP_RULES (T-Cxx, A13*, F-00*, OK, DELIMITED, N/A, TIER-2-plus, seq_no); drop nested code-block double border; restore desktop display:table for unwrapped tables.
// 2.1.1: Restore suite-mandated #00E5FF electric-cyan anchor and rgba(10, 19, 26, 0.88) glass base for 39/39 3lectric-Glass universality audit pass.
// 2.1.0: Align to 3lectric6lass v1.1 palette (#15FFFF/#8FFFFF/#080D11/#0D1419/#C7D1D5/#E32655) & crisp 3px/4px corners; add OS dark-mode fallback; expand CHIP_RULES for full 4NDR0MEDA token set + thread/decision ID chips; add characterData streaming & mutated-root Set queue with O(1) text memoization; frame ANCHOR PROBE / STATE ECHO / RECEIPT telemetry blocks; fix wrapped table display:block column collapse.
// 2.0.0: Replace dead Ophel selectors with Gemini/Agent native DOM 3lectric-Glass styling, add Trusted-Types-safe semantic status chip enhancer, move to @run-at document-end, preserve <= 900px split-pane clipping fixes.
// 1.1.0: Integrate Gemini-scoped Ophel custom markdown, hljs syntax, callout, scrollbar, and copy-button styles with 3lectric-Glass tokens.
// 1.0.1: Align metadata headers, canonical @icon/@downloadURL/@updateURL, and Ψ runtime banner with 4ndr0666/userscripts v8.0.0 suite conventions.
console.log('%c [💀Ψ•-⦑4NDR0666OS⦒-•Ψ💀]: Gemini-Agent Reflexive Codeblocks v2.1.2 — 3LECTRIC-GLASS Ψ', 'background:#080D11;color:#00E5FF;font-weight:bold;font-family:monospace;padding:4px;');

(() => {
  'use strict';

  const STYLE_ID = 'gemini-reflexive-codeblocks-css';
  const FONT_MONO = "'JetBrains Mono', 'SF Mono', ui-monospace, monospace";

  const DARK_TOKENS = `
  --grc-accent: #00E5FF;
  --grc-accent-bright: #8FFFFF;
  --grc-accent-text: #00E5FF;
  --grc-accent-soft: rgba(0, 229, 255, 0.08);
  --grc-accent-border: rgba(0, 229, 255, 0.30);
  --grc-glass: rgba(10, 19, 26, 0.88);
  --grc-surface: rgba(10, 19, 26, 0.85);
  --grc-surface-alt: rgba(199, 209, 213, 0.05);
  --grc-surface-hover: rgba(0, 229, 255, 0.07);
  --grc-border: rgba(0, 229, 255, 0.16);
  --grc-border-strong: rgba(0, 229, 255, 0.34);
  --grc-ink: #C7D1D5;
  --grc-ink-muted: #82949C;
  --grc-code-bg: rgba(0, 229, 255, 0.08);
  --grc-code-ink: #8FFFFF;
  --grc-code-border: rgba(0, 229, 255, 0.22);
  --grc-pre-bg: #080D11;
  --grc-pre-ink: #C7D1D5;
  --grc-telemetry-bg: rgba(10, 19, 26, 0.94);
  --grc-telemetry-header: rgba(0, 229, 255, 0.06);
  --grc-quote-bg: rgba(0, 229, 255, 0.05);
  --grc-scroll-track: rgba(255, 255, 255, 0.04);
  --grc-scroll-thumb: rgba(0, 229, 255, 0.28);
  --grc-scroll-thumb-hover: rgba(0, 229, 255, 0.62);
  --grc-chip-ok-bg: rgba(34, 197, 94, 0.14);
  --grc-chip-ok-ink: #4ade80;
  --grc-chip-ok-border: rgba(34, 197, 94, 0.38);
  --grc-chip-open-bg: rgba(0, 229, 255, 0.12);
  --grc-chip-open-ink: #00E5FF;
  --grc-chip-open-border: rgba(0, 229, 255, 0.38);
  --grc-chip-warn-bg: rgba(245, 158, 11, 0.14);
  --grc-chip-warn-ink: #fbbf24;
  --grc-chip-warn-border: rgba(245, 158, 11, 0.40);
  --grc-chip-err-bg: rgba(227, 38, 85, 0.16);
  --grc-chip-err-ink: #FF6B8E;
  --grc-chip-err-border: rgba(227, 38, 85, 0.48);
  --grc-chip-info-bg: rgba(130, 148, 156, 0.15);
  --grc-chip-info-ink: #C7D1D5;
  --grc-chip-info-border: rgba(130, 148, 156, 0.34);
  --grc-chip-id-bg: rgba(0, 229, 255, 0.08);
  --grc-chip-id-ink: #8FFFFF;
  --grc-chip-id-border: rgba(0, 229, 255, 0.30);
`;

  const CSS = `
/* ── 1. 3lectric6lass v1.1 Tokens (Light defaults + Dark & OS overrides) ─ */
:root {
  --grc-accent: #00E5FF;
  --grc-accent-bright: #8FFFFF;
  --grc-accent-text: #007A8C;
  --grc-accent-soft: rgba(0, 140, 160, 0.08);
  --grc-accent-border: rgba(0, 140, 160, 0.28);
  --grc-glass: rgba(10, 19, 26, 0.88);
  --grc-surface: rgba(244, 248, 250, 0.94);
  --grc-surface-alt: rgba(232, 240, 244, 0.65);
  --grc-surface-hover: rgba(0, 140, 160, 0.09);
  --grc-border: rgba(15, 23, 42, 0.14);
  --grc-border-strong: rgba(15, 23, 42, 0.24);
  --grc-ink: #0f172a;
  --grc-ink-muted: #475569;
  --grc-code-bg: rgba(0, 122, 140, 0.08);
  --grc-code-ink: #0b4f5c;
  --grc-code-border: rgba(0, 122, 140, 0.22);
  --grc-pre-bg: #f1f5f9;
  --grc-pre-ink: #0f172a;
  --grc-telemetry-bg: rgba(236, 244, 247, 0.96);
  --grc-telemetry-header: rgba(0, 140, 160, 0.07);
  --grc-quote-bg: rgba(0, 140, 160, 0.05);
  --grc-scroll-track: rgba(15, 23, 42, 0.05);
  --grc-scroll-thumb: rgba(15, 23, 42, 0.22);
  --grc-scroll-thumb-hover: rgba(0, 122, 140, 0.55);
  --grc-chip-ok-bg: rgba(22, 163, 74, 0.12);
  --grc-chip-ok-ink: #15803d;
  --grc-chip-ok-border: rgba(22, 163, 74, 0.34);
  --grc-chip-open-bg: rgba(0, 140, 160, 0.12);
  --grc-chip-open-ink: #0e7490;
  --grc-chip-open-border: rgba(0, 140, 160, 0.34);
  --grc-chip-warn-bg: rgba(217, 119, 6, 0.13);
  --grc-chip-warn-ink: #b45309;
  --grc-chip-warn-border: rgba(217, 119, 6, 0.36);
  --grc-chip-err-bg: rgba(227, 38, 85, 0.11);
  --grc-chip-err-ink: #be123c;
  --grc-chip-err-border: rgba(227, 38, 85, 0.36);
  --grc-chip-info-bg: rgba(100, 116, 139, 0.12);
  --grc-chip-info-ink: #334155;
  --grc-chip-info-border: rgba(100, 116, 139, 0.30);
  --grc-chip-id-bg: rgba(0, 122, 140, 0.09);
  --grc-chip-id-ink: #0b4f5c;
  --grc-chip-id-border: rgba(0, 122, 140, 0.28);
}

@media (prefers-color-scheme: dark) {
  :root:not(.light-theme):not([data-theme="light"]) {
${DARK_TOKENS}
  }
}

body.dark-theme,
html[dark-theme],
body[data-theme="dark"] {
${DARK_TOKENS}
}

/* ── 2. Comfortable desktop reading width (>= 901px) ───────────────────── */
@media (min-width: 901px) {
  .conversation-container,
  .response-container,
  .user-query-container {
    max-width: 960px !important;
    margin-inline: auto !important;
  }
}

/* ── 3. Native Gemini typography, headings & spacing ───────────────────── */
model-response .markdown,
message-content .markdown,
.markdown-main-panel,
user-query .query-text {
  line-height: 1.62 !important;
}

model-response .markdown h1,
model-response .markdown h2,
model-response .markdown h3,
model-response .markdown h4,
message-content .markdown h1,
message-content .markdown h2,
message-content .markdown h3,
message-content .markdown h4,
.markdown-main-panel h1,
.markdown-main-panel h2,
.markdown-main-panel h3,
.markdown-main-panel h4 {
  font-weight: 650 !important;
  letter-spacing: -0.01em !important;
  line-height: 1.3 !important;
  margin: 1.15em 0 0.5em !important;
}

model-response .markdown h1,
message-content .markdown h1,
.markdown-main-panel h1 {
  font-size: 1.38em !important;
  padding-bottom: 0.28em !important;
  border-bottom: 1px solid var(--grc-border-strong) !important;
}

model-response .markdown h2,
message-content .markdown h2,
.markdown-main-panel h2 {
  font-size: 1.18em !important;
  padding-bottom: 0.22em !important;
  border-bottom: 1px solid var(--grc-border) !important;
}

model-response .markdown h3,
message-content .markdown h3,
.markdown-main-panel h3 {
  font-size: 1.05em !important;
  padding-bottom: 0.14em !important;
  border-bottom: 1px solid var(--grc-accent-soft) !important;
}

model-response .markdown h4,
message-content .markdown h4,
.markdown-main-panel h4 {
  font-size: 0.96em !important;
  color: var(--grc-ink-muted) !important;
}

model-response .markdown ul,
model-response .markdown ol,
message-content .markdown ul,
message-content .markdown ol,
.markdown-main-panel ul,
.markdown-main-panel ol {
  margin: 0.35em 0 0.7em !important;
  padding-inline-start: 1.45em !important;
}

model-response .markdown li,
message-content .markdown li,
.markdown-main-panel li {
  margin: 0.22em 0 !important;
  line-height: 1.56 !important;
}

model-response .markdown li > p,
message-content .markdown li > p,
.markdown-main-panel li > p {
  margin: 0.15em 0 !important;
}

model-response .markdown hr,
message-content .markdown hr,
.markdown-main-panel hr {
  border: 0 !important;
  height: 1px !important;
  margin: 1.1em 0 !important;
  background: linear-gradient(90deg, transparent, var(--grc-border-strong), transparent) !important;
}

model-response .markdown a,
message-content .markdown a,
.markdown-main-panel a,
user-query .query-text a {
  color: var(--grc-accent-text) !important;
  text-decoration: underline !important;
  text-decoration-color: var(--grc-accent-border) !important;
  text-underline-offset: 2px !important;
  transition: text-decoration-color 150ms ease-in-out, opacity 150ms ease-in-out !important;
}

model-response .markdown a:hover,
message-content .markdown a:hover,
.markdown-main-panel a:hover,
user-query .query-text a:hover {
  text-decoration-color: var(--grc-accent) !important;
}

/* ── 4. Blockquotes / callouts ─────────────────────────────────────────── */
model-response .markdown blockquote,
message-content .markdown blockquote,
.markdown-main-panel blockquote,
user-query .query-text blockquote {
  margin: 0.75em 0 !important;
  padding: 0.65em 0.95em !important;
  border-left: 3px solid var(--grc-accent) !important;
  border-radius: 0 4px 4px 0 !important;
  background: var(--grc-quote-bg) !important;
  color: var(--grc-ink) !important;
}

model-response .markdown blockquote > :first-child,
message-content .markdown blockquote > :first-child,
.markdown-main-panel blockquote > :first-child {
  margin-top: 0 !important;
}

model-response .markdown blockquote > :last-child,
message-content .markdown blockquote > :last-child,
.markdown-main-panel blockquote > :last-child {
  margin-bottom: 0 !important;
}

/* ── 5. Full-width bordered tables with scroll safety ──────────────────── */
model-response .table-block,
model-response .table-content,
message-content .table-block,
message-content .table-content {
  max-width: 100% !important;
  overflow-x: auto !important;
  border-radius: 4px !important;
  border: 1px solid var(--grc-border) !important;
  margin: 0.8em 0 !important;
}

model-response .markdown table,
message-content .markdown table,
.markdown-main-panel table {
  display: table !important;
  width: 100% !important;
  max-width: 100% !important;
  border-collapse: separate !important;
  border-spacing: 0 !important;
  margin: 0.75em 0 !important;
  border: 1px solid var(--grc-border) !important;
  border-radius: 4px !important;
  background: var(--grc-surface) !important;
  font-size: 0.91em !important;
}

/* Keep native column distribution when wrapped inside scrollable container */
model-response .table-block table,
model-response .table-content table,
message-content .table-block table,
message-content .table-content table {
  display: table !important;
  width: 100% !important;
  max-width: none !important;
  margin: 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
}

model-response .markdown thead th,
message-content .markdown thead th,
.markdown-main-panel thead th,
model-response .markdown th,
message-content .markdown th,
.markdown-main-panel th {
  text-align: left !important;
  font-weight: 600 !important;
  padding: 0.55em 0.78em !important;
  background: var(--grc-accent-soft) !important;
  color: var(--grc-ink) !important;
  border-bottom: 1px solid var(--grc-border-strong) !important;
  border-right: 1px solid var(--grc-border) !important;
  white-space: nowrap !important;
}

model-response .markdown td,
message-content .markdown td,
.markdown-main-panel td {
  padding: 0.48em 0.78em !important;
  border-bottom: 1px solid var(--grc-border) !important;
  border-right: 1px solid var(--grc-border) !important;
  vertical-align: top !important;
}

model-response .markdown th:last-child,
model-response .markdown td:last-child,
message-content .markdown th:last-child,
message-content .markdown td:last-child,
.markdown-main-panel th:last-child,
.markdown-main-panel td:last-child {
  border-right: 0 !important;
}

model-response .markdown tbody tr:last-child td,
message-content .markdown tbody tr:last-child td,
.markdown-main-panel tbody tr:last-child td {
  border-bottom: 0 !important;
}

model-response .markdown tbody tr:nth-child(even) td,
message-content .markdown tbody tr:nth-child(even) td,
.markdown-main-panel tbody tr:nth-child(even) td {
  background: var(--grc-surface-alt) !important;
}

model-response .markdown tbody tr:hover td,
message-content .markdown tbody tr:hover td,
.markdown-main-panel tbody tr:hover td {
  background: var(--grc-surface-hover) !important;
  transition: background 150ms ease-in-out !important;
}

/* ── 6. Inline code & semantic status / ID chips (3px technical corners) ─ */
model-response .markdown :not(pre) > code,
message-content .markdown :not(pre) > code,
.markdown-main-panel :not(pre) > code,
user-query .query-text :not(pre) > code {
  font-family: ${FONT_MONO} !important;
  font-size: 0.87em !important;
  padding: 0.08em 0.34em !important;
  border-radius: 3px !important;
  background: var(--grc-code-bg) !important;
  color: var(--grc-code-ink) !important;
  border: 1px solid var(--grc-code-border) !important;
  vertical-align: baseline !important;
  line-height: 1.35 !important;
}

model-response code[data-status-chip],
message-content code[data-status-chip],
.markdown code[data-status-chip] {
  font-family: ${FONT_MONO} !important;
  font-size: 0.77em !important;
  font-weight: 600 !important;
  letter-spacing: 0.03em !important;
  padding: 0.10em 0.44em !important;
  border-radius: 3px !important;
  white-space: nowrap !important;
  transition: filter 150ms ease-in-out !important;
}

model-response code[data-status-chip="ok"],
message-content code[data-status-chip="ok"],
.markdown code[data-status-chip="ok"] {
  background: var(--grc-chip-ok-bg) !important;
  color: var(--grc-chip-ok-ink) !important;
  border: 1px solid var(--grc-chip-ok-border) !important;
}

model-response code[data-status-chip="open"],
message-content code[data-status-chip="open"],
.markdown code[data-status-chip="open"] {
  background: var(--grc-chip-open-bg) !important;
  color: var(--grc-chip-open-ink) !important;
  border: 1px solid var(--grc-chip-open-border) !important;
}

model-response code[data-status-chip="warn"],
message-content code[data-status-chip="warn"],
.markdown code[data-status-chip="warn"] {
  background: var(--grc-chip-warn-bg) !important;
  color: var(--grc-chip-warn-ink) !important;
  border: 1px solid var(--grc-chip-warn-border) !important;
}

model-response code[data-status-chip="err"],
message-content code[data-status-chip="err"],
.markdown code[data-status-chip="err"] {
  background: var(--grc-chip-err-bg) !important;
  color: var(--grc-chip-err-ink) !important;
  border: 1px solid var(--grc-chip-err-border) !important;
}

model-response code[data-status-chip="info"],
message-content code[data-status-chip="info"],
.markdown code[data-status-chip="info"] {
  background: var(--grc-chip-info-bg) !important;
  color: var(--grc-chip-info-ink) !important;
  border: 1px solid var(--grc-chip-info-border) !important;
}

model-response code[data-status-chip="id"],
message-content code[data-status-chip="id"],
.markdown code[data-status-chip="id"] {
  background: var(--grc-chip-id-bg) !important;
  color: var(--grc-chip-id-ink) !important;
  border: 1px solid var(--grc-chip-id-border) !important;
}

/* ── 7. Styled code blocks, 4NDR0MEDA telemetry framing & scrollbars ───── */
code-block,
.code-block,
.formatted-code-block-internal-container {
  border-radius: 4px !important;
  border: 1px solid var(--grc-border) !important;
  background: var(--grc-pre-bg) !important;
}

code-block .formatted-code-block-internal-container,
.code-block .formatted-code-block-internal-container {
  border: 0 !important;
  border-radius: 0 !important;
}

.code-block-decoration {
  border-bottom: 1px solid var(--grc-border) !important;
  background: var(--grc-surface-alt) !important;
}

code-block pre,
.code-block pre,
.formatted-code-block-internal-container pre,
model-response pre,
message-content pre,
.markdown pre,
user-query pre {
  font-family: ${FONT_MONO} !important;
  font-size: 0.875em !important;
  line-height: 1.52 !important;
  background: var(--grc-pre-bg) !important;
  color: var(--grc-pre-ink) !important;
  border-radius: 4px !important;
  overflow-x: auto !important;
}

code-block pre > code,
.code-block pre > code,
model-response pre > code,
message-content pre > code,
.markdown pre > code,
user-query pre > code {
  font-family: ${FONT_MONO} !important;
  background: transparent !important;
  border: 0 !important;
  padding: 0 !important;
  color: inherit !important;
}

/* 4NDR0MEDA ANCHOR PROBE / STATE ECHO / RECEIPT telemetry blocks */
code-block[data-grc-block="probe"],
.code-block[data-grc-block="probe"],
pre[data-grc-block="probe"] {
  border-left: 3px solid var(--grc-accent) !important;
  border-radius: 0 4px 4px 0 !important;
  background: var(--grc-telemetry-bg) !important;
}

code-block[data-grc-block="receipt"],
.code-block[data-grc-block="receipt"],
pre[data-grc-block="receipt"] {
  border-left: 3px solid var(--grc-accent-bright) !important;
  border-radius: 0 4px 4px 0 !important;
  background: var(--grc-telemetry-bg) !important;
}

code-block[data-grc-block] .code-block-decoration,
.code-block[data-grc-block] .code-block-decoration {
  background: var(--grc-telemetry-header) !important;
  border-bottom-color: var(--grc-border-strong) !important;
}

code-block[data-grc-block] pre,
.code-block[data-grc-block] pre,
pre[data-grc-block] {
  font-size: 0.81em !important;
  line-height: 1.38 !important;
  letter-spacing: 0.01em !important;
  background: var(--grc-telemetry-bg) !important;
}

model-response pre::-webkit-scrollbar,
message-content pre::-webkit-scrollbar,
.markdown table::-webkit-scrollbar,
.table-block::-webkit-scrollbar,
.table-content::-webkit-scrollbar,
.code-block pre::-webkit-scrollbar {
  width: 7px;
  height: 7px;
}

model-response pre::-webkit-scrollbar-track,
message-content pre::-webkit-scrollbar-track,
.markdown table::-webkit-scrollbar-track,
.table-block::-webkit-scrollbar-track,
.table-content::-webkit-scrollbar-track,
.code-block pre::-webkit-scrollbar-track {
  background: var(--grc-scroll-track);
  border-radius: 3px;
}

model-response pre::-webkit-scrollbar-thumb,
message-content pre::-webkit-scrollbar-thumb,
.markdown table::-webkit-scrollbar-thumb,
.table-block::-webkit-scrollbar-thumb,
.table-content::-webkit-scrollbar-thumb,
.code-block pre::-webkit-scrollbar-thumb {
  background: var(--grc-scroll-thumb);
  border-radius: 3px;
}

model-response pre::-webkit-scrollbar-thumb:hover,
message-content pre::-webkit-scrollbar-thumb:hover,
.markdown table::-webkit-scrollbar-thumb:hover,
.table-block::-webkit-scrollbar-thumb:hover,
.table-content::-webkit-scrollbar-thumb:hover,
.code-block pre::-webkit-scrollbar-thumb:hover {
  background: var(--grc-scroll-thumb-hover);
}

/* ── 8. Narrow split-pane layout & clipping fix (<= 900px) ─────────────── */
@media (max-width: 900px) {
  .chat-history-scroll-container,
  .conversation-container,
  .response-container,
  .response-container-content,
  model-response,
  user-query,
  .user-query-container,
  .query-content,
  .query-text,
  message-content,
  .model-response-text,
  .markdown,
  .markdown-main-panel {
    box-sizing: border-box !important;
    max-width: 100% !important;
    min-width: 0 !important;
  }

  .conversation-container,
  .response-container,
  .user-query-container {
    padding-inline: 8px !important;
    margin-inline: 0 !important;
  }

  .response-container-content,
  .query-content,
  message-content,
  .markdown {
    padding-inline: 0 !important;
    margin-inline: 0 !important;
  }

  code-block,
  .code-block,
  .formatted-code-block-internal-container,
  .code-block-decoration,
  .code-container,
  .table-block,
  .table-content {
    box-sizing: border-box !important;
    max-width: 100% !important;
    min-width: 0 !important;
    width: 100% !important;
  }

  .code-block,
  code-block {
    margin-inline: 0 !important;
    overflow: hidden !important;
  }

  .code-block-decoration,
  .formatted-code-block-internal-container {
    padding-inline: 10px !important;
  }

  .code-block-decoration {
    gap: 8px !important;
  }

  code-block pre,
  .code-block pre,
  .formatted-code-block-internal-container pre,
  model-response pre,
  message-content pre,
  .markdown pre,
  pre,
  pre > code,
  .code-block code {
    box-sizing: border-box !important;
    max-width: 100% !important;
    min-width: 0 !important;
    white-space: pre-wrap !important;
    overflow-wrap: anywhere !important;
    word-break: break-word !important;
    overflow-x: auto !important;
  }

  model-response .markdown table,
  message-content .markdown table,
  .markdown-main-panel table {
    display: block !important;
    box-sizing: border-box !important;
    max-width: 100% !important;
    overflow-x: auto !important;
  }

  model-response .table-block table,
  model-response .table-content table,
  message-content .table-block table,
  message-content .table-content table {
    display: table !important;
    max-width: none !important;
  }

  .markdown :not(pre) > code,
  model-response :not(pre) > code,
  message-content :not(pre) > code,
  user-query .query-text :not(pre) > code {
    overflow-wrap: anywhere !important;
    word-break: break-word !important;
  }

  .formatted-code-block-internal-container pre,
  .code-block pre {
    padding: 10px !important;
  }
}
`;

  function injectStyle() {
    if (typeof GM_addStyle === 'function') {
      GM_addStyle(CSS);
      return;
    }
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  // ── Trusted-Types-safe 4NDR0MEDA chip & telemetry block enhancer ────────
  const CHIP_RULES = [
    ['err', /^(?:BLOCKED(?:\(on:[^)]+\))?|BLOCKED_ON_OPERATOR|FAIL|DEFECT|VOID|UNANCHORED|ERROR)$/],
    ['warn', /^(?:PENDING-VERIFY|PENDING-RULING|UNVERIFIED|STALE|UNDELIMITED(?:\s*\(REGISTERED\))?|DEBT)$/],
    ['open', /^(?:OPEN|AUTO_ITERATE|TARGET|IN-PROGRESS)$/],
    ['ok', /^(?:(?:CLOSED|PASS)(?:\([^)]+\))?|OK|DELIMITED|VERIFIED|GREEN|SCOPE_VERIFIED|PRODUCTION_READY|LIVE|DONE|TIER-1(?:-OPERATOR)?)$/],
    ['info', /^(?:TIER-2(?:-DRIVE|-plus)?|NO-SHELL|C[123]|AFT-[12]|N\/A|seq_no=\d+|WITHDRAWN(?:\([^)]+\))?)$/],
    ['id', /^(?:T-(?:C\d{2}|\d{3}[a-z]?|ARC)|D\d+|A\d+(?:-[A-Z0-9-]+)?|F-\d{3}[a-z]?)$/],
  ];
  const TELEMETRY_PROBE_RE = /^\[ANCHOR PROBE\b/;
  const TELEMETRY_RECEIPT_RE = /^(?:===\s*(?:STATE ECHO|T-\d{3}|[^\n]*RECEIPT)|(?:VERIFICATION|MEDA BOOT) RECEIPT\b|---\s*(?:START|BEGIN) TRANSMISSION\s*---)/;

  const CHIP_SELECTOR = 'code';
  const BLOCK_SELECTOR = 'pre';
  const HOST_SELECTOR = 'model-response, message-content, .markdown';
  const SKIP_ANCESTOR = 'pre, [contenteditable="true"], textarea, input';

  const pendingRoots = new Set();
  let scanTimer = null;

  function classifyToken(text) {
    for (let i = 0; i < CHIP_RULES.length; i++) {
      if (CHIP_RULES[i][1].test(text)) return CHIP_RULES[i][0];
    }
    return '';
  }

  function classifyBlock(text) {
    if (TELEMETRY_PROBE_RE.test(text)) return 'probe';
    if (TELEMETRY_RECEIPT_RE.test(text)) return 'receipt';
    return '';
  }

  function processCodeElement(el) {
    if (el.children.length > 0 || el.closest(SKIP_ANCESTOR) || !el.closest(HOST_SELECTOR)) return;
    const text = (el.textContent || '').trim();
    if (el.dataset.grcText === text) return;
    el.dataset.grcText = text;
    const tier = classifyToken(text);
    if (tier) {
      el.setAttribute('data-status-chip', tier);
    } else if (el.hasAttribute('data-status-chip')) {
      el.removeAttribute('data-status-chip');
    }
  }

  function processPreElement(pre) {
    if (!pre.closest(HOST_SELECTOR)) return;
    const text = (pre.textContent || '').trimStart().slice(0, 120);
    if (pre.dataset.grcPreHead === text) return;
    pre.dataset.grcPreHead = text;
    const kind = classifyBlock(text);
    const wrapper = pre.closest('code-block, .code-block');
    if (kind) {
      pre.setAttribute('data-grc-block', kind);
      if (wrapper) wrapper.setAttribute('data-grc-block', kind);
    } else {
      if (pre.hasAttribute('data-grc-block')) pre.removeAttribute('data-grc-block');
      if (wrapper && wrapper.hasAttribute('data-grc-block')) wrapper.removeAttribute('data-grc-block');
    }
  }

  function scanRoot(root) {
    if (!root || root.nodeType !== Node.ELEMENT_NODE) return;
    if (root.matches(CHIP_SELECTOR)) processCodeElement(root);
    if (root.matches(BLOCK_SELECTOR)) processPreElement(root);
    const codes = root.querySelectorAll(CHIP_SELECTOR);
    for (let i = 0; i < codes.length; i++) processCodeElement(codes[i]);
    const pres = root.querySelectorAll(BLOCK_SELECTOR);
    for (let i = 0; i < pres.length; i++) processPreElement(pres[i]);
  }

  function flushPending() {
    scanTimer = null;
    const roots = Array.from(pendingRoots);
    pendingRoots.clear();
    for (let i = 0; i < roots.length; i++) {
      const node = roots[i];
      if (!node || !node.isConnected) continue;
      if (node.tagName === 'CODE') {
        processCodeElement(node);
      } else if (node.tagName === 'PRE') {
        processPreElement(node);
      } else {
        scanRoot(node);
      }
    }
  }

  function queueNode(node) {
    if (!node) return;
    const el = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    if (!el) return;
    const hostPre = el.closest('pre');
    const hostCode = el.closest('code');
    pendingRoots.add(hostPre || hostCode || el);
  }

  function onMutations(mutations) {
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i];
      if (m.type === 'characterData') {
        queueNode(m.target);
      } else if (m.addedNodes.length > 0) {
        for (let j = 0; j < m.addedNodes.length; j++) {
          const added = m.addedNodes[j];
          if (added.nodeType === Node.ELEMENT_NODE || added.nodeType === Node.TEXT_NODE) {
            queueNode(added);
          }
        }
      }
    }
    if (pendingRoots.size > 0 && scanTimer === null) {
      scanTimer = setTimeout(flushPending, 120);
    }
  }

  injectStyle();
  if (document.body) {
    scanRoot(document.body);
    new MutationObserver(onMutations).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }
})();