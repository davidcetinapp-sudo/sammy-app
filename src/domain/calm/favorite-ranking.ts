import type { CalmSessionRecord } from "@/db/schema";
import type { CalmSoundId } from "./sound-library";

/**
 * "Aprendizaje de sonidos" (sección 37 del master doc): después de
 * suficiente feedback ("¿te ayudó?"), ordenar los sonidos por
 * preferencia individual — determinístico, nunca una inferencia
 * médica ni una predicción de IA, solo una proporción sobre datos
 * reales que el usuario ya dio.
 */

export interface SoundStats {
  soundId: CalmSoundId;
  attempts: number;
  positiveResponses: number;
  /** `null` si todavía no hay suficiente feedback para que el ratio sea significativo. */
  helpfulRatio: number | null;
}

const MIN_FEEDBACK_FOR_RATIO = 2;

export function computeSoundStats(sessions: CalmSessionRecord[]): SoundStats[] {
  const bySound = new Map<string, CalmSessionRecord[]>();
  for (const session of sessions) {
    const list = bySound.get(session.soundId) ?? [];
    list.push(session);
    bySound.set(session.soundId, list);
  }

  return Array.from(bySound.entries()).map(([soundId, list]) => {
    const withFeedback = list.filter((s) => s.helped !== undefined);
    const positive = withFeedback.filter((s) => s.helped === true).length;
    return {
      soundId: soundId as CalmSoundId,
      attempts: list.length,
      positiveResponses: positive,
      helpfulRatio:
        withFeedback.length >= MIN_FEEDBACK_FOR_RATIO
          ? positive / withFeedback.length
          : null,
    };
  });
}

/** El sonido con mejor proporción de feedback positivo — `null` sin suficiente historial todavía. */
export function bestSound(stats: SoundStats[]): CalmSoundId | null {
  const ranked = stats
    .filter((s): s is SoundStats & { helpfulRatio: number } => s.helpfulRatio !== null)
    .sort((a, b) => b.helpfulRatio - a.helpfulRatio);
  return ranked[0]?.soundId ?? null;
}
