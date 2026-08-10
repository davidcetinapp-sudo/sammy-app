import type { SyncQueueEntry } from "@/db/schema";
import { isFirebaseConfigured } from "@/lib/firebase/config";

/**
 * Resultado de intentar sincronizar una entrada de la cola.
 * `retryable` distingue un fallo transitorio (red, 5xx) de uno
 * permanente (payload inválido) — solo los transitorios reintentan
 * con backoff (docs/OFFLINE_SYNC.md).
 */
export type SyncPushResult =
  { ok: true } | { ok: false; retryable: boolean; error: string };

export interface SyncTransport {
  push(entry: SyncQueueEntry): Promise<SyncPushResult>;
}

/**
 * Transport nulo — usado mientras no exista backend Firebase
 * configurado (bloqueo externo registrado en docs/PROGRESS.md). No
 * marca las entradas como "failed" (eso implicaría un error real);
 * `isSyncAvailable()` debe consultarse antes de procesar la cola.
 */
export const localOnlyTransport: SyncTransport = {
  async push(): Promise<SyncPushResult> {
    return { ok: false, retryable: true, error: "no_backend_configured" };
  },
};

/**
 * Placeholder para cuando el usuario configure Firebase — implementar
 * el mapeo tabla→colección de docs/DATA_MODEL.md aquí (M2 backend real
 * / M5 en adelante). Hasta entonces, el mismo comportamiento que
 * `localOnlyTransport` para no bloquear el resto de la app.
 */
export const firestoreTransport: SyncTransport = {
  async push(): Promise<SyncPushResult> {
    return {
      ok: false,
      retryable: true,
      error: "firestore_transport_not_implemented",
    };
  },
};

export function getActiveTransport(): SyncTransport {
  return isFirebaseConfigured() ? firestoreTransport : localOnlyTransport;
}

export function isSyncAvailable(): boolean {
  // Hoy ninguno de los dos transports está realmente conectado; esto
  // se vuelve `isFirebaseConfigured()` en cuanto firestoreTransport se
  // implemente de verdad. Mantenerlo explícito evita que processQueue
  // reintente infinitamente contra un transport que sabemos que no
  // puede funcionar.
  return false;
}
