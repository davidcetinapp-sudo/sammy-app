import type {
  DiaperEventRecord,
  FeedingSessionRecord,
  NoteEventRecord,
  PumpingSessionRecord,
  SleepSessionRecord,
  SymptomEventRecord,
} from "@/db/schema";

/**
 * Vista unificada de timeline (sección 33 del master doc). Vive en
 * `src/domain/` porque es lógica pura: toma records ya cargados y los
 * normaliza a un shape común con un único timestamp para ordenar/
 * agrupar — no toca Dexie ni React (docs/ARCHITECTURE.md).
 */
export type TimelineItem =
  | { kind: "sleep"; at: string; record: SleepSessionRecord }
  | { kind: "feeding"; at: string; record: FeedingSessionRecord }
  | { kind: "diaper"; at: string; record: DiaperEventRecord }
  | { kind: "pumping"; at: string; record: PumpingSessionRecord }
  | { kind: "symptom"; at: string; record: SymptomEventRecord }
  | { kind: "note"; at: string; record: NoteEventRecord };

export type TimelineFilter = TimelineItem["kind"] | "all";

export interface TimelineDayGroup {
  /** Fecha `yyyy-MM-dd` en la zona horaria local del navegador. */
  dateKey: string;
  items: TimelineItem[];
}
