import type { EntityTable } from "dexie";
import { getDb, type SammyDatabase } from "@/db/client";
import { createEnvelope } from "@/db/envelope";
import { enqueue } from "@/sync/queue-repository";
import type { SyncEnvelope } from "@/db/schema";

/**
 * Fábrica de repositorios offline-first (docs/OFFLINE_SYNC.md).
 *
 * Genera el CRUD estándar para una tabla Dexie que sigue el
 * `SyncEnvelope`: crear/actualizar/borrar encola automáticamente en
 * `syncQueue` y nunca hace hard-delete (tombstone vía `deletedAt`).
 * Esto es lo que separa a la UI de Dexie (sección 5 del master doc) —
 * ningún componente debe importar `@/db/client` directamente.
 *
 * Úsalo para entidades con CRUD simple; si una entidad necesita
 * queries de dominio (ej. "sesión de sueño activa"), envuelve el
 * repositorio generado en un módulo específico que añada esos
 * métodos (ver `src/db/repositories/sleep-repository.ts`).
 */
export function createRepository<T extends SyncEnvelope>(
  tableName: string,
  getTable: (db: SammyDatabase) => EntityTable<T, "id">,
) {
  async function create(
    input: Omit<T, keyof SyncEnvelope>,
    createdBy: string,
  ): Promise<T> {
    const record = { ...createEnvelope(createdBy), ...input } as T;
    await getTable(getDb()).add(record);
    await enqueue(tableName, record.id, "create", record);
    return record;
  }

  async function get(id: string): Promise<T | undefined> {
    // Dexie's IDType<T, "id"> no se reduce a `string` para un T
    // genérico acotado solo por `extends SyncEnvelope`; el cast es
    // seguro porque toda entidad de dominio usa `id: string` (ULID).
    return getTable(getDb()).get(id as never);
  }

  async function list(): Promise<T[]> {
    const all = await getTable(getDb()).toArray();
    return all.filter((row) => !row.deletedAt);
  }

  async function update(
    id: string,
    patch: Partial<Omit<T, keyof SyncEnvelope>>,
  ): Promise<T> {
    const existing = await get(id);
    if (!existing) {
      throw new Error(`[sammy] ${tableName}: no existe el registro ${id}`);
    }
    const updated: T = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
      version: existing.version + 1,
      syncStatus: "pending",
    };
    await getTable(getDb()).put(updated);
    await enqueue(tableName, id, "update", updated);
    return updated;
  }

  /** Tombstone — nunca hard-delete antes de reconciliar con el servidor. */
  async function remove(id: string): Promise<void> {
    const existing = await get(id);
    if (!existing) return;
    const tombstoned: T = {
      ...existing,
      deletedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: existing.version + 1,
      syncStatus: "pending",
    };
    await getTable(getDb()).put(tombstoned);
    await enqueue(tableName, id, "delete", { id });
  }

  return { create, get, list, update, remove };
}
