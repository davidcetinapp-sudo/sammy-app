import { createRepository } from "@/db/repositories/create-repository";
import type { FeedingSessionRecord } from "@/db/schema";

const base = createRepository<FeedingSessionRecord>(
  "feedingSessions",
  (db) => db.feedingSessions,
);

export const createFeedingSession = base.create;
export const getFeedingSession = base.get;
export const updateFeedingSession = base.update;
export const removeFeedingSession = base.remove;

export async function listFeedingSessionsForBaby(
  babyId: string,
): Promise<FeedingSessionRecord[]> {
  const all = await base.list();
  return all.filter((s) => s.babyId === babyId);
}
