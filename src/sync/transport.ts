import { doc, setDoc, type FirestoreError } from "firebase/firestore";
import type { SyncQueueEntry } from "@/db/schema";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { getFirestoreOrNull, getFirebaseAuthOrNull } from "@/lib/firebase/client";
import { getDb } from "@/db/client";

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
 * Escribe una entrada de la cola a Firestore (M8-P1-b, mitad "push" de
 * `docs/OFFLINE_SYNC.md`). Alcance explícito, no fingido como más de
 * lo que es: esto sincroniza cambios LOCALES hacia Firestore — un
 * segundo dispositivo todavía no los recibe de vuelta (no hay
 * listeners `onSnapshot` escribiendo a Dexie todavía, ver
 * docs/PROGRESS.md). Aun así es una mejora real: los datos quedan
 * respaldados en la nube, protegidos por `firebase/firestore.rules`.
 *
 * Genérico: la colección Firestore es siempre `entry.entityTable`
 * (mismo nombre que la tabla Dexie — así lo esperan las reglas), y el
 * ID del documento es `entry.entityId` (el ULID local) — CON UNA
 * EXCEPCIÓN: `caregivers` requiere `{familyId}_{userId}` como ID
 * determinístico (documentado en el propio `firestore.rules`, sección
 * "Convención de ID requerida") para que las reglas puedan validar
 * membership con `exists()` sin queries arbitrarias.
 *
 * Para "delete", `entry.payload` solo trae `{ id }` (ver
 * `create-repository.ts`) — el registro completo, ya con `deletedAt`
 * puesto (tombstone, nunca hard-delete), se relee de Dexie por
 * `entityTable`+`entityId` antes de escribir. Si ya no existe
 * localmente (ej. "borrar todos los datos locales"), se usa el
 * payload de la cola tal cual — mejor sincronizar lo que hay que
 * perder la entrada silenciosamente.
 */
export const firestoreTransport: SyncTransport = {
  async push(entry: SyncQueueEntry): Promise<SyncPushResult> {
    const db = getFirestoreOrNull();
    const auth = getFirebaseAuthOrNull();
    if (!db || !auth?.currentUser) {
      return { ok: false, retryable: true, error: "no_backend_configured" };
    }

    let record: Record<string, unknown> | undefined;
    try {
      const fromDexie = (await getDb().table(entry.entityTable).get(entry.entityId)) as
        Record<string, unknown> | undefined;
      record =
        fromDexie ??
        (entry.payload && typeof entry.payload === "object"
          ? (entry.payload as Record<string, unknown>)
          : undefined);
    } catch {
      // Nombre de tabla desconocido u otro fallo leyendo Dexie — cae
      // al payload de la cola.
      record =
        entry.payload && typeof entry.payload === "object"
          ? (entry.payload as Record<string, unknown>)
          : undefined;
    }

    if (!record) {
      return { ok: false, retryable: false, error: "empty_payload" };
    }

    const docId =
      entry.entityTable === "caregivers" &&
      typeof record.familyId === "string" &&
      typeof record.userId === "string"
        ? `${record.familyId}_${record.userId}`
        : entry.entityId;

    try {
      await setDoc(doc(db, entry.entityTable, docId), record);
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        retryable: isRetryableFirestoreError(error),
        error: describeFirestoreError(error),
      };
    }
  },
};

const NON_RETRYABLE_CODES = new Set([
  "permission-denied",
  "invalid-argument",
  "unauthenticated",
  "not-found",
  "failed-precondition",
  "unimplemented",
  "out-of-range",
  "already-exists",
]);

function isRetryableFirestoreError(error: unknown): boolean {
  const code = (error as Partial<FirestoreError> | null)?.code;
  if (!code) return true;
  return !NON_RETRYABLE_CODES.has(code);
}

function describeFirestoreError(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Error desconocido escribiendo a Firestore.";
}

export function getActiveTransport(): SyncTransport {
  return isFirebaseConfigured() ? firestoreTransport : localOnlyTransport;
}

export function isSyncAvailable(): boolean {
  // Además de tener Firebase configurado, se necesita una sesión real
  // de Firebase Auth (no la sesión local-only de ADR-012) — sin eso
  // `request.auth` nunca existe del lado de las reglas y todo
  // fallaría con permission-denied de forma predecible pero inútil.
  return isFirebaseConfigured() && Boolean(getFirebaseAuthOrNull()?.currentUser);
}
