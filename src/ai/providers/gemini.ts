import type { AiProvider, DocumentExtractionRequest, ProviderResult } from "./types";

/**
 * Proveedor Gemini — wrapper delgado de `fetch()` hacia
 * `/api/ai/extract-document` (Route Handler server-side). Nunca llama
 * al SDK de Google directamente ni lee `GEMINI_API_KEY` — ese secreto
 * vive solo en el servidor (sección 24/67 del master doc). Este
 * archivo es seguro de importar desde código de cliente.
 *
 * `providerError` usa el valor literal `NOT_CONFIGURED_ERROR` cuando
 * el servidor responde 503 sin `GEMINI_API_KEY` — `ai-service.ts` lo
 * usa para hacer fallback silencioso a `mockAiProvider` sin loguear
 * como si fuera un error real (ADR-010).
 */
export const NOT_CONFIGURED_ERROR = "not_configured";

export const geminiAiProvider: AiProvider = {
  id: "gemini",

  async extractDocument(
    request: DocumentExtractionRequest,
  ): Promise<ProviderResult<unknown>> {
    let response: Response;
    try {
      response = await fetch("/api/ai/extract-document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
    } catch (error) {
      return {
        raw: null,
        parsed: null,
        providerError:
          error instanceof Error
            ? error.message
            : "No se pudo contactar al servicio de IA.",
      };
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return {
        raw: null,
        parsed: null,
        providerError: "Respuesta no válida del servidor.",
      };
    }

    if (!response.ok) {
      const errorCode =
        body && typeof body === "object" && "error" in body
          ? String((body as { error: unknown }).error)
          : undefined;
      if (response.status === 503 && errorCode === NOT_CONFIGURED_ERROR) {
        return { raw: body, parsed: null, providerError: NOT_CONFIGURED_ERROR };
      }
      const message =
        body && typeof body === "object" && "message" in body
          ? String((body as { message: unknown }).message)
          : `Error del servicio de IA (${response.status}).`;
      return { raw: body, parsed: null, providerError: message };
    }

    const { raw, parsed } = body as { raw: unknown; parsed: unknown };
    return { raw, parsed: parsed ?? null };
  },
};
