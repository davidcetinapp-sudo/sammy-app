import { createRepository } from "@/db/repositories/create-repository";
import type { CaregiverRecord } from "@/db/schema";

const base = createRepository<CaregiverRecord>("caregivers", (db) => db.caregivers);

export const createCaregiver = base.create;
export const getCaregiver = base.get;
export const updateCaregiver = base.update;
export const removeCaregiver = base.remove;

export async function listCaregiversForFamily(
  familyId: string,
): Promise<CaregiverRecord[]> {
  const all = await base.list();
  return all.filter((c) => c.familyId === familyId);
}

export async function getCaregiverForUser(
  familyId: string,
  userId: string,
): Promise<CaregiverRecord | undefined> {
  const all = await listCaregiversForFamily(familyId);
  return all.find((c) => c.userId === userId);
}

/** Todas las membresías locales de un usuario, cruzando familias — usado por `bootstrapMissingFamilies` (src/sync/pull-sync.ts). */
export async function listCaregiversForUser(userId: string): Promise<CaregiverRecord[]> {
  const all = await base.list();
  return all.filter((c) => c.userId === userId);
}
