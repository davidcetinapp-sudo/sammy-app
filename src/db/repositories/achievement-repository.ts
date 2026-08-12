import { getDb } from "@/db/client";
import { createEnvelope } from "@/db/envelope";
import { enqueue } from "@/sync/queue-repository";
import type { AchievementRecord } from "@/db/schema";

export async function listAchievementsForBaby(
  babyId: string,
): Promise<AchievementRecord[]> {
  const all = await getDb().achievements.toArray();
  return all.filter((a) => a.babyId === babyId && !a.deletedAt);
}

/**
 * Desbloquea un logro — idempotente a propósito, sin usar
 * `create-repository.ts` genérico (que siempre asigna un ULID nuevo).
 * Aquí el `id` es DETERMINÍSTICO (`{babyId}_{key}`): dos llamadas para
 * el mismo bebé+logro (ej. `useCompanion` reevaluando en cada cambio
 * de Dexie, o dos cuidadores en dispositivos distintos alcanzando el
 * mismo logro por separado) nunca duplican el registro — la segunda
 * es un no-op silencioso. Esto también hace que el logro sincronizado
 * a Firestore por dos dispositivos aterrice en el MISMO doc en vez de
 * crear un conflicto de sync por dos ids distintos con el mismo
 * significado.
 */
export async function unlockAchievement(
  familyId: string,
  babyId: string,
  key: string,
  createdBy: string,
): Promise<AchievementRecord | null> {
  const id = `${babyId}_${key}`;
  const existing = await getDb().achievements.get(id);
  if (existing) return null;

  const record: AchievementRecord = {
    ...createEnvelope(createdBy),
    id,
    familyId,
    babyId,
    key,
    unlockedAt: new Date().toISOString(),
  };

  try {
    await getDb().achievements.add(record);
  } catch {
    // Condición de carrera real (dos llamadas casi simultáneas antes
    // de que la primera terminara de escribir) — la primera ya ganó,
    // esta es un no-op, no un error.
    return null;
  }

  await enqueue("achievements", id, "create", record);
  return record;
}
