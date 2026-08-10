import { createRepository } from "@/db/repositories/create-repository";
import type { DocumentRecord } from "@/db/schema";

const base = createRepository<DocumentRecord>("documents", (db) => db.documents);

export const createDocumentRecord = base.create;
export const getDocumentRecord = base.get;
export const updateDocumentRecord = base.update;
export const removeDocumentRecord = base.remove;

export async function listDocumentsForBaby(babyId: string): Promise<DocumentRecord[]> {
  const all = await base.list();
  return all.filter((d) => d.babyId === babyId);
}
