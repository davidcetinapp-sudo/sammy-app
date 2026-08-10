/**
 * Motor de prioridades / "Centro de Prioridades" (sección 32 y 55 del
 * master doc). Determinístico y explicable — nunca usa el score para
 * inventar gravedad clínica; solo ordena qué mostrar primero.
 *
 * priority = urgency + medicalSourceWeight + overdueWeight
 *          + userPinnedWeight - notificationFatiguePenalty
 *
 * `userPinnedWeight` y `notificationFatiguePenalty` quedan en 0 hasta
 * que existan las features correspondientes (fijar manualmente / M7
 * "evitar sobre-notificar") — se documentan explícitamente para no
 * fingir una señal que todavía no existe.
 */

export type UrgencyBucket = "now" | "today" | "upcoming" | "overdue";

export interface PriorityInput {
  id: string;
  title: string;
  dueAt: string;
  /** Preferencia declarada por el usuario/sistema al crear el recordatorio. */
  declaredPriority: "silent" | "normal" | "important";
  /** Presencia de `sourceId` (indicación médica confirmada) — ver docs/DATA_MODEL.md, Provenance. */
  hasMedicalSource: boolean;
}

export interface PrioritizedItem extends PriorityInput {
  score: number;
  urgencyBucket: UrgencyBucket;
}

const NOW_WINDOW_MIN = 60;
const TODAY_WINDOW_HOURS = 24;

export function urgencyBucketFor(dueAt: string, now: Date): UrgencyBucket {
  const diffMin = (new Date(dueAt).getTime() - now.getTime()) / 60_000;
  if (diffMin < 0) return "overdue";
  if (diffMin <= NOW_WINDOW_MIN) return "now";
  if (diffMin <= TODAY_WINDOW_HOURS * 60) return "today";
  return "upcoming";
}

function urgencyScore(dueAt: string, now: Date): number {
  const diffHours = (new Date(dueAt).getTime() - now.getTime()) / (60 * 60_000);
  if (diffHours < 0) return 0; // el overdueWeight ya lo cubre aparte
  // Decae de 10 (ahora) a ~0 conforme faltan más de 72h.
  return Math.max(0, 10 - diffHours / 7.2);
}

function overdueWeight(dueAt: string, now: Date): number {
  const overdueHours = (now.getTime() - new Date(dueAt).getTime()) / (60 * 60_000);
  if (overdueHours <= 0) return 0;
  // Un recordatorio vencido pesa más cuanto más tiempo lleva vencido, con techo.
  return Math.min(8, 3 + overdueHours / 12);
}

function declaredPriorityWeight(priority: PriorityInput["declaredPriority"]): number {
  switch (priority) {
    case "important":
      return 4;
    case "normal":
      return 1;
    case "silent":
      return 0;
  }
}

const MEDICAL_SOURCE_WEIGHT = 3;
const USER_PINNED_WEIGHT = 0; // TODO(M8+): fijar manualmente desde la UI.
const NOTIFICATION_FATIGUE_PENALTY = 0; // TODO(M7): penalizar tipos repetidos en poco tiempo.

export function prioritize(
  items: PriorityInput[],
  now: Date = new Date(),
): PrioritizedItem[] {
  return items
    .map((item) => {
      const bucket = urgencyBucketFor(item.dueAt, now);
      const score =
        urgencyScore(item.dueAt, now) +
        (item.hasMedicalSource ? MEDICAL_SOURCE_WEIGHT : 0) +
        overdueWeight(item.dueAt, now) +
        declaredPriorityWeight(item.declaredPriority) +
        USER_PINNED_WEIGHT -
        NOTIFICATION_FATIGUE_PENALTY;
      return { ...item, score, urgencyBucket: bucket };
    })
    .sort((a, b) => b.score - a.score);
}
