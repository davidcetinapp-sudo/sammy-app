import { getDb } from "@/db/client";
import { createEnvelope } from "@/db/envelope";
import type { FamilyRecord } from "@/db/schema";

/**
 * Repositorio de familias. Único punto de contacto con la tabla
 * `families` de Dexie (docs/ARCHITECTURE.md) — la UI nunca importa
 * `@/db/client` directamente.
 *
 * v1 (M1/onboarding): CRUD mínimo. M2 añade enqueue a `syncQueue`.
 */
export async function createFamily(
  name: string,
  createdBy: string,
): Promise<FamilyRecord> {
  const family: FamilyRecord = { ...createEnvelope(createdBy), name };
  await getDb().families.add(family);
  return family;
}

export async function getFamily(id: string): Promise<FamilyRecord | undefined> {
  return getDb().families.get(id);
}

export async function listFamilies(): Promise<FamilyRecord[]> {
  return getDb().families.toArray();
}
