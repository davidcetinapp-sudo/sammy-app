import type { BabyRecord, GrowthMeasurementRecord } from "@/db/schema";
import type { ReportDocument } from "./types";
import { formatReportDate } from "./format";

/**
 * Reporte de crecimiento: tabla completa + una curva simple de peso
 * (la métrica más seguida). Todas las mediciones son "Registrado" —
 * `Provenance.estimated`/`indicated` de `GrowthMeasurementRecord` (M4)
 * no aplica aquí, este reporte solo lista lo que ya existe en Dexie,
 * nunca interpola ni estima un valor faltante.
 */
export function buildGrowthReportContent(
  baby: BabyRecord,
  measurements: GrowthMeasurementRecord[],
  generatedAtIso: string,
): ReportDocument {
  const sorted = [...measurements].sort((a, b) =>
    a.measuredAt.localeCompare(b.measuredAt),
  );

  const weightPoints = sorted
    .filter((m) => m.weightKg != null)
    .map((m) => ({ label: formatReportDate(m.measuredAt), value: m.weightKg! }));

  return {
    title: "Reporte de crecimiento",
    subtitle: `${baby.name} · ${sorted.length} mediciones · generado ${formatReportDate(generatedAtIso)}`,
    showProvenanceLegend: false,
    sections: [
      {
        title: "Peso a lo largo del tiempo",
        blocks: [{ kind: "chart", label: "Peso", unit: "kg", points: weightPoints }],
      },
      {
        title: "Todas las mediciones",
        blocks: [
          sorted.length === 0
            ? { kind: "text", text: "Todavía no hay mediciones registradas." }
            : {
                kind: "table",
                headers: ["Fecha", "Peso (kg)", "Talla (cm)", "Perímetro cefálico (cm)"],
                rows: sorted.map((m) => [
                  formatReportDate(m.measuredAt),
                  m.weightKg?.toString() ?? "—",
                  m.lengthCm?.toString() ?? "—",
                  m.headCircumferenceCm?.toString() ?? "—",
                ]),
              },
        ],
      },
    ],
  };
}
