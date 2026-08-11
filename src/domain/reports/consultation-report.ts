import type { BabyRecord } from "@/db/schema";
import type { ConsultationSummary } from "@/ai/summary-engine";
import type { ReportDocument, ReportSection } from "./types";
import { formatReportDate } from "./format";

/**
 * Reporte "para llevar a la consulta" — reutiliza `buildConsultationSummary`
 * (M6) sin volver a calcular nada: este módulo solo traduce ese
 * resumen ya validado a bloques de reporte. Nunca agrega un dato que
 * el resumen no tenía (sección 3: no inventar procedencia).
 */
export function buildConsultationReportContent(
  baby: BabyRecord,
  summary: ConsultationSummary,
  generatedAtIso: string,
): ReportDocument {
  const registeredSection: ReportSection = {
    title: "Registrado",
    blocks: [
      {
        kind: "text",
        provenance: "registered",
        text: `Sueño: ${summary.registered.sleepSessionsCount} sesiones, ${formatMinutes(summary.registered.totalSleepMinutes)} en total.`,
      },
      {
        kind: "text",
        provenance: "registered",
        text: `Alimentación: ${summary.registered.feedingSessionsCount} registros.`,
      },
      {
        kind: "text",
        provenance: "registered",
        text: `Pañales: ${summary.registered.diaperEventsCount} registros.`,
      },
      {
        kind: "text",
        provenance: "registered",
        text: `Síntomas registrados: ${summary.registered.symptomEventsCount}.`,
      },
      ...(summary.registered.latestGrowth
        ? [
            {
              kind: "text" as const,
              provenance: "registered" as const,
              text: `Última medición (${formatReportDate(summary.registered.latestGrowth.measuredAt)}): ${formatGrowthLine(summary.registered.latestGrowth)}`,
            },
          ]
        : []),
    ],
  };

  const indicatedItems = [
    ...summary.indicated.activeTreatments.map(
      (t) =>
        `Tratamiento activo: ${t.medicationName}${t.doseText ? ` — ${t.doseText}` : ""}${t.frequencyText ? `, ${t.frequencyText}` : ""}`,
    ),
    ...summary.indicated.pendingInstructions.map(
      (i) => `Indicación pendiente: ${i.text}`,
    ),
    ...summary.indicated.pendingExams.map(
      (e) => `Examen pendiente: ${e.name} (${e.status})`,
    ),
  ];
  const indicatedSection: ReportSection = {
    title: "Indicado por profesionales",
    blocks:
      indicatedItems.length > 0
        ? indicatedItems.map((text) => ({
            kind: "text" as const,
            provenance: "indicated" as const,
            text,
          }))
        : [{ kind: "text", text: "No hay indicaciones pendientes registradas." }],
  };

  const sections: ReportSection[] = [registeredSection, indicatedSection];

  if (summary.notableSymptoms.length > 0) {
    sections.push({
      title: "Síntomas a comentar con el profesional",
      blocks: summary.notableSymptoms.map((s) => ({
        kind: "text",
        provenance: "registered",
        text: `${formatReportDate(s.occurredAt)} — ${s.type} (${s.severity ?? "sin gravedad indicada"})${s.notes ? `: ${s.notes}` : ""}`,
      })),
    });
  }

  return {
    title: "Resumen para consulta",
    subtitle: `${baby.name} · periodo ${formatReportDate(summary.periodStart)} – ${formatReportDate(summary.periodEnd)} · generado ${formatReportDate(generatedAtIso)}`,
    showProvenanceLegend: true,
    sections,
  };
}

function formatMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  return `${hours} h ${minutes} min`;
}

function formatGrowthLine(g: {
  weightKg?: number;
  lengthCm?: number;
  headCircumferenceCm?: number;
}): string {
  const parts: string[] = [];
  if (g.weightKg != null) parts.push(`${g.weightKg} kg`);
  if (g.lengthCm != null) parts.push(`${g.lengthCm} cm`);
  if (g.headCircumferenceCm != null) parts.push(`PC ${g.headCircumferenceCm} cm`);
  return parts.join(" · ") || "sin valores";
}
