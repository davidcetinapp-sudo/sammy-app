import { Moon, Milk, Baby, Droplets, Thermometer, NotebookPen } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { TimelineItem } from "@/domain/timeline/types";

const KIND_META: Record<
  TimelineItem["kind"],
  { icon: LucideIcon; accent: string; label: string }
> = {
  sleep: { icon: Moon, accent: "text-purple", label: "Sueño" },
  feeding: { icon: Milk, accent: "text-blue", label: "Alimentación" },
  diaper: { icon: Baby, accent: "text-amber", label: "Pañal" },
  pumping: { icon: Droplets, accent: "text-teal", label: "Extracción" },
  symptom: { icon: Thermometer, accent: "text-coral", label: "Síntoma" },
  note: { icon: NotebookPen, accent: "text-teal", label: "Nota" },
};

function describe(item: TimelineItem): string {
  switch (item.kind) {
    case "sleep": {
      const kindLabel = item.record.kind === "night" ? "Sueño nocturno" : "Siesta";
      if (!item.record.endedAt) return `${kindLabel} — en curso`;
      const minutes = Math.max(
        0,
        Math.round(
          (new Date(item.record.endedAt).getTime() -
            new Date(item.record.startedAt).getTime()) /
            60_000,
        ),
      );
      return `${kindLabel} — ${formatMinutes(minutes)}`;
    }
    case "feeding": {
      if (item.record.method === "breastfeeding") {
        const side = item.record.side === "left" ? "izquierda" : "derecha";
        return `Lactancia — lado ${side}`;
      }
      if (item.record.method === "bottle") {
        const content =
          item.record.bottleContent === "formula"
            ? "fórmula"
            : item.record.bottleContent === "other"
              ? "otro"
              : "leche materna";
        return `Biberón — ${content}${item.record.amountMl ? ` (${item.record.amountMl} ml)` : ""}`;
      }
      return `Alimentación complementaria${item.record.food ? ` — ${item.record.food}` : ""}`;
    }
    case "diaper": {
      const labels = { wet: "Mojado", dirty: "Deposición", mixed: "Mixto" } as const;
      return labels[item.record.type];
    }
    case "pumping": {
      const side =
        item.record.side === "both"
          ? "ambos lados"
          : item.record.side === "left"
            ? "izquierda"
            : "derecha";
      return `Extracción — ${side}${item.record.amountMl ? ` (${item.record.amountMl} ml)` : ""}`;
    }
    case "symptom": {
      const labels: Record<string, string> = {
        temperature: "Temperatura",
        cough: "Tos",
        vomit: "Vómito",
        congestion: "Congestión",
        rash: "Erupción",
        unusual_stool: "Deposición inusual",
        unusual_crying: "Llanto inusual",
        accident: "Accidente/evento",
        other: "Otro síntoma",
      };
      const base = labels[item.record.type] ?? "Síntoma";
      return item.record.type === "temperature" && item.record.temperatureC
        ? `${base} — ${item.record.temperatureC}°C`
        : base;
    }
    case "note":
      return item.record.text;
  }
}

function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return `${hours} h ${rest} min`;
}

export function TimelineItemView({ item }: { item: TimelineItem }) {
  const meta = KIND_META[item.kind];
  const Icon = meta.icon;
  const time = new Date(item.at).toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <li className="border-border flex items-start gap-3 border-b py-3 last:border-b-0">
      <span className="text-text-secondary mt-0.5 text-xs font-semibold tabular-nums">
        {time}
      </span>
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.accent}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-text-primary text-sm font-semibold">{meta.label}</p>
        <p className="text-text-secondary truncate text-sm">{describe(item)}</p>
      </div>
    </li>
  );
}
