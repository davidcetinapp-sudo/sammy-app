import { medicalDocumentExtractionSchema } from "@/ai/schemas/medical-document-extraction";
import type { MedicalDocumentExtraction } from "@/ai/schemas/medical-document-extraction";
import { extractDocumentWithAi } from "@/ai/ai-service";
import {
  scanForProhibitedLanguage,
  requiresMedicationConfirmation,
  itemsWithoutEvidence,
  type GuardrailWarning,
} from "@/ai/safety/guardrails";
import { localFileProvider } from "@/lib/storage/local-file-provider";
import { updateDocumentRecord } from "@/db/repositories/document-repository";
import type { DocumentRecord } from "@/db/schema";

/**
 * Orquestador Documento → Análisis → Extracción estructurada →
 * Validación (sección 24 del master doc). Nunca guarda nada en las
 * tablas de dominio — eso solo ocurre en `followup-engine.ts`, y solo
 * después de confirmación humana explícita (docs/AI_SAFETY.md).
 */

export interface ExtractionDraft {
  documentId: string;
  extraction: MedicalDocumentExtraction;
  providerId: string;
  usedFallback: boolean;
  warnings: GuardrailWarning[];
  missingEvidence: string[];
  requiresMedicationConfirmation: boolean;
}

export interface ExtractionFailure {
  documentId: string;
  failed: true;
  message: string;
}

/**
 * Confirmado en vivo contra Gemini real (M6-P1-a): en vez de omitir un
 * campo opcional sin dato, el modelo a veces escribe un string basura
 * como `":null"` o `"N/A"` en lugar de un `null`/ausencia real de
 * JSON. Un `z.string().optional()` lo aceptaría tal cual y la UI de
 * revisión mostraría ese texto como si fuera un dato real. Se
 * normaliza ANTES de validar contra el schema — nunca se inventa un
 * valor, solo se trata "basura que significa nada" como "nada".
 */
const NULL_LIKE_STRING = /^:?\s*(null|none|n\/a|undefined)\s*$/i;

export function stripNullLikeStrings(value: unknown): unknown {
  if (typeof value === "string") {
    return NULL_LIKE_STRING.test(value.trim()) ? undefined : value;
  }
  if (Array.isArray(value)) {
    return value.map(stripNullLikeStrings);
  }
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      result[key] = stripNullLikeStrings(entry);
    }
    return result;
  }
  return value;
}

export async function runDocumentExtraction(
  document: DocumentRecord,
): Promise<ExtractionDraft | ExtractionFailure> {
  await updateDocumentRecord(document.id, { aiStatus: "processing" });

  try {
    const input = await loadExtractionInput(document);
    const attempt = await extractDocumentWithAi(input);

    if (attempt.providerError || attempt.parsed === null) {
      await updateDocumentRecord(document.id, { aiStatus: "failed" });
      return {
        documentId: document.id,
        failed: true,
        message: attempt.providerError ?? "El proveedor de IA no devolvió datos.",
      };
    }

    const validation = medicalDocumentExtractionSchema.safeParse(
      stripNullLikeStrings(attempt.parsed),
    );
    if (!validation.success) {
      await updateDocumentRecord(document.id, { aiStatus: "failed" });
      return {
        documentId: document.id,
        failed: true,
        message: `La respuesta del proveedor no cumple el schema esperado: ${validation.error.issues[0]?.message ?? "error desconocido"}`,
      };
    }

    const extraction = validation.data;
    await updateDocumentRecord(document.id, { aiStatus: "extracted" });

    return {
      documentId: document.id,
      extraction,
      providerId: attempt.providerId,
      usedFallback: attempt.usedFallback,
      warnings: scanForProhibitedLanguage(extraction),
      missingEvidence: itemsWithoutEvidence(extraction),
      requiresMedicationConfirmation: requiresMedicationConfirmation(extraction),
    };
  } catch (error) {
    await updateDocumentRecord(document.id, { aiStatus: "failed" });
    return {
      documentId: document.id,
      failed: true,
      message:
        error instanceof Error
          ? error.message
          : "Error inesperado procesando el documento.",
    };
  }
}

/**
 * Lee el archivo ya guardado localmente y arma el request para el
 * proveedor. SAMMY no implementa OCR propio: para `text/plain` lee el
 * texto directamente; para imágenes/PDF envía los bytes en base64 y
 * deja que el modelo multimodal (Gemini) los lea — el mock, al no
 * tener texto, reporta baja confianza (comportamiento esperado, no un
 * bug: ver `mock.ts`).
 */
async function loadExtractionInput(document: DocumentRecord) {
  const objectUrl = await localFileProvider.getObjectUrl(document.storageRef);
  if (!objectUrl) {
    throw new Error(
      "No se encontró el archivo en el almacenamiento local de este dispositivo.",
    );
  }

  try {
    const response = await fetch(objectUrl);
    const arrayBuffer = await response.arrayBuffer();
    const mimeType =
      response.headers.get("content-type") || guessMimeType(document.fileName);

    let documentText = "";
    if (mimeType.startsWith("text/")) {
      documentText = new TextDecoder().decode(arrayBuffer);
    }

    return {
      documentText,
      fileBase64: documentText ? undefined : arrayBufferToBase64(arrayBuffer),
      mimeType,
      fileName: document.fileName,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function guessMimeType(fileName: string): string {
  if (fileName.toLowerCase().endsWith(".pdf")) return "application/pdf";
  if (/\.(jpe?g)$/i.test(fileName)) return "image/jpeg";
  if (/\.png$/i.test(fileName)) return "image/png";
  return "application/octet-stream";
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}
