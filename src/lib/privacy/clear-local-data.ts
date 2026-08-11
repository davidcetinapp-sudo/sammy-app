import { getDb } from "@/db/client";

/**
 * Borra TODOS los datos locales de este dispositivo (sección 46 del
 * master doc: "borrar caché local"). Irreversible — la UI que llama a
 * esto (`/settings/privacy`) debe pedir confirmación explícita antes.
 * No toca ningún backend: si hubiera datos ya sincronizados a
 * Firestore, seguirían ahí (esta función solo limpia este dispositivo).
 */
export async function clearAllLocalData(): Promise<void> {
  const db = getDb();
  await db.transaction("rw", db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()));
  });
}
