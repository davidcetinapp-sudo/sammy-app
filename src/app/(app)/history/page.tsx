"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useTimeline } from "@/features/history/use-timeline";
import { TimelineItemView } from "@/features/history/timeline-item-view";
import { filterTimeline, groupTimelineByDay } from "@/domain/timeline/build-timeline";
import type { TimelineFilter } from "@/domain/timeline/types";
import { cn } from "@/lib/cn";

const FILTERS: { value: TimelineFilter; label: string }[] = [
  { value: "all", label: "Todo" },
  { value: "sleep", label: "Sueño" },
  { value: "feeding", label: "Alimentación" },
  { value: "diaper", label: "Pañales" },
  { value: "pumping", label: "Extracción" },
  { value: "symptom", label: "Síntomas" },
  { value: "note", label: "Notas" },
];

/**
 * Historia/timeline (sección 33 del master doc): todos los eventos de
 * rutina, agrupados por día, con filtro por categoría.
 */
export default function HistoryPage() {
  const baby = usePrimaryBaby();
  const items = useTimeline(baby?.id);
  const [filter, setFilter] = useState<TimelineFilter>("all");

  const groups = useMemo(() => {
    if (!items) return undefined;
    return groupTimelineByDay(filterTimeline(items, filter));
  }, [items, filter]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-text-primary text-xl font-extrabold">Historia</h1>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFilter(f.value)}
            className={cn(
              "rounded-pill shrink-0 px-3.5 py-1.5 text-sm font-semibold",
              filter === f.value
                ? "bg-teal text-white"
                : "bg-surface-muted text-text-secondary",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {groups === undefined ? (
        <div className="flex flex-col gap-3" aria-busy="true" aria-label="Cargando">
          <div className="bg-surface-muted h-16 animate-pulse rounded-lg motion-reduce:animate-none" />
          <div className="bg-surface-muted h-16 animate-pulse rounded-lg motion-reduce:animate-none" />
        </div>
      ) : groups.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
          <Image
            src="/mascots/sammy-reminders.png"
            alt=""
            width={96}
            height={96}
            className="rounded-2xl"
          />
          <p className="text-text-secondary max-w-xs">
            {filter === "all"
              ? "Aquí verás la línea de tiempo de sueño, alimentación, pañales, salud y más, agrupada por día. Todavía no hay eventos registrados."
              : "No hay eventos de esta categoría todavía."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map((group) => (
            <section key={group.dateKey}>
              <h2 className="text-text-secondary mb-1 text-sm font-bold">
                {formatDayHeading(group.dateKey)}
              </h2>
              <ul className="bg-surface shadow-sammy rounded-lg px-3">
                {group.items.map((item) => (
                  <TimelineItemView key={`${item.kind}-${item.record.id}`} item={item} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function formatDayHeading(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year ?? 2026, (month ?? 1) - 1, day ?? 1);
  const today = new Date();
  const isToday = date.toDateString() === today.toDateString();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();

  if (isToday) return "Hoy";
  if (isYesterday) return "Ayer";
  return date.toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}
