import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import {
  createTreatment,
  listActiveTreatments,
  updateTreatment,
} from "@/db/repositories/treatment-repository";
import {
  createExam,
  listUnreviewedExams,
  updateExam,
} from "@/db/repositories/exam-repository";
import {
  createQuestion,
  listUnansweredQuestions,
  updateQuestion,
} from "@/db/repositories/question-repository";

const BABY_ID = "baby_health_1";

describe("health repositories — domain-specific filters", () => {
  beforeEach(async () => {
    await getDb().treatments.clear();
    await getDb().exams.clear();
    await getDb().questions.clear();
    await getDb().syncQueue.clear();
  });

  it("listActiveTreatments excludes treatments with an endedAt", async () => {
    const active = await createTreatment(
      {
        familyId: "fam_1",
        babyId: BABY_ID,
        medicationName: "Acetaminofén",
        instructionText: "Según indicación",
      },
      "user_1",
    );
    const finished = await createTreatment(
      {
        familyId: "fam_1",
        babyId: BABY_ID,
        medicationName: "Ibuprofeno",
        instructionText: "Según indicación",
      },
      "user_1",
    );
    await updateTreatment(finished.id, { endedAt: new Date().toISOString() });

    const result = await listActiveTreatments(BABY_ID);

    expect(result.map((t) => t.id)).toEqual([active.id]);
  });

  it("listUnreviewedExams only returns result_loaded exams, not reviewed or earlier stages", async () => {
    const requested = await createExam(
      { familyId: "fam_1", babyId: BABY_ID, name: "Hemograma", status: "requested" },
      "user_1",
    );
    const resultLoaded = await createExam(
      {
        familyId: "fam_1",
        babyId: BABY_ID,
        name: "Uroanálisis",
        status: "result_loaded",
      },
      "user_1",
    );
    const reviewed = await createExam(
      { familyId: "fam_1", babyId: BABY_ID, name: "Glicemia", status: "result_loaded" },
      "user_1",
    );
    await updateExam(reviewed.id, {
      status: "reviewed",
      reviewedAt: new Date().toISOString(),
    });

    const result = await listUnreviewedExams(BABY_ID);

    expect(result.map((e) => e.id)).toEqual([resultLoaded.id]);
    expect(result.map((e) => e.id)).not.toContain(requested.id);
    expect(result.map((e) => e.id)).not.toContain(reviewed.id);
  });

  it("listUnansweredQuestions excludes questions with an answeredAt", async () => {
    const pending = await createQuestion(
      { familyId: "fam_1", babyId: BABY_ID, question: "¿Es normal?" },
      "user_1",
    );
    const answered = await createQuestion(
      { familyId: "fam_1", babyId: BABY_ID, question: "¿Cuándo la próxima dosis?" },
      "user_1",
    );
    await updateQuestion(answered.id, {
      answer: "En 8 horas",
      answeredAt: new Date().toISOString(),
    });

    const result = await listUnansweredQuestions(BABY_ID);

    expect(result.map((q) => q.id)).toEqual([pending.id]);
  });
});
