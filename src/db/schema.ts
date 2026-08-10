/**
 * Esquema Dexie de SAMMY — versión inicial (M0).
 *
 * M0 solo declara las tablas base necesarias para probar que la capa
 * IndexedDB funciona de punta a punta (ver tests/integration). El
 * esquema completo de dominio (sleepSessions, feedingSessions, etc.,
 * ver docs/DATA_MODEL.md) se agrega en M2 mediante `db.version(2).stores(...)`
 * — Dexie soporta migraciones incrementales, así que nunca se reescribe
 * una versión ya publicada, solo se añaden nuevas.
 */
export interface SyncEnvelope {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  deviceId: string;
  syncStatus: "local" | "pending" | "synced" | "conflict" | "error";
  version: number;
  deletedAt?: string;
}

export interface FamilyRecord extends SyncEnvelope {
  name: string;
}

export interface BabyRecord extends SyncEnvelope {
  familyId: string;
  name: string;
  stage: "prenatal" | "newborn" | "infant" | "toddler" | "early_childhood";
  birthDate?: string;
  dueDate?: string;
  timezone: string;
}

/** Índices Dexie (sintaxis "stores") para la v1 del esquema. */
export const SCHEMA_V1 = {
  families: "id, updatedAt, syncStatus",
  babies: "id, familyId, updatedAt, syncStatus",
} as const;
