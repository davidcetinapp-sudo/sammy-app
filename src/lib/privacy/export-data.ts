import { getDb } from "@/db/client";

/**
 * Exportar datos de la familia (sección 46 del master doc, requisito
 * de `docs/RELEASE_CHECKLIST.md`). Excluye tablas internas/binarias
 * que no son "mis datos" en el sentido que le importa al usuario:
 * `fileBlobs` (bytes crudos de documentos — se descargan individualmente
 * desde Documentos) y `syncQueue` (bookkeeping interno de sync).
 */
const EXCLUDED_TABLES = new Set(["fileBlobs", "syncQueue"]);

export async function exportAllDataAsJson(): Promise<string> {
  const db = getDb();
  const tables: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    if (EXCLUDED_TABLES.has(table.name)) continue;
    tables[table.name] = await table.toArray();
  }
  return JSON.stringify(
    { app: "SAMMY", exportedAt: new Date().toISOString(), tables },
    null,
    2,
  );
}
