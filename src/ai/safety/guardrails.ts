import type { MedicalDocumentExtraction } from "@/ai/schemas/medical-document-extraction";

/**
 * Red de seguridad determinística sobre la salida ya validada por
 * Zod (sección 66/84 del master doc). El prompt (`src/ai/prompts/`)
 * ya le pide al modelo que no diagnostique ni calcule dosis, pero un
 * LLM puede alucinar en contra de sus instrucciones — esto es una
 * segunda barrera, no la única. No bloquea el guardado; marca
 * advertencias que la UI de revisión debe mostrar antes de confirmar.
 */

// Frases que sugieren que el modelo cruzó la línea hacia diagnóstico/
// prescripción en vez de solo transcribir lo que el documento dice.
const PROHIBITED_PATTERNS: { pattern: RegExp; reason: string }[] = [
  {
    pattern: /\b(usted|el bebé|la bebé|el paciente) tiene\b/i,
    reason: "posible diagnóstico",
  },
  {
    pattern: /\bse recomienda (iniciar|tomar|administrar)\b/i,
    reason: "posible prescripción",
  },
  { pattern: /\bdebe(n)? tomar\b/i, reason: "posible prescripción" },
  {
    pattern: /\bdosis (calculada|recomendada|sugerida)\b/i,
    reason: "posible cálculo de dosis",
  },
  { pattern: /\bindica (una )?enfermedad\b/i, reason: "posible diagnóstico" },
];

export interface GuardrailWarning {
  field: string;
  text: string;
  reason: string;
}

/** Revisa todo el texto libre de la extracción en busca de lenguaje prohibido. */
export function scanForProhibitedLanguage(
  extraction: MedicalDocumentExtraction,
): GuardrailWarning[] {
  const warnings: GuardrailWarning[] = [];

  const checkText = (field: string, text: string | undefined) => {
    if (!text) return;
    for (const { pattern, reason } of PROHIBITED_PATTERNS) {
      if (pattern.test(text)) {
        warnings.push({ field, text, reason });
      }
    }
  };

  extraction.conclusions.forEach((c, i) => checkText(`conclusions[${i}]`, c.text));
  extraction.instructions.forEach((instr, i) =>
    checkText(`instructions[${i}]`, instr.text),
  );
  extraction.followUps.forEach((f, i) => checkText(`followUps[${i}]`, f.text));

  return warnings;
}

/**
 * Todo medicamento extraído exige confirmación humana explícita
 * (sección 22/27 del master doc) — esto nunca es opcional, sin
 * importar el confidence del modelo.
 */
export function requiresMedicationConfirmation(
  extraction: MedicalDocumentExtraction,
): boolean {
  return extraction.medications.length > 0;
}

/**
 * Un ítem sin `evidence` es más difícil de auditar — no se bloquea,
 * pero se reporta para que la UI lo resalte (confidence baja
 * implícita) en vez de mostrarlo con la misma confianza visual que uno
 * con cita textual.
 */
export function itemsWithoutEvidence(extraction: MedicalDocumentExtraction): string[] {
  const missing: string[] = [];
  extraction.instructions.forEach((i, idx) => {
    if (!i.evidence) missing.push(`instructions[${idx}]`);
  });
  extraction.medications.forEach((m, idx) => {
    if (!m.evidence) missing.push(`medications[${idx}]`);
  });
  return missing;
}
