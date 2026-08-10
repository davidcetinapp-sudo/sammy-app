import { createRepository } from "@/db/repositories/create-repository";
import type { PumpingSessionRecord } from "@/db/schema";

const base = createRepository<PumpingSessionRecord>(
  "pumpingSessions",
  (db) => db.pumpingSessions,
);

export const createPumpingSession = base.create;
export const getPumpingSession = base.get;
export const updatePumpingSession = base.update;
export const removePumpingSession = base.remove;

export async function listPumpingSessionsForBaby(
  babyId: string,
): Promise<PumpingSessionRecord[]> {
  const all = await base.list();
  return all.filter((s) => s.babyId === babyId);
}
