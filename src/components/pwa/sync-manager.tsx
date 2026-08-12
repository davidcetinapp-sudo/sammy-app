"use client";

import { useEffect } from "react";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { processSyncQueue } from "@/sync/process-queue";

// Además del barrido al reconectar, reintenta cada 20s mientras esté
// online — ver el comentario abajo para el bug real que esto corrige.
const PERIODIC_SYNC_MS = 20_000;

/**
 * Dispara un barrido de la cola de sincronización al reconectar
 * (docs/OFFLINE_SYNC.md, "reconciliación al reconectar") Y de forma
 * periódica mientras esté online. No renderiza nada — es un efecto de
 * sistema, similar a `RegisterServiceWorker`. `processSyncQueue` es un
 * no-op mientras no haya backend configurado (ver
 * src/sync/transport.ts), así que esto es seguro incluso en modo 100%
 * local.
 *
 * Bug real encontrado en verificación en vivo (M8-P1-b): el efecto
 * original solo dependía de `[isOnline]`, así que solo corría cuando
 * ese valor CAMBIABA (offline→online). Una sesión que arranca online y
 * se queda online — el caso más común — nunca volvía a intentar
 * sincronizar después del primer barrido (con la cola casi siempre
 * vacía en ese momento), aunque después se agregaran family/baby/etc.
 * a la cola. El intervalo periódico cierra ese hueco sin necesitar que
 * cada `enqueue()` dispare un callback.
 */
export function SyncManager() {
  const isOnline = useOnlineStatus();

  useEffect(() => {
    if (!isOnline) return;

    function runSync() {
      processSyncQueue().catch((error: unknown) => {
        console.error("[sammy] sync queue processing failed", error);
      });
    }

    runSync();
    const interval = setInterval(runSync, PERIODIC_SYNC_MS);
    return () => clearInterval(interval);
  }, [isOnline]);

  return null;
}
