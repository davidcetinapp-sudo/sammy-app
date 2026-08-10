import type {
  SleepSessionRecord,
  FeedingSessionRecord,
  DiaperEventRecord,
  SymptomEventRecord,
  GrowthMeasurementRecord,
  TreatmentRecord,
  MedicalInstructionRecord,
  ExamRecord,
} from "@/db/schema";

/**
 * Resumen para consulta (sección 34/68 del master doc, mismo patrón
 * que `domain/summary/daily-summary.ts` de M4): reglas determinísticas
 * primero, sin ningún llamado a IA. Separa exactamente lo que pide el
 * prompt de sección 68 — 1) registrado, 2) indicado por profesionales,
 * 3) tendencias — para que una narrativa de IA (opcional, futura) solo
 * redacte esto en prosa sin poder inventar datos nuevos.
 */

export interface ConsultationSummaryInput {
  periodStart: string;
  periodEnd: string;
  sleepSessions: SleepSessionRecord[];
  feedingSessions: FeedingSessionRecord[];
  diaperEvents: DiaperEventRecord[];
  symptomEvents: SymptomEventRecord[];
  growthMeasurements: GrowthMeasurementRecord[];
  activeTreatments: TreatmentRecord[];
  pendingInstructions: MedicalInstructionRecord[];
  pendingExams: ExamRecord[];
}

export interface ConsultationSummary {
  periodStart: string;
  periodEnd: string;
  registered: {
    sleepSessionsCount: number;
    totalSleepMinutes: number;
    feedingSessionsCount: number;
    diaperEventsCount: number;
    symptomEventsCount: number;
    latestGrowth: GrowthMeasurementRecord | null;
  };
  indicated: {
    activeTreatments: TreatmentRecord[];
    pendingInstructions: MedicalInstructionRecord[];
    pendingExams: ExamRecord[];
  };
  /** Síntomas moderados/severos del periodo — para no enterrarlos entre los leves. */
  notableSymptoms: SymptomEventRecord[];
}

export function buildConsultationSummary(
  input: ConsultationSummaryInput,
): ConsultationSummary {
  const totalSleepMinutes = input.sleepSessions.reduce((sum, session) => {
    if (!session.endedAt) return sum;
    const minutes =
      (new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime()) /
      60_000;
    return sum + Math.max(0, minutes);
  }, 0);

  const latestGrowth =
    [...input.growthMeasurements].sort((a, b) =>
      b.measuredAt.localeCompare(a.measuredAt),
    )[0] ?? null;

  const notableSymptoms = input.symptomEvents.filter(
    (s) => s.severity === "moderate" || s.severity === "severe",
  );

  return {
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    registered: {
      sleepSessionsCount: input.sleepSessions.length,
      totalSleepMinutes: Math.round(totalSleepMinutes),
      feedingSessionsCount: input.feedingSessions.length,
      diaperEventsCount: input.diaperEvents.length,
      symptomEventsCount: input.symptomEvents.length,
      latestGrowth,
    },
    indicated: {
      activeTreatments: input.activeTreatments,
      pendingInstructions: input.pendingInstructions,
      pendingExams: input.pendingExams,
    },
    notableSymptoms,
  };
}
