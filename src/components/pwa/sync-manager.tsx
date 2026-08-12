"use client";

import { useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { useAuth } from "@/features/auth/auth-context";
import { processSyncQueue } from "@/sync/process-queue";
import {
  startPullSync,
  reconcileDeferredPulls,
  bootstrapMissingFamilies,
} from "@/sync/pull-sync";
import { listFamilies } from "@/db/repositories/family-repository";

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
 *
 * Pull-sync (Firestore→Dexie, `src/sync/pull-sync.ts`) se arranca/
 * reinicia aquí mismo cuando cambia la lista LOCAL de familias
 * conocidas — necesario porque el motor de pull solo escucha familias
 * que este dispositivo ya conoce (ej. después de unirse a una vía
 * `/join/[id]`, que agrega una fila nueva a `families`).
 * `bootstrapMissingFamilies` corre en cada barrido periódico como red
 * de seguridad: si un `CaregiverRecord` local todavía no tiene su
 * `FamilyRecord` correspondiente (ej. el fetch inicial en `/join`
 * falló por estar offline), lo reintenta hasta conseguirlo.
 */
export function SyncManager() {
  const isOnline = useOnlineStatus();
  const { session, isFirebaseBacked } = useAuth();

  useEffect(() => {
    if (!isOnline) return;

    function runSync() {
      processSyncQueue()
        .then(async () => {
          await reconcileDeferredPulls();
          if (isFirebaseBacked && session && !session.isLocalOnly) {
            await bootstrapMissingFamilies(session.uid);
          }
        })
        .catch((error: unknown) => {
          console.error("[sammy] sync queue processing failed", error);
        });
    }

    runSync();
    const interval = setInterval(runSync, PERIODIC_SYNC_MS);
    return () => clearInterval(interval);
  }, [isOnline, isFirebaseBacked, session]);

  // Clave estable de la lista local de familias — dispara el reinicio
  // de pull-sync cuando cambia (nueva familia local, ej. tras unirse).
  const familyIdsKey = useLiveQuery(async () => {
    const families = await listFamilies();
    return families
      .map((f) => f.id)
      .sort()
      .join(",");
  }, []);

  useEffect(() => {
    if (!isFirebaseBacked || !session || session.isLocalOnly) return;
    if (familyIdsKey === undefined) return; // useLiveQuery todavía no resolvió

    const handle = startPullSync();
    return () => handle.stop();
  }, [isFirebaseBacked, session, familyIdsKey]);

  return null;
}
