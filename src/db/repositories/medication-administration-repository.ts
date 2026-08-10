import { createRepository } from "@/db/repositories/create-repository";
import type { MedicationAdministrationRecord } from "@/db/schema";

const base = createRepository<MedicationAdministrationRecord>(
  "medicationAdministrations",
  (db) => db.medicationAdministrations,
);

export const createMedicationAdministration = base.create;
export const getMedicationAdministration = base.get;
export const updateMedicationAdministration = base.update;
export const removeMedicationAdministration = base.remove;

export async function listAdministrationsForTreatment(
  treatmentId: string,
): Promise<MedicationAdministrationRecord[]> {
  const all = await base.list();
  return all
    .filter((a) => a.treatmentId === treatmentId)
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
}
