/**
 * Hash de integridad de archivos (`DocumentRecord.hash`, sección 5 del
 * master doc): SHA-256 vía Web Crypto (`crypto.subtle`), disponible en
 * todo navegador moderno y en jsdom/Vitest sin polyfill. Sirve para
 * detectar duplicados exactos y para verificar que un archivo
 * descargado no fue alterado — nunca se usa como identificador
 * primario (eso es `storageRef`/ULID).
 */
export async function computeFileHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return bufferToHex(digest);
}

function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
