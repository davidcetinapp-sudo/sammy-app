import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
  type DocumentData,
  type Firestore,
  type Unsubscribe,
} from "firebase/firestore";
import { getDb } from "@/db/client";
import { getFirestoreOrNull } from "@/lib/firebase/client";
import { listFamilies, getFamily } from "@/db/repositories/family-repository";
import { listCaregiversForUser } from "@/db/repositories/caregiver-repository";
import { createConflict } from "@/db/repositories/conflict-repository";
import { hasPendingEntry } from "@/sync/queue-repository";

/**
 * Sync "pull" (Firestore→Dexie) — la mitad que faltaba de M8-P1-b.
 * `src/sync/transport.ts` (push) ya está verificado en vivo; este
 * módulo trae de vuelta lo que otro dispositivo escribió.
 *
 * Diseño (docs/OFFLINE_SYNC.md, "Política de conflictos"):
 *  - Un listener `onSnapshot` por colección de dominio, filtrado por
 *    `familyId` (el mismo campo que protege `firebase/firestore.rules`
 *    con `isMember(...)`/`canView(...)`) — nunca una query sin filtro,
 *    las reglas la rechazarían igual.
 *  - "Last write wins" por `version` (el mismo campo que ya usa
 *    `create-repository.ts` para optimistic concurrency) — nunca
 *    silencioso sobre un cambio local sin sincronizar todavía: si hay
 *    una entrada pendiente en `syncQueue` para ese id, el snapshot
 *    remoto se guarda en un buffer (`deferredRemote`) en vez de
 *    aplicarse, y se reintenta después de cada barrido de push
 *    (`reconcileDeferredPulls`, llamado desde `SyncManager`). Esto
 *    evita perder una actualización remota que llegó mientras había
 *    una edición local en vuelo.
 *  - Edición simultánea real (misma `version` de origen, contenido
 *    distinto): `reconcileDeferredPulls`/`applyDeferredRemoteRecord`
 *    ya no la resuelve en silencio — la registra en `syncConflicts`
 *    (`src/db/repositories/conflict-repository.ts`) y marca el
 *    registro local como `syncStatus: "conflict"` hasta que el usuario
 *    elija cuál versión conservar (`src/app/(app)/sync/conflicts`,
 *    `ConflictBanner`). Cierra el gap documentado en `docs/RISKS.md`.
 *  - Nunca vuelve a encolar en `syncQueue` desde el camino de lectura
 *    — solo `resolveConflict()` lo hace, explícitamente, cuando el
 *    usuario elige "usar la otra versión" (evita el rebote infinito
 *    pull→push→pull para el resto de los casos).
 */

/**
 * Colecciones de dominio con un campo `familyId` de nivel superior —
 * exactamente las que protege `firebase/firestore.rules` con
 * `isMember`/`canView`. `families` se maneja aparte (documento único
 * por id, sin su propio campo `familyId`) — ver `subscribeFamilyDoc`.
 * `syncQueue`/`fileBlobs` no están: son locales por diseño (cola de
 * sync y bytes de archivo — `docs/ARCHITECTURE.md`, "Providers
 * desacoplados").
 */
const FAMILY_SCOPED_TABLES = [
  "babies",
  "caregivers",
  "invitations",
  "sleepSessions",
  "feedingSessions",
  "diaperEvents",
  "pumpingSessions",
  "events",
  "growthMeasurements",
  "consultations",
  "medicalInstructions",
  "treatments",
  "medicationAdministrations",
  "exams",
  "vaccinations",
  "symptomEvents",
  "questions",
  "documents",
  "reminders",
  "predictions",
  "calmSessions",
  "achievements",
  "notificationPreferences",
  // Solo lectura por diseño (`transport.ts` nunca la empuja), pero sí
  // se puede leer — ver `firebase/firestore.rules`.
  "auditEvents",
] as const;

export interface PullSyncHandle {
  stop(): void;
}

type RemoteData = DocumentData & { id?: unknown; version?: unknown };

/**
 * Snapshots remotos recibidos mientras el registro tenía un cambio
 * local sin sincronizar. Se reintentan en `reconcileDeferredPulls()`.
 */
const deferredRemote = new Map<string, { table: string; id: string; data: RemoteData }>();

function deferredKey(table: string, id: string): string {
  return `${table}:${id}`;
}

/**
 * Arranca los listeners de pull-sync para todas las familias que este
 * dispositivo ya conoce localmente. Solo debe llamarse con sesión de
 * Firebase Auth real — `firestore.rules` rechaza cualquier lectura
 * sin autenticar. No descubre familias nuevas por sí solo: quien
 * llama (`SyncManager`) debe reiniciar el handle cuando la lista
 * local de familias cambie (ej. al unirse a una vía `/join/[id]`,
 * ver `bootstrapMissingFamilies`).
 */
export function startPullSync(): PullSyncHandle {
  const db = getFirestoreOrNull();
  if (!db) return { stop() {} };

  let cancelled = false;
  const unsubscribes: Unsubscribe[] = [];

  listFamilies()
    .then((families) => {
      if (cancelled) return;
      for (const family of families) {
        unsubscribes.push(subscribeFamilyDoc(db, family.id));
        for (const table of FAMILY_SCOPED_TABLES) {
          unsubscribes.push(subscribeFamilyScopedCollection(db, table, family.id));
        }
      }
    })
    .catch((error: unknown) => {
      console.error("[sammy] pull-sync: no se pudo iniciar", error);
    });

  return {
    stop() {
      cancelled = true;
      for (const unsubscribe of unsubscribes) unsubscribe();
      unsubscribes.length = 0;
    },
  };
}

function subscribeFamilyDoc(db: Firestore, familyId: string): Unsubscribe {
  return onSnapshot(
    doc(db, "families", familyId),
    (snapshot) => {
      if (!snapshot.exists()) return;
      void handleRemoteChange("families", familyId, snapshot.data());
    },
    (error) => reportSnapshotError("families", error),
  );
}

function subscribeFamilyScopedCollection(
  db: Firestore,
  table: string,
  familyId: string,
): Unsubscribe {
  const scoped = query(collection(db, table), where("familyId", "==", familyId));
  return onSnapshot(
    scoped,
    (snapshot) => {
      for (const change of snapshot.docChanges()) {
        // Nuestro dominio nunca hard-borra (tombstone vía `deletedAt`,
        // ver docs/DATA_MODEL.md) — un "removed" real solo pasaría si
        // alguien borró el doc a mano fuera del flujo normal, o si
        // este dispositivo perdió acceso (las reglas simplemente dejan
        // de devolver el doc). Ninguno de los dos casos debe borrar
        // datos locales en silencio.
        if (change.type === "removed") continue;
        const data = change.doc.data();
        const id = typeof data.id === "string" ? data.id : change.doc.id;
        void handleRemoteChange(table, id, data);
      }
    },
    (error) => reportSnapshotError(table, error),
  );
}

function reportSnapshotError(table: string, error: unknown): void {
  console.error(`[sammy] pull-sync: error escuchando ${table}`, error);
}

async function handleRemoteChange(
  table: string,
  id: string,
  data: RemoteData,
): Promise<void> {
  if (await hasPendingEntry(table, id)) {
    deferredRemote.set(deferredKey(table, id), { table, id, data });
    return;
  }
  await applyRemoteRecord(table, id, data);
}

/**
 * Reintenta los snapshots remotos guardados en `deferredRemote`.
 * Debe llamarse después de cada barrido de la cola de push
 * (`processSyncQueue`) — `src/components/pwa/sync-manager.tsx`.
 *
 * A diferencia de `handleRemoteChange` (que solo difiere cuando hay un
 * cambio local en vuelo), este es el único punto donde puede haber un
 * conflicto REAL que resolver: para llegar aquí, hubo una edición
 * local sin sincronizar exactamente cuando llegó este snapshot remoto,
 * y ya terminó de subir (`hasPendingEntry` es `false`). Si terminó
 * subiendo con la MISMA `version` que trae el snapshot remoto, los dos
 * dispositivos partieron de la misma base y editaron a la vez — ver
 * `applyDeferredRemoteRecord`.
 */
export async function reconcileDeferredPulls(): Promise<void> {
  for (const [key, entry] of Array.from(deferredRemote.entries())) {
    if (await hasPendingEntry(entry.table, entry.id)) continue;
    deferredRemote.delete(key);
    await applyDeferredRemoteRecord(entry.table, entry.id, entry.data);
  }
}

/**
 * Campos de "libro contable" del `SyncEnvelope` que pueden diferir de
 * forma legítima entre el snapshot local recién empujado y el remoto
 * en pugna sin que representen un conflicto de CONTENIDO real (ej.
 * `updatedAt` casi nunca cae en el mismo milisegundo). Se excluyen de
 * la comparación — comparar con esto incluido marcaría como
 * "conflicto" prácticamente cualquier empate de `version`, incluso
 * cuando ambos lados escribieron exactamente lo mismo (ej. un retry).
 */
const BOOKKEEPING_FIELDS = new Set(["updatedAt", "syncStatus", "deviceId"]);

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([key]) => !BOOKKEEPING_FIELDS.has(key))
      .sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([key, val]) => `${key}:${stableStringify(val)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/**
 * Aplica un snapshot remoto diferido, distinguiendo tres casos por
 * `version` (docs/OFFLINE_SYNC.md, "Política de conflictos"):
 *  - remoto > local: el otro dispositivo avanzó de verdad después de
 *    que el cambio local terminó de subir — secuencial, no simultáneo.
 *    Se aplica normal.
 *  - remoto < local: snapshot diferido ya viejo (el local volvió a
 *    cambiar mientras tanto) — se ignora.
 *  - remoto === local: ambos lados produjeron la MISMA versión desde
 *    la misma base de forma independiente — la definición de "edición
 *    simultánea". Si el contenido es idéntico (ej. un reintento), no
 *    hay nada que resolver. Si difiere, es un conflicto real: se
 *    conserva la versión local tal cual (no se pisa en silencio) y se
 *    registra en `syncConflicts` para que el usuario elija — nunca se
 *    descarta la versión del otro dispositivo, solo queda a la espera.
 */
async function applyDeferredRemoteRecord(
  table: string,
  id: string,
  data: RemoteData,
): Promise<void> {
  const dexieTable = getDb().table<Record<string, unknown>>(table);
  const local = (await dexieTable.get(id)) as
    (Record<string, unknown> & { version?: number }) | undefined;
  const remoteVersion = typeof data.version === "number" ? data.version : 0;
  const localVersion = local?.version ?? -1;

  if (!local || localVersion < remoteVersion) {
    await dexieTable.put({ ...data, id, syncStatus: "synced" });
    return;
  }
  if (localVersion > remoteVersion) {
    return;
  }

  // localVersion === remoteVersion.
  if (stableStringify(local) === stableStringify({ ...data, id })) return;

  await createConflict({
    entityTable: table,
    entityId: id,
    version: localVersion,
    localSnapshot: local,
    remoteSnapshot: { ...data, id },
  });
  await dexieTable.update(id, { syncStatus: "conflict" });
}

/**
 * Escribe un registro remoto en Dexie si es igual o más nuevo que el
 * local, comparando `version` (misma fuente de verdad que
 * `create-repository.ts`). Nunca encola un push de vuelta.
 */
async function applyRemoteRecord(
  table: string,
  id: string,
  data: RemoteData,
): Promise<void> {
  const dexieTable = getDb().table<Record<string, unknown>>(table);
  const local = (await dexieTable.get(id)) as
    (Record<string, unknown> & { version?: number }) | undefined;
  const remoteVersion = typeof data.version === "number" ? data.version : 0;
  if (local && (local.version ?? 0) >= remoteVersion) return;

  await dexieTable.put({ ...data, id, syncStatus: "synced" });
}

/**
 * Trae un único documento de Firestore y lo cachea en Dexie sin
 * suscripción — usado para bootstrap puntual (ver
 * `bootstrapMissingFamilies` y `src/app/(app)/join/[id]/page.tsx`).
 * Devuelve `true` si el documento existía y se cacheó.
 */
export async function pullRecordOnce(table: string, id: string): Promise<boolean> {
  const db = getFirestoreOrNull();
  if (!db) return false;
  const snapshot = await getDoc(doc(db, table, id));
  if (!snapshot.exists()) return false;
  const data = snapshot.data() as RemoteData;
  const recordId = typeof data.id === "string" ? data.id : id;
  await applyRemoteRecord(table, recordId, data);
  return true;
}

/**
 * Red de seguridad para el flujo de `/join/[id]`: si este usuario
 * tiene un `CaregiverRecord` local para una familia que todavía no
 * tiene `FamilyRecord` local (ej. se unió desde este dispositivo pero
 * el push del cuidador y el fetch de la familia no alcanzaron a
 * completarse en el mismo tick, o el intento anterior fue offline),
 * intenta traerla. Pensado para llamarse en cada barrido periódico de
 * `SyncManager` — es barato (no-op) una vez que la familia ya está
 * cacheada localmente.
 */
export async function bootstrapMissingFamilies(userId: string): Promise<void> {
  if (!getFirestoreOrNull()) return;
  const memberships = await listCaregiversForUser(userId);
  for (const membership of memberships) {
    const local = await getFamily(membership.familyId);
    if (local) continue;
    try {
      await pullRecordOnce("families", membership.familyId);
    } catch (error) {
      console.error(
        "[sammy] pull-sync: no se pudo traer la familia",
        membership.familyId,
        error,
      );
    }
  }
}
