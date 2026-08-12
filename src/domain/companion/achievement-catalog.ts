/**
 * Catálogo de logros del acompañante (sección 39 del master doc:
 * "ACOMPAÑANTE / GAMIFICACIÓN"). Gamificación discreta a propósito —
 * cada logro es un reconocimiento positivo, permanente una vez
 * desbloqueado (nunca se revoca, nunca hay una "racha rota" que
 * mostrar): el master doc pide explícitamente "sin castigar al
 * usuario" y "sin rachas que generen culpa". Nunca incluye nada sobre
 * administración de medicamentos ("nunca gamificar administración de
 * medicamentos como si fuera un juego infantil").
 */
export type AchievementKey = "first_entry" | "week_streak" | "all_caught_up" | "explorer";

export interface AchievementDefinition {
  key: AchievementKey;
  label: string;
  description: string;
}

export const ACHIEVEMENT_CATALOG: AchievementDefinition[] = [
  {
    key: "first_entry",
    label: "Primer registro",
    description: "Registraste tu primer momento con SAMMY.",
  },
  {
    key: "week_streak",
    label: "7 días seguidos",
    description: "Registraste algo durante 7 días seguidos.",
  },
  {
    key: "all_caught_up",
    label: "Todo al día",
    description: "No tienes ningún pendiente esperando.",
  },
  {
    key: "explorer",
    label: "Gran explorador",
    description: "Probaste 6 o más tipos distintos de registro.",
  },
];

export function achievementLabel(key: string): string {
  return ACHIEVEMENT_CATALOG.find((a) => a.key === key)?.label ?? key;
}
