import { createRepository } from "@/db/repositories/create-repository";
import type { FamilyRecord } from "@/db/schema";

const base = createRepository<FamilyRecord>("families", (db) => db.families);

export async function createFamily(
  name: string,
  createdBy: string,
): Promise<FamilyRecord> {
  return base.create({ name }, createdBy);
}

export const getFamily = base.get;
export const updateFamily = base.update;
export const removeFamily = base.remove;

export async function listFamilies(): Promise<FamilyRecord[]> {
  return base.list();
}
