import {
  confidenceFrom,
  dataLevelFor,
  interquartileRange,
  median,
  type DataLevel,
} from "./stats";

/**
 * Patrones de alimentación (sección 13 del master doc: "intervalos
 * promedio, próxima alimentación probable — sin recomendaciones
 * nutricionales clínicas"). Determinístico, igual que
 * `src/domain/prediction/sleep.ts`.
 */
export interface FeedingEvent {
  startedAt: string;
}

export interface FeedingPrediction {
  windowStart: string;
  windowEnd: string;
  confidence: number;
  dataLevel: DataLevel;
  explanation: string;
  sampleSize: number;
  averageIntervalMinutes: number;
}

const MIN_SAMPLES = 2;
const WINDOW_HALF_WIDTH_MIN = 20;

export function predictNextFeeding(
  events: FeedingEvent[],
  now: Date,
): FeedingPrediction | null {
  const sorted = [...events].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  if (sorted.length < MIN_SAMPLES + 1) return null;

  const intervals: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (!prev || !curr) continue;
    const minutes =
      (new Date(curr.startedAt).getTime() - new Date(prev.startedAt).getTime()) / 60_000;
    // Ignora intervalos absurdos (>12h) — probablemente hueco de registro, no patrón real.
    if (minutes > 0 && minutes < 12 * 60) intervals.push(minutes);
  }

  if (intervals.length < MIN_SAMPLES) return null;

  const typicalInterval = median(intervals);
  const spread = interquartileRange(intervals);
  const last = sorted[sorted.length - 1];
  if (!last) return null;

  const predictedAt = new Date(
    new Date(last.startedAt).getTime() + typicalInterval * 60_000,
  );

  if (predictedAt.getTime() < now.getTime() - 3 * 60 * 60 * 1000) return null;

  return {
    windowStart: new Date(
      predictedAt.getTime() - WINDOW_HALF_WIDTH_MIN * 60_000,
    ).toISOString(),
    windowEnd: new Date(
      predictedAt.getTime() + WINDOW_HALF_WIDTH_MIN * 60_000,
    ).toISOString(),
    confidence: confidenceFrom(intervals.length, typicalInterval, spread),
    dataLevel: dataLevelFor(intervals.length),
    explanation: `Basado en ${intervals.length} intervalos recientes entre alimentaciones.`,
    sampleSize: intervals.length,
    averageIntervalMinutes: Math.round(typicalInterval),
  };
}
