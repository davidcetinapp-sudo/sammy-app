import { getDb } from "@/db/client";
import { createRepository } from "@/db/repositories/create-repository";
import type { BabyRecord } from "@/db/schema";

export interface CreateBabyInput {
  familyId: string;
  name: string;
  stage: BabyRecord["stage"];
  birthDate?: string;
  dueDate?: string;
  timezone: string;
}

const base = createRepository<BabyRecord>("babies", (db) => db.babies);

export async function createBaby(
  input: CreateBabyInput,
  createdBy: string,
): Promise<BabyRecord> {
  return base.create(input, createdBy);
}

export const getBaby = base.get;
export const updateBaby = base.update;
export const removeBaby = base.remove;

export async function listBabiesForFamily(familyId: string): Promise<BabyRecord[]> {
  const all = await base.list();
  return all.filter((baby) => baby.familyId === familyId);
}

/**
 * El "bebé primario" del dispositivo — SAMMY soporta múltiples bebés
 * a futuro (sección 4 del master doc), pero M1/M2 asumen uno activo
 * por simplicidad de la UI de rutina. Devuelve el más reciente sin
 * borrar (tombstone).
 */
export async function getPrimaryBaby(): Promise<BabyRecord | undefined> {
  const all = await getDb().babies.orderBy("updatedAt").reverse().toArray();
  return all.find((baby) => !baby.deletedAt);
}
