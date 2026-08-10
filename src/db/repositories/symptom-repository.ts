import { createRepository } from "@/db/repositories/create-repository";
import type { SymptomEventRecord } from "@/db/schema";

const base = createRepository<SymptomEventRecord>(
  "symptomEvents",
  (db) => db.symptomEvents,
);

export const createSymptomEvent = base.create;
export const getSymptomEvent = base.get;
export const updateSymptomEvent = base.update;
export const removeSymptomEvent = base.remove;

export async function listSymptomEventsForBaby(
  babyId: string,
): Promise<SymptomEventRecord[]> {
  const all = await base.list();
  return all.filter((e) => e.babyId === babyId);
}
