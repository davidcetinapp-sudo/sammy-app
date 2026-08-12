"use client";

import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useReminderPushWatcher } from "./use-reminder-push-watcher";
import { useRegisterPushSubscription } from "./use-register-push-subscription";

/**
 * Componente sin render (`null`) que activa `useReminderPushWatcher`
 * (notificación local mientras la app está abierta) y
 * `useRegisterPushSubscription` (suscripción push remota real,
 * M7-P1-a) a nivel de shell — así corren en cualquier pantalla de la
 * app, no solo en `/today`. Vive en `(app)/layout.tsx`, que es un
 * Server Component; este wrapper es el único punto "use client"
 * necesario para engancharlos ahí.
 */
export function ReminderPushWatcher() {
  const baby = usePrimaryBaby();
  useReminderPushWatcher(baby?.id);
  useRegisterPushSubscription(baby?.familyId, baby?.id);
  return null;
}
