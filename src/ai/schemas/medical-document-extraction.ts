import { z } from "zod";

/**
 * Contrato de extracción de documentos médicos (sección 26 del master
 * doc). Toda salida de un proveedor de IA pasa por este schema antes
 * de tocar cualquier entidad de dominio — si no valida, no se
 * escriben datos médicos (docs/AI_SAFETY.md).
 */
export const documentTypeSchema = z.enum([
  "prescription",
  "lab_result",
  "medical_order",
  "consultation",
  "vaccination",
  "discharge",
  "other",
]);

export const instructionTypeSchema = z.enum([
  "medication",
  "exam",
  "follow_up",
  "measurement",
  "habit",
  "other",
]);

const confidenceSchema = z.number().min(0).max(1);

export const conclusionSchema = z.object({
  text: z.string().min(1),
  confidence: confidenceSchema,
  evidence: z.string().optional(),
});

export const instructionSchema = z.object({
  text: z.string().min(1),
  type: instructionTypeSchema,
  dueDate: z.string().optional(),
  frequency: z.string().optional(),
  duration: z.string().optional(),
  confidence: confidenceSchema,
  evidence: z.string().optional(),
});

export const medicationSchema = z.object({
  name: z.string().optional(),
  doseText: z.string().optional(),
  frequencyText: z.string().optional(),
  durationText: z.string().optional(),
  confidence: confidenceSchema,
  evidence: z.string().optional(),
});

export const examMentionSchema = z.object({
  name: z.string().optional(),
  date: z.string().optional(),
  confidence: confidenceSchema,
  evidence: z.string().optional(),
});

export const followUpSchema = z.object({
  text: z.string().min(1),
  dueDate: z.string().optional(),
  confidence: confidenceSchema,
  evidence: z.string().optional(),
});

export const flagSchema = z.object({
  text: z.string().min(1),
  source: z.literal("document"),
});

export const medicalDocumentExtractionSchema = z.object({
  documentType: documentTypeSchema,
  date: z.string().optional(),
  professional: z
    .object({
      name: z.string().optional(),
      specialty: z.string().optional(),
    })
    .optional(),
  institution: z.string().optional(),
  patientName: z.string().optional(),
  conclusions: z.array(conclusionSchema),
  instructions: z.array(instructionSchema),
  medications: z.array(medicationSchema),
  exams: z.array(examMentionSchema),
  followUps: z.array(followUpSchema),
  flags: z.array(flagSchema),
  warnings: z.array(z.string()),
});

export type MedicalDocumentExtraction = z.infer<typeof medicalDocumentExtractionSchema>;
export type ConclusionItem = z.infer<typeof conclusionSchema>;
export type InstructionItem = z.infer<typeof instructionSchema>;
export type MedicationItem = z.infer<typeof medicationSchema>;
export type ExamMentionItem = z.infer<typeof examMentionSchema>;
export type FollowUpItem = z.infer<typeof followUpSchema>;
export type FlagItem = z.infer<typeof flagSchema>;
