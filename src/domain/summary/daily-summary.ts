import type { TodayStats } from "@/domain/timeline/today-stats";
import type { SleepPrediction } from "@/domain/prediction/sleep";
import type { FeedingPrediction } from "@/domain/prediction/feeding";

/**
 * Resumen diario (sección 34 del master doc): "usar reglas
 * determinísticas primero". Este módulo solo compone datos ya
 * calculados por otros motores puros — no inventa nada, y separa
 * explícitamente Registrado / Indicado / Estimado (sección 3,
 * "Regla de procedencia de la información"). Una narrativa en
 * lenguaje natural es opcional y llega con el motor de IA (M6); nunca
 * reemplaza estos datos, solo los redacta.
 */

export interface PendingItemSummary {
  id: string;
  title: string;
  dueAt: string;
  hasMedicalSource: boolean;
}

export interface DailySummary {
  registered: {
    sleepMinutes: number;
    feedingCount: number;
    diaperCount: number;
    pumpingCount: number;
  };
  indicated: PendingItemSummary[];
  estimated: {
    nextSleep: SleepPrediction | null;
    nextFeeding: FeedingPrediction | null;
  };
}

export function buildDailySummary(
  stats: TodayStats,
  pendingItems: PendingItemSummary[],
  predictions: {
    nextSleep: SleepPrediction | null;
    nextFeeding: FeedingPrediction | null;
  },
): DailySummary {
  return {
    registered: {
      sleepMinutes: stats.sleepMinutes,
      feedingCount: stats.feedingCount,
      diaperCount: stats.diaperCount,
      pumpingCount: stats.pumpingCount,
    },
    // Solo lo que viene de una fuente médica confirmada cuenta como
    // "indicado" — el resto de pendientes son organizativos, no
    // indicaciones profesionales (sección 3 del master doc).
    indicated: pendingItems.filter((item) => item.hasMedicalSource),
    estimated: predictions,
  };
}
