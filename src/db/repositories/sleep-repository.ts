import { getDb } from "@/db/client";
import { createRepository } from "@/db/repositories/create-repository";
import type { SleepSessionRecord } from "@/db/schema";

const base = createRepository<SleepSessionRecord>(
  "sleepSessions",
  (db) => db.sleepSessions,
);

export const createSleepSession = base.create;
export const getSleepSession = base.get;
export const updateSleepSession = base.update;
export const removeSleepSession = base.remove;

export async function listSleepSessionsForBaby(
  babyId: string,
): Promise<SleepSessionRecord[]> {
  const all = await base.list();
  return all.filter((s) => s.babyId === babyId);
}

/** La sesión sin `endedAt` más reciente, si el bebé está durmiendo ahora mismo. */
export async function getActiveSleepSession(
  babyId: string,
): Promise<SleepSessionRecord | undefined> {
  const sessions = await getDb()
    .sleepSessions.where("babyId")
    .equals(babyId)
    .filter((s) => !s.deletedAt && !s.endedAt)
    .toArray();
  return sessions.sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
}
