import Dexie, { type EntityTable } from "dexie";
import { SCHEMA_V1, type BabyRecord, type FamilyRecord } from "./schema";

/**
 * Instancia única de la base local de SAMMY. Nadie fuera de
 * `src/db/repositories/*` (M2) debería importar esto directamente —
 * ver docs/ARCHITECTURE.md, capa `db/`.
 */
export class SammyDatabase extends Dexie {
  families!: EntityTable<FamilyRecord, "id">;
  babies!: EntityTable<BabyRecord, "id">;

  constructor(name = "sammy-db") {
    super(name);
    this.version(1).stores(SCHEMA_V1);
  }
}

let instance: SammyDatabase | null = null;

/** Singleton lazy — evita abrir la DB en entornos sin IndexedDB (SSR). */
export function getDb(): SammyDatabase {
  if (!instance) {
    instance = new SammyDatabase();
  }
  return instance;
}
