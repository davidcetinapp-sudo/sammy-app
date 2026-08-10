import { createRepository } from "@/db/repositories/create-repository";
import type { TreatmentRecord } from "@/db/schema";

const base = createRepository<TreatmentRecord>("treatments", (db) => db.treatments);

export const createTreatment = base.create;
export const getTreatment = base.get;
export const updateTreatment = base.update;
export const removeTreatment = base.remove;

export async function listTreatmentsForBaby(babyId: string): Promise<TreatmentRecord[]> {
  const all = await base.list();
  return all.filter((t) => t.babyId === babyId);
}

export async function listActiveTreatments(babyId: string): Promise<TreatmentRecord[]> {
  const all = await listTreatmentsForBaby(babyId);
  return all.filter((t) => !t.endedAt);
}
