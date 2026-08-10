#!/usr/bin/env node
/**
 * SAMMY seed demo (sección 57 del master doc).
 *
 * IndexedDB solo existe en el navegador, así que este script de Node
 * NO escribe directamente a Dexie: genera un fixture JSON estático que
 * el modo demo de la app (NEXT_PUBLIC_DEMO_MODE=true) carga en el
 * primer arranque vía los repositorios de src/db (M2). Así el seed es
 * inspeccionable, versionable y reproducible.
 *
 * v1 (M0): solo family + baby, porque el esquema Dexie de M0 todavía
 * no tiene el resto de tablas de dominio. M2 extiende este script con
 * sueño/alimentación/pañales/peso/consulta/recordatorios (ver
 * docs/PROGRESS.md, backlog de M2).
 *
 * El bebé demo SIEMPRE se llama "Samuel" (nunca "Mateo" u otro nombre
 * de las referencias visuales) — sección 0.9 y 57 del master doc.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const DEMO_DEVICE_ID = "demo-device";
const DEMO_USER_ID = "demo-user";
const now = new Date().toISOString();

function envelope(id, overrides = {}) {
  return {
    id,
    createdAt: now,
    updatedAt: now,
    createdBy: DEMO_USER_ID,
    deviceId: DEMO_DEVICE_ID,
    syncStatus: "local",
    version: 1,
    ...overrides,
  };
}

const family = {
  ...envelope("demo_family_1"),
  name: "Familia Demo",
};

const baby = {
  ...envelope("demo_baby_1"),
  familyId: family.id,
  name: "Samuel",
  stage: "infant",
  // 4 meses relativo a "hoy" en el momento de generar el fixture.
  birthDate: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  timezone: "America/Bogota",
};

const fixture = {
  generatedAt: now,
  note: "Datos de demostración — no representan un bebé real.",
  families: [family],
  babies: [baby],
};

const outDir = resolve(import.meta.dirname, "..", "src", "db", "seed");
mkdirSync(outDir, { recursive: true });
const outPath = resolve(outDir, "demo-fixture.json");
writeFileSync(outPath, JSON.stringify(fixture, null, 2) + "\n", "utf-8");

console.log(`✓ Seed demo generado en ${outPath}`);
