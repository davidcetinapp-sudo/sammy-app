/**
 * Provider de almacenamiento de archivos desacoplado (docs/ARCHITECTURE.md,
 * sección 5/23 del master doc). `LocalFileProvider` (mismo archivo) es
 * el único implementado hoy — Cloud Storage requiere un proyecto
 * Firebase con billing habilitado, que no existe (bloqueo externo,
 * ver docs/PROGRESS.md). La app debe seguir siendo útil sin él.
 */
export interface FileStorageProvider {
  /** Guarda el archivo y devuelve un `storageRef` opaco para más tarde. */
  save(file: File): Promise<string>;
  /** URL utilizable en `<img>`/enlace de descarga, o `null` si no existe. */
  getObjectUrl(storageRef: string): Promise<string | null>;
  remove(storageRef: string): Promise<void>;
}
