"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { listPendingReminders } from "@/db/repositories/reminder-repository";
import { prioritize, type PrioritizedItem } from "@/domain/priority/priority-engine";

/** Recordatorios pendientes, priorizados — el "Centro de Prioridades" (sección 32). */
export function usePrioritizedReminders(
  babyId: string | undefined,
): PrioritizedItem[] | undefined {
  return useLiveQuery(async () => {
    if (!babyId) return [];
    const reminders = await listPendingReminders(babyId);
    return prioritize(
      reminders.map((r) => ({
        id: r.id,
        title: r.title,
        dueAt: r.dueAt,
        declaredPriority: r.priority,
        hasMedicalSource: Boolean(r.sourceId),
      })),
    );
  }, [babyId]);
}
