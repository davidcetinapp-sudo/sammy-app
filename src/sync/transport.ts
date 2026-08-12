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
// `auditEvents` es de solo lectura del lado del cliente A PROPÓSITO
// (ver el bloque de esa colección en `firebase/firestore.rules`, sin
// `allow create`) — la integridad de un log de auditoría exige que
// nadie que no sea el propio backend pueda escribirlo. El repositorio
// local sigue llevando el registro (para mostrarlo en la app), pero
// nunca debe intentar empujarlo a Firestore — confirmado en vivo que
// sin este corte, cada intento fallaba con "Missing or insufficient
// permissions" para siempre (no reintentable, así que no es solo
// ruido en consola: se queda "failed" en la cola correctamente, no
// silenciado).
const CLIENT_READ_ONLY_TABLES = new Set(["auditEvents"]);

export const firestoreTransport: SyncTransport = {
  async push(entry: SyncQueueEntry): Promise<SyncPushResult> {
    if (CLIENT_READ_ONLY_TABLES.has(entry.entityTable)) {
      return {
        ok: false,
        retryable: false,
        error: "client_read_only_by_design",
      };
    }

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
      // Confirmado en vivo: `setDoc()` rechaza CUALQUIER campo con
      // valor `undefined` de forma síncrona ("Unsupported field
      // value: undefined"), antes de siquiera intentar la red — un
      // `TreatmentRecord.dueDate` opcional sin usar, por ejemplo, ya
      // rompía cada sync. `undefined` es perfectamente válido en el
      // dominio (Dexie lo guarda sin problema); se omite el campo por
      // completo al escribir a Firestore en vez de forzar un valor.
      await setDoc(doc(db, entry.entityTable, docId), stripUndefinedFields(record));

      // Push remoto real (M7-P1-a, ADR-015): best-effort, nunca puede
      // hacer que este `push()` reporte fallo — un recordatorio ya
      // quedó sincronizado en Firestore aunque avisar a los demás
      // cuidadores falle (sin red para esa segunda llamada, VAPID sin
      // configurar, etc.).
      if (entry.entityTable === "reminders" && entry.operation !== "delete") {
        await notifyFamilyOfReminder(record, auth).catch(() => undefined);
      }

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

/**
 * Avisa a los DEMÁS cuidadores de la familia (nunca al autor) que hay
 * un recordatorio nuevo/actualizado — ver `src/app/api/push/notify`.
 * Silencioso ante cualquier fallo (sin `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
 * configurada, sin red para esta llamada específica, etc.) — nunca
 * debe tumbar el `push()` que sí importa (el dato ya está en Firestore).
 */
async function notifyFamilyOfReminder(
  record: Record<string, unknown>,
  auth: NonNullable<ReturnType<typeof getFirebaseAuthOrNull>>,
): Promise<void> {
  const familyId = record.familyId;
  const title = record.title;
  if (typeof familyId !== "string" || typeof title !== "string") return;

  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) return;

  await fetch("/api/push/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({
      familyId,
      title: "SAMMY — Nuevo recordatorio",
      body: title,
    }),
  });
}

function stripUndefinedFields(value: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (entry === undefined) continue;
    result[key] =
      entry &&
      typeof entry === "object" &&
      !Array.isArray(entry) &&
      !(entry instanceof Date)
        ? stripUndefinedFields(entry as Record<string, unknown>)
        : entry;
  }
  return result;
}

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
