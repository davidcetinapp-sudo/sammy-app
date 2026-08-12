"use client";

import { useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { listSleepSessionsForBaby } from "@/db/repositories/sleep-repository";
import { listFeedingSessionsForBaby } from "@/db/repositories/feeding-repository";
import { listDiaperEventsForBaby } from "@/db/repositories/diaper-repository";
import { listPumpingSessionsForBaby } from "@/db/repositories/pumping-repository";
import { listSymptomEventsForBaby } from "@/db/repositories/symptom-repository";
import { listNoteEventsForBaby } from "@/db/repositories/note-repository";
import { listGrowthMeasurementsForBaby } from "@/db/repositories/growth-repository";
import { listConsultationsForBaby } from "@/db/repositories/consultation-repository";
import { listExamsForBaby } from "@/db/repositories/exam-repository";
import { listVaccinationsForBaby } from "@/db/repositories/vaccination-repository";
import { listDocumentsForBaby } from "@/db/repositories/document-repository";
import { listTreatmentsForBaby } from "@/db/repositories/treatment-repository";
import {
  listPendingReminders,
  listRemindersForBaby,
} from "@/db/repositories/reminder-repository";
import {
  listAchievementsForBaby,
  unlockAchievement,
} from "@/db/repositories/achievement-repository";
import { evaluateAchievements } from "@/domain/companion/evaluate-achievements";
import { computeLevel, computeXp } from "@/domain/companion/level";
import type { AchievementKey } from "@/domain/companion/achievement-catalog";
import type { AchievementRecord, SyncEnvelope } from "@/db/schema";

export interface CompanionState {
  level: ReturnType<typeof computeLevel>;
  activeDays: number;
  unlockedAchievements: AchievementRecord[];
  unlockedKeys: AchievementKey[];
}

/**
 * Acompañante/gamificación (sección 39 del master doc). Agrega
 * señales de actividad real desde los repositorios de dominio (nunca
 * Dexie directo, docs/ARCHITECTURE.md), evalúa qué logros corresponden
 * (`evaluateAchievements`, lógica pura) y desbloquea los nuevos como
 * efecto — `unlockAchievement()` es idempotente por diseño, así que
 * reevaluar en cada cambio de Dexie (lo que hace `useLiveQuery`) nunca
 * duplica un logro ya obtenido.
 *
 * `createdAt` (de `SyncEnvelope`, presente en TODO registro) es la
 * señal de "día con actividad" — no la fecha del evento en sí (ej.
 * `startedAt` de una siesta). Un backfill de un evento de hace 3 días
 * hecho hoy cuenta como actividad de HOY: lo que se celebra es la
 * constancia de abrir la app y registrar, no la fecha retroactiva del
 * evento.
 */
export function useCompanion(
  babyId: string | undefined,
  familyId: string | undefined,
  createdBy: string | undefined,
): CompanionState | undefined {
  const data = useLiveQuery(async () => {
    if (!babyId) return undefined;

    const [
      sleep,
      feeding,
      diaper,
      pumping,
      symptom,
      notes,
      growth,
      consultations,
      exams,
      vaccinations,
      documents,
      treatments,
      allReminders,
      pending,
      unlockedAchievements,
    ] = await Promise.all([
      listSleepSessionsForBaby(babyId),
      listFeedingSessionsForBaby(babyId),
      listDiaperEventsForBaby(babyId),
      listPumpingSessionsForBaby(babyId),
      listSymptomEventsForBaby(babyId),
      listNoteEventsForBaby(babyId),
      listGrowthMeasurementsForBaby(babyId),
      listConsultationsForBaby(babyId),
      listExamsForBaby(babyId),
      listVaccinationsForBaby(babyId),
      listDocumentsForBaby(babyId),
      listTreatmentsForBaby(babyId),
      listRemindersForBaby(babyId),
      listPendingReminders(babyId),
      listAchievementsForBaby(babyId),
    ]);

    const categories: unknown[][] = [
      sleep,
      feeding,
      diaper,
      pumping,
      symptom,
      notes,
      growth,
      consultations,
      exams,
      vaccinations,
      documents,
      treatments,
    ];
    const totalEntries = categories.reduce((sum, list) => sum + list.length, 0);
    const distinctCategoriesUsed = categories.filter((list) => list.length > 0).length;
    const daysWithActivity = Array.from(
      new Set(
        categories
          .flat()
          .map((record) => (record as SyncEnvelope).createdAt.slice(0, 10)),
      ),
    );

    const unlockedKeys = evaluateAchievements({
      totalEntries,
      daysWithActivity,
      distinctCategoriesUsed,
      totalReminders: allReminders.length,
      pendingReminders: pending.length,
    });

    return {
      unlockedKeys,
      unlockedAchievements,
      activeDays: daysWithActivity.length,
    };
  }, [babyId]);

  useEffect(() => {
    if (!data || !babyId || !familyId || !createdBy) return;
    const alreadyKeys = new Set(data.unlockedAchievements.map((a) => a.key));
    const newlyUnlocked = data.unlockedKeys.filter((key) => !alreadyKeys.has(key));
    for (const key of newlyUnlocked) {
      void unlockAchievement(familyId, babyId, key, createdBy);
    }
  }, [data, babyId, familyId, createdBy]);

  if (!data) return undefined;

  const xp = computeXp(data.unlockedAchievements.length, data.activeDays);
  return {
    level: computeLevel(xp),
    activeDays: data.activeDays,
    unlockedAchievements: data.unlockedAchievements,
    unlockedKeys: data.unlockedKeys,
  };
}
