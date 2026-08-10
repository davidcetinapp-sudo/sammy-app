import { useSyncExternalStore } from "react";

function subscribe() {
  return () => {};
}

/**
 * `true` solo después de la hidratación en cliente. Evita el patrón
 * `useEffect(() => setMounted(true), [])` (setState síncrono dentro de
 * un efecto, que `react-hooks/set-state-in-effect` marca como
 * antipatrón) usando `useSyncExternalStore`, la forma recomendada por
 * React para diferenciar el snapshot de servidor del de cliente.
 * Útil para UI que depende de `localStorage`/tema resuelto (ver
 * src/app/(app)/settings/page.tsx) sin generar un warning de
 * hidratación.
 */
export function useHasMounted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
