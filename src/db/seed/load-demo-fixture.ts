import { getDb } from "@/db/client";
import demoFixtureJson from "./demo-fixture.json";
import type {
  ConsultationRecord,
  DiaperEventRecord,
  ExamRecord,
  FamilyRecord,
  BabyRecord,
  FeedingSessionRecord,
  GrowthMeasurementRecord,
  ReminderRecord,
  SleepSessionRecord,
  TreatmentRecord,
  VaccinationRecord,
} from "@/db/schema";

/**
 * `import ... from "*.json"` infiere tipos de string literal como
 * `string`, no como los union types del schema (ej. `syncStatus`).
 * El fixture lo genera `scripts/seed-demo.mjs` siguiendo exactamente
 * `docs/DATA_MODEL.md`, así que el cast es seguro — es la misma
 * relación que tenemos con cualquier dato que cruza un límite
 * serializado (ver también `src/ai/schemas` en M6, que sí valida en
 * runtime porque ese dato no es de confianza; este JSON es generado
 * por nuestro propio script, no por un tercero).
 */
const demoFixture = demoFixtureJson as unknown as {
  families: FamilyRecord[];
  babies: BabyRecord[];
  sleepSessions: SleepSessionRecord[];
  feedingSessions: FeedingSessionRecord[];
  diaperEvents: DiaperEventRecord[];
  growthMeasurements: GrowthMeasurementRecord[];
  consultations: ConsultationRecord[];
  exams: ExamRecord[];
  treatments: TreatmentRecord[];
  vaccinations: VaccinationRecord[];
  reminders: ReminderRecord[];
};

/**
 * Carga el fixture de demostración (scripts/seed-demo.mjs) directo a
 * Dexie. Es la única excepción documentada a "la UI nunca toca Dexie
 * directamente" (docs/ARCHITECTURE.md): el fixture ya trae su propio
 * `SyncEnvelope` completo generado por el script, así que pasar por
 * `createRepository().create()` regeneraría ids y perdería las
 * relaciones `babyId`/`sourceId` entre entidades demo.
 *
 * No encola nada en `syncQueue` — los datos demo son exploración
 * local; si el usuario luego edita algo, esa edición sí sigue el
 * flujo normal de repositorios y se encola como cualquier cambio real.
 */
export async function loadDemoFixture(): Promise<void> {
  const db = getDb();

  await db.transaction(
    "rw",
    [
      db.families,
      db.babies,
      db.sleepSessions,
      db.feedingSessions,
      db.diaperEvents,
      db.growthMeasurements,
      db.consultations,
      db.exams,
      db.treatments,
      db.vaccinations,
      db.reminders,
    ],
    async () => {
      await db.families.bulkPut(demoFixture.families);
      await db.babies.bulkPut(demoFixture.babies);
      await db.sleepSessions.bulkPut(demoFixture.sleepSessions);
      await db.feedingSessions.bulkPut(demoFixture.feedingSessions);
      await db.diaperEvents.bulkPut(demoFixture.diaperEvents);
      await db.growthMeasurements.bulkPut(demoFixture.growthMeasurements);
      await db.consultations.bulkPut(demoFixture.consultations);
      await db.exams.bulkPut(demoFixture.exams);
      await db.treatments.bulkPut(demoFixture.treatments);
      await db.vaccinations.bulkPut(demoFixture.vaccinations);
      await db.reminders.bulkPut(demoFixture.reminders);
    },
  );
}
