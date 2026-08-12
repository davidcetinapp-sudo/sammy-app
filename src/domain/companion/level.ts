/**
 * Nivel/XP del acompañante — "puramente cosmético" (sección 39 del
 * master doc, textual). No desbloquea nada, no afecta ninguna otra
 * parte de la app; es solo una forma amable de reflejar constancia.
 * Fórmula simple y determinística a propósito: mismo input, mismo
 * nivel, siempre — nada de aleatoriedad ni de servidor.
 */
const XP_PER_ACHIEVEMENT = 50;
const XP_PER_ACTIVE_DAY = 10;
const XP_PER_LEVEL = 100;

export function computeXp(unlockedAchievements: number, activeDays: number): number {
  return unlockedAchievements * XP_PER_ACHIEVEMENT + activeDays * XP_PER_ACTIVE_DAY;
}

export interface LevelProgress {
  level: number;
  xp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
}

export function computeLevel(xp: number): LevelProgress {
  const safeXp = Math.max(0, xp);
  return {
    level: Math.floor(safeXp / XP_PER_LEVEL) + 1,
    xp: safeXp,
    xpIntoLevel: safeXp % XP_PER_LEVEL,
    xpForNextLevel: XP_PER_LEVEL,
  };
}
