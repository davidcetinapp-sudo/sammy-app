/**
 * Progreso de un tratamiento ("Día X de Y", sección 22 del master
 * doc). Puramente informativo: cuenta días transcurridos desde
 * `startedAt` (aritmética de fechas, no una decisión médica) y, si
 * `durationText` sigue el patrón común "N días"/"N dias"/"Nd" que el
 * propio cuidador escribió, muestra también el total declarado. Si el
 * texto no sigue ese patrón, se omite el total en vez de adivinar —
 * SAMMY nunca infiere una duración que el usuario no escribió
 * explícitamente.
 */
export function currentTreatmentDay(startedAt: string, now: Date = new Date()): number {
  const diffDays = Math.floor(
    (now.getTime() - new Date(startedAt).getTime()) / (24 * 60 * 60_000),
  );
  return Math.max(1, diffDays + 1);
}

export function parseDurationDays(durationText: string | undefined): number | null {
  if (!durationText) return null;
  const match = durationText.match(/(\d+)\s*d[ií]as?\b|(\d+)\s*d\b/i);
  if (!match) return null;
  const value = Number(match[1] ?? match[2]);
  return Number.isFinite(value) && value > 0 ? value : null;
}
