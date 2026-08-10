import { createRepository } from "@/db/repositories/create-repository";
import type { QuestionRecord } from "@/db/schema";

const base = createRepository<QuestionRecord>("questions", (db) => db.questions);

export const createQuestion = base.create;
export const getQuestion = base.get;
export const updateQuestion = base.update;
export const removeQuestion = base.remove;

export async function listQuestionsForBaby(babyId: string): Promise<QuestionRecord[]> {
  const all = await base.list();
  return all.filter((q) => q.babyId === babyId);
}

export async function listUnansweredQuestions(babyId: string): Promise<QuestionRecord[]> {
  const all = await listQuestionsForBaby(babyId);
  return all.filter((q) => !q.answeredAt);
}
