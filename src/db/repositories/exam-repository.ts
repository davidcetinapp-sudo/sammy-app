import { createRepository } from "@/db/repositories/create-repository";
import type { ExamRecord } from "@/db/schema";

const base = createRepository<ExamRecord>("exams", (db) => db.exams);

export const createExam = base.create;
export const getExam = base.get;
export const updateExam = base.update;
export const removeExam = base.remove;

export async function listExamsForBaby(babyId: string): Promise<ExamRecord[]> {
  const all = await base.list();
  return all.filter((e) => e.babyId === babyId);
}

/** Exámenes con resultado cargado pero sin revisar (sección 20 del master doc). */
export async function listUnreviewedExams(babyId: string): Promise<ExamRecord[]> {
  const all = await listExamsForBaby(babyId);
  return all.filter((e) => e.status === "result_loaded" && !e.reviewedAt);
}
