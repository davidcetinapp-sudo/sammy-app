import type {
  DiaperEventRecord,
  FeedingSessionRecord,
  NoteEventRecord,
  PumpingSessionRecord,
  SleepSessionRecord,
  SymptomEventRecord,
} from "@/db/schema";
import type { TimelineDayGroup, TimelineFilter, TimelineItem } from "./types";

export interface TimelineSources {
  sleepSessions: SleepSessionRecord[];
  feedingSessions: FeedingSessionRecord[];
  diaperEvents: DiaperEventRecord[];
  pumpingSessions: PumpingSessionRecord[];
  symptomEvents: SymptomEventRecord[];
  notes: NoteEventRecord[];
}

/** Ordena más reciente primero, usando `startedAt`/`occurredAt` según el tipo. */
export function buildTimeline(sources: TimelineSources): TimelineItem[] {
  const items: TimelineItem[] = [
    ...sources.sleepSessions.map((record): TimelineItem => ({
      kind: "sleep",
      at: record.startedAt,
      record,
    })),
    ...sources.feedingSessions.map((record): TimelineItem => ({
      kind: "feeding",
      at: record.startedAt,
      record,
    })),
    ...sources.diaperEvents.map((record): TimelineItem => ({
      kind: "diaper",
      at: record.occurredAt,
      record,
    })),
    ...sources.pumpingSessions.map((record): TimelineItem => ({
      kind: "pumping",
      at: record.startedAt,
      record,
    })),
    ...sources.symptomEvents.map((record): TimelineItem => ({
      kind: "symptom",
      at: record.occurredAt,
      record,
    })),
    ...sources.notes.map((record): TimelineItem => ({
      kind: "note",
      at: record.occurredAt,
      record,
    })),
  ];

  return items.sort((a, b) => b.at.localeCompare(a.at));
}

export function filterTimeline(
  items: TimelineItem[],
  filter: TimelineFilter,
): TimelineItem[] {
  if (filter === "all") return items;
  return items.filter((item) => item.kind === filter);
}

/** Agrupa por día local (no UTC) — un evento a las 23:50 y otro a las
 * 00:10 del día siguiente deben caer en grupos distintos tal como el
 * usuario los percibe, no como UTC los cortaría. */
export function groupTimelineByDay(items: TimelineItem[]): TimelineDayGroup[] {
  const groups = new Map<string, TimelineItem[]>();

  for (const item of items) {
    const dateKey = toLocalDateKey(item.at);
    const existing = groups.get(dateKey);
    if (existing) {
      existing.push(item);
    } else {
      groups.set(dateKey, [item]);
    }
  }

  return Array.from(groups.entries())
    .map(([dateKey, groupItems]) => ({ dateKey, items: groupItems }))
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
}

function toLocalDateKey(isoString: string): string {
  const date = new Date(isoString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
