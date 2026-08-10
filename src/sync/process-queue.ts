import { listPending, markFailed, markInFlight, markSynced } from "./queue-repository";
import { isReadyToRetry } from "./backoff";
import { getActiveTransport, isSyncAvailable } from "./transport";
import type { SyncQueueEntry } from "@/db/schema";

export interface ProcessQueueResult {
  attempted: number;
  synced: number;
  deferred: number;
  failed: number;
}

/**
 * Drena la cola de sincronización (docs/OFFLINE_SYNC.md). Idempotente:
 * se puede llamar tantas veces como se quiera (ej. al reconectar, con
 * un intervalo, o manualmente) — una entrada ya sincronizada se borra
 * de la cola, así que reprocesar no reenvía nada dos veces.
 *
 * Si no hay backend configurado (`isSyncAvailable()` false), no
 * intenta nada — evita marcar entradas como "failed" por un motivo
 * que no es realmente un error de red.
 */
export async function processSyncQueue(
  now: Date = new Date(),
): Promise<ProcessQueueResult> {
  const result: ProcessQueueResult = { attempted: 0, synced: 0, deferred: 0, failed: 0 };

  if (!isSyncAvailable()) {
    return result;
  }

  const transport = getActiveTransport();
  const pending = await listPending();

  for (const entry of pending) {
    if (!isReadyToRetry(entry.lastAttemptAt, entry.attempts, now)) {
      result.deferred++;
      continue;
    }

    result.attempted++;
    await processEntry(entry, transport, result);
  }

  return result;
}

async function processEntry(
  entry: SyncQueueEntry,
  transport: ReturnType<typeof getActiveTransport>,
  result: ProcessQueueResult,
): Promise<void> {
  await markInFlight(entry.id);
  const pushResult = await transport.push(entry);

  if (pushResult.ok) {
    await markSynced(entry.id);
    result.synced++;
    return;
  }

  const attempts = entry.attempts + 1;
  if (!pushResult.retryable) {
    await markFailed(entry.id, pushResult.error, attempts);
    result.failed++;
    return;
  }

  // Reintentable: vuelve a "pending" con el contador incrementado para
  // que el próximo backoff se calcule correctamente.
  await markFailed(entry.id, pushResult.error, attempts);
  result.deferred++;
}
