import { createRepository } from "@/db/repositories/create-repository";
import type { MedicalInstructionRecord } from "@/db/schema";

const base = createRepository<MedicalInstructionRecord>(
  "medicalInstructions",
  (db) => db.medicalInstructions,
);

export const createMedicalInstruction = base.create;
export const getMedicalInstruction = base.get;
export const updateMedicalInstruction = base.update;
export const removeMedicalInstruction = base.remove;

export async function listMedicalInstructionsForBaby(
  babyId: string,
): Promise<MedicalInstructionRecord[]> {
  const all = await base.list();
  return all.filter((i) => i.babyId === babyId);
}

/** Indicaciones ligadas a un documento — usado para trazabilidad desde M6. */
export async function listMedicalInstructionsForDocument(
  documentId: string,
): Promise<MedicalInstructionRecord[]> {
  const all = await base.list();
  return all.filter((i) => i.sourceDocumentId === documentId);
}
