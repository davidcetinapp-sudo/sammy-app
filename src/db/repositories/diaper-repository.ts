import { createRepository } from "@/db/repositories/create-repository";
import type { DiaperEventRecord } from "@/db/schema";

const base = createRepository<DiaperEventRecord>("diaperEvents", (db) => db.diaperEvents);

export const createDiaperEvent = base.create;
export const getDiaperEvent = base.get;
export const updateDiaperEvent = base.update;
export const removeDiaperEvent = base.remove;

export async function listDiaperEventsForBaby(
  babyId: string,
): Promise<DiaperEventRecord[]> {
  const all = await base.list();
  return all.filter((e) => e.babyId === babyId);
}
