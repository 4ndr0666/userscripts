# Worklog — 4ndr0666/userscripts suite (4ndr0neering rounds)

Engineering log for the `4ndr0666/userscripts` repository, maintained under the
4ndr0neering convergence protocol. This file is the **suite-scoped successor**
of the retired `chatgptbulk.user.js` worklog (rounds 1–5 of the single-script
engagement; that history is preserved verbatim on the `archive/r5-bulkimg`
branch and in the round-4/5 tags, and the round-5 update kit lives outside the
tree at the operator's discretion — it targets the pre-v2.0.0 layout and is
superseded by the architecture below). Every round ends with a superset check
(no prior feature may be omitted, regressed, or weakened), a certified
delivery, and a handoff priming the next iteration.

---

## Round 6 — silent stepwise gap mitigation over the v2.0.0 flat suite (2026-11-21)

- **Protocol:** 4ndr0neering, contract `contract.json` v2.0.0 (declarative, fail-closed)
- **Baseline:** `1daaffa` — the operator's post-refactor state (v2.0.0 architecture
  flatten → suite package 7.0.0 → 8.0.0 → Forums++ simpcity.cr migration →
  Prompt Master v29.0.0 Flow++ bulk engine → **ChatGPT++ v1.6.0 added**).
  The operator reported the round-5 update kit was never applied — their
  refactor branches from the round-4 close `e964bce`, so the round-5 fixes
  were re-verified against the rewritten engines rather than assumed (see
  the superset section).
- **Bootstrap:** worklog ingestion (the retired round-5 log), manifest verify
  (39 installables: 37 single-file `src/*.user.js` + `hostwarp/` +
  `pagecraft/`), liveness probe (`git log`, divergence reconciled by archiving
  the local round-5 lineage to `archive/r5-bulkimg` and adopting `origin/main`).
- **Method:** exhaustive adversarial review of the highest-blast-radius surfaces
  (ChatGPT++ v1.8.0 in full, the Prompt Master v29.0.0 Flow++ engine in full,
  all 7 kernel modules, the build/inventory/validation toolchain, the delivery
  and workflow harnesses, the python contract executor), plus a suite-wide
  stub/orphan/dead-reference sweep — then focused mitigation commits, each
  individually syntax-gated, and a fail-closed end-to-end battery.

### Findings ledger

| # | Finding (v1.8.0 / v29.0.2 behavior) | Class | Fix |
|---|---|---|---|
| R6-1 | ChatGPT++ **async clarifications were never consumed in the default mode**: `pollGallery` set `job.pendingClarification`, but its only consumer (`evaluateJobAfterSend`'s while-loop) had already returned by the time the question landed tens of seconds after the non-wait send. The job spun 'pending' for 15 minutes, failed, and `autoCleanFailed` then **deleted a perfectly recoverable thread** — while "Auto-answer clarification questions" was ticked on | correctness | `a4bbfb5`-class fix: poller-side consumer `maybeAnswerPendingClarification` (answers when the page sits on the job's conversation and no run owns the composer; in-flight guard; question restored on send failure) + the 15-minute timeout branch now reports an unanswered clarification honestly and **never auto-deletes** it |
| R6-2 | Prompt Master Flow++ (v29.0.0) shipped **no poller at all**: with "Wait for each generation" unchecked, `inspectOnce` ran once 500 ms after the send and nothing ever looked again — every non-wait job spun 'pending' forever, the gallery never resolved, and smart-stop was structurally blind to async results | correctness | `pollPendingJobs` (4 s cadence, re-entrant guarded, self-clearing): FIFO attribution of sniffed generation responses (`generationResponseLog`, the single `lastGenerationResponse` slot could only ever serve the newest job) + per-job DOM-delta harvest (`beforeUrls` now stored on the job) + the same 15-minute bound; the sync clarify loop is fenced with `clarifyBusy` so the poller never fights it for the composer |
| R6-3 | ChatGPT++ lightbox **Download navigated with whatever signed URL the tile happened to capture** — open a gallery hours later and the browser fails silently on the expired link (the round-3/4 "downloads never die" asset guarantee, weakened by the v1.6 rewrite: only tile-render errors re-signed, the download anchor never did) | robustness / superset | the download click now re-signs first (`files/download` re-fetch) and navigates on the fresh URL; the lightbox image gains the same one-shot error refresh; download extensions derive from the asset URL (`assetExt`) instead of hardcoded `.png` |
| R6-4 | ChatGPT++ **partial download failures were never retried**: the `dlRetries`/`MAX_DL_RETRIES` budget only armed when `images.length === 0`, so a job that fetched 1 of 2 images went straight to `done` with the second silently missing | correctness | the partial-failure branch now stays pending while the retry budget lasts, so the next 4 s tick re-fetches only the missing ids |
| R6-5 | **Dead code in both engines**: `restoreHeldFilesFromStorage()` and `hasHeldImages()` had zero callers; `persistHeldState()` was a semantically-empty shim whose name lied about the stateless v1.6+ design | dead code | all three removed from both scripts; call sites now invoke `purgeLegacyHeldStorage()` directly, with a comment documenting the stateless design |
| R6-6 | `contract.json` declared **`installables: 38` while the suite holds 39**, and the field was decorative — nothing in the toolchain compared the declarative contract to the repository it governed, so the stale count certified clean through 9/9 gates | contract integrity | count corrected to 39; `scripts/4ndr0_validate.py` direct-contract mode now fail-closes on architecture drift (dirs exist, `kernel_order` matches `kernel/` contents, declared count matches `dist/` population). RED-verified both directions: a stale count and a drifted kernel_order each exit 1; the true contract exits 0 |
| R6-7 | The generated README **hardcoded its facts**: "36 single-file" (actual 37) and a "v2.0.0" badge (package is 8.0.0) — the template silently re-emitted the lie on every regeneration | toolchain | `tools/inventory.mjs` now derives the badge from `package.json`, the src/ topology from the tree itself, and the contract line from `contract.json`; README regenerated |
| R6-8 | Flow++ video downloads were **named `.mp4` regardless of codec** — `.webm` outputs downloaded as `*.mp4` | correctness | `mediaExt()` derives the extension from the asset URL with an honest fallback |
| R6-9 | The v2.0.0 refactor retired `worklog.md`, but the engagement protocol requires a record base and a handoff — every future round bootstraps from this file | delivery | this file re-established as the suite-scoped log |

Superset verification notes (silent, against the operator's current stable
state AND the retired single-script lineage): the round-5 fixes were
re-derived against the rewritten engines — normalized prompt→message pairing
survives in ChatGPT++ v1.8.0 (`norm()` on both sides of `matchIdx`/`siblings`);
the round-5 picker-relock subsystem no longer exists because forced-model moved
from picker-clicking to **request-body rewriting** (`rewriteBody`), which is
structurally immune to the relock/cooldown bug class; the round-4 four
features (forced model, held reference images, stateless runs, failed-thread
cleanup) and the rounds-1–3 fix inventory (double-injection guard, timestamp
normalization, HTML escaping, model-list refusal) are all present in the v1.8.0
engine. Every mitigation this round is strictly additive — no prior behavior
was removed or weakened.

### Verification evidence (round-6 acceptance baseline)

| Criterion | Gate | Result |
|---|---|---|
| build-and-inventory | functional | `npm run build` 39/39 (2 built, 21 carried, 16 kernel-inlined); `npm run inventory` CLEAN (0 problems) |
| static-v8-and-metadata | functional | `npm test` static checks PASS (39/39; source/dist parity, V8 parse, canonical URLs, OPSEC) |
| opsec-and-3lectric-glass-style | structural | 39/39 PASS |
| hotkey-collision-census | structural | 67 registrations, 0 collisions |
| qr-encoder-roundtrip | functional | 8/8 payloads PASS |
| size-budget | performance | 39 files within budget (largest Watermark++ 1,297,172 B < 1.3 MB ceiling) |
| kernel-and-behavior-smoke | functional | kernel / boundary / family / watermark / norm PASS + the new dist-load-harness (both modified installables evaluated headless in a stubbed manager environment: guard armed, fetch patched, zero load-time throws) |
| trusted-types-browser-smoke | integration | 8/8 checks PASS (mode=live) |
| delivery-verification | delivery | 39/39 v2.0.0 installables verified |
| declarative contract | regression | `4NDR0NEERING VALIDATE: CERTIFIED (9/9 criteria verified)` — now including the R6-6 architecture cross-check (RED-verified fail-closed on stale counts and kernel_order drift) |
| unified gate | regression | `VALIDATION: CERTIFIED (9/9 gates PASS, 39/39 scripts)` |
| kit battery | delivery | `update-4ndr0666tools-suite-round-6.sh` over the round range: P1 clean git-am on PIN_BASE (tree bit-identical to PIN_TIP_TREE) · P2 idempotent re-run exits 0 · P3 adaptive 3-way over a moved HEAD with markers verified · P4 corrupted payload fails closed with HEAD untouched · P5 dirty worktree stashed and restored; the kit-applied clone re-certified end-to-end (9/9 + 7/7 + 9/9) with delivered dist digests equal to the kit pins |
| browser-txt-verification | delivery | all four delivery artifacts rendered in a real browser through the charset-faithful endpoint: ChatGPT++ v1.8.1 `.txt` (1,852 lines / 88,636 chars, UTF-8, R6-1/R6-3/R6-4 markers visible), Prompt Master v29.0.3 `.txt` (25,899 lines / 1,257,952 chars, UTF-8, R6-2/FIFO/mediaExt markers visible), the kit `.txt` (1,776 lines, PIN_BASE/PIN_TIP/PIN_PAYLOAD_SHA rendered, payload section present), and the worklog `.txt` (119 lines, Round 6 ledger + handoff rendered) |

### Known boundaries (BOUNDED, not waived)

1. Userscript-manager injection on a real profile (Tampermonkey/Violentmonkey).
2. Live authenticated ChatGPT / Google Flow backends — the R6-1/R6-2 consumers
   are verified against the engines' state machines and the load harness, not
   against the live sites' timing.
3. The Flow++ response-FIFO attribution assumes Flow completes queued
   generations in send order (the DOM-delta path is order-independent).

---

## Handoff — priming Round 7

**State:** main at the round-6 mitigation commits; every gate green; the
declarative contract now self-verifies its own architecture block.

**Operator live-site checklist (highest-value next actions):**

1. ChatGPT++ v1.8.1 on chatgpt.com: run in the default mode (new chat per
   image, no wait) with a prompt that triggers a clarification question — the
   panel should now answer it asynchronously when the run has finished and the
   page sits on that chat, or report "Clarification needed" with the thread
   left alive (never auto-deleted).
2. Open a gallery hours after a run and click Download — the file must save
   (fresh signed URL at click time), with the extension matching the asset.
3. Prompt Master v29.0.3 on Flow: uncheck "Wait for each generation", fire 3
   prompts — outputs should populate the gallery as they land (the poller),
   and the download names should carry real extensions (.webm stays .webm).
4. The standing suite-wide checks: `npm run check`, `npm test`, and
   `python3 scripts/4ndr0_validate.py --root . --convergence-contract contract.json --execute-checks --require-full-certification`.

**Round 7 entry point:** re-run the review loop with fresh eyes ("does this
code impress me?"), fold in operator findings from the checklist above (the
async consumers and the re-sign path have still never met the live sites),
re-seal the contract if the acceptance surface changes, and keep the ledger,
load harness, and gates as the regression backbone — extend them, never bypass
them. Candidate deferred improvements: a general all-39-script load harness
(richer DOM stubs); Attribution of Flow generation responses by request-id
correlation rather than FIFO; a clarify-answer path for non-active ChatGPT
conversations via navigation queueing (currently deliberately conservative).
---

## Round 7 — Suite-Wide VM Load Coverage, Timer/Navigation Hygiene & Smoke Wiring

**Baseline:** `c413673` (`main`, Round 6 close).
**Method:** `4ndr0neering` silent stepwise gap mitigation under strict **Superset Protocol** (`0 MISSING` units vs `c413673`).

### Findings ledger

| ID | Area | Severity | Root cause & fix | Verification |
|---|---|---|---|---|
| **R7-1** | `src/4ndr0tools - ChatGPT++.user.js` (`v1.8.1` → `v1.8.2`), `src/4ndr0tools - Prompt Master.user.js` (`v29.0.3` → `v29.0.4`) | Medium | `maybeAnswerPendingClarification` only checked `convIdOf(location.pathname) === job.convId` before entering its multi-turn loop, risking sending a follow-up turn into a different chat if the user navigated away mid-clarification; both ChatGPT++ `attach()` and Prompt Master Flow++ `buildUI()` ran unbounded `setInterval(..., 2000)` DOM probes even in hidden tabs without `pagehide` teardown. Added per-turn `convIdOf(location.pathname) === job.convId` re-check inside the clarification loop, `document.hidden` short-circuit on both probes, `attachTimer` handles, and `pagehide` listeners clearing `attachTimer` and `pollTimer`; synced Prompt Master `@version` and fallback `VERSION` constants to `29.0.4`. | Rebuilt `dist/` + `inventory.json` (`39/39 CLEAN`); `tools/r6-load-harness.mjs` asserts `pagehide` registration, per-turn `convId` check, and `attachTimer` markers. |
| **R7-2** | `tools/r6-load-harness.mjs` | High | Round 6's load harness checked only 2 scripts and used a vacuous `__pmLoadedGuarantor` bypass for Prompt Master. Removed the bypass, added real contract assertions for `ChatGPT++` on `https://chatgpt.com/` and `Prompt Master` on `https://flow.google.com/` (verifying `__4NDR0_NET_API__`, `pollPendingJobs`, `attachTimer`), and expanded the isolated VM load sweep with richer DOM/prototype stubs (`Element`, `Node`, `HTMLCanvasElement`, `WebGLRenderingContext`, `AudioContext`, `GM_*`) to cover **all 39 `dist/*.user.js` installables**. | `node tools/r6-load-harness.mjs` → `LOAD HARNESS: PASS (39/39 scripts)` with zero uncaught throws. |
| **R7-3** | `package.json` | Low | Four standalone browser smoke scripts (`flow-chip-browser-smoke.mjs`, `ig-wall-browser-smoke.mjs`, `pm-grid-browser-smoke.mjs`, `tt-browser-smoke.mjs`) were unlinked from `package.json` npm scripts. Added `"smoke:browser"` chaining all four so no smoke harness is orphaned. | `npm run check` (`9/9 gates PASS`), `npm test` (`7/7 PASS`), `npm run smoke` (`ALL PASS`). |

### Verification summary (Round 7)

| Check | Outcome |
|---|---|
| `npm run check` | `VALIDATION: CERTIFIED (9/9 gates PASS, 39/39 scripts)` |
| `BASH_ENV= npm test` | `STATIC CHECKS: PASS` · `BEHAVIOR SUITE: ALL PASS (7/7)` · `DELIVERY VERIFICATION: PASS` |
| `node tools/r6-load-harness.mjs` | `LOAD HARNESS: PASS (39/39 scripts)` |
| `npm run smoke` | `ALL PASS` (`tt-browser-smoke.mjs` runs `6/6 PASS` via `structural-fallback` in sandbox where Chromium policy blocks `127.0.0.1`) |
| `scripts/4ndr0_validate.py --execute-checks --require-full-certification` | `4NDR0NEERING VALIDATE: CERTIFIED (9/9 criteria verified)` |
| `scripts/4ndr0_hash.py --baseline-rev c413673` | `0 MISSING` units (strict Superset Protocol verified) |

### Handoff — priming Round 8

**State:** `main` advanced with Round 7 mitigations (`ChatGPT++ v1.8.2`, `Prompt Master v29.0.4`, all-39-script VM load harness, `smoke:browser` script); all 9 validation gates, 7 behavior suites, and 9 declarative contract criteria green with `0 MISSING` units.
**Remaining live-site boundary:** Authenticated live testing of ChatGPT++ (`v1.8.2`) and Prompt Master Flow++ (`v29.0.4`) in a real browser profile (Tampermonkey/Violentmonkey) and running `npm run smoke:browser` on an unrestricted host remain operator verification steps.
---

## Round 8 — Version-Surface Parity, Grant-Scoped VM Sandbox & Timer Hygiene

**Baseline:** `bdfc254` (`main`, Round 7 close).
**Method:** `4ndr0neering` silent stepwise gap mitigation under strict **Superset Protocol** (`0 MISSING` units vs `bdfc254`).

### Findings ledger

| ID | Area | Severity | Root cause & fix | Verification |
|---|---|---|---|---|
| **R8-1** | `src/4ndr0tools - Pixeldrain++.user.js` (`v1.2.7` → `v1.2.8`), `src/4ndr0tools - Zai Exporter.user.js` (`v1.0.2` → `v1.0.3`), `src/4ndr0tools - Forum Link Xtractor.user.js` (`v3.2.5` → `v3.2.6`), `src/4ndr0tools - Forums++.user.js` (`v1.14.1` → `v1.14.2`), `tests/static_checks.mjs` | Medium | Four shipped scripts had stale internal version strings diverging from `@version` (`Pixeldrain++` `VERSION = '1.2.2'` rendered in modal/badge/footer/log; `Zai Exporter` `SCRIPT.version = '1.0.0'` written to exported JSON/MD; `Forum Link Xtractor` `v3.2.4-Ψ` banner; `Forums++` `v1.14.0` banner), with no automated static gate. Synced all internal version constants and banners to `@version` and added an automated `Version-surface parity (39/39)` gate to `tests/static_checks.mjs` (RED-verified when it immediately caught stale `BypassPaywalls` and `Hailuo++` banners before sync). | `node tests/static_checks.mjs` → `Version-surface parity (39/39)` PASS. |
| **R8-2** | `src/4ndr0tools - Hailuo++.user.js` (`v6.2.0` → `v6.2.1`) | Medium | Primary orchestration `setInterval(..., config.constants.executionInterval)` was untracked with zero `clearInterval` and zero `pagehide` teardown. Bound handle to `this.loopTimer` and added `{ once: true }` `pagehide` teardown clearing `this.loopTimer`. | Rebuilt `dist/` (`39/39 CLEAN`); `node tools/r6-load-harness.mjs` evaluates clean (`39/39`). |
| **R8-3** | `src/4ndr0tools - BypassPaywalls.user.js` (`v0.1.8` → `v0.1.9`), `tests/static_checks.mjs`, `tools/r6-load-harness.mjs` | Medium | `BypassPaywalls` omitted `@grant` completely (leaving sandbox mode to userscript-manager heuristics), and `tools/r6-load-harness.mjs` injected every `GM_*` API into every VM sandbox regardless of each script's `@grant` header. Added explicit `// @grant none` to `BypassPaywalls`, added an `Explicit non-conflicting @grant (39/39)` check to `tests/static_checks.mjs`, and refactored `tools/r6-load-harness.mjs` to expose only the `GM_*` / `GM.*` APIs declared by each script's own `@grant` header. | `STATIC CHECKS: PASS (39 installables verified)` · `LOAD HARNESS: PASS (39/39 scripts)` under grant-scoped VM isolation. |
| **R8-4** | `package.json` (`tests/browser_fixture_check.sh`) | Low | `tests/browser_fixture_check.sh` was unreferenced in `package.json`. Wired `"smoke:fixture": "bash tests/browser_fixture_check.sh"` so no test script is orphaned. | `npm run smoke:fixture` → `tt-browser-smoke: 6/6 assertions passed`. |

### Verification summary (Round 8)

| Check | Outcome |
|---|---|
| `npm run check` | `VALIDATION: CERTIFIED (9/9 gates PASS, 39/39 scripts)` |
| `BASH_ENV= npm test` | `STATIC CHECKS: PASS` (incl. `@grant` + Version-surface parity) · `BEHAVIOR SUITE: ALL PASS (7/7)` · `DELIVERY VERIFICATION: PASS` |
| `node tools/r6-load-harness.mjs` | `LOAD HARNESS: PASS (39/39 scripts)` (grant-scoped VM sandbox) |
| `npm run smoke` & `npm run smoke:fixture` | `ALL PASS` (`tt-browser-smoke.mjs` runs `6/6 PASS` via `structural-fallback` in sandbox where Chromium policy blocks `127.0.0.1`) |
| `scripts/4ndr0_validate.py --execute-checks --require-full-certification` | `4NDR0NEERING VALIDATE: CERTIFIED (9/9 criteria verified)` |
| `scripts/4ndr0_hash.py --baseline-rev bdfc254` | `0 MISSING` units (strict Superset Protocol verified) |

### Handoff — priming Round 9

**State:** `main` advanced with Round 8 mitigations (`Pixeldrain++ v1.2.8`, `Zai Exporter v1.0.3`, `Forum Link Xtractor v3.2.6`, `Forums++ v1.14.2`, `Hailuo++ v6.2.1`, `BypassPaywalls v0.1.9`, automated version-parity & `@grant` static gates, grant-scoped 39-script VM load harness, `smoke:fixture` script); all 9 validation gates, 7 behavior suites, and 9 declarative contract criteria green with `0 MISSING` units.
**Remaining live-site boundary:** Live authenticated browser testing in Tampermonkey/Violentmonkey and running `npm run smoke:browser` / `npm run smoke:fixture` on an unrestricted host (where `127.0.0.1` is permitted by Chromium policy) remain operator verification steps.
---

## Round 9 — Browser-Smoke Binary Discovery & OPSEC `window.open` Hardening

**Baseline:** `787064e` (`main`, Round 8 close).
**Method:** `4ndr0neering` silent stepwise gap mitigation under strict **Superset Protocol** (`0 MISSING` units vs `787064e`).

### Findings ledger

| ID | Area | Severity | Root cause & fix | Verification |
|---|---|---|---|---|
| **R9-1** | `tools/flow-chip-browser-smoke.mjs`, `tools/ig-wall-browser-smoke.mjs`, `tools/pm-grid-browser-smoke.mjs`, `tools/tt-browser-smoke.mjs` | Medium | Operator debrief on Arch Linux (`theworkpc`) hit `[mode=structural-fallback (no-chromium)]` across browser smoke harnesses because `findChromium`/`probeChromium` only probed 3 hardcoded paths (`/usr/lib/chromium/chromium`, `/usr/bin/chromium`, `/usr/bin/google-chrome`) plus `~/.cache/ms-playwright`, ignoring `CHROME_BIN`/`CHROMIUM_BIN`/`BROWSER_BIN` env overrides and common Chromium-family binaries (`google-chrome-stable`, `chromium-browser`, `brave`, `brave-browser`, `vivaldi`, `vivaldi-stable`, `ungoogled-chromium`, `microsoft-edge-stable`, `thorium-browser`). Expanded binary discovery in all four drivers while preserving existing function names for zero-regression unit parity. | `npm run smoke:browser` & `BASH_ENV= npm run smoke:fixture` PASS (all 4 harnesses green). |
| **R9-2** | `src/4ndr0tools - Bunkr++.user.js` (`v7.7.2` → `v7.7.3`), `src/4ndr0tools - ChatGPT++.user.js` (`v1.8.2` → `v1.8.3`), `src/4ndr0tools - Confirmation Bypass.user.js` (`v4.1.7` → `v4.1.8`), `src/4ndr0tools - Instagram++.user.js` (`v13.3.0` → `v13.3.1`), `src/4ndr0tools - Login Form Autofiller.user.js` (`v2.0.11` → `v2.0.12`), `src/4ndr0tools - Pixeldrain++.user.js` (`v1.2.8` → `v1.2.9`), `src/4ndr0tools - Prompt Master.user.js` (`v29.0.4` → `v29.0.5`) | Medium | 12 fire-and-forget external `window.open(...)` calls across 7 scripts omitted `'noopener,noreferrer'`, exposing `window.opener` and referrer metadata to external destinations. Added `'noopener,noreferrer'` to all 12 sites while intentionally preserving `Gofile++:571` (`if (!win) blocked++` popup-blocker detector) and `Pixeldrain++:1502` (`about:blank` handle write). Synced all `@version`, internal `VERSION`/`SCRIPT_VERSION`, and console banners and rebuilt `dist/`, `inventory.json`, and `README.md`. | `node tests/static_checks.mjs` (`Version-surface parity 39/39`, `Explicit @grant 39/39`) · `node tools/r6-load-harness.mjs` (`39/39 PASS`). |

### Verification summary (Round 9)

| Check | Outcome |
|---|---|
| `npm run check` | `VALIDATION: CERTIFIED (9/9 gates PASS, 39/39 scripts)` |
| `BASH_ENV= npm test` | `STATIC CHECKS: PASS` · `BEHAVIOR SUITE: ALL PASS (7/7)` · `DELIVERY VERIFICATION: PASS` |
| `npm run smoke:browser` & `BASH_ENV= npm run smoke:fixture` | `ALL PASS` — **live headless Chromium** unlocked: Flow Chip `13/13` · IG Wall `23/23` (`dist+canon+sabotage+layout-red-control`) · PM Grid `15/15` (`dist`) · TT `6/6` (`structural-fallback (host-policy-blocked-localhost)`) |
| `scripts/4ndr0_validate.py --execute-checks --require-full-certification` | `4NDR0NEERING VALIDATE: CERTIFIED (9/9 criteria verified)` |
| `scripts/4ndr0_hash.py --baseline-rev 787064e` | `0 MISSING` units (strict Superset Protocol verified) |

### Handoff — priming Round 10

**State:** `main` advanced with Round 9 mitigations (Chromium-family + `CHROME_BIN` discovery in all 4 browser smoke harnesses; `'noopener,noreferrer'` OPSEC hardening across 7 scripts); all 9 validation gates, 7 behavior suites, and 9 declarative contract criteria green with `0 MISSING` units.
**Operator next step:** Pull & push the Round 9 bundle, then run `npm run smoke:browser` (or `CHROME_BIN=/path/to/your-browser npm run smoke:browser`) on `theworkpc` to confirm live headless Chromium execution.
---

## Round 10 — CI Live-Browser Gate, Shared Chromium Probe, Measured Perf Plane & Size-Budget Headroom

**Baseline:** `fb59ee1` (`main`, Round 9 close, live Chromium verified on `theworkpc`: Flow Chip `13/13`, IG Wall `23/23`, PM Grid `15/15`, TT `8/8 [mode=live]`).
**Method:** `4ndr0neering` silent stepwise gap mitigation under strict **Superset Protocol** (`0 MISSING` units vs `fb59ee1`).

### Findings ledger

| ID | Area | Severity | Root cause & fix | Verification |
|---|---|---|---|---|
| **R10-1** | `.github/workflows/validate.yml` | Medium | CI ran `npm run check`, `4ndr0_validate.py`, and `npm test`, leaving `npm run smoke:browser` (Flow Chip, IG Wall, PM Grid live CDP proofs) unexecuted on push/PR. Added a `Live Browser Proof-of-Possession Smoke Suite` step running `npm run smoke:browser` to `.github/workflows/validate.yml`. | Workflow syntax intact; `npm run smoke:browser` executes cleanly (`13/13` + `23/23` + `15/15` + `6/6`). |
| **R10-2** | `tools/chromium-probe.mjs`, `tools/flow-chip-browser-smoke.mjs`, `tools/ig-wall-browser-smoke.mjs`, `tools/pm-grid-browser-smoke.mjs`, `tools/tt-browser-smoke.mjs` | Low | All four browser smoke drivers duplicated Chromium binary discovery 4x, and user-facing output labels still printed pre-v2.0.0 `canon=` / `(canon+dist)` wording. Extracted `discoverChromium()` into shared `tools/chromium-probe.mjs`, delegated all four drivers' `probeChromium()` wrappers to it (preserving symbols for `0 MISSING` units), and updated user-facing labels to `src=` / `(src+dist)`. | `npm run smoke:browser` (`13/13`, `23/23`, `15/15` live CDP + `6/6` TT) · `BASH_ENV= npm run smoke:fixture` (`6/6 PASS`). |
| **R10-3** | `perf.contract.json`, `package.json` | Medium | No measured performance plane (GUP-C03 / GUP-C04) was wired in the repo. Authored a source-fingerprinted `perf.contract.json` (`userscripts-style-audit-39`, 7 paired samples, 2 warmups, `equal_stdout: true`, `max_regression_pct: 15`) and wired `"perf"` in `package.json` invoking `scripts/4ndr0_perf.py run`. | `npm run perf` → `{"status": "VERIFIED", "problem": null}` (ratio `~1.000`, stdout parity confirmed). |
| **R10-4** | `tools/size-budget.mjs` | Low | `dist/4ndr0tools - Watermark++.user.js` (`1,297,172 B`, including 352 KB of legitimate reverse-alpha watermark masks + 67.7 KB `kernel/net.js`) sat only `2,828 B` below the `1,300,000 B` ceiling with no early warning. Raised the hard/audited ceiling to `1,350,000 B` (~52.8 KB headroom) and added an explicit `10,000 B` low-headroom warning (`HEADROOM_WARN`) so future growth is surfaced early without breaking Gate 7 unexpectedly. | `node tools/size-budget.mjs` → `SIZE BUDGET: PASS` (`39 dist files, 2 explicitly budgeted`). |

### Verification summary (Round 10)

| Check | Outcome |
|---|---|
| `npm run check` | `VALIDATION: CERTIFIED (9/9 gates PASS, 39/39 scripts)` |
| `BASH_ENV= npm test` | `STATIC CHECKS: PASS` · `BEHAVIOR SUITE: ALL PASS (7/7)` · `DELIVERY VERIFICATION: PASS` |
| `npm run smoke:browser` | `ALL PASS` (Flow Chip `13/13` live CDP · IG Wall `23/23` live CDP · PM Grid `15/15` live CDP · TT `6/6` sandbox fallback / `8/8 [mode=live]` on host) |
| `npm run perf` | `VERIFIED` (paired bootstrap wall-time + SHA-256 fingerprint + stdout parity) |
| `scripts/4ndr0_validate.py --execute-checks --require-full-certification` | `4NDR0NEERING VALIDATE: CERTIFIED (9/9 criteria verified)` |
| `scripts/4ndr0_hash.py --baseline-rev fb59ee1` | `0 MISSING` units (strict Superset Protocol verified) |

### Convergence status

All engineer-owned verification planes (functional, static/structural, live browser CDP, measured paired performance, and declarative contract) are green with `0 MISSING` units across Rounds 6–10. Only operator-side live authenticated testing (`chatgpt.com` and `flow.google.com` in Tampermonkey/Violentmonkey) remains outside automated reach.

---

## Round 11 — Forums++ v1.14.9 Superset Restoration & Download-Wiring Hardening (2026-12-01)

- **Baseline:** `b978ee42b70831615dd8e901d6e471a7afabb491` (where `src/4ndr0tools - Forums++.user.js` had been accidentally reverted to `v1.14.4`, dropping `v1.14.6`–`v1.14.8`).
- **Superset & Mitigations (`src/4ndr0tools - Forums++.user.js` -> `v1.14.9`):**
  1. Restored `0788894` (`v1.14.8`) superset (`parseTitle` clone stripping, SMG post/attachment extraction, `[...h.elements(...)]` spread, non-blocking boot, `Uint8Array` JSZip staging, `STORE` compression, `GM_download`-first ZIP save, manual `⬇ Save ZIP` button).
  2. **Root-cause ZIP crash fix:** Hoisted `successful` and `zipFileCount` from block scope inside `if (!postSettings.skipDownload)` to `downloadPost` function scope, eliminating the `ReferenceError` thrown before ZIP assembly and `onComplete` on every run.
  3. **Failure visibility & accounting:** Switched final summary check from `completed < totalDownloadable` to `successful < totalDownloadable`, preserved failure counts in `ZIP ready`, deferred `successful++` until ZIP staging or per-file save succeeds, and allowed `generateLog` to produce `generated.zip` even when `totalDownloadable === 0`.
  4. **Transport & UI resilience:** Removed stale `if (!isFF)` guard on `#settings-${postId}-zipped`, scoped `#filtered-count` to the active post form, added `ontimeout` + single-shot settle to per-file `GM_download`, returned immediately on sync `GM_xmlhttpRequest` dispatch throw so the stall watchdog never arms, null-guarded `response.responseHeaders` / `err` with `onload` header fallback, guarded `URL.createObjectURL` in `triggerZipDownload`, added single-shot/progress handling to `startDirectDownload`, expanded MIME-to-ext + empty ZIP segment guards, normalized protocol-relative `Forum:Attachments` URLs, guarded empty-page `parsePost` in cache search, and opened the `Download Page` tooltip when clicked with 0 posts selected.
- **Verification:** `npm run check` (9/9 gates CERTIFIED, 38/38 scripts), `tests/static_checks.mjs` PASS, `tests/behavior.test.mjs` PASS (7/7), `tools/family-fixture-smoke.mjs` 69/69 (including `7Q-1` static contract + `7Q-2` 7-scenario live VM `downloadPost` battery), `npm run smoke` ALL PASS, `tests/verify_delivery.sh` PASS (38/38).

---

## Round 12 — LinkMasterΨ v6.5.4 Superset Audit & Gap Mitigation (2026-12-01)

- **Baseline:** `8ef53900e929e11d5ee85c2a4e8b8c9331e61eb9` (`LinkMasterΨ` v6.5.3).
- **Mitigations (`src/4ndr0tools - LinkMasterΨ.user.js` -> `v6.5.4`):**
  1. **Lifecycle & leak closure (L1):** Wrapped `downloadPost` in `try/finally` so `setProcessing(false, postId)` and `logs` cleanup run on every exit path, preventing stuck `beforeunload` guards and memory leaks.
  2. **Batch ZIP & `triggerBlobDownload` hardening (L2/L8):** Added fail-loud `try/catch` around `zip.generateAsync` in `downloadResolvedEntriesAsZip`, returned `zipUrl` to render an inline clickable `⬇ Save ZIP` fallback button in the Check Links toolbar, added `catch` toast handlers to `copyBtn` and `exportBtn`, enabled `GM_download`-first on Firefox too, and unified 300s `URL.revokeObjectURL` cleanup across all save arms.
  3. **Per-file save, reaction gate, & settings sync (L3/L4/L6/L7):** Added `ontimeout` + guarded `URL.createObjectURL` to per-file non-zipped downloads, passed `successful` to `onComplete` so `registerPostReaction` fires only when `successful > 0`, removed the stale `if (!isFF)` gate on Firefox's `Zipped` toggle, synced `settings.flatten`/`skipDuplicates`/`generateLinks` when toggling `skipDownload`, and allowed `generateLog` to emit `generated.zip` even when `totalDownloadable === 0`.
  4. **Filename & status safety (L5/L9):** Null-guarded `responseHeaders` in `h.generateFilename`, added `kemono.cr` `?f=` support with guarded `new URL()`, guarded `sanitizeSegment` against empty/`.`/`..` results, and applied red/amber status colors on failed/partial runs.
- **Verification:** `npm run check` (9/9 gates CERTIFIED, 38/38 scripts), `tests/static_checks.mjs` PASS, `tests/behavior.test.mjs` PASS (7/7), `tools/family-fixture-smoke.mjs` 71/71 (including `7R-1` + `7R-2`), `tests/verify_delivery.sh` PASS (38/38), `npm run smoke` ALL PASS.

### 2026-12-03 — Full-Codebase 4ndr0neering Audit & Gap Mitigation
- Wired `tests/pagecraft-checkboxes.test.mjs` into `tests/behavior.test.mjs` (`8/8` suites) so `npm test` and `contract.json` automatically enforce PageCraft v2.1.0 Select All regressions.
- Completed `createTextNode` stub in `tests/pagecraft-checkboxes.test.mjs` so `Ψ.glass.toast(...)` executes cleanly with zero console noise.
- Reconciled `perf.contract.json` workload metadata (`39` -> `38` installables) to match `contract.json` and `dist/`.
- Verified all 38 installables, 7 kernel modules, 26 `.mjs` tools/tests, and 9 `.py` scripts across `npm run check` (9/9), `npm test` (8/8 + static + delivery), `npm run smoke`, `npm run decision`, and `npm run perf`.

---

## Round 13 — Hotkeys v2.0 Wave Documentation Debt, Single-Embedder Authority Guard, Bus-Path Editable-Context Guarantee & Dead-Export Census (2026-12-04)

**Baseline:** `070c466a9cfa582af204564f485b339b8a6a8d3a` (`main`, hotkeys v2.0 PF-05 close).
**Method:** `4ndr0neering` silent stepwise gap mitigation under strict **Superset Protocol** (`0 MISSING` units vs `070c466` except the authorized `getCatalog` removal).

### Retroactive documentation (W-1)

The five commits between the 2026-12-03 audit entry and this round shipped with zero worklog coverage — recorded here for the append-only record:

- `423a3b7` — hotkeys v2.0 suite keybind broker, realm bus (`__4NDR0_HOTKEY_BUS__`), build-time `SUITE_HOTKEY_CATALOG`, interactive KEYS tab (PageCraft v2.2.0; kernel/hotkeys.js rewrite, `tools/build.mjs` catalog generation, `tests/hotkeys-broker.test.mjs` born).
- `7683cfe` — Wave A: bus wiring across 10 scripts (LinkMasterΨ, Recon, Website Control Panel, Maximize_Any_Media, ModelSearch, Instagram++, Blob2URL, Hailuo++, Akasha Silence, YouTubeEmbedRedirectButton) + PageCraft v2.2.1.
- `652d71f` — Wave B: Prompt Master, YouTube Playlist Master, GooglePhotosandDrive++, Bunkr++, YandexImageSearch++.
- `a6e8c8f` — Wave C: Media Player Controller v8.1.7 (suite-wide bus migration complete; hotkey census `67 registrations, 0 collisions`).
- `070c466` — PF-05 hot-path override cache (`_readOverridesCached` + `GM_addValueChangeListener`/`storage` invalidation), `Alt+code` cross-layout fallback (`keyFromCode`), Gate 8 widened to `pagecraft`/`hotkeys`/`decision` sub-gates.

### Findings ledger

| ID | Area | Severity | Root cause & fix | Verification |
|---|---|---|---|---|
| **R13-1 (W-1)** | `worklog.md` | Medium | Rounds 12→13 shipped five undocumented commits (the entire hotkeys v2.0 rollout above). This entry closes the gap; the repo's every-round-documented discipline is restored. | This entry (append-only). |
| **R13-2 (H-1)** | `kernel/hotkeys.js`, `tools/build.mjs`, `tests/hotkeys-broker.test.mjs` | Medium (latent) | The realm bus is first-installer-wins and the override table persists in the EMBEDDING script's per-script GM namespace, so the broker is coherent only when it ships in exactly ONE installable — the KEYS-tab catalog holder. The invariant held by accident (only PageCraft's meta lists `hotkeys`) but was enforced nowhere; a future `SRC_KERNEL`/meta.kernel addition would silently strand KEYS-tab rebinds on pages where the second embedder wins the bus. Fix: kernel header v2.1 SINGLE-EMBEDDER AUTHORITY CONTRACT + three fail-closed build guards (SRC_KERNEL path forbids `hotkeys`; modular embedder must call `Ψ.hotkeys.setCatalog(`; `hotkeysEmbedders.length > 1` halts) + delivered-bytes test invariant. | 3/3 throwaway-repo red controls (second SRC_KERNEL embedder, call-stripped embedder, second modular embedder each fail the build with the H-1 message; clean path green). `tests/hotkeys-broker.test.mjs` includes the delivered-bytes single-embedder invariant. |
| **R13-3 (D-1)** | `kernel/hotkeys.js` | Low | Dead-export census: `getCatalog` had zero consumers across `src/`, `kernel/`, `tests/`, `tools/` (the KEYS tab reads the merged `listSuiteBindings` view). Removed (function + export) under the standing zero-dead-code mandate — AUTHORIZED REMOVAL, the only unit not carried 1:1 into this round's superset. | Census (dot + bare-name + destructuring patterns); `tests/hotkeys-broker.test.mjs` asserts it ships as code nowhere in dist. |
| **R13-4 (H-2)** | `kernel/hotkeys.js`, `tests/hotkeys-broker.test.mjs` | Medium (live) | `matchesEvent` — the bus path all 15 Wave A/B/C consumers ride — had no editable-context guard, while the kernel header promises "typing never triggers"; 070c466's `Alt+code` fallback then made Option/Alt-composed glyphs (e.g. 'µ' via Option+M on macOS, AltGr glyphs) synthesize matching combos, so hotkeys could fire while typing in INPUT/TEXTAREA/contentEditable. Fix: `matchesEvent` now applies the same `isEditable(e.target)` guard as the register()/dispatch path, plus a 5th optional `{ allowInEditable: true }` opt-in; shadow-DOM limitation documented (guard inspects `e.target`, identical to the dispatch path). | `tests/hotkeys-broker.test.mjs` 53/53 (composed-glyph-in-INPUT refused · TEXTAREA refused · contentEditable refused · opt-in re-enables · non-editable regression guard); Gate 8 `hotkeys` sub-gate PASS. |

### Reviewed non-issues (no change)

- **PF-05 cache coherency:** write-through on `saveOverrides` (same-closure), `GM_addValueChangeListener` (cross-tab, Tampermonkey/Violentmonkey), `storage` event (localStorage fallback hosts). Single-embedder configuration makes the bus closure the writer's closure — coherent at load and at live rebind.
- **`Alt+code` fallback vs AltGr:** the fallback fires for composed/dead glyphs under `altKey`; Windows AltGr reports `ctrlKey+altKey`, so it can only synthesize `Ctrl+Alt+<letter>` matches. The suite's sole `Ctrl+Alt+<letter>` binding is Prompt Master's `Alt+Ctrl+P` and no common layout composes a glyph on AltGr+P — collision class documented, not live. Revisit if a `Ctrl+Alt+<letter>` binding is ever added for a key that AltGr composes on mainstream layouts.
- **Census false positives resolved as live:** `brand.FONTS`/`brand.TRANSITION` (destructured by `kernel/glass.js:22`), `core.$$`/`core.$new`/`core.waitFor` (destructured by `src/pagecraft/body.js:27`). Dot-pattern-only censuses miss destructuring — bare-name passes are mandatory before any pruning (WO-01 method note).
- **CI:** `.github/workflows/validate.yml` branch filters byte-verified (`[main, "refactor/**"]` / `[main]`); all five steps wired including the R10-1 browser smoke and the freshness gate.
- **Plugins:** `plugins/bridge.py` compiles; `plugins/autopage.json` valid (10 site rules); both doc-wired.
- **Tool wiring:** all 23 `tools/*.mjs` referenced from `package.json`/`contract.json`/CI/tests/peers — zero orphans (incl. `tt-smoke.mjs` via `tt-browser-smoke.mjs`, `pr-triage-questions.mjs` via `decision.contract.json`, `kernel-order.mjs` via `build.mjs`/`kernel-smoke.mjs`).
- **Placeholders/stubs:** suite-wide scan clean (hits are the scanner's own definitions and CSS `::placeholder` only).
- **Grant coverage:** manual census across all 38 dist installables — every called GM API is granted, zero true excess. First-pass automated scans produced only false positives (comment-prose grants already pruned by WO-01 rounds 2/4, destructured `GM.*` calls, typeof-guarded `unsafeWindow`, and script-local helpers shadowing GM method names such as `addStyle`/`waitFor`) — a naive automated grant gate would be false-positive-prone, so this ships as a documented manual census rather than a brittle gate.
- **Version surface:** src↔dist↔inventory↔README catalog parity enforced by Gate 3 (`inventoryParity=true`), `tests/verify_delivery.sh`, and the CI freshness gate — green this round.

### Verification summary (Round 13)

| Check | Outcome |
|---|---|
| `npm run check` | `VALIDATION: CERTIFIED (9/9 gates PASS, 38/38 scripts)` |
| `BASH_ENV= npm test` | `STATIC CHECKS: PASS` · `BEHAVIOR SUITE: ALL PASS (10/10)` · `DELIVERY VERIFICATION: PASS (38/38)` |
| `npm run smoke` | ALL PASS (kernel · boundary `37 canon/0 bare sites` · family `71/71` · watermark `15/15` · norm `63/63` · TT `8/8 mode=live`) |
| `npm run decision` | `ALL PASS (contract=VERIFIED, 4/4 truth-table fixtures)` |
| `npm run perf` | `VERIFIED` (ratio `1.0025`, CI95 `[0.938, 1.081]`, stdout parity) |
| `scripts/4ndr0_validate.py --execute-checks --require-full-certification` | `4NDR0NEERING VALIDATE: CERTIFIED (10/10 criteria verified)` |
| Build-guard red controls | `3/3` (each violation halts the build fail-closed; clean path green) |
| `git status --porcelain` (freshness) | Only the intended surface: `kernel/hotkeys.js`, `tools/build.mjs`, `tests/hotkeys-broker.test.mjs`, `dist/4ndr0tools - PageCraft.user.js`, `inventory.json` |

### Convergence status

All engineer-owned planes green with the hotkeys v2.0 rollout now documented and its architectural invariant enforced at build time. Operator-side live authenticated testing (Tampermonkey/Violentmonkey keybind rebinds on live pages) remains outside automated reach, as in Rounds 6–12.

---

## Round 14 — Stepwise Gap Mitigation: Bus-Path In-Editable Parity, Broker Idempotency, Shadow-DOM/IME Guards & Import Hardening (2026-12-04)

**Baseline:** `41e28f497ec4efdeac4159ec7f831fb464fdfba2` (`main`, Round 13).
**Method:** `4ndr0neering` v8.3.0 stepwise gap mitigation under strict **Superset Protocol** (`0 MISSING` units vs `41e28f4`).

### Findings ledger

| ID | Area | Severity | Root cause & fix | Verification |
|---|---|---|---|---|
| **R14-1** | `src/4ndr0tools - Prompt Master.user.js` (`v29.0.9`), `src/4ndr0tools - Maximize_Any_Media.user.js` (`v2.0.6`), `src/4ndr0tools - Media Player Controller.user.js` (`v8.1.8`) | Critical (live regression) | Round 13 H-2 added an editable-context guard to `matchesEvent()` by default, breaking three intentional in-editable shortcuts on the bus path: Prompt Master's `isShortcutPressed()` (attached directly to `<textarea>` prompt boxes), Maximize_Any_Media's `Alt+Shift+M` (documented to fire inside inputs), and Media Player Controller's `Alt+M` HUD toggle (above its typing guard). Fix: pass `{ allowInEditable: true }` on those three intentional bus-path calls while keeping all focus-scoped media keys guarded. | `tests/hotkeys-broker.test.mjs` delivered-bytes assertions + unit tests (67/67). |
| **R14-2** | `kernel/hotkeys.js` (`v2.2`) | Critical (idempotency leak) | `register()` overwrote `registry.get(key)` without detaching the prior entry from `bindings` or `ledger`; because `installListener()` dispatches `list[0]`, re-registering `(script, id)` orphaned the stale handler at index 0 permanently. Fix: detach and remove `registry.get(key)` before registering the replacement entry. | `tests/hotkeys-broker.test.mjs` §6 idempotency test (`sameCombo.length === 1`, `firstFired === 0`, `secondFired === 1`). |
| **R14-3** | `kernel/hotkeys.js` (`v2.2`) | High | `reset(script, id)` checked `registry` and `catalog` for the restored default combo but ignored `announced`, returning `''` for live-announced-only bindings. Fix: fall back to `announced.get(key)?.defaultCombo`. | `tests/hotkeys-broker.test.mjs` §7 (`restored === "Alt+Shift+Q"`). |
| **R14-4** | `kernel/hotkeys.js` (`v2.2`) | Medium | Both `matchesEvent()` and `installListener()` checked `e.target`, missing focused editables inside open Shadow DOM roots (e.g., PageCraft's own shadow-DOM HUD inputs). Fix: resolve `eventOrigin(e)` via `e.composedPath()[0] || e.target` on both paths. | `tests/hotkeys-broker.test.mjs` §8 Shadow-DOM `composedPath()[0]` block & `allowInEditable` opt-in. |
| **R14-5** | `kernel/hotkeys.js` (`v2.2`) | Medium | Added IME composition guard (`if (e.isComposing) return`) to both `matchesEvent()` and `installListener()`; hardened `importOverrides()` to reject `__proto__`/`constructor`/`prototype` keys and non-string values. | `tests/hotkeys-broker.test.mjs` §8 IME + prototype-pollution assertions. |
| **R14-6** | `src/4ndr0tools - Bunkr++.user.js` (`v7.8.2`) | Low | Pruned unused dead local variable `let _bkAction = null;` left over from Wave B. | `tests/hotkeys-broker.test.mjs` §9 delivered-bytes assertion (`!bkDist.includes("_bkAction")`). |

### Verification summary (Round 14)

- `npm run check`: **VALIDATION: CERTIFIED (9/9 gates PASS, 38/38 scripts, Gate 8 8/8, 67 hotkey registrations / 0 collisions)**
- `BASH_ENV="" npm test`: **STATIC CHECKS: PASS (38/38)** · **BEHAVIOR SUITE: ALL PASS (10/10, 67/67 broker assertions)** · **DELIVERY VERIFICATION: PASS (38/38)**
- `perf.contract.json` (`4ndr0_perf.py run`): **VERIFIED** (stdout parity + paired wall-time within budget)
- `4ndr0_converge` (`5/5 CERTIFIED`), `4ndr0_validate --require-full-certification` (`CERTIFIED`, `0` defects, `0` unverified across all 9 Tier T3 surfaces), `4ndr0_kit --run-battery` (**18/18 GREEN**), `4ndr0_report` (`pin_parity_verified: true`).

---

## Round 15 — Silent-Trap, Idempotency & No-Silent-Drop Audit Mitigation (2026-12-04)

**Baseline:** `0fd2d34dc0b6ef2b4a45d4f1532be6567b42550a` (`main`, Round 14).
**Method:** `4ndr0neering` v8.3.0 stepwise gap mitigation under strict **Superset Protocol** (`0 MISSING` units vs `0fd2d34`).

### Findings ledger

| ID | Area | Severity | Root cause & fix | Verification |
|---|---|---|---|---|
| **R15-1** | `kernel/store.js` | High (silent trap + state persistence) | `import(json)` threw an untyped `TypeError` on `null`, accepted JSON arrays (`[1,2]` → keys `"0","1"`), and silently persisted `__proto__`/`constructor`/`prototype` or `::`-delimited keys (breaking `export()` isolation); additionally, `localStorage` fallback lacked cross-tab `storage` event sync. Fix: validate plain-object payload, skip forbidden/namespaced keys with explicit `console.warn` (no silent drops), and bind idempotent `window` `storage` sync in `watch()`. | `tools/kernel-smoke.mjs` R15-1 assertions (null/array rejection, key filtering, cross-tab `storage` watcher delivery). |
| **R15-2** | `kernel/hosts.js` | High (idempotency + silent trap) | `on(domains, handler, opts)` accepted empty normalized domain keys (`""`/`"www."`) and appended duplicate entries when re-registering an explicit `opts.id` while leaving `executed.has(id)` latched (so replacement handlers silently never ran). Fix: warn and skip empty domain keys; on explicit `opts.id` re-registration, remove prior entries for `(domain, id)` and clear `executed.delete(id)`. | `tools/kernel-smoke.mjs` R15-2 assertions (empty-domain rejection + idempotent re-run). |
| **R15-3** | `kernel/hotkeys.js` (`v2.3`), `src/pagecraft/body.js` (`v2.2.2`) | Critical (silent wipe / no silent drops) | `importOverrides()` silently skipped invalid entries and, when handed a non-empty unrelated JSON object (e.g. `{ foo: "bar" }`), wrote `{}` and wiped all existing user keybind overrides while PageCraft showed a green success toast. Fix: emit explicit `console.warn` for skipped entries, throw a typed error when a non-empty payload yields 0 valid `script::id` overrides (preserving existing overrides), and display the imported count in PageCraft's toast. | `tests/hotkeys-broker.test.mjs` §10 non-wipe assertion + delivered-bytes toast check. |
| **R15-4** | `kernel/hotkeys.js` (`v2.3`), `src/pagecraft/body.js` (`v2.2.2`) | Medium (design mismatch / live UI sync) | `register()` documented that colliding handlers on the same combo BOTH fire, yet `installListener()` only invoked `list[0]` and silently dropped `list[1..N]`; PageCraft's KEYS tab also didn't refresh on live `Ψ.hotkeys.subscribe` updates. Fix: iterate `[...list]` with per-entry `allowInEditable`/`preventDefault`/error isolation; subscribe KEYS tab to `Ψ.hotkeys.subscribe` with auto-unsubscribe on detach. | `tests/hotkeys-broker.test.mjs` §10 multi-handler collision test + KEYS subscribe delivered-bytes check (73/73). |
| **R15-5** | `kernel/core.js` | Low (edge guard) | `new FIFOCache(0)` or negative `max` allowed non-positive capacities. Fix: clamp `this.max = Math.max(1, Math.floor(Number(max) || 512))`. | `tools/kernel-smoke.mjs` R15-5 clamp assertion. |

### Verification summary (Round 15)

- `npm run check`: **VALIDATION: CERTIFIED (9/9 gates PASS, 38/38 scripts, Gate 8 8/8, 67 hotkey registrations / 0 collisions)**
- `BASH_ENV="" npm test`: **STATIC CHECKS: PASS (38/38)** · **BEHAVIOR SUITE: ALL PASS (10/10, 73/73 broker assertions)** · **DELIVERY VERIFICATION: PASS (38/38)**
- `perf.contract.json` (`4ndr0_perf.py run`): **VERIFIED**
- `4ndr0_converge` (`6/6 CERTIFIED`), `4ndr0_validate --require-full-certification` (`CERTIFIED`, `0` defects, `0` unverified across all 9 Tier T3 surfaces, `0 MISSING` units), `4ndr0_kit --run-battery` (**18/18 GREEN**), `4ndr0_report` (`pin_parity_verified: true`).

---

## Round 16 — `kernel/glass.js` Toast Stacking, Viewport Clamping, Esc-to-Close & Drag-Only Persist (2026-12-04)

**Baseline:** `2022729c45d746844bcd3512d8af0b322ca623ac` (`main`, Round 15).
**Method:** `4ndr0neering` v8.3.0 stepwise gap mitigation under strict **Superset Protocol** (`0 MISSING` units vs `2022729`).

### Findings ledger

| ID | Area | Severity | Root cause & fix | Verification |
|---|---|---|---|---|
| **R16-1** | `kernel/glass.js` | High (live UI bug) | `toast()` promised bottom-right auto-stacking with FIFO eviction, yet neither `.a4-toast` CSS nor `toast()` set `bottom`/`top` coordinates (all toasts overlapped at the same pixel), and `toast()` never called `injectStyles()` (firing a toast before opening any HUD rendered unstyled text). Fix: call idempotent `injectStyles()` in `toast()` and maintain vertical offsets (`14px + i * 48px`) via `repositionToasts()` on push, FIFO eviction, and dismissal. | `tools/kernel-smoke.mjs` R16-1 stacking + dismiss-reposition assertions. |
| **R16-2** | `kernel/glass.js` | High (state-persistence trap) | `hud()` restored persisted `hud:pos:<id>` coordinates without viewport clamping or `Number.isFinite` validation — a HUD dragged on a wider monitor could be stranded off-screen on a smaller viewport. Fix: clamp restored/explicit coordinates to `[0, vw - 60]` × `[0, vh - 24]` with finite fallback. | `tools/kernel-smoke.mjs` R16-2 off-screen clamping assertion. |
| **R16-3** | `kernel/glass.js` | Medium (design mismatch) | The HUD close button tooltip promised `Close / hide console (Esc)`, yet `hud()` never bound an `Escape` listener. Fix: add `onEscClose` on `document` (respecting `e.defaultPrevented` so KEYS-tab capture cancellation takes precedence) and remove it cleanly in `api.destroy()`. | `kernel/glass.js` + `dist/4ndr0tools - PageCraft.user.js` verified. |
| **R16-4** | `kernel/glass.js` | Low (unnecessary writes) | `header.addEventListener('pointerup', persistPos)` triggered debounced storage writes on simple header/button clicks even when no drag occurred. Fix: invoke `persistPos()` inside `endDrag` only when `dragState !== null`. | `kernel/glass.js` verified. |

### Verification summary (Round 16)

- `npm run check`: **VALIDATION: CERTIFIED (9/9 gates PASS, 38/38 scripts, Gate 8 8/8, 67 hotkey registrations / 0 collisions)**
- `BASH_ENV="" npm test`: **STATIC CHECKS: PASS (38/38)** · **BEHAVIOR SUITE: ALL PASS (10/10)** · **DELIVERY VERIFICATION: PASS (38/38)**
- `perf.contract.json` (`4ndr0_perf.py run`): **VERIFIED**
- `4ndr0_converge` (`5/5 CERTIFIED`), `4ndr0_validate --require-full-certification` (`CERTIFIED`, `0` defects, `0` unverified across all 9 Tier T3 surfaces, `0 MISSING` units), `4ndr0_kit --run-battery` (**18/18 GREEN**), `4ndr0_report` (`pin_parity_verified: true`).

---

## Round 17 — Filester++ v8.0.0 Bunkr++-Parity Sovereign Upgrade (2026-12-04)

**Baseline:** `9b06b0c6add92a797d6edfc509aa6d3ae4855379` (`main`, Round 16).
**Method:** `4ndr0neering` v8.3.0 stepwise gap mitigation under strict **Superset Protocol** (`0 MISSING` units vs `9b06b0c`).

### Capabilities & mitigations shipped (`src/4ndr0tools - Filester++.user.js` `v7.6.3` → `v8.0.0`)

- **Auto-Load All Directory Pages (`autoLoadAllPages`):** Follows Filester.me's native `<a href="?page=N" class="page-link">→</a>` pagination (plus `.pagination` / `rel="next"` fallbacks), deduplicates page URLs and file slugs, parses HTML via Trusted-Types-safe `DOMParser`, merges cards into the live directory container with 10 s per-page `AbortController` timeouts and a 100-page safety cap, and surfaces loud toast/console warnings on page error or ceiling (no silent drops; idempotent & abortable).
- **Default Largest-File-First Auto-Sort (`sortDirectoryItems`):** Defaults to `'size-desc'` using exact integer `data-size` attributes (with human-readable `GB`/`MB`/`KB`/`GiB`/`MiB` fallback), plus `'size-asc'`, `'name-asc'`, `'name-desc'`, and lossless `'original'` restore (`data-fs-orig-idx`). Automatically re-sorts on boot and after every auto-loaded page.
- **Visited Tracking (Dim / Hide / Show / Unmark / Restore / Export / Import):** Persistent `fs::visited` registry (`GM_getValue`/`GM_setValue` + `localStorage` fallback), auto-marking on card click, middle-click, glyph extract, bulk resolve, or direct `/d/<slug>` visit. Cycles `DIM` → `HIDE` → `SHOW`, provides per-card `↺` unmark button + HUD **Restore** (folder-scoped) + validated JSON Export/Import (rejects invalid/non-object payloads without wiping state).
- **Filester v2 Public Ticket API (`resolveMedia`, `buildV2TicketUrl`):** Probes `POST https://filester.me/v2/api/public/view` & `/download` (`{ server, file, token }` → `${server}/v2/<encoded>?token=...`), retaining all v7.6.3 `/api/v1/` HEAD probes, `<video>` DOM fallback, and `NetHook` `onTraffic` observation verbatim.
- **3lectric-Glass HUD, Bulk Panel, URL Ledger & MPV Dispatch:** Zero-`innerHTML` floating HUD (`#psi-fs-hud`) with live file/size/visited/page counters, sort selector, visited toggle, restore, load-all-pages trigger, session URL ledger copy, MPV URI protocol dispatch (`mpv://`), and Bulk Panel (`#psi-fs-bulk-panel`) with filter, Select All / Unvisited / None, concurrency-capped (3) batch direct-link copy & batch download.
- **`__4NDR0_HOTKEY_BUS__` Wiring (`V`, `B`, `S`, `U`, `L`, `R`):** Announces all 6 domain-scoped shortcuts to PageCraft's `KEYS` tab with `matchesEvent()` override support, standalone fallback, typing-context guard, and **0 collisions** in `tools/hotkey-census.mjs`.
- **Dedicated Test Suite (`tests/filester.test.mjs`, 25 assertions):** Wired into both `tests/behavior.test.mjs` (`11/11`) and `tools/validate.mjs` Gate 8 (`9/9` sub-gates).

### Verification summary (Round 17)

- `npm run check`: **VALIDATION: CERTIFIED (9/9 gates PASS, 38/38 scripts, Gate 8 9/9, 0 hotkey collisions)**
- `BASH_ENV="" npm test`: **STATIC CHECKS: PASS (38/38)** · **BEHAVIOR SUITE: ALL PASS (11/11, incl. 25/25 `filester.test.mjs`)** · **DELIVERY VERIFICATION: PASS (38/38)**
- `perf.contract.json` (`4ndr0_perf.py run`): **VERIFIED**
- `4ndr0_converge` (`5/5 CERTIFIED`), `4ndr0_validate --require-full-certification` (`CERTIFIED`, `0` defects, `0` unverified across all 9 Tier T3 surfaces, `0 MISSING` units), `4ndr0_kit --run-battery` (**18/18 GREEN**), `4ndr0_report` (`pin_parity_verified: true`).

---

## Round 18 — Gofile++ v3.0.0 Bunkr++/Filester++-Parity Sovereign Upgrade & Silent-Trap Mitigation (2026-12-04)

**Baseline:** `5797468889c761b5be6a28718395d6458c5b093e` (`main`, Round 17).
**Method:** `4ndr0neering` v8.3.0 stepwise gap mitigation under strict **Superset Protocol** (`0 MISSING` units vs `5797468`).

### Silent traps surfaced & mitigated + capabilities shipped (`src/4ndr0tools - Gofile++.user.js` `v2.4.0` → `v3.0.0`)

- **Silent Trap Fixes (v2.4.0):**
  1. `pageApp()` now resolves `unsafeWindow.appdata || window.appdata || appdata` so sandboxed managers (`@grant`) never miss Gofile's Nuxt `appdata` payload.
  2. Guarded `collectAllItems()` against null/unloaded `contentData.children` and `handleExport()` against stale `contentsSelected` keys from prior SPA folders.
  3. Eliminated `createPopup()`'s `Escape` keydown listener leak when modals are closed via `✕` or backdrop click (`_activePopupEsc` removed in `closePopup()`).
- **Auto-Load All Folder Pages (`autoLoadAllPages`):** Extended `getContent(contentId, page, pageSize)` with pagination params (`pageSize=1000`, Bearer guest token + `wt`), fetching and deduplicating all folder pages up to `MAX_AUTO_PAGES = 50`, abortable and idempotent, with loud error/ceiling notifications (no silent drops).
- **Default Largest-File-First Auto-Sort (`sortDirectoryItems`):** Defaults to `'size-desc'` across both `#filemanager_itemslist` DOM rows and the Bulk Panel using exact integer `item.size` (with human-readable fallback), plus `'size-asc'`, `'name-asc'`, `'name-desc'`, and lossless `'original'` restore (`data-gf-orig-idx`).
- **Visited Tracking (Dim / Hide / Show / Unmark / Restore / Export / Import):** Persistent `gf::visited` registry (`GM_getValue`/`GM_setValue` + `localStorage` fallback), auto-marking on row click, middle-click, Direct/ABDM/Aria2/IDM export, Copy Links, or MPV launch; per-row `↺` unmark, folder-scoped **Restore**, and validated JSON Export/Import (rejects invalid payloads without wiping history).
- **3lectric-Glass HUD, Bulk Panel, Session URL Ledger, MPV & Hotkey Bus:** Zero-`innerHTML` `#psi-gf-hud` + `#psi-gf-bulk-panel`, session URL ledger copy, `mpv://` URI dispatch, and `__4NDR0_HOTKEY_BUS__` wiring (`V`/`B`/`S`/`U`/`L`/`R`, 0 collisions).
- **Dedicated Test Suite (`tests/gofile.test.mjs`, 24 assertions):** Wired into both `tests/behavior.test.mjs` (`12/12`) and `tools/validate.mjs` Gate 8 (`10/10` sub-gates).

### Verification summary (Round 18)

- `npm run check`: **VALIDATION: CERTIFIED (9/9 gates PASS, 38/38 scripts, Gate 8 10/10, 0 hotkey collisions)**
- `BASH_ENV="" npm test`: **STATIC CHECKS: PASS (38/38)** · **BEHAVIOR SUITE: ALL PASS (12/12, incl. 24/24 `gofile.test.mjs`)** · **DELIVERY VERIFICATION: PASS (38/38)**
- `perf.contract.json` (`4ndr0_perf.py run`): **VERIFIED**
- `4ndr0_converge` (`5/5 CERTIFIED`), `4ndr0_validate --require-full-certification` (`CERTIFIED`, `0` defects, `0` unverified across all 9 Tier T3 surfaces, `0 MISSING` units), `4ndr0_kit --run-battery` (**18/18 GREEN**), `4ndr0_report` (`pin_parity_verified: true`).

---

## Round 19 — Gofile++ v3.1.0 Full Bunkr++ Parity Completion (m3u8 Sniffer, Direct Download, Per-Item Glyphs, Bulk/Stream Queues, MPV Bridge) (2026-12-04)

**Baseline:** `4a95b5c5962f22da22aaa06ebffce8517b1ef72e` (`main`, Round 18).
**Method:** `4ndr0neering` v8.3.0 stepwise gap mitigation under strict **Superset Protocol** (`0 MISSING` units vs `4a95b5c`).

### Bunkr++ parity gaps closed (`src/4ndr0tools - Gofile++.user.js` `v3.0.0` → `v3.1.0`)

- **NetHook Page-Realm m3u8 / CDN Sniffer (`armNetSniffer`, `sniffResponseBodyText`, `latestPlaylistFromLedger`):** Wired `__4NDR0_NET_API__.onTraffic` to capture outgoing media requests and sniff `.m3u8` / CDN URLs from response bodies into `urlLedger` with `kind: 'm3u8' | 'file'`.
- **First-Class m3u8 Copy (`copyM3u8Urls`, HUD `🎬 m3u8`, Bulk Panel `🎬 Copy m3u8`, Menu, Hotkey `M`):** Sweeps live ledger + active `<video>`/`<source>` elements for `.m3u8` playlists; `copyUrlLedger()` now emits m3u8 playlists FIRST, then CDN URLs with exact counts.
- **Authenticated Direct Download (`nativeDownload`, `@grant GM_download`):** Downloads directly via `GM_download` carrying `Cookie: accountToken=<guestToken>` (with authenticated `gmFetch` Blob fallback — zero popup blocking), exposed on per-item row `⬇` Direct DL glyphs and the `processBulkQueue()` Direct Download Queue.
- **Per-Item Row Glyphs (`⬇` Direct DL, `▶` Stream/m3u8 Copy, `↺` Unmark Visited):** Injected on every `#filemanager_itemslist` file row alongside visited badges.
- **Full Bulk & Stream Aggregation Queues (`processBulkQueue`, `processStreamQueue`):** Configurable concurrency (1–6) & inter-item delay (ms) via menu commands, Pause/Resume/Stop controls, and album-wide m3u8/CDN stream aggregation.
- **Dual MPV Dispatch (`streamToLocalMpv` + `launchMpvProtocol`), Diagnostic Probe & SPA Navigation Hook:** POSTs to `http://127.0.0.1:19999` MPV bridge with automatic `mpv://` URI fallback (Hotkey `K`), adds `executeDiagnosticProbe()`, patches `history.pushState`/`replaceState`/`popstate`, and announces all 8 keys (`V`/`B`/`S`/`U`/`M`/`K`/`L`/`R`) on `__4NDR0_HOTKEY_BUS__` with 0 collisions.
- **Expanded Verification (`tests/gofile.test.mjs`, 38 assertions):** Covers all 9 Bunkr++ parity planes in isolation and on `dist/`.

### Verification summary (Round 19)

- `npm run check`: **VALIDATION: CERTIFIED (9/9 gates PASS, 38/38 scripts, Gate 8 10/10, 0 hotkey collisions)**
- `BASH_ENV="" npm test`: **STATIC CHECKS: PASS (38/38)** · **BEHAVIOR SUITE: ALL PASS (12/12, incl. 38/38 `gofile.test.mjs`)** · **DELIVERY VERIFICATION: PASS (38/38)**
- `perf.contract.json` (`4ndr0_perf.py run`): **VERIFIED**
- `4ndr0_converge` (`5/5 CERTIFIED`), `4ndr0_validate --require-full-certification` (`CERTIFIED`, `0` defects, `0` unverified across all 9 Tier T3 surfaces, `0 MISSING` units), `4ndr0_kit --run-battery` (**18/18 GREEN**), `4ndr0_report` (`pin_parity_verified: true`).

### Round 20 — Filester++ v8.1.0 & Gofile++ v3.2.0 Media/CDN/M3U8 Resolution & Aggregator Gap Mitigation (2026-12-04)

- **Trigger:** Operator caught `Filester++` returning API endpoint `https://u1.filester.me/api/v1/file/filester/download` instead of the real CDN URL (`https://fsc2.cdn.cr/v2/<uuid>.mp4?token=...`), and directed a full audit of `Gofile++` and media/m3u8 aggregators under `@4ndr0neering --superset-protocol`.
- **Filester++ (`v8.0.0` → `v8.1.0`):**
  - Removed bare `img` from `injectLiberatorGlyphs()` and removed the `el.src` filename-as-slug fallback in `extractSlugFromEl()` that turned site logos (`filester.png`) into slug `"filester"`; `<video>` now derives its slug from `/d/<slug>` or `/file/<slug>` pathname or explicit `data-file-id`/`data-slug`.
  - Removed the silent fabricated fallback `${API_BASE}/api/v1/file/${idOrSlug}/download` in `resolveMedia()`; unresolved items now fail visibly (`{ type: 'unresolved', streamUrl: '', directUrl: '', error }`) with a warning toast and without marking visited.
  - Added strict `isApiEndpointUrl()`, `isDirectMediaUrl()`, and `isMediaPlaylist()` classifiers gating `recordLedger()`, `buildV2TicketUrl()`, `resolveMedia()`, `copyUrlLedger()`, and `copyM3u8Urls()`.
  - Upgraded `__4NDR0_NET_API__.onTraffic` to sniff BOTH `request` and `response` phases (`ev.responseURL` + `sniffResponseBodyText(ev.body)` parsing v2 ticket JSON `{ server, file, token }` and JSON-escaped CDN/m3u8 URLs with single-call deduplication).
  - Hardened v2 API probes (`credentials: 'same-origin'`, direct-URL payload fields), HEAD redirect probes (accept only final redirected `res.url` passing `isDirectMediaUrl()`), and DOM `<video>`/`<source>` extraction (`currentSrc` + `<source src>`, rejecting `blob:`).
  - Added `copyM3u8Urls()`, m3u8-first `copyUrlLedger()`, `@connect cdn.cr`, HUD `🎬 m3u8` button, and `M`/`K` hotkeys on `__4NDR0_HOTKEY_BUS__` (`V/B/S/U/M/K/L/R`).
- **Gofile++ (`v3.1.0` → `v3.2.0`):**
  - Fixed `sniffResponseBodyText()` to unescape JSON slashes (`\/`, `/`) BEFORE regex matching so JSON-encoded `store-*.gofile.io/download/...` and `.m3u8` URLs are captured; added `ev.responseURL` capture in `armNetSniffer()`.
  - Added `isApiEndpointUrl()` and strict `isGofileMediaUrl()` gating on `recordLedger()`, `copyM3u8Urls()`, and `resolveStreamUrlForItem()` (rejecting `api.gofile.io`, `gofile.io/d/`, `gofile.io/contents/`, and `blob:`).
  - Added `extractDirectFileLink()` (`directLink` → `directLinks` → `link` → `serverSelected` synthesis) in `collectFolderItems()` and `resolveStreamUrlForItem()`, plus `video.currentSrc`, ledger CDN hits, and `/contents/{folderId}` hydration fallback.
  - Fixed `processStreamQueue()` to emit a `'warning'` toast when `0` URLs resolve instead of `'success'`.
- **Verification:** `tests/filester.test.mjs` expanded to **45 assertions**; `tests/gofile.test.mjs` expanded to **50 assertions**; `npm run check` **9/9 gates PASS** (Gate 8 **10/10**); `tests/behavior.test.mjs` **12/12 PASS**; `0 MISSING` units via `4ndr0_hash.py`; `perf.contract.json` VERIFIED; Tier T3 certified.

### Round 21 — Gofile++ v3.3.0 Live-Site Fix (Thumbnail Rejection + Sniffed/API Folder Hydration + DOM Row Discovery) & Filester++ v8.1.1 (2026-12-04)

- **Trigger:** Operator live diagnostic on `gofile.io/d/P4mIqs9P` exposed two real-world traps: (1) `lastStreamUrl` and `ledgerFiles: 48` were polluted by Gofile `/download/web/<uuid>/thumb_<hash>` thumbnail URLs; (2) `items: 0` because modern Gofile omits `unsafeWindow.appdata.fileManager.mainContent.data.children` and uses updated DOM card attributes.
- **Gofile++ (`v3.2.0` → `v3.3.0`):**
  - Added strict `isThumbnailUrl()` rejecting `/thumb_*`, `/thumbnails/`, and `[?&](thumb|thumbnail)=` inside `isGofileMediaUrl()`, blocking thumbnail pollution from `urlLedger`, `_lastStreamUrl`, `sniffResponseBodyText()`, and `armNetSniffer()`.
  - Added structured `/contents/{id}` JSON ingestion (`ingestContentsPayload()` + `_sniffedFolders`) inside `sniffResponseBodyText()`, populating real file items and direct CDN links automatically whenever the page fetches `/contents/{id}` even when `unsafeWindow.appdata` is `null`.
  - Added active page-1 API hydration (`hydrateCurrentFolder()`) with `X-Website-Token` header (capturing live `X-Website-Token` / `wt` from `armNetSniffer()` with fallback `'4fd6sg89d7s6'`) triggered automatically in `syncFolderView()` and `patchSpaNavigation()` when `getMainChildrenMap()` is empty.
  - Widened `findDomRowForId()` to also match file cards via embedded thumbnail/link UUID (`img[src*="/${id}/"]`, `a[href*="/${id}/"]`).
- **Filester++ (`v8.1.0` → `v8.1.1`):** Added matching `isThumbnailUrl()` guard inside `isDirectMediaUrl()`.
- **Verification:** `tests/gofile.test.mjs` expanded to **59 assertions** (live `thumb_e335...` rejection + `appdata = null` `/d/P4mIqs9P` hydration); `tests/filester.test.mjs` expanded to **47 assertions**; `npm run check` **9/9 PASS**; `tests/behavior.test.mjs` **12/12 PASS**; `0 MISSING` units; `perf.contract.json` VERIFIED; Tier T3 certified.

### Round 22 — Gofile++ v3.3.1 Stack-Overflow Fix (`renderBulkList` ↔ `sortDirectoryItems` Mutual Recursion) (2026-12-04)

- **Trigger:** Operator live console trace on `Gofile++ v3.3.0` exposed `Uncaught RangeError: Maximum call stack size exceeded` (`renderBulkList` → `sortDirectoryItems` → `refreshBulkListIfOpen` → `renderBulkList`) whenever the Bulk Panel was open (`psi-open`).
- **Gofile++ (`v3.3.0` → `v3.3.1`):**
  - Extracted pure `orderFolderItems(items, mode)` (zero DOM side effects, zero panel refresh) used by `sortDirectoryItems()`, `renderBulkList()`, and `getBulkTargets()`, structurally breaking the `renderBulkList` ↔ `sortDirectoryItems` mutual recursion.
  - Added `_renderingBulkList` re-entrancy guard in `renderBulkList()` and `refreshBulkListIfOpen()` plus `opts.skipBulkRefresh` in `sortDirectoryItems()`.
- **Verification:** `tests/gofile.test.mjs` expanded to **62 assertions** (open-panel `toggleBulkPanel(true)` + `sortDirectoryItems()` + `renderBulkList()` regression); `npm run check` **9/9 PASS**; `tests/behavior.test.mjs` **12/12 PASS**; `0 MISSING` units; `perf.contract.json` VERIFIED; Tier T3 certified.

### Round 23 — Gofile++ v3.3.2 Direct Download Resilience (`@connect gofile.io` + Cookie Sync + Browser-Native Fallback) (2026-12-04)

- **Trigger:** Operator live console trace on Violentmonkey (`Gofile++ v3.3.1`) showed `[Ψ-Gofile] nativeDownload failed: NetError: network error at HttpRequested` when `GM_download` and `gmFetch` attempted cross-origin blob downloads from `store-*.gofile.io`.
- **Gofile++ (`v3.3.1` → `v3.3.2`):**
  - Added explicit `@connect gofile.io` and `@connect 127.0.0.1` alongside `@connect api.gofile.io` and `@connect localhost`.
  - Added `syncAccountCookie(token)` syncing `accountToken` on `.gofile.io`, `Referer: https://gofile.io/`, cookie-less `GM_download` retry for Violentmonkey, and Tier-3 `triggerBrowserAnchorDownload()` fallback so large Gofile CDN videos stream directly through the browser's native download manager without XHR `NetError` or RAM buffering limits.
- **Verification:** `tests/gofile.test.mjs` expanded to **65 assertions** (`@connect gofile.io`/`127.0.0.1` + forced `GM_download`/`GM_xmlhttpRequest` `NetError` fallback test); `npm run check` **9/9 PASS**; `tests/behavior.test.mjs` **12/12 PASS**; `0 MISSING` units; `perf.contract.json` VERIFIED; Tier T3 certified.
