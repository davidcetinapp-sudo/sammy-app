"use client";

import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useReminderPushWatcher } from "./use-reminder-push-watcher";

/**
 * Componente sin render (`null`) que activa `useReminderPushWatcher`
 * a nivel de shell — así corre en cualquier pantalla de la app, no
 * solo en `/today`. Vive en `(app)/layout.tsx`, que es un Server
 * Component; este wrapper es el único punto "use client" necesario
 * para engancharlo ahí.
 */
export function ReminderPushWatcher() {
  const baby = usePrimaryBaby();
  useReminderPushWatcher(baby?.id);
  return null;
}
