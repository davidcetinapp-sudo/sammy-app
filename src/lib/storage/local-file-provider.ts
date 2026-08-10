import { ulid } from "ulid";
import { getDb } from "@/db/client";
import type { FileStorageProvider } from "./file-storage-provider";

/**
 * Implementación local de `FileStorageProvider`: guarda el archivo
 * como `ArrayBuffer` en IndexedDB (tabla `fileBlobs`, separada de los
 * metadatos de `documents` — ver `src/db/schema.ts` para el porqué de
 * `ArrayBuffer` en vez de `Blob`/`File` directo, WebKit no clona bien
 * un `File` real ahí). Nunca sale del dispositivo; cuando exista
 * `FirebaseStorageProvider` real (bloqueado por falta de proyecto con
 * billing), este sigue siendo el fallback de desarrollo y de "sin
 * nube configurada" (sección 5 del master doc).
 */
export const localFileProvider: FileStorageProvider = {
  async save(file: File): Promise<string> {
    const id = ulid();
    const data = await file.arrayBuffer();
    await getDb().fileBlobs.add({
      id,
      data,
      mimeType: file.type,
      fileName: file.name,
      createdAt: new Date().toISOString(),
    });
    return id;
  },

  async getObjectUrl(storageRef: string): Promise<string | null> {
    const record = await getDb().fileBlobs.get(storageRef);
    if (!record) return null;
    const blob = new Blob([record.data], { type: record.mimeType });
    return URL.createObjectURL(blob);
  },

  async remove(storageRef: string): Promise<void> {
    await getDb().fileBlobs.delete(storageRef);
  },
};
