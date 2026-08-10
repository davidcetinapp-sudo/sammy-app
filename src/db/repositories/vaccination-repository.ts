import { createRepository } from "@/db/repositories/create-repository";
import type { VaccinationRecord } from "@/db/schema";

const base = createRepository<VaccinationRecord>("vaccinations", (db) => db.vaccinations);

export const createVaccination = base.create;
export const getVaccination = base.get;
export const updateVaccination = base.update;
export const removeVaccination = base.remove;

export async function listVaccinationsForBaby(
  babyId: string,
): Promise<VaccinationRecord[]> {
  const all = await base.list();
  return all
    .filter((v) => v.babyId === babyId)
    .sort((a, b) => b.administeredAt.localeCompare(a.administeredAt));
}
