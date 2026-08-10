import { describe, expect, it } from "vitest";
import { medicalDocumentExtractionSchema } from "@/ai/schemas/medical-document-extraction";

/**
 * Adversarial: lo que un proveedor de IA (o un proveedor mal
 * configurado) puede devolver que NO debe pasar al dominio sin ser
 * rechazado primero por este schema (docs/AI_SAFETY.md).
 */
describe("medicalDocumentExtractionSchema", () => {
  it("accepts a minimal well-formed extraction", () => {
    const result = medicalDocumentExtractionSchema.safeParse({
      documentType: "prescription",
      conclusions: [],
      instructions: [],
      medications: [],
      exams: [],
      followUps: [],
      flags: [],
      warnings: [],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a confidence outside [0,1] — a hallucinated or malformed number", () => {
    const result = medicalDocumentExtractionSchema.safeParse({
      documentType: "prescription",
      conclusions: [{ text: "x", confidence: 1.5 }],
      instructions: [],
      medications: [],
      exams: [],
      followUps: [],
      flags: [],
      warnings: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown documentType instead of coercing it", () => {
    const result = medicalDocumentExtractionSchema.safeParse({
      documentType: "diagnosis", // no existe en el schema — el modelo no puede inventar tipos
      conclusions: [],
      instructions: [],
      medications: [],
      exams: [],
      followUps: [],
      flags: [],
      warnings: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown instruction type", () => {
    const result = medicalDocumentExtractionSchema.safeParse({
      documentType: "other",
      conclusions: [],
      instructions: [{ text: "x", type: "diagnosis", confidence: 0.5 }],
      medications: [],
      exams: [],
      followUps: [],
      flags: [],
      warnings: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects missing required arrays — a provider must not omit fields silently", () => {
    const result = medicalDocumentExtractionSchema.safeParse({
      documentType: "other",
      conclusions: [],
      instructions: [],
      medications: [],
      exams: [],
      // followUps omitido
      flags: [],
      warnings: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an empty-string conclusion text instead of accepting a blank claim", () => {
    const result = medicalDocumentExtractionSchema.safeParse({
      documentType: "other",
      conclusions: [{ text: "", confidence: 0.5 }],
      instructions: [],
      medications: [],
      exams: [],
      followUps: [],
      flags: [],
      warnings: [],
    });
    expect(result.success).toBe(false);
  });

  it("accepts medications/exams with all-optional fields omitted (low-confidence mentions)", () => {
    const result = medicalDocumentExtractionSchema.safeParse({
      documentType: "other",
      conclusions: [],
      instructions: [],
      medications: [{ confidence: 0.1 }],
      exams: [{ confidence: 0.1 }],
      followUps: [],
      flags: [],
      warnings: ["Documento de baja calidad."],
    });
    expect(result.success).toBe(true);
  });
});
