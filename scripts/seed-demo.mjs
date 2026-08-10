#!/usr/bin/env node
/**
 * SAMMY seed demo (sección 57 del master doc).
 *
 * IndexedDB solo existe en el navegador, así que este script de Node
 * NO escribe directamente a Dexie: genera un fixture JSON estático
 * (`src/db/seed/demo-fixture.json`) que `src/db/seed/load-demo-fixture.ts`
 * carga en Dexie a través de los repositorios reales cuando el usuario
 * elige "Usar datos demo" en el onboarding. Así el seed es
 * inspeccionable, versionable y pasa por el mismo camino de
 * persistencia (envelope + syncQueue) que cualquier registro real.
 *
 * El bebé demo SIEMPRE se llama "Samuel" (nunca "Mateo" u otro nombre
 * de las referencias visuales) — sección 0.9 y 57 del master doc.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const DEMO_DEVICE_ID = "demo-device";
const DEMO_USER_ID = "demo-user";
const now = new Date();
const nowIso = now.toISOString();

function envelope(id, overrides = {}) {
  return {
    id,
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: DEMO_USER_ID,
    deviceId: DEMO_DEVICE_ID,
    syncStatus: "local",
    version: 1,
    ...overrides,
  };
}

function hoursAgo(hours) {
  return new Date(now.getTime() - hours * 60 * 60 * 1000).toISOString();
}

function daysAgo(days) {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}

const FAMILY_ID = "demo_family_1";
const BABY_ID = "demo_baby_1";

const family = { ...envelope(FAMILY_ID), name: "Familia Demo" };

const baby = {
  ...envelope(BABY_ID),
  familyId: FAMILY_ID,
  name: "Samuel",
  stage: "infant",
  // 4 meses relativo a "hoy" en el momento de generar el fixture.
  birthDate: daysAgo(120).slice(0, 10),
  timezone: "America/Bogota",
};

const babyScoped = (id) => ({ familyId: FAMILY_ID, babyId: BABY_ID, ...envelope(id) });

const sleepSessions = [
  {
    ...babyScoped("demo_sleep_night"),
    kind: "night",
    startedAt: hoursAgo(11),
    endedAt: hoursAgo(8),
  },
  {
    ...babyScoped("demo_sleep_nap0"),
    kind: "nap",
    startedAt: hoursAgo(7),
    endedAt: hoursAgo(6.3),
  },
  {
    ...babyScoped("demo_sleep_nap_mid"),
    kind: "nap",
    startedAt: hoursAgo(5),
    endedAt: hoursAgo(4.3),
  },
  {
    ...babyScoped("demo_sleep_nap1"),
    kind: "nap",
    startedAt: hoursAgo(2.2),
    endedAt: hoursAgo(1),
  },
];

const feedingSessions = [
  {
    ...babyScoped("demo_feeding_0"),
    method: "bottle",
    bottleContent: "formula",
    amountMl: 100,
    startedAt: hoursAgo(8),
    endedAt: hoursAgo(7.9),
  },
  {
    ...babyScoped("demo_feeding_1"),
    method: "breastfeeding",
    side: "left",
    startedAt: hoursAgo(1.5),
    endedAt: hoursAgo(1.3),
  },
  {
    ...babyScoped("demo_feeding_2"),
    method: "bottle",
    bottleContent: "breast_milk",
    amountMl: 120,
    startedAt: hoursAgo(4),
    endedAt: hoursAgo(3.9),
  },
];

const diaperEvents = [
  { ...babyScoped("demo_diaper_1"), type: "wet", occurredAt: hoursAgo(2) },
  { ...babyScoped("demo_diaper_2"), type: "mixed", occurredAt: hoursAgo(6) },
  { ...babyScoped("demo_diaper_3"), type: "wet", occurredAt: hoursAgo(9) },
];

const growthMeasurements = [
  {
    ...babyScoped("demo_growth_1"),
    measuredAt: daysAgo(28),
    weightKg: 6.2,
    provenance: { kind: "registered" },
  },
  {
    ...babyScoped("demo_growth_2"),
    measuredAt: daysAgo(1),
    weightKg: 6.72,
    provenance: { kind: "registered" },
  },
];

const consultations = [
  {
    ...babyScoped("demo_consultation_1"),
    scheduledAt: daysAgo(4),
    specialty: "Pediatría",
    professional: "Dr. Alejandro Torres",
    center: "Centro Médico Infantil",
    reason: "Control de rutina",
    conclusions: "Buen desarrollo general. Aumento de peso adecuado.",
    status: "completed",
    nextConsultationAt: daysAgo(-90), // en 90 días
  },
  {
    ...babyScoped("demo_consultation_2"),
    scheduledAt: daysAgo(-90),
    specialty: "Pediatría",
    professional: "Dr. Alejandro Torres",
    center: "Centro Médico Infantil",
    reason: "Control de los 5 meses",
    status: "scheduled",
  },
];

const exams = [
  {
    ...babyScoped("demo_exam_1"),
    name: "Hemograma",
    status: "requested",
    requestedAt: daysAgo(4),
    sourceConsultationId: "demo_consultation_1",
  },
];

const treatments = [
  {
    ...babyScoped("demo_treatment_1"),
    medicationName: "Vitamina D",
    instructionText: "Según indicación de pediatría del control de rutina",
    doseText: "400 UI",
    frequencyText: "Una vez al día",
    startedAt: daysAgo(4),
  },
];

const vaccinations = [
  {
    ...babyScoped("demo_vaccination_1"),
    vaccine: "Pentavalente",
    dose: "2da dosis",
    administeredAt: daysAgo(28),
    institution: "Centro Médico Infantil",
  },
];

const reminders = [
  {
    ...babyScoped("demo_reminder_1"),
    type: "measurement",
    title: "Registrar peso semanalmente",
    dueAt: daysAgo(-2),
    priority: "normal",
    sourceId: "demo_consultation_1",
  },
  {
    ...babyScoped("demo_reminder_2"),
    type: "exam",
    title: "Realizar hemograma",
    dueAt: daysAgo(-1),
    priority: "important",
    sourceId: "demo_exam_1",
  },
];

const fixture = {
  generatedAt: nowIso,
  note: "Datos de demostración — no representan un bebé real.",
  families: [family],
  babies: [baby],
  sleepSessions,
  feedingSessions,
  diaperEvents,
  growthMeasurements,
  consultations,
  exams,
  treatments,
  vaccinations,
  reminders,
};

const outDir = resolve(import.meta.dirname, "..", "src", "db", "seed");
mkdirSync(outDir, { recursive: true });
const outPath = resolve(outDir, "demo-fixture.json");
writeFileSync(outPath, JSON.stringify(fixture, null, 2) + "\n", "utf-8");

console.log(`✓ Seed demo generado en ${outPath}`);
