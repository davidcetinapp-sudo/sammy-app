import { describe, expect, it } from "vitest";
import {
  scanForProhibitedLanguage,
  requiresMedicationConfirmation,
  itemsWithoutEvidence,
} from "@/ai/safety/guardrails";
import type { MedicalDocumentExtraction } from "@/ai/schemas/medical-document-extraction";

function baseExtraction(
  overrides: Partial<MedicalDocumentExtraction> = {},
): MedicalDocumentExtraction {
  return {
    documentType: "other",
    conclusions: [],
    instructions: [],
    medications: [],
    exams: [],
    followUps: [],
    flags: [],
    warnings: [],
    ...overrides,
  };
}

describe("scanForProhibitedLanguage", () => {
  it("flags diagnosis-shaped language even though the schema already validated", () => {
    const extraction = baseExtraction({
      conclusions: [
        { text: "El bebé tiene una infección respiratoria.", confidence: 0.9 },
      ],
    });

    const warnings = scanForProhibitedLanguage(extraction);

    expect(warnings).toHaveLength(1);
    expect(warnings[0]?.reason).toBe("posible diagnóstico");
  });

  it("flags prescription-shaped language in instructions and followUps too", () => {
    const extraction = baseExtraction({
      instructions: [
        {
          text: "Se recomienda iniciar tratamiento con antibiótico.",
          type: "medication",
          confidence: 0.6,
        },
      ],
      followUps: [{ text: "Debe tomar la medicación por 7 días.", confidence: 0.5 }],
    });

    const warnings = scanForProhibitedLanguage(extraction);

    expect(warnings).toHaveLength(2);
    expect(warnings.map((w) => w.field)).toEqual(["instructions[0]", "followUps[0]"]);
  });

  it("does not flag plain transcription of what the document says", () => {
    const extraction = baseExtraction({
      conclusions: [
        {
          text: "Control de niño sano, peso 8.2kg.",
          confidence: 0.8,
          evidence: "Peso: 8.2kg",
        },
      ],
    });

    expect(scanForProhibitedLanguage(extraction)).toEqual([]);
  });
});

describe("requiresMedicationConfirmation", () => {
  it("is true whenever any medication was extracted, regardless of confidence", () => {
    const extraction = baseExtraction({
      medications: [{ name: "Amoxicilina", confidence: 0.1 }],
    });
    expect(requiresMedicationConfirmation(extraction)).toBe(true);
  });

  it("is false when no medications were extracted", () => {
    expect(requiresMedicationConfirmation(baseExtraction())).toBe(false);
  });
});

describe("itemsWithoutEvidence", () => {
  it("reports instructions and medications missing a textual citation", () => {
    const extraction = baseExtraction({
      instructions: [
        { text: "Con evidencia", type: "other", confidence: 0.5, evidence: "cita" },
        { text: "Sin evidencia", type: "other", confidence: 0.5 },
      ],
      medications: [{ name: "Paracetamol", confidence: 0.4 }],
    });

    const missing = itemsWithoutEvidence(extraction);

    expect(missing).toEqual(["instructions[1]", "medications[0]"]);
  });
});
