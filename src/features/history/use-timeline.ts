"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { listSleepSessionsForBaby } from "@/db/repositories/sleep-repository";
import { listFeedingSessionsForBaby } from "@/db/repositories/feeding-repository";
import { listDiaperEventsForBaby } from "@/db/repositories/diaper-repository";
import { listPumpingSessionsForBaby } from "@/db/repositories/pumping-repository";
import { listSymptomEventsForBaby } from "@/db/repositories/symptom-repository";
import { listNoteEventsForBaby } from "@/db/repositories/note-repository";
import { buildTimeline } from "@/domain/timeline/build-timeline";
import type { TimelineItem } from "@/domain/timeline/types";

/**
 * Timeline reactivo de un bebé (sección 33 del master doc). Combina
 * los repositorios de rutina — la única capa autorizada a leer Dexie
 * — y delega el merge/orden a `src/domain/timeline` (lógica pura,
 * testeada sin IO).
 */
export function useTimeline(babyId: string | undefined): TimelineItem[] | undefined {
  return useLiveQuery(async () => {
    if (!babyId) return [];
    const [
      sleepSessions,
      feedingSessions,
      diaperEvents,
      pumpingSessions,
      symptomEvents,
      notes,
    ] = await Promise.all([
      listSleepSessionsForBaby(babyId),
      listFeedingSessionsForBaby(babyId),
      listDiaperEventsForBaby(babyId),
      listPumpingSessionsForBaby(babyId),
      listSymptomEventsForBaby(babyId),
      listNoteEventsForBaby(babyId),
    ]);

    return buildTimeline({
      sleepSessions,
      feedingSessions,
      diaperEvents,
      pumpingSessions,
      symptomEvents,
      notes,
    });
  }, [babyId]);
}
