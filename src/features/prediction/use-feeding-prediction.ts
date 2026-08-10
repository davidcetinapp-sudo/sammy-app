"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { listFeedingSessionsForBaby } from "@/db/repositories/feeding-repository";
import { predictNextFeeding, type FeedingPrediction } from "@/domain/prediction/feeding";

export function useFeedingPrediction(
  babyId: string | undefined,
): FeedingPrediction | null | undefined {
  return useLiveQuery(async () => {
    if (!babyId) return null;
    const sessions = await listFeedingSessionsForBaby(babyId);
    return predictNextFeeding(sessions, new Date()) ?? null;
  }, [babyId]);
}
