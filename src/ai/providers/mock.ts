import type { AiProvider, DocumentExtractionRequest, ProviderResult } from "./types";

/**
 * Proveedor determinístico para desarrollo y tests (sección 24 del
 * master doc). `ai-service.ts` cae aquí automáticamente cuando Gemini
 * no está configurado (ADR-010) — no hay una variable de env que lo
 * seleccione a mano. No llama a ningún servicio externo — interpreta
 * `documentText` con reglas simples para producir una extracción
 * plausible, del mismo shape que devolvería Gemini.
 */
export const mockAiProvider: AiProvider = {
  id: "mock",

  async extractDocument(
    request: DocumentExtractionRequest,
  ): Promise<ProviderResult<unknown>> {
    const text = request.documentText.toLowerCase();

    // Caso adversarial explícito: texto claramente no médico. El
    // proveedor real debería devolver algo de bajo confidence — el
    // mock lo simula devolviendo solo warnings, sin inventar campos.
    if (!looksLikeMedicalDocument(text)) {
      return {
        raw: { note: "mock: non-medical text" },
        parsed: {
          documentType: "other",
          conclusions: [],
          instructions: [],
          medications: [],
          exams: [],
          followUps: [],
          flags: [],
          warnings: [
            "El texto no parece corresponder a un documento médico reconocible.",
          ],
        },
      };
    }

    const medications = extractMedicationMentions(request.documentText);
    const exams = extractExamMentions(request.documentText);

    return {
      raw: { note: "mock provider — no external call" },
      parsed: {
        documentType: medications.length > 0 ? "prescription" : "medical_order",
        date: undefined,
        professional: undefined,
        institution: undefined,
        patientName: undefined,
        conclusions:
          exams.length === 0 && medications.length === 0
            ? []
            : [
                {
                  text: "Documento procesado por el proveedor mock — revisa cada campo antes de confirmar.",
                  confidence: 0.4,
                  evidence: undefined,
                },
              ],
        instructions: exams.map((name) => ({
          text: `Realizar ${name}`,
          type: "exam" as const,
          confidence: 0.55,
          evidence: name,
        })),
        medications,
        exams: exams.map((name) => ({ name, confidence: 0.5, evidence: name })),
        followUps: [],
        flags: [],
        warnings:
          medications.length === 0 && exams.length === 0
            ? ["No se identificaron medicamentos ni exámenes con confianza suficiente."]
            : [],
      },
    };
  },
};

function looksLikeMedicalDocument(lowerText: string): boolean {
  return /(mg|ml|dosis|examen|hemograma|consulta|pediatr|dr\.|dra\.|receta|orden)/i.test(
    lowerText,
  );
}

function extractMedicationMentions(text: string) {
  // Heurística simple: "Nombre 250mg" o "Nombre 5 ml" — suficiente para
  // un mock, nunca para producción real.
  const matches = [...text.matchAll(/([A-ZÁÉÍÓÚa-záéíóú]+)\s+(\d+\s?(mg|ml))/gi)];
  return matches.map((m) => ({
    name: m[1],
    doseText: m[2],
    confidence: 0.6,
    evidence: m[0],
  }));
}

function extractExamMentions(text: string): string[] {
  const known = ["hemograma", "uroanálisis", "glicemia", "radiografía", "ecografía"];
  return known.filter((name) => text.toLowerCase().includes(name));
}
