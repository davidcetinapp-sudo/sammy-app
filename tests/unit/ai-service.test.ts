import { afterEach, describe, expect, it, vi } from "vitest";
import { extractDocumentWithAi } from "@/ai/ai-service";
import { NOT_CONFIGURED_ERROR } from "@/ai/providers/gemini";

/**
 * ai-service.ts es el único punto de entrada de IA (sección 24 del
 * master doc) — estos tests cubren su regla más importante: nunca
 * bloquear el desarrollo por falta de `GEMINI_API_KEY` (ADR-010).
 */
describe("extractDocumentWithAi", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("falls back to the mock provider silently when Gemini is not configured", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({ error: NOT_CONFIGURED_ERROR, message: "no key" }),
            {
              status: 503,
            },
          ),
      ),
    );

    const result = await extractDocumentWithAi({
      documentText: "Amoxicilina 250mg cada 8 horas.",
      mimeType: "text/plain",
      fileName: "orden.txt",
    });

    expect(result.providerId).toBe("mock");
    expect(result.usedFallback).toBe(true);
    expect(result.providerError).toBeUndefined();
    expect(result.parsed).not.toBeNull();
  });

  it("falls back to mock (with a warning) when Gemini errors for any other reason", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("boom", { status: 500 })),
    );
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const result = await extractDocumentWithAi({
      documentText: "Amoxicilina 250mg cada 8 horas.",
      mimeType: "text/plain",
      fileName: "orden.txt",
    });

    expect(result.providerId).toBe("mock");
    expect(result.usedFallback).toBe(true);
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it("uses Gemini's result directly when it succeeds", async () => {
    const parsed = {
      documentType: "other",
      conclusions: [],
      instructions: [],
      medications: [],
      exams: [],
      followUps: [],
      flags: [],
      warnings: [],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () => new Response(JSON.stringify({ raw: "{}", parsed }), { status: 200 }),
      ),
    );

    const result = await extractDocumentWithAi({
      documentText: "texto",
      mimeType: "text/plain",
      fileName: "doc.txt",
    });

    expect(result.providerId).toBe("gemini");
    expect(result.usedFallback).toBe(false);
    expect(result.parsed).toEqual(parsed);
  });
});
