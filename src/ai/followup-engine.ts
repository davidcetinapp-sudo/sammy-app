import { createMedicalInstruction } from "@/db/repositories/medical-instruction-repository";
import { createTreatment } from "@/db/repositories/treatment-repository";
import { createExam } from "@/db/repositories/exam-repository";
import { createReminder } from "@/db/repositories/reminder-repository";
import { updateDocumentRecord } from "@/db/repositories/document-repository";
import type {
  InstructionItem,
  MedicationItem,
  ExamMentionItem,
  FollowUpItem,
} from "@/ai/schemas/medical-document-extraction";
import type { ReminderRecord, MedicalInstructionRecord } from "@/db/schema";

/**
 * Documento → ... → Propuesta → Confirmación del usuario → Registro →
 * Seguimiento → Recordatorios (sección 24 del master doc). Este es el
 * ÚNICO lugar donde una extracción de IA se convierte en datos reales
 * de dominio, y solo recibe lo que el usuario ya revisó, editó y
 * aceptó explícitamente en la UI de confirmación — nunca la salida
 * cruda del proveedor (docs/AI_SAFETY.md).
 *
 * Toda entidad creada aquí lleva `sourceDocumentId`/`sourceId` para
 * trazabilidad: siempre se puede volver del recordatorio/tratamiento
 * al documento que lo originó.
 */

export interface ConfirmedExtractionInput {
  documentId: string;
  familyId: string;
  babyId: string;
  confirmedBy: string;
  instructions: InstructionItem[];
  medications: MedicationItem[];
  exams: ExamMentionItem[];
  followUps: FollowUpItem[];
}

export interface ConfirmationResult {
  createdInstructions: number;
  createdTreatments: number;
  createdExams: number;
  createdReminders: number;
}

const INSTRUCTION_TO_REMINDER_TYPE: Record<
  InstructionItem["type"],
  ReminderRecord["type"]
> = {
  medication: "medication",
  exam: "exam",
  follow_up: "follow_up",
  measurement: "measurement",
  habit: "routine",
  other: "document",
};

const DEFAULT_FOLLOW_UP_DAYS = 7;

export async function applyConfirmedExtraction(
  input: ConfirmedExtractionInput,
): Promise<ConfirmationResult> {
  const now = new Date().toISOString();
  const result: ConfirmationResult = {
    createdInstructions: 0,
    createdTreatments: 0,
    createdExams: 0,
    createdReminders: 0,
  };

  for (const instruction of input.instructions) {
    const created: MedicalInstructionRecord = await createMedicalInstruction(
      {
        familyId: input.familyId,
        babyId: input.babyId,
        text: instruction.text,
        type: instruction.type,
        sourceDocumentId: input.documentId,
        dueDate: instruction.dueDate,
        confirmedAt: now,
      },
      input.confirmedBy,
    );
    result.createdInstructions += 1;

    if (instruction.dueDate) {
      await createReminder(
        {
          familyId: input.familyId,
          babyId: input.babyId,
          type: INSTRUCTION_TO_REMINDER_TYPE[instruction.type],
          title: instruction.text,
          dueAt: instruction.dueDate,
          priority: "normal",
          sourceId: created.id,
        },
        input.confirmedBy,
      );
      result.createdReminders += 1;
    }
  }

  for (const medication of input.medications) {
    if (!medication.name) continue; // sin nombre no hay tratamiento identificable que crear
    await createTreatment(
      {
        familyId: input.familyId,
        babyId: input.babyId,
        medicationName: medication.name,
        instructionText: medication.evidence ?? medication.name,
        doseText: medication.doseText,
        frequencyText: medication.frequencyText,
        durationText: medication.durationText,
        sourceDocumentId: input.documentId,
        confirmedAt: now,
      },
      input.confirmedBy,
    );
    result.createdTreatments += 1;
  }

  for (const exam of input.exams) {
    if (!exam.name) continue;
    await createExam(
      {
        familyId: input.familyId,
        babyId: input.babyId,
        name: exam.name,
        status: "requested",
        requestedAt: now,
      },
      input.confirmedBy,
    );
    result.createdExams += 1;
  }

  for (const followUp of input.followUps) {
    await createReminder(
      {
        familyId: input.familyId,
        babyId: input.babyId,
        type: "follow_up",
        title: followUp.text,
        dueAt: followUp.dueDate ?? defaultFollowUpDueDate(now),
        priority: "normal",
        sourceId: input.documentId,
      },
      input.confirmedBy,
    );
    result.createdReminders += 1;
  }

  await updateDocumentRecord(input.documentId, { extractionConfirmed: true });

  return result;
}

function defaultFollowUpDueDate(fromIso: string): string {
  const date = new Date(fromIso);
  date.setDate(date.getDate() + DEFAULT_FOLLOW_UP_DAYS);
  return date.toISOString();
}
