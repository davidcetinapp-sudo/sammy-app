#!/usr/bin/env node
/**
 * SAMMY quality gate (sección 59 del master doc).
 *
 * Corre secuencialmente: format:check → lint → typecheck → test →
 * test:integration → build. E2E queda fuera del gate rápido por
 * defecto (es pesado: hace su propio build + levanta el server) — se
 * incluye con --e2e o en CI. Antes de un release, correr con --e2e.
 *
 * Uso:
 *   node scripts/quality-gate.mjs            # gate rápido
 *   node scripts/quality-gate.mjs --e2e       # gate completo (release)
 */
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const includeE2e = process.argv.includes("--e2e");

const steps = [
  ["format:check", ["run", "format:check"]],
  ["lint", ["run", "lint"]],
  ["typecheck", ["run", "typecheck"]],
  ["test", ["run", "test"]],
  ["test:integration", ["run", "test:integration"]],
  ...(includeE2e ? [["test:e2e", ["run", "test:e2e"]]] : []),
  ["build", ["run", "build"]],
];

const results = [];
let failed = false;

for (const [name, args] of steps) {
  console.log(`\n▶ ${name}`);
  const start = Date.now();
  const result = spawnSync("npm", args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  const durationMs = Date.now() - start;
  const ok = result.status === 0;
  results.push({ name, ok, durationMs });

  if (!ok) {
    console.error(`\n✗ ${name} falló (${durationMs}ms). Deteniendo el gate.`);
    failed = true;
    break;
  }
  console.log(`✓ ${name} (${durationMs}ms)`);
}

const summaryLine = [
  new Date().toISOString(),
  failed ? "FAIL" : "PASS",
  ...results.map((r) => `${r.name}:${r.ok ? "ok" : "fail"}`),
].join(" | ");

const qaLogPath = resolve(root, "docs", "QA.md");
if (existsSync(qaLogPath)) {
  appendFileSync(qaLogPath, `\n<!-- quality-gate-run --> ${summaryLine}\n`, "utf-8");
}

console.log(`\n${failed ? "❌ Quality gate FAILED" : "✅ Quality gate PASSED"}`);
console.log(summaryLine);

process.exit(failed ? 1 : 0);
