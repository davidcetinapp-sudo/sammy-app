import { describe, expect, it } from "vitest";
import { renderReportToPdf } from "@/lib/pdf/render-report";
import type { ReportDocument } from "@/domain/reports/types";

/**
 * Smoke-level: la corrección visual de un PDF no es testeable de
 * forma significativa con un assert — lo que sí se puede probar es
 * que el renderer nunca lanza para ningún tipo de bloque, incluyendo
 * los casos límite (listas vacías, muchas secciones que fuerzan salto
 * de página). La cobertura visual real vive en la E2E de descarga.
 */
describe("renderReportToPdf", () => {
  it("renders a document with text, table, and chart blocks without throwing", () => {
    const doc: ReportDocument = {
      title: "Reporte de prueba",
      subtitle: "Samuel · generado hoy",
      showProvenanceLegend: true,
      sections: [
        {
          title: "Texto",
          blocks: [
            { kind: "text", text: "Un dato registrado.", provenance: "registered" },
            { kind: "text", text: "Un dato indicado.", provenance: "indicated" },
            { kind: "text", text: "Un dato estimado.", provenance: "estimated" },
            { kind: "text", text: "Un dato sin procedencia." },
          ],
        },
        {
          title: "Tabla",
          blocks: [
            {
              kind: "table",
              headers: ["Fecha", "Peso"],
              rows: [
                ["01 ago", "7.5"],
                ["01 sep", "8.1"],
              ],
            },
          ],
        },
        {
          title: "Gráfico",
          blocks: [
            {
              kind: "chart",
              label: "Peso",
              unit: "kg",
              points: [
                { label: "01 ago", value: 7.5 },
                { label: "01 sep", value: 8.1 },
              ],
            },
          ],
        },
      ],
    };

    expect(() => renderReportToPdf(doc)).not.toThrow();
  });

  it("handles an empty chart (fewer than 2 points) without throwing", () => {
    const doc: ReportDocument = {
      title: "Reporte vacío",
      subtitle: "Samuel",
      showProvenanceLegend: false,
      sections: [
        {
          title: "Gráfico",
          blocks: [{ kind: "chart", label: "Peso", unit: "kg", points: [] }],
        },
      ],
    };
    expect(() => renderReportToPdf(doc)).not.toThrow();
  });

  it("forces a page break across many sections without throwing", () => {
    const doc: ReportDocument = {
      title: "Reporte largo",
      subtitle: "Samuel",
      showProvenanceLegend: false,
      sections: Array.from({ length: 40 }, (_, i) => ({
        title: `Sección ${i}`,
        blocks: [{ kind: "text" as const, text: `Línea ${i}` }],
      })),
    };
    const pdf = renderReportToPdf(doc);
    expect(pdf.getNumberOfPages()).toBeGreaterThan(1);
  });
});
