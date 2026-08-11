"use client";

import { useState } from "react";
import { FileDown, Ruler, Stethoscope, TrendingUp } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { buildConsultationSummary } from "@/ai/summary-engine";
import { buildConsultationReportContent } from "@/domain/reports/consultation-report";
import { buildGrowthReportContent } from "@/domain/reports/growth-report";
import { buildFollowupReportContent } from "@/domain/reports/followup-report";
import { renderReportToPdf } from "@/lib/pdf/render-report";
import { listConsultationsForBaby } from "@/db/repositories/consultation-repository";
import { listSleepSessionsForBaby } from "@/db/repositories/sleep-repository";
import { listFeedingSessionsForBaby } from "@/db/repositories/feeding-repository";
import { listDiaperEventsForBaby } from "@/db/repositories/diaper-repository";
import { listSymptomEventsForBaby } from "@/db/repositories/symptom-repository";
import { listGrowthMeasurementsForBaby } from "@/db/repositories/growth-repository";
import {
  listActiveTreatments,
  listTreatmentsForBaby,
} from "@/db/repositories/treatment-repository";
import { listMedicalInstructionsForBaby } from "@/db/repositories/medical-instruction-repository";
import { listExamsForBaby, listUnreviewedExams } from "@/db/repositories/exam-repository";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Reportes PDF (sección 39/M10 del master doc). Cada reporte compone
 * datos ya calculados por motores existentes (`summary-engine.ts` de
 * M6 para consulta; repositorios directos para crecimiento y
 * seguimiento) — este archivo solo orquesta y dispara la descarga,
 * nunca inventa un dato nuevo.
 */
export default function ReportsPage() {
  const baby = usePrimaryBaby();
  const [generating, setGenerating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function withGuard(key: string, fn: () => Promise<void>) {
    if (!baby || generating) return;
    setGenerating(key);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError("No pudimos generar el reporte. Intenta de nuevo.");
      console.error(`[sammy] failed to generate report ${key}`, e);
    } finally {
      setGenerating(null);
    }
  }

  async function generateConsultationReport() {
    await withGuard("consultation", async () => {
      if (!baby) return;
      const consultations = await listConsultationsForBaby(baby.id);
      const completed = consultations
        .filter((c) => c.status === "completed")
        .sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt));
      const periodStartIso =
        completed[0]?.scheduledAt ?? new Date(Date.now() - THIRTY_DAYS_MS).toISOString();
      const periodEndIso = new Date().toISOString();

      const [sleep, feeding, diaper, symptoms, growth, treatments, instructions, exams] =
        await Promise.all([
          listSleepSessionsForBaby(baby.id),
          listFeedingSessionsForBaby(baby.id),
          listDiaperEventsForBaby(baby.id),
          listSymptomEventsForBaby(baby.id),
          listGrowthMeasurementsForBaby(baby.id),
          listActiveTreatments(baby.id),
          listMedicalInstructionsForBaby(baby.id),
          listUnreviewedExams(baby.id),
        ]);

      const inPeriod = <T extends { startedAt?: string; occurredAt?: string }>(
        items: T[],
      ) =>
        items.filter((item) => {
          const at = item.startedAt ?? item.occurredAt!;
          return at >= periodStartIso && at <= periodEndIso;
        });

      const summary = buildConsultationSummary({
        periodStart: periodStartIso,
        periodEnd: periodEndIso,
        sleepSessions: inPeriod(sleep),
        feedingSessions: inPeriod(feeding),
        diaperEvents: inPeriod(diaper),
        symptomEvents: inPeriod(symptoms),
        growthMeasurements: growth,
        activeTreatments: treatments,
        pendingInstructions: instructions.filter(
          (i) => !i.dueDate || i.dueDate >= periodEndIso,
        ),
        pendingExams: exams,
      });

      const content = buildConsultationReportContent(
        baby,
        summary,
        new Date().toISOString(),
      );
      renderReportToPdf(content).save(fileName(baby.name, "resumen-consulta"));
    });
  }

  async function generateGrowthReport() {
    await withGuard("growth", async () => {
      if (!baby) return;
      const measurements = await listGrowthMeasurementsForBaby(baby.id);
      const content = buildGrowthReportContent(
        baby,
        measurements,
        new Date().toISOString(),
      );
      renderReportToPdf(content).save(fileName(baby.name, "crecimiento"));
    });
  }

  async function generateFollowupReport() {
    await withGuard("followup", async () => {
      if (!baby) return;
      const [instructions, treatments, exams] = await Promise.all([
        listMedicalInstructionsForBaby(baby.id),
        listTreatmentsForBaby(baby.id),
        listExamsForBaby(baby.id),
      ]);
      const content = buildFollowupReportContent(
        baby,
        instructions,
        treatments,
        exams,
        new Date().toISOString(),
      );
      renderReportToPdf(content).save(fileName(baby.name, "seguimiento"));
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader title="Reportes" />

      <p className="text-text-secondary text-sm">
        Genera un PDF para llevar a la consulta o guardar. Todo se genera en este
        dispositivo — nunca se sube a ningún servidor.
      </p>

      {error ? <p className="text-coral text-sm font-semibold">{error}</p> : null}

      <ul className="flex flex-col gap-3">
        <ReportCard
          icon={Stethoscope}
          title="Resumen para consulta"
          description="Registrado, indicado por profesionales y síntomas a comentar desde la última consulta."
          pending={generating === "consultation"}
          disabled={!baby}
          onGenerate={generateConsultationReport}
        />
        <ReportCard
          icon={TrendingUp}
          title="Crecimiento"
          description="Curva de peso y tabla completa de mediciones."
          pending={generating === "growth"}
          disabled={!baby}
          onGenerate={generateGrowthReport}
        />
        <ReportCard
          icon={Ruler}
          title="Seguimiento"
          description="Tratamientos, indicaciones y exámenes pendientes vs. completados."
          pending={generating === "followup"}
          disabled={!baby}
          onGenerate={generateFollowupReport}
        />
      </ul>
    </div>
  );
}

function fileName(babyName: string, kind: string): string {
  const date = new Date().toISOString().slice(0, 10);
  const slug = babyName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `sammy-${kind}-${slug}-${date}.pdf`;
}

function ReportCard({
  icon: Icon,
  title,
  description,
  pending,
  disabled,
  onGenerate,
}: {
  icon: typeof Stethoscope;
  title: string;
  description: string;
  pending: boolean;
  disabled: boolean;
  onGenerate: () => void;
}) {
  return (
    <li className="bg-surface shadow-sammy flex items-center gap-3 rounded-lg p-4">
      <div className="bg-green/15 flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
        <Icon className="text-green h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-text-primary text-sm font-bold">{title}</p>
        <p className="text-text-secondary text-xs">{description}</p>
      </div>
      <button
        type="button"
        onClick={onGenerate}
        disabled={pending || disabled}
        aria-label={`Descargar ${title}`}
        className="bg-teal flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white disabled:opacity-50"
      >
        <FileDown className="h-4 w-4" />
      </button>
    </li>
  );
}
