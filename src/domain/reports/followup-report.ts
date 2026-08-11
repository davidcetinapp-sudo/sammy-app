import type {
  BabyRecord,
  MedicalInstructionRecord,
  TreatmentRecord,
  ExamRecord,
} from "@/db/schema";
import type { ReportDocument, ReportSection } from "./types";
import { formatReportDate } from "./format";

/**
 * Reporte de seguimiento: qué está pendiente vs. completado. Todo lo
 * que aparece aquí viene de una indicación real (confirmada por una
 * persona, M6) — nunca una tarea que SAMMY inventó, por eso se
 * etiqueta "Indicado". `MedicalInstructionRecord` no tiene un estado
 * de "completado" en el schema (solo `dueDate` opcional) — se lista
 * en su propia sección en vez de forzar una distinción pendiente/
 * completado que el dato no sostiene.
 */
export function buildFollowupReportContent(
  baby: BabyRecord,
  instructions: MedicalInstructionRecord[],
  treatments: TreatmentRecord[],
  exams: ExamRecord[],
  generatedAtIso: string,
): ReportDocument {
  const activeTreatments = treatments.filter((t) => !t.endedAt);
  const finishedTreatments = treatments.filter((t) => t.endedAt);
  const pendingExams = exams.filter((e) => e.status !== "reviewed");
  const reviewedExams = exams.filter((e) => e.status === "reviewed");

  const sections: ReportSection[] = [
    {
      title: "Pendiente",
      blocks: [
        ...activeTreatments.map((t) =>
          textBlock(
            `Tratamiento en curso: ${t.medicationName}${t.doseText ? ` — ${t.doseText}` : ""}`,
          ),
        ),
        ...pendingExams.map((e) =>
          textBlock(`Examen: ${e.name} — ${statusLabel(e.status)}`),
        ),
      ],
    },
    {
      title: "Completado",
      blocks: [
        ...finishedTreatments.map((t) =>
          textBlock(`Tratamiento finalizado: ${t.medicationName}`),
        ),
        ...reviewedExams.map((e) => textBlock(`Examen revisado: ${e.name}`)),
      ],
    },
    {
      title: "Indicaciones registradas",
      blocks:
        instructions.length > 0
          ? instructions.map((i) =>
              textBlock(
                `${i.text}${i.dueDate ? ` (vence ${formatReportDate(i.dueDate)})` : ""}`,
              ),
            )
          : [textBlock("Sin indicaciones registradas.", false)],
    },
  ];

  for (const section of sections) {
    if (section.blocks.length === 0) {
      section.blocks.push(textBlock("Nada en esta categoría.", false));
    }
  }

  return {
    title: "Reporte de seguimiento",
    subtitle: `${baby.name} · generado ${formatReportDate(generatedAtIso)}`,
    showProvenanceLegend: true,
    sections,
  };
}

function textBlock(text: string, indicated = true) {
  return {
    kind: "text" as const,
    provenance: indicated ? ("indicated" as const) : undefined,
    text,
  };
}

function statusLabel(status: ExamRecord["status"]): string {
  const labels: Record<ExamRecord["status"], string> = {
    requested: "Solicitado",
    scheduled: "Programado",
    performed: "Realizado",
    result_loaded: "Resultado cargado",
    reviewed: "Revisado",
  };
  return labels[status];
}
