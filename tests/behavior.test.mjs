#!/usr/bin/env node
/**
 * tests/behavior.test.mjs — v2.0.0 Behavioral & Runtime Smoke Suite
 * Runs kernel unit tests, kernel-boundary safety, family fixtures,
 * watermark batch, normalization symmetry, QR round-trip checks, and the
 * dist load harness (modified installables evaluated headless).
 */

import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const SUITES = [
    ["kernel-smoke", "tools/kernel-smoke.mjs"],
    ["kernel-boundary-smoke", "tools/kernel-boundary-smoke.mjs"],
    ["family-fixture-smoke", "tools/family-fixture-smoke.mjs"],
    ["watermark-batch-smoke", "tools/watermark-batch-smoke.mjs"],
    ["norm-symmetry-smoke", "tools/norm-symmetry-smoke.mjs"],
    ["qr-verify", "tools/qr-verify.mjs"],
    ["dist-load-harness", "tools/r6-load-harness.mjs"],
    ["pagecraft-checkboxes", "tests/pagecraft-checkboxes.test.mjs"],
    ["hotkeys-broker", "tests/hotkeys-broker.test.mjs"],
    ["decision-triage-smoke", "tools/decision-triage-smoke.mjs"],
    ["filester", "tests/filester.test.mjs"],
    ["gofile", "tests/gofile.test.mjs"],
    ["chatgpt-plus", "tests/chatgpt-plus.test.mjs"],
    ["m3u8-plus", "tests/m3u8-plus.test.mjs"],
    ["always-new-window", "tests/always-new-window.test.mjs"],
  ["linkmaster-ig", "tests/linkmaster-ig.test.mjs"],
];

console.log("── tests/behavior.test.mjs (v2.0.0) ───────────────────────────────");

let failed = 0;
for (const [label, rel] of SUITES) {
    const res = spawnSync(process.execPath, [path.join(ROOT, rel)], {
        cwd: ROOT,
        encoding: "utf8",
        timeout: 120000,
    });
    if (res.status === 0) {
        console.log(`  ✓ ${label}: PASS`);
    } else {
        console.error(`  ✗ ${label}: FAIL (exit ${res.status})`);
        if (res.stdout) console.error(res.stdout.trim().slice(-400));
        if (res.stderr) console.error(res.stderr.trim().slice(-400));
        failed++;
    }
}

if (failed > 0) {
    console.error(`\nBEHAVIOR SUITE FAILED (${failed}/${SUITES.length} failed)`);
    process.exit(1);
}
console.log(`\nBEHAVIOR SUITE: ALL PASS (${SUITES.length}/${SUITES.length})`);
process.exit(0);
