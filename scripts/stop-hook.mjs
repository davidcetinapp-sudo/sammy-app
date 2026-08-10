#!/usr/bin/env node
/**
 * Stop hook de Claude Code para SAMMY (sección 60 del master doc).
 *
 * Wrappea scripts/stop-gate.mjs para el contrato de hooks: lee el
 * payload JSON de stdin, respeta `stop_hook_active` para evitar loops
 * infinitos, y solo bloquea el stop cuando hay trabajo P0/P1 real
 * pendiente del milestone actual.
 */
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");

async function main() {
  let raw = "";
  try {
    for await (const chunk of process.stdin) raw += chunk;
  } catch {
    raw = "";
  }

  let input = {};
  try {
    input = raw ? JSON.parse(raw) : {};
  } catch {
    input = {};
  }

  // Evita ciclos infinitos: si este Stop hook ya se disparó en este
  // turno, no lo bloqueamos de nuevo.
  if (input.stop_hook_active) {
    process.exit(0);
  }

  const result = spawnSync("node", ["scripts/stop-gate.mjs"], {
    cwd: root,
    encoding: "utf-8",
    shell: process.platform === "win32",
  });

  const gateOutput = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();

  if (result.status !== 0) {
    console.log(
      JSON.stringify({
        decision: "block",
        reason:
          gateOutput ||
          "Hay tareas P0/P1 pendientes del milestone actual en docs/PROGRESS.md. Continúa con la siguiente tarea desbloqueada.",
      }),
    );
    process.exit(0);
  }

  process.exit(0);
}

main();
