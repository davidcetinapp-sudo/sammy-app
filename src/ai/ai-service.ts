import { geminiAiProvider, NOT_CONFIGURED_ERROR } from "./providers/gemini";
import { mockAiProvider } from "./providers/mock";
import type { DocumentExtractionRequest, ProviderResult } from "./providers/types";

/**
 * Punto de entrada único de IA (sección 24 del master doc). Ningún
 * otro módulo debe importar un proveedor directamente.
 *
 * Estrategia (ADR-010): siempre intenta Gemini primero. Si el server
 * responde "no configurado" (falta `GEMINI_API_KEY` — un bloqueo de
 * credencial externo, no un bug) hace fallback silencioso al
 * proveedor mock para que el desarrollo y los tests nunca queden
 * bloqueados. Cualquier otro error de Gemini también cae a mock, pero
 * se loguea como advertencia real.
 */
export interface AiExtractionAttempt extends ProviderResult<unknown> {
  providerId: string;
  usedFallback: boolean;
}

export async function extractDocumentWithAi(
  request: DocumentExtractionRequest,
): Promise<AiExtractionAttempt> {
  const geminiResult = await geminiAiProvider.extractDocument(request);

  if (!geminiResult.providerError) {
    return { ...geminiResult, providerId: geminiAiProvider.id, usedFallback: false };
  }

  if (geminiResult.providerError !== NOT_CONFIGURED_ERROR) {
    console.warn(
      "[sammy] Gemini no disponible, usando proveedor mock como respaldo",
      geminiResult.providerError,
    );
  }

  const mockResult = await mockAiProvider.extractDocument(request);
  return { ...mockResult, providerId: mockAiProvider.id, usedFallback: true };
}
