import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { applyConfirmedExtraction } from "@/ai/followup-engine";
import {
  createDocumentRecord,
  getDocumentRecord,
} from "@/db/repositories/document-repository";
import { listMedicalInstructionsForDocument } from "@/db/repositories/medical-instruction-repository";
import { listTreatmentsForBaby } from "@/db/repositories/treatment-repository";
import { listExamsForBaby } from "@/db/repositories/exam-repository";
import { listRemindersForBaby } from "@/db/repositories/reminder-repository";

const FAMILY_ID = "fam_1";
const BABY_ID = "baby_1";
const USER_ID = "user_1";

describe("applyConfirmedExtraction", () => {
  beforeEach(async () => {
    await getDb().documents.clear();
    await getDb().medicalInstructions.clear();
    await getDb().treatments.clear();
    await getDb().exams.clear();
    await getDb().reminders.clear();
    await getDb().syncQueue.clear();
  });

  async function makeDocument() {
    return createDocumentRecord(
      {
        familyId: FAMILY_ID,
        babyId: BABY_ID,
        type: "prescription",
        fileName: "orden.pdf",
        storageRef: "blob_1",
        aiStatus: "extracted",
        extractionConfirmed: false,
      },
      USER_ID,
    );
  }

  it("only creates the items explicitly passed in — nothing implicit, nothing from the raw extraction", async () => {
    const document = await makeDocument();

    await applyConfirmedExtraction({
      documentId: document.id,
      familyId: FAMILY_ID,
      babyId: BABY_ID,
      confirmedBy: USER_ID,
      instructions: [
        {
          text: "Control en 7 días",
          type: "follow_up",
          dueDate: "2026-08-17T00:00:00.000Z",
          confidence: 0.8,
          evidence: "Control en 7 días",
        },
      ],
      medications: [],
      exams: [],
      followUps: [],
    });

    const instructions = await listMedicalInstructionsForDocument(document.id);
    expect(instructions).toHaveLength(1);
    expect(instructions[0]?.sourceDocumentId).toBe(document.id);
    expect(instructions[0]?.confirmedAt).toBeTruthy();

    expect(await listTreatmentsForBaby(BABY_ID)).toEqual([]);
    expect(await listExamsForBaby(BABY_ID)).toEqual([]);
  });

  it("creates a traceable reminder for an instruction with a dueDate", async () => {
    const document = await makeDocument();

    await applyConfirmedExtraction({
      documentId: document.id,
      familyId: FAMILY_ID,
      babyId: BABY_ID,
      confirmedBy: USER_ID,
      instructions: [
        {
          text: "Volver a pesar en 2 semanas",
          type: "measurement",
          dueDate: "2026-08-24T00:00:00.000Z",
          confidence: 0.7,
        },
      ],
      medications: [],
      exams: [],
      followUps: [],
    });

    const reminders = await listRemindersForBaby(BABY_ID);
    expect(reminders).toHaveLength(1);
    expect(reminders[0]?.type).toBe("measurement");
    expect(reminders[0]?.dueAt).toBe("2026-08-24T00:00:00.000Z");
  });

  it("creates a treatment for a confirmed medication, preserving dose/frequency text and source", async () => {
    const document = await makeDocument();

    await applyConfirmedExtraction({
      documentId: document.id,
      familyId: FAMILY_ID,
      babyId: BABY_ID,
      confirmedBy: USER_ID,
      instructions: [],
      medications: [
        {
          name: "Amoxicilina",
          doseText: "250mg",
          frequencyText: "cada 8 horas",
          confidence: 0.6,
          evidence: "Amoxicilina 250mg cada 8 horas",
        },
      ],
      exams: [],
      followUps: [],
    });

    const treatments = await listTreatmentsForBaby(BABY_ID);
    expect(treatments).toHaveLength(1);
    expect(treatments[0]?.medicationName).toBe("Amoxicilina");
    expect(treatments[0]?.doseText).toBe("250mg");
    expect(treatments[0]?.sourceDocumentId).toBe(document.id);
  });

  it("skips a medication without a name — never creates an unidentifiable treatment", async () => {
    const document = await makeDocument();

    await applyConfirmedExtraction({
      documentId: document.id,
      familyId: FAMILY_ID,
      babyId: BABY_ID,
      confirmedBy: USER_ID,
      instructions: [],
      medications: [{ confidence: 0.3, evidence: "algo ilegible" }],
      exams: [],
      followUps: [],
    });

    expect(await listTreatmentsForBaby(BABY_ID)).toEqual([]);
  });

  it("creates a requested exam and a reminder with a default due date for a followUp without one", async () => {
    const document = await makeDocument();

    await applyConfirmedExtraction({
      documentId: document.id,
      familyId: FAMILY_ID,
      babyId: BABY_ID,
      confirmedBy: USER_ID,
      instructions: [],
      medications: [],
      exams: [{ name: "Hemograma", confidence: 0.5, evidence: "hemograma" }],
      followUps: [{ text: "Revisar resultados con pediatra", confidence: 0.5 }],
    });

    const exams = await listExamsForBaby(BABY_ID);
    expect(exams).toHaveLength(1);
    expect(exams[0]?.name).toBe("Hemograma");
    expect(exams[0]?.status).toBe("requested");

    const reminders = await listRemindersForBaby(BABY_ID);
    expect(reminders).toHaveLength(1);
    expect(reminders[0]?.type).toBe("follow_up");
    expect(reminders[0]?.sourceId).toBe(document.id);
    expect(new Date(reminders[0]!.dueAt).getTime()).toBeGreaterThan(Date.now());
  });

  it("marks the source document as extractionConfirmed", async () => {
    const document = await makeDocument();

    await applyConfirmedExtraction({
      documentId: document.id,
      familyId: FAMILY_ID,
      babyId: BABY_ID,
      confirmedBy: USER_ID,
      instructions: [],
      medications: [],
      exams: [],
      followUps: [],
    });

    const updated = await getDocumentRecord(document.id);
    expect(updated?.extractionConfirmed).toBe(true);
  });
});
