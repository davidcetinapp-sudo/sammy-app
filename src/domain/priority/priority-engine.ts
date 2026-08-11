/**
 * Motor de prioridades / "Centro de Prioridades" (sección 32 y 55 del
 * master doc). Determinístico y explicable — nunca usa el score para
 * inventar gravedad clínica; solo ordena qué mostrar primero.
 *
 * priority = urgency + medicalSourceWeight + overdueWeight
 *          + declaredPriorityWeight + userPinnedWeight
 *          - notificationFatiguePenalty
 *
 * `userPinnedWeight` (M8+): solo el Owner puede fijar manualmente un
 * recordatorio (`ReminderRecord.pinned`) desde el Centro de
 * Prioridades — un peso fijo, no acumulable, pensado para subir un
 * ítem por encima del ruido sin fingir urgencia clínica que no existe.
 * `notificationFatiguePenalty` (M7, "evitar
 * sobre-notificar" — sección 57): dentro de un mismo lote, el primer
 * pendiente de cada `type` no se penaliza, pero repetir el mismo tipo
 * varias veces sí — evita que 5 recordatorios de "medicación" entierren
 * todo lo demás en el Centro de Prioridades.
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
  /** Tipo de recordatorio — opcional, solo se usa para el fatigue penalty (sin tipo, nunca se penaliza). */
  type?: string;
  /** Fijado manualmente por el Owner — ver `USER_PINNED_WEIGHT`. */
  pinned?: boolean;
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
const USER_PINNED_WEIGHT = 5;
const FATIGUE_PENALTY_STEP = 2;
const FATIGUE_PENALTY_CAP = 6;

/**
 * Agrupa por `type` (sin tipo, cada ítem es su propio grupo de 1, sin
 * penalización). Dentro de cada grupo, el más próximo a vencer no se
 * penaliza — "evitar sobre-notificar" significa no repetir el mismo
 * tipo muchas veces seguidas, no esconder el primero.
 */
function computeFatiguePenalties(items: PriorityInput[]): Map<string, number> {
  const groups = new Map<string, PriorityInput[]>();
  for (const item of items) {
    const key = item.type ?? `__untyped__:${item.id}`;
    const group = groups.get(key) ?? [];
    group.push(item);
    groups.set(key, group);
  }

  const penalties = new Map<string, number>();
  for (const group of groups.values()) {
    const sorted = [...group].sort(
      (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime(),
    );
    sorted.forEach((item, index) => {
      penalties.set(item.id, Math.min(FATIGUE_PENALTY_CAP, index * FATIGUE_PENALTY_STEP));
    });
  }
  return penalties;
}

export function prioritize(
  items: PriorityInput[],
  now: Date = new Date(),
): PrioritizedItem[] {
  const fatiguePenalties = computeFatiguePenalties(items);
  return items
    .map((item) => {
      const bucket = urgencyBucketFor(item.dueAt, now);
      const score =
        urgencyScore(item.dueAt, now) +
        (item.hasMedicalSource ? MEDICAL_SOURCE_WEIGHT : 0) +
        overdueWeight(item.dueAt, now) +
        declaredPriorityWeight(item.declaredPriority) +
        (item.pinned ? USER_PINNED_WEIGHT : 0) -
        (fatiguePenalties.get(item.id) ?? 0);
      return { ...item, score, urgencyBucket: bucket };
    })
    .sort((a, b) => b.score - a.score);
}
