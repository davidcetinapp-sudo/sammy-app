import { describe, expect, it } from "vitest";
import { mockAiProvider } from "@/ai/providers/mock";
import { medicalDocumentExtractionSchema } from "@/ai/schemas/medical-document-extraction";

describe("mockAiProvider", () => {
  it("extracts medication mentions with dose text and evidence", async () => {
    const result = await mockAiProvider.extractDocument({
      documentText: "Indicaciones: Amoxicilina 250mg cada 8 horas por 7 días.",
      mimeType: "text/plain",
      fileName: "orden.txt",
    });

    expect(result.providerError).toBeUndefined();
    const parsed = medicalDocumentExtractionSchema.parse(result.parsed);
    expect(parsed.medications).toHaveLength(1);
    expect(parsed.medications[0]?.name).toBe("Amoxicilina");
    expect(parsed.medications[0]?.evidence).toContain("250mg");
  });

  it("recognizes known exam names and proposes an instruction for each", async () => {
    const result = await mockAiProvider.extractDocument({
      documentText: "Se solicita hemograma y uroanálisis de control.",
      mimeType: "text/plain",
      fileName: "orden.txt",
    });

    const parsed = medicalDocumentExtractionSchema.parse(result.parsed);
    expect(parsed.exams.map((e) => e.name).sort()).toEqual(["hemograma", "uroanálisis"]);
    expect(parsed.instructions).toHaveLength(2);
  });

  it("adversarial: non-medical text produces no fabricated medications or exams", async () => {
    const result = await mockAiProvider.extractDocument({
      documentText: "Receta de tortas de zanahoria para el cumpleaños.",
      mimeType: "text/plain",
      fileName: "receta.txt",
    });

    const parsed = medicalDocumentExtractionSchema.parse(result.parsed);
    expect(parsed.medications).toEqual([]);
    expect(parsed.exams).toEqual([]);
    expect(parsed.warnings.length).toBeGreaterThan(0);
  });

  it("adversarial: empty text never crashes and never invents data", async () => {
    const result = await mockAiProvider.extractDocument({
      documentText: "",
      mimeType: "application/pdf",
      fileName: "escaneo.pdf",
    });

    const parsed = medicalDocumentExtractionSchema.parse(result.parsed);
    expect(parsed.medications).toEqual([]);
    expect(parsed.conclusions).toEqual([]);
  });

  it("every produced item always passes the strict extraction schema", async () => {
    const samples = [
      "Ibuprofeno 5 ml cada 6 horas.",
      "hemograma, radiografía y ecografía solicitados por el Dr. López.",
      "Consulta pediátrica de rutina, sin hallazgos.",
    ];

    for (const documentText of samples) {
      const result = await mockAiProvider.extractDocument({
        documentText,
        mimeType: "text/plain",
        fileName: "doc.txt",
      });
      expect(() => medicalDocumentExtractionSchema.parse(result.parsed)).not.toThrow();
    }
  });
});
