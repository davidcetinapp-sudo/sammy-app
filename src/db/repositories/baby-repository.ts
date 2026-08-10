import { getDb } from "@/db/client";
import { createEnvelope } from "@/db/envelope";
import type { BabyRecord } from "@/db/schema";

export interface CreateBabyInput {
  familyId: string;
  name: string;
  stage: BabyRecord["stage"];
  birthDate?: string;
  dueDate?: string;
  timezone: string;
}

/**
 * Repositorio de bebés/perfiles. Único punto de contacto con la tabla
 * `babies` de Dexie — ver `src/db/repositories/family-repository.ts`
 * para la nota de arquitectura completa.
 */
export async function createBaby(
  input: CreateBabyInput,
  createdBy: string,
): Promise<BabyRecord> {
  const baby: BabyRecord = { ...createEnvelope(createdBy), ...input };
  await getDb().babies.add(baby);
  return baby;
}

export async function listBabiesForFamily(familyId: string): Promise<BabyRecord[]> {
  return getDb().babies.where("familyId").equals(familyId).toArray();
}

/**
 * El "bebé primario" del dispositivo — SAMMY soporta múltiples bebés
 * a futuro (sección 4 del master doc), pero M1/M2 asumen uno activo
 * por simplicidad de la UI de rutina. Devuelve el más reciente.
 */
export async function getPrimaryBaby(): Promise<BabyRecord | undefined> {
  const all = await getDb().babies.orderBy("updatedAt").reverse().toArray();
  return all[0];
}
