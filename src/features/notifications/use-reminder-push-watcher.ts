"use client";

import { useEffect, useRef } from "react";
import { usePrioritizedReminders } from "@/features/priority/use-prioritized-reminders";
import { listNotificationPreferences } from "@/db/repositories/notification-preference-repository";
import { showReminderNotification } from "./notify-reminder";
import { usePushPermission } from "./use-push-permission";

/**
 * Mientras la app está abierta, observa el Centro de Prioridades y
 * dispara una notificación local la primera vez que un pendiente
 * entra en "ahora" — nunca repite la misma notificación dos veces por
 * sesión (`notifiedIds`, en memoria: se resetea al recargar, lo cual
 * es aceptable porque `Notification.permission` también se vuelve a
 * evaluar). Respeta la preferencia `push` por tipo
 * (`/settings/notifications`); un tipo con `push: false` nunca
 * notifica aunque esté "ahora".
 */
export function useReminderPushWatcher(babyId: string | undefined) {
  const priorities = usePrioritizedReminders(babyId);
  const { state, supported } = usePushPermission();
  const notifiedIds = useRef(new Set<string>());

  useEffect(() => {
    if (!supported || state !== "granted" || !babyId || !priorities) return;
    const nowItems = priorities.filter(
      (p) => p.urgencyBucket === "now" && !notifiedIds.current.has(p.id),
    );
    if (nowItems.length === 0) return;

    let cancelled = false;
    listNotificationPreferences(babyId).then((prefs) => {
      if (cancelled) return;
      const pushDisabledTypes = new Set<string>(
        prefs.filter((p) => !p.push).map((p) => p.type),
      );
      for (const item of nowItems) {
        // Marcar siempre, aunque esté silenciado — nunca reintentar el mismo ítem.
        notifiedIds.current.add(item.id);
        if (item.type && pushDisabledTypes.has(item.type)) continue;
        void showReminderNotification("SAMMY — Recordatorio", item.title);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [priorities, supported, state, babyId]);
}
