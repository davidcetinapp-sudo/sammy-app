import { ulid } from "ulid";
import { getDb } from "@/db/client";
import type { SyncQueueEntry } from "@/db/schema";

/**
 * Único punto de contacto con la tabla `syncQueue`. Los repositorios
 * de dominio (`src/db/repositories/create-repository.ts`) encolan
 * aquí; `src/sync/process-queue.ts` es quien la drena.
 */
export async function enqueue(
  entityTable: string,
  entityId: string,
  operation: SyncQueueEntry["operation"],
  payload: unknown,
): Promise<SyncQueueEntry> {
  const entry: SyncQueueEntry = {
    id: ulid(),
    entityTable,
    entityId,
    operation,
    payload,
    enqueuedAt: new Date().toISOString(),
    attempts: 0,
    status: "pending",
  };
  await getDb().syncQueue.add(entry);
  return entry;
}

export async function listPending(): Promise<SyncQueueEntry[]> {
  return getDb()
    .syncQueue.where("status")
    .anyOf("pending", "failed")
    .sortBy("enqueuedAt");
}

export async function markInFlight(id: string): Promise<void> {
  await getDb().syncQueue.update(id, { status: "in_flight" });
}

export async function markSynced(id: string): Promise<void> {
  // Idempotente: si ya se borró (ej. doble procesamiento concurrente),
  // no es un error.
  await getDb().syncQueue.delete(id);
}

export async function markFailed(
  id: string,
  error: string,
  attempts: number,
): Promise<void> {
  await getDb().syncQueue.update(id, {
    status: "failed",
    lastError: error,
    lastAttemptAt: new Date().toISOString(),
    attempts,
  });
}

export async function countPending(): Promise<number> {
  return getDb()
    .syncQueue.where("status")
    .anyOf("pending", "failed", "in_flight")
    .count();
}
