import type { TimelineItem } from "./types";

export interface TodayStats {
  sleepMinutes: number;
  feedingCount: number;
  diaperCount: number;
  pumpingCount: number;
}

function isSameLocalDay(isoString: string, reference: Date): boolean {
  const date = new Date(isoString);
  return (
    date.getFullYear() === reference.getFullYear() &&
    date.getMonth() === reference.getMonth() &&
    date.getDate() === reference.getDate()
  );
}

/**
 * Resumen determinístico del día (sección 34 del master doc: "usar
 * reglas determinísticas primero"). Pura — sin IO, sin `Date.now()`
 * interno — para poder testear con una fecha de referencia fija.
 */
export function computeTodayStats(
  items: TimelineItem[],
  now: Date = new Date(),
): TodayStats {
  const stats: TodayStats = {
    sleepMinutes: 0,
    feedingCount: 0,
    diaperCount: 0,
    pumpingCount: 0,
  };

  for (const item of items) {
    if (!isSameLocalDay(item.at, now)) continue;

    switch (item.kind) {
      case "sleep": {
        const end = item.record.endedAt ? new Date(item.record.endedAt) : now;
        const start = new Date(item.record.startedAt);
        stats.sleepMinutes += Math.max(
          0,
          Math.round((end.getTime() - start.getTime()) / 60_000),
        );
        break;
      }
      case "feeding":
        stats.feedingCount++;
        break;
      case "diaper":
        stats.diaperCount++;
        break;
      case "pumping":
        stats.pumpingCount++;
        break;
      default:
        break;
    }
  }

  return stats;
}
