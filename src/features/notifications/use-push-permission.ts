"use client";

import { useCallback, useState, useSyncExternalStore } from "react";

export type PushPermissionState = "unsupported" | "default" | "granted" | "denied";

const PUSH_FEATURE_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_PUSH_NOTIFICATIONS !== "false";

function browserSupportsNotifications(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator
  );
}

function subscribe() {
  return () => {};
}

function getClientSnapshot(): PushPermissionState {
  return browserSupportsNotifications()
    ? (Notification.permission as PushPermissionState)
    : "unsupported";
}

function getServerSnapshot(): PushPermissionState {
  return "unsupported";
}

/**
 * Notificaciones locales del navegador (sección 31/57 del master doc:
 * "push si el navegador lo soporta"). Esto NO es push remoto real —
 * eso requeriría VAPID keys y un servidor que envíe con la app cerrada
 * (ver docs/DECISIONS.md ADR-011, bloqueo externo documentado en
 * docs/PROGRESS.md). Es una notificación local disparada por el
 * propio cliente vía Service Worker cuando un recordatorio entra en
 * la ventana "ahora" mientras hay una pestaña abierta reciente.
 * Degrada a "unsupported" sin romper nada en navegadores sin soporte
 * (ej. iOS Safari fuera de una PWA instalada).
 *
 * `useSyncExternalStore` (mismo patrón que `useHasMounted`, ver
 * `src/hooks/use-has-mounted.ts`) separa el snapshot de servidor
 * (siempre "unsupported") del de cliente — evita el mismatch de
 * hidratación y el antipatrón de `setState` síncrono dentro de un
 * efecto.
 */
export function usePushPermission() {
  const permission = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const [manualOverride, setManualOverride] = useState<PushPermissionState | null>(null);
  const supported = PUSH_FEATURE_ENABLED && browserSupportsNotifications();
  const state: PushPermissionState = !supported
    ? "unsupported"
    : (manualOverride ?? permission);

  const request = useCallback(async (): Promise<PushPermissionState> => {
    if (!supported) return "unsupported";
    const result = (await Notification.requestPermission()) as PushPermissionState;
    setManualOverride(result);
    return result;
  }, [supported]);

  return { state, supported, request };
}
