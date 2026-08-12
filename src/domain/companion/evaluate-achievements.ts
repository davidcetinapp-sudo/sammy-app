import type { AchievementKey } from "./achievement-catalog";

/**
 * Señales agregadas de actividad de un bebé — calculadas por
 * `src/features/companion/use-companion.ts` a partir de los
 * repositorios reales (nunca toca Dexie directo, ver
 * docs/ARCHITECTURE.md). Lógica pura, sin IO, testeable sin mocks.
 */
export interface AchievementSignals {
  totalEntries: number;
  /** Fechas únicas `yyyy-MM-dd` (zona local) con al menos un registro. */
  daysWithActivity: string[];
  /** Cuántas de las 12 categorías de Registrar se usaron al menos una vez. */
  distinctCategoriesUsed: number;
  /** TODOS los recordatorios que existieron alguna vez, completados o no. */
  totalReminders: number;
  pendingReminders: number;
}

const WEEK_STREAK_LENGTH = 7;
const EXPLORER_THRESHOLD = 6;

/**
 * Evalúa qué logros deberían estar desbloqueados dado el estado
 * ACTUAL de actividad — nunca revoca uno que ya se desbloqueó antes
 * (eso lo garantiza `unlockAchievement()`, no esta función: una vez
 * unlocked, un logro es permanente sin importar que la racha se corte
 * después — "sin rachas que generen culpa").
 */
export function evaluateAchievements(signals: AchievementSignals): AchievementKey[] {
  const unlocked: AchievementKey[] = [];

  if (signals.totalEntries >= 1) unlocked.push("first_entry");
  if (hasConsecutiveDays(signals.daysWithActivity, WEEK_STREAK_LENGTH)) {
    unlocked.push("week_streak");
  }
  // Bug real encontrado en vivo (E2E en mobile-safari, no en teoría):
  // exigir solo `pendingReminders === 0` se cumple trivialmente para
  // CUALQUIER usuario nuevo que nunca tuvo un recordatorio — "cero
  // pendientes porque nunca existió ninguno" no es lo mismo que
  // "te pusiste al día de verdad". Ahora exige que haya existido al
  // menos un recordatorio alguna vez.
  if (signals.totalReminders > 0 && signals.pendingReminders === 0) {
    unlocked.push("all_caught_up");
  }
  if (signals.distinctCategoriesUsed >= EXPLORER_THRESHOLD) unlocked.push("explorer");

  return unlocked;
}

/** ¿Existe alguna racha de `length` días consecutivos dentro de `days`? */
function hasConsecutiveDays(days: string[], length: number): boolean {
  const sorted = Array.from(new Set(days)).sort();
  if (sorted.length < length) return false;

  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const diffDays = daysBetween(sorted[i - 1]!, sorted[i]!);
    run = diffDays === 1 ? run + 1 : 1;
    if (run >= length) return true;
  }
  return false;
}

function daysBetween(a: string, b: string): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((Date.parse(b) - Date.parse(a)) / msPerDay);
}
