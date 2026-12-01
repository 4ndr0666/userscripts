#!/usr/bin/env node
/**
 * tests/static_checks.mjs — v2.0.0 Static Architecture & Superset Guard
 * Verifies flat src/ topology, 7-module kernel, 1:1 dist/ parity, V8 syntax,
 * canonical @updateURL/@downloadURL channels, and zero retired GUP artifacts.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const failures = [];

function check(label, cond, detail = "") {
    if (cond) {
        console.log(`  ✓ ${label}`);
    } else {
        console.error(`  ✗ ${label}${detail ? `: ${detail}` : ""}`);
        failures.push(`${label}${detail ? `: ${detail}` : ""}`);
    }
}

console.log("── tests/static_checks.mjs (v2.0.0) ───────────────────────────────");

// 1. Directory topology
check("src/ exists", fs.existsSync(path.join(ROOT, "src")));
check("kernel/ exists", fs.existsSync(path.join(ROOT, "kernel")));
check("dist/ exists", fs.existsSync(path.join(ROOT, "dist")));
check("legacy tier directories removed", !fs.existsSync(path.join(ROOT, "can" + "on")) && !fs.existsSync(path.join(ROOT, "mod" + "ules")));
check("legacy GUP JSON registries removed", !fs.existsSync(path.join(ROOT, "tools", "base" + "line.json")) && !fs.existsSync(path.join(ROOT, "tools", "led" + "ger.json")));

// Stray nested repo/kit artifacts inside src/ (e.g. src/dist/, src/README.md, src/<mod>/src)
const straySrcArtifacts = [];
for (const bad of ["dist", "kernel", "tools", "README.md", "inventory.json", "contract.json"]) {
    if (fs.existsSync(path.join(ROOT, "src", bad))) straySrcArtifacts.push(`src/${bad}`);
}
for (const entry of fs.readdirSync(path.join(ROOT, "src"), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    for (const bad of ["src", "dist", "kernel", "tools", "README.md", "inventory.json", "contract.json"]) {
        if (fs.existsSync(path.join(ROOT, "src", entry.name, bad))) {
            straySrcArtifacts.push(`src/${entry.name}/${bad}`);
        }
    }
}
check("no stray nested repo/kit artifacts under src/", straySrcArtifacts.length === 0, straySrcArtifacts.join(", "));

// 2. Kernel 7 modules
const expectedKernel = ["brand.js", "core.js", "glass.js", "hosts.js", "hotkeys.js", "net.js", "store.js"];
const actualKernel = fs.readdirSync(path.join(ROOT, "kernel")).filter((f) => f.endsWith(".js")).sort();
check("kernel/ has all 7 runtime modules", JSON.stringify(actualKernel) === JSON.stringify(expectedKernel), actualKernel.join(", "));

// 3. Flat src/ count vs dist/ count
const srcEntries = fs.readdirSync(path.join(ROOT, "src"), { withFileTypes: true });
const singleFiles = srcEntries.filter((e) => e.isFile() && e.name.endsWith(".user.js")).map((e) => e.name);
const modDirs = srcEntries.filter((e) => e.isDirectory() && fs.existsSync(path.join(ROOT, "src", e.name, "meta.json"))).map((e) => e.name);
const distFiles = fs.readdirSync(path.join(ROOT, "dist")).filter((f) => f.endsWith(".user.js")).sort();
check(
    `src/ (${singleFiles.length} single + ${modDirs.length} modular) matches dist/ (${distFiles.length})`,
    singleFiles.length + modDirs.length === distFiles.length && distFiles.length >= 37
);

// 4. V8 syntax parse + canonical updateURL/downloadURL + zero remote @import
const base = "https://github.com/4ndr0666/userscripts/raw/refs/heads/main/dist/";
let parseFails = 0;
let urlFails = 0;
let remoteImportFails = 0;
let grantFails = [];
let versionDriftFails = [];

for (const f of distFiles) {
    const full = path.join(ROOT, "dist", f);
    const chk = spawnSync(process.execPath, ["--check", full], { encoding: "utf8", timeout: 30000 });
    if (chk.status !== 0) parseFails++;
    const txt = fs.readFileSync(full, "utf8");
    const enc = encodeURI(f).replace(/#/g, "%23");
    const want = `${base}${enc}`;
    if (!txt.includes(`@downloadURL`) || !txt.includes(want)) urlFails++;
    if (!txt.includes(`@updateURL`) || !txt.includes(want)) urlFails++;
    if (/@import\s+url\(\s*['"]?https?:\/\//i.test(txt)) remoteImportFails++;
    const hdr = (txt.match(/\/\/ ==UserScript==([\s\S]*?)\/\/ ==\/UserScript==/) || [])[1] || "";
    const grants = [...hdr.matchAll(/\/\/\s*@grant\s+(\S+)/g)].map((m) => m[1]);
    if (grants.length === 0 || (grants.includes("none") && grants.length > 1)) {
        grantFails.push(`${f} (${grants.join(",") || "missing"})`);
    }
    const mv = (hdr.match(/\/\/\s*@version\s+(\d+\.\d+(?:\.\d+)?)/) || [])[1];
    if (mv) {
        const body = txt.slice(txt.indexOf("// ==/UserScript=="));
        for (const m of body.matchAll(/\b(?:SCRIPT_VERSION|VERSION)\s*=\s*(?:[^;\n]*?\|\|\s*)?['"]v?(\d+\.\d+(?:\.\d+)?)['"]/g)) {
            if (m[1] !== mv) versionDriftFails.push(`${f}: @version=${mv} vs ${m[0]}`);
        }
        for (const line of body.split("\n")) {
            if (line.includes("console.log") && line.includes("4NDR0666OS")) {
                const bv = line.match(/\bv(\d+\.\d+(?:\.\d+)?)\b/);
                if (bv && bv[1] !== mv) versionDriftFails.push(`${f}: @version=${mv} vs banner=v${bv[1]}`);
            }
        }
    }
}
check(`V8 syntax parse (${distFiles.length}/${distFiles.length})`, parseFails === 0, `${parseFails} failed`);
check(`Canonical @downloadURL & @updateURL (${distFiles.length}/${distFiles.length})`, urlFails === 0, `${urlFails} mismatches`);
check("OPSEC zero remote @import url(http...)", remoteImportFails === 0, `${remoteImportFails} violations`);
check(`Explicit non-conflicting @grant (${distFiles.length}/${distFiles.length})`, grantFails.length === 0, grantFails.join("; "));
check(`Version-surface parity (${distFiles.length}/${distFiles.length})`, versionDriftFails.length === 0, versionDriftFails.join("; "));

if (failures.length > 0) {
    console.error(`\nSTATIC CHECKS FAILED (${failures.length} failure(s))`);
    process.exit(1);
}
console.log(`\nSTATIC CHECKS: PASS (${distFiles.length} installables verified)`);
process.exit(0);
