import { cn } from "@/lib/cn";
import type { UrgencyBucket } from "@/domain/priority/priority-engine";

/**
 * Compartido entre `/today` ("Importante hoy") y `/reminders` (M7) —
 * antes vivía duplicado en `today/page.tsx`; una sola fuente de verdad
 * para que ambas superficies del Centro de Prioridades luzcan igual.
 */
export const URGENCY_LABEL: Record<UrgencyBucket, string> = {
  now: "Ahora",
  today: "Hoy",
  upcoming: "Próximo",
  overdue: "Vencido",
};

const URGENCY_CLASSES: Record<UrgencyBucket, string> = {
  now: "bg-coral/15 text-coral",
  today: "bg-amber/15 text-amber",
  upcoming: "bg-surface-muted text-text-secondary",
  overdue: "bg-coral/20 text-coral",
};

export function UrgencyPill({ bucket }: { bucket: UrgencyBucket }) {
  return (
    <span
      className={cn(
        "rounded-pill shrink-0 px-2.5 py-1 text-xs font-bold",
        URGENCY_CLASSES[bucket],
      )}
    >
      {URGENCY_LABEL[bucket]}
    </span>
  );
}
