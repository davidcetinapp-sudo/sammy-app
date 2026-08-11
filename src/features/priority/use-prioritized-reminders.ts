"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { listPendingReminders } from "@/db/repositories/reminder-repository";
import { listNotificationPreferences } from "@/db/repositories/notification-preference-repository";
import { prioritize, type PrioritizedItem } from "@/domain/priority/priority-engine";

/**
 * Recordatorios pendientes, priorizados — el "Centro de Prioridades"
 * (sección 32). Respeta las preferencias de notificación por tipo
 * (M7, `/settings/notifications`): un tipo con `inApp: false` nunca
 * aparece aquí — silenciar significa silenciar, no solo bajar de
 * posición.
 */
export function usePrioritizedReminders(
  babyId: string | undefined,
): PrioritizedItem[] | undefined {
  return useLiveQuery(async () => {
    if (!babyId) return [];
    const [reminders, preferences] = await Promise.all([
      listPendingReminders(babyId),
      listNotificationPreferences(babyId),
    ]);
    const mutedTypes = new Set(preferences.filter((p) => !p.inApp).map((p) => p.type));
    const visible = reminders.filter((r) => !mutedTypes.has(r.type));
    return prioritize(
      visible.map((r) => ({
        id: r.id,
        title: r.title,
        dueAt: r.dueAt,
        declaredPriority: r.priority,
        hasMedicalSource: Boolean(r.sourceId),
        type: r.type,
        pinned: r.pinned,
      })),
    );
  }, [babyId]);
}
