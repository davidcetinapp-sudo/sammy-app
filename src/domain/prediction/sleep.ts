import {
  confidenceFrom,
  dataLevelFor,
  interquartileRange,
  median,
  type DataLevel,
} from "./stats";

/**
 * Motor de predicción de sueño (sección 12 del master doc).
 * Determinístico/estadístico — NUNCA un LLM para el cálculo en sí
 * (docs/AI_SAFETY.md). Nunca se presenta como recomendación médica.
 */

export interface CompletedSleepSession {
  startedAt: string;
  endedAt: string;
  kind: "nap" | "night";
}

export interface SleepPredictionInput {
  /** Sesiones ya finalizadas, cualquier orden. Se recomienda 7–30 días. */
  completedSessions: CompletedSleepSession[];
  now: Date;
  /** Si el bebé está durmiendo ahora mismo, se predice la hora de despertar en vez de la próxima siesta. */
  activeSession?: { startedAt: string; kind: "nap" | "night" } | null;
}

export type SleepPredictionKind = "next_sleep_start" | "wake_up";

export interface SleepPrediction {
  kind: SleepPredictionKind;
  windowStart: string;
  windowEnd: string;
  confidence: number;
  dataLevel: DataLevel;
  explanation: string;
  sampleSize: number;
}

const MIN_SAMPLES_FOR_PREDICTION = 2;
const WINDOW_HALF_WIDTH_MIN = 15;

/**
 * Devuelve `null` cuando no hay evidencia suficiente para arriesgar una
 * predicción (mejor no mostrar nada que inventar una ventana sin base
 * — sección 12: "nivel de datos: insuficiente").
 */
export function predictNextSleepEvent(
  input: SleepPredictionInput,
): SleepPrediction | null {
  const completed = input.completedSessions
    .filter((s) => s.endedAt)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));

  if (input.activeSession) {
    return predictWakeUp(input.activeSession, completed);
  }

  return predictNextSleepStart(completed, input.now);
}

function predictWakeUp(
  activeSession: { startedAt: string; kind: "nap" | "night" },
  completed: CompletedSleepSession[],
): SleepPrediction | null {
  const sameKindDurations = completed
    .filter((s) => s.kind === activeSession.kind)
    .map((s) => minutesBetween(s.startedAt, s.endedAt));

  if (sameKindDurations.length < MIN_SAMPLES_FOR_PREDICTION) return null;

  const typicalDuration = median(sameKindDurations);
  const spread = interquartileRange(sameKindDurations);
  const predictedWakeAt = addMinutes(activeSession.startedAt, typicalDuration);

  return {
    kind: "wake_up",
    windowStart: addMinutes(predictedWakeAt, -WINDOW_HALF_WIDTH_MIN).toISOString(),
    windowEnd: addMinutes(predictedWakeAt, WINDOW_HALF_WIDTH_MIN).toISOString(),
    confidence: confidenceFrom(sameKindDurations.length, typicalDuration, spread),
    dataLevel: dataLevelFor(sameKindDurations.length),
    explanation:
      activeSession.kind === "night"
        ? `Basado en ${sameKindDurations.length} noches registradas.`
        : `Basado en ${sameKindDurations.length} siestas registradas.`,
    sampleSize: sameKindDurations.length,
  };
}

function predictNextSleepStart(
  completed: CompletedSleepSession[],
  now: Date,
): SleepPrediction | null {
  if (completed.length === 0) return null;

  // Ventanas de vigilia: minutos entre el fin de un sueño y el inicio del siguiente.
  const wakeWindows: number[] = [];
  for (let i = 1; i < completed.length; i++) {
    const prev = completed[i - 1];
    const curr = completed[i];
    if (!prev || !curr) continue;
    const gapMin = minutesBetween(prev.endedAt, curr.startedAt);
    // Ignora huecos absurdos (>18h) — probablemente registros no consecutivos de días distintos sin siesta intermedia.
    if (gapMin > 0 && gapMin < 18 * 60) wakeWindows.push(gapMin);
  }

  if (wakeWindows.length < MIN_SAMPLES_FOR_PREDICTION) return null;

  const lastSession = completed[completed.length - 1];
  if (!lastSession) return null;

  const typicalWakeWindow = median(wakeWindows);
  const spread = interquartileRange(wakeWindows);
  const predictedStart = addMinutes(lastSession.endedAt, typicalWakeWindow);

  // Si la ventana predicha ya pasó hace mucho, no tiene sentido mostrarla como "próxima".
  if (predictedStart.getTime() < now.getTime() - 3 * 60 * 60 * 1000) return null;

  return {
    kind: "next_sleep_start",
    windowStart: addMinutes(predictedStart, -WINDOW_HALF_WIDTH_MIN).toISOString(),
    windowEnd: addMinutes(predictedStart, WINDOW_HALF_WIDTH_MIN).toISOString(),
    confidence: confidenceFrom(wakeWindows.length, typicalWakeWindow, spread),
    dataLevel: dataLevelFor(wakeWindows.length),
    explanation: `Basado en ${wakeWindows.length} ventanas de vigilia recientes.`,
    sampleSize: wakeWindows.length,
  };
}

function minutesBetween(startIso: string, endIso: string): number {
  return Math.max(
    0,
    (new Date(endIso).getTime() - new Date(startIso).getTime()) / 60_000,
  );
}

function addMinutes(iso: string | Date, minutes: number): Date {
  const base = typeof iso === "string" ? new Date(iso) : iso;
  return new Date(base.getTime() + minutes * 60_000);
}
