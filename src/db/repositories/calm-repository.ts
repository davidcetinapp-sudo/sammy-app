import { createRepository } from "@/db/repositories/create-repository";
import type { CalmSessionRecord } from "@/db/schema";

const base = createRepository<CalmSessionRecord>("calmSessions", (db) => db.calmSessions);

export const createCalmSession = base.create;
export const getCalmSession = base.get;
export const updateCalmSession = base.update;

export async function listCalmSessionsForBaby(
  babyId: string,
): Promise<CalmSessionRecord[]> {
  const all = await base.list();
  return all.filter((s) => s.babyId === babyId);
}
