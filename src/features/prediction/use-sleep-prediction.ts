"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { listSleepSessionsForBaby } from "@/db/repositories/sleep-repository";
import { predictNextSleepEvent, type SleepPrediction } from "@/domain/prediction/sleep";

/**
 * Predicción de sueño reactiva para un bebé. `undefined` mientras
 * carga; `null` si no hay predicción posible todavía (datos
 * insuficientes o el bebé está despierto sin patrón claro) — nunca
 * `undefined` una vez resuelta (mismo cuidado que
 * `useActiveSleepSession`, ver ese archivo para el porqué).
 */
export function useSleepPrediction(
  babyId: string | undefined,
  activeSession: { startedAt: string; kind: "nap" | "night" } | null | undefined,
): SleepPrediction | null | undefined {
  return useLiveQuery(async () => {
    if (!babyId || activeSession === undefined) return null;
    const sessions = await listSleepSessionsForBaby(babyId);
    const completed = sessions.filter((s): s is typeof s & { endedAt: string } =>
      Boolean(s.endedAt),
    );
    return (
      predictNextSleepEvent({
        completedSessions: completed,
        now: new Date(),
        activeSession,
      }) ?? null
    );
  }, [babyId, activeSession]);
}
