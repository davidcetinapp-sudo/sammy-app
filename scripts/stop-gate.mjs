#!/usr/bin/env node
/**
 * SAMMY stop gate (sección 60 del master doc).
 *
 * Comprueba si el loop autónomo puede detenerse. Pensado para usarse
 * desde un Stop hook de Claude Code (.claude/settings.json) o
 * manualmente con `npm run stop-gate`.
 *
 * Reglas:
 *  1. docs/PROGRESS.md no debe tener casillas sin marcar bajo
 *     "Pendientes P0" ni "Pendientes P1" del milestone actual.
 *  2. docs/QA.md debe existir.
 *  3. Debe existir al menos un registro de quality gate (línea
 *     "<!-- quality-gate-run -->" con resultado PASS) en docs/QA.md.
 *  4. No debe existir el marcador BLOCKING en docs/PROGRESS.md.
 *  5. No debe existir TODO_CRITICAL en el código fuente ni en docs.
 *
 * Exit code 0 = puede detenerse. Exit code 1 = debe continuar (imprime
 * instrucciones concretas de qué falta).
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { execSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const progressPath = resolve(root, "docs", "PROGRESS.md");
const qaPath = resolve(root, "docs", "QA.md");

const problems = [];

if (!existsSync(progressPath)) {
  problems.push("Falta docs/PROGRESS.md — créalo antes de continuar.");
} else {
  const progress = readFileSync(progressPath, "utf-8");

  const p0Section = progress.match(/## Pendientes P0[\s\S]*?(?=\n## )/)?.[0] ?? "";
  const p1Section = progress.match(/## Pendientes P1[\s\S]*?(?=\n## )/)?.[0] ?? "";
  const openP0 = (p0Section.match(/- \[ \]/g) ?? []).length;
  const openP1 = (p1Section.match(/- \[ \]/g) ?? []).length;

  if (openP0 > 0) {
    problems.push(
      `Hay ${openP0} tarea(s) P0 abiertas en docs/PROGRESS.md del milestone actual. Complétalas antes de detenerte.`,
    );
  }
  if (openP1 > 0) {
    problems.push(
      `Hay ${openP1} tarea(s) P1 abiertas en docs/PROGRESS.md del milestone actual. Complétalas antes de detenerte.`,
    );
  }
  if (/\bBLOCKING\b/.test(progress)) {
    problems.push(
      "Hay un marcador BLOCKING en docs/PROGRESS.md sin resolver. Resuélvelo o documenta por qué ya no aplica.",
    );
  }
}

if (!existsSync(qaPath)) {
  problems.push("Falta docs/QA.md — créalo antes de continuar.");
} else {
  const qa = readFileSync(qaPath, "utf-8");
  const hasPassingRun = /<!-- quality-gate-run -->.*\bPASS\b/.test(qa);
  if (!hasPassingRun) {
    problems.push(
      "No hay un registro de quality gate en PASS en docs/QA.md. Corre `npm run quality` y deja que registre el resultado.",
    );
  }
}

// Buscar TODO_CRITICAL en el código fuente (excluye node_modules, .next, Notas).
try {
  const grepResult = execSync(
    'grep -rn "TODO_CRITICAL" --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=Notas --exclude-dir=.git --exclude=stop-gate.mjs --exclude=stop-hook.mjs .',
    { cwd: root, encoding: "utf-8" },
  );
  if (grepResult.trim()) {
    problems.push(`Hay marcadores TODO_CRITICAL sin resolver:\n${grepResult.trim()}`);
  }
} catch {
  // grep sin coincidencias sale con código != 0 — no es un problema.
}

if (problems.length > 0) {
  console.error("🛑 Stop gate: el loop NO debe detenerse todavía.\n");
  for (const problem of problems) {
    console.error(`  - ${problem}`);
  }
  console.error("\nContinúa con la siguiente tarea desbloqueada de docs/PROGRESS.md.");
  process.exit(1);
}

console.log("✅ Stop gate: no hay trabajo P0/P1 pendiente del milestone actual.");
process.exit(0);
