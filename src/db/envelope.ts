import { ulid } from "ulid";
import type { SyncEnvelope } from "./schema";

/** deviceId estable por navegador — no identifica a la persona, solo el dispositivo. */
const DEVICE_ID_STORAGE_KEY = "sammy_device_id";

export function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "server";
  const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
  if (existing) return existing;
  const generated = ulid();
  window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
  return generated;
}

/**
 * Crea el envelope offline-first para una entidad nueva (docs/DATA_MODEL.md).
 * `syncStatus: "local"` — la cola de sincronización de M2 la promueve a
 * "pending" cuando exista backend configurado.
 */
export function createEnvelope(createdBy: string): SyncEnvelope {
  const now = new Date().toISOString();
  return {
    id: ulid(),
    createdAt: now,
    updatedAt: now,
    createdBy,
    deviceId: getOrCreateDeviceId(),
    syncStatus: "local",
    version: 1,
  };
}
