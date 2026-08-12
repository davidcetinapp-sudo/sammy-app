import { ulid } from "ulid";
import { getDb } from "@/db/client";
import { enqueue } from "@/sync/queue-repository";
import type { SyncConflictRecord } from "@/db/schema";

/**
 * Registro de conflictos de sync (docs/OFFLINE_SYNC.md, "Política de
 * conflictos") — creado por `src/sync/pull-sync.ts` cuando detecta que
 * dos dispositivos produjeron la misma `version` de un registro con
 * contenido distinto. Puramente local, nunca se sincroniza.
 */
export async function createConflict(input: {
  entityTable: string;
  entityId: string;
  version: number;
  localSnapshot: Record<string, unknown>;
  remoteSnapshot: Record<string, unknown>;
}): Promise<SyncConflictRecord> {
  const record: SyncConflictRecord = {
    id: ulid(),
    detectedAt: new Date().toISOString(),
    ...input,
  };
  await getDb().syncConflicts.add(record);
  return record;
}

export async function listUnresolvedConflicts(): Promise<SyncConflictRecord[]> {
  const all = await getDb().syncConflicts.toArray();
  return all
    .filter((c) => !c.resolvedAt)
    .sort((a, b) => a.detectedAt.localeCompare(b.detectedAt));
}

/**
 * Resuelve un conflicto. `"local"`: la edición de este dispositivo ya
 * está en Dexie y ya se sincronizó (es justamente por eso que se pudo
 * detectar el conflicto — ver `pull-sync.ts`) — solo se limpia el
 * estado `"conflict"` del registro. `"remote"`: se sobrescribe el
 * registro local con el snapshot remoto y se reencola para empujarlo
 * de vuelta, con `version` incrementada sobre la que ambos lados
 * disputaban (evita que un futuro pull vuelva a ver el mismo empate).
 */
export async function resolveConflict(
  conflictId: string,
  resolution: "local" | "remote",
): Promise<void> {
  const conflict = await getDb().syncConflicts.get(conflictId);
  if (!conflict || conflict.resolvedAt) return;

  const table = getDb().table<Record<string, unknown>>(conflict.entityTable);

  if (resolution === "remote") {
    const merged: Record<string, unknown> = {
      ...conflict.remoteSnapshot,
      id: conflict.entityId,
      version: conflict.version + 1,
      updatedAt: new Date().toISOString(),
      syncStatus: "pending",
    };
    await table.put(merged);
    await enqueue(conflict.entityTable, conflict.entityId, "update", merged);
  } else {
    const current = await table.get(conflict.entityId);
    if (current && current.syncStatus === "conflict") {
      await table.update(conflict.entityId, { syncStatus: "synced" });
    }
  }

  await getDb().syncConflicts.update(conflictId, {
    resolvedAt: new Date().toISOString(),
    resolution,
  });
}
