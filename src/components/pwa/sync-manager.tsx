"use client";

import { useEffect } from "react";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { processSyncQueue } from "@/sync/process-queue";

/**
 * Dispara un barrido de la cola de sincronización al reconectar
 * (docs/OFFLINE_SYNC.md, "reconciliación al reconectar"). No renderiza
 * nada — es un efecto de sistema, similar a `RegisterServiceWorker`.
 * `processSyncQueue` es un no-op mientras no haya backend configurado
 * (ver src/sync/transport.ts), así que esto es seguro incluso en modo
 * 100% local.
 */
export function SyncManager() {
  const isOnline = useOnlineStatus();

  useEffect(() => {
    if (!isOnline) return;
    processSyncQueue().catch((error: unknown) => {
      console.error("[sammy] sync queue processing failed", error);
    });
  }, [isOnline]);

  return null;
}
