"use client";

import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useTimeline } from "@/features/history/use-timeline";
import { useActiveSleepSession } from "@/features/sleep/use-active-sleep-session";
import { useSleepPrediction } from "@/features/prediction/use-sleep-prediction";
import { useFeedingPrediction } from "@/features/prediction/use-feeding-prediction";
import { usePrioritizedReminders } from "@/features/priority/use-prioritized-reminders";
import { computeTodayStats } from "@/domain/timeline/today-stats";
import { buildDailySummary } from "@/domain/summary/daily-summary";
import { UrgencyPill } from "@/features/priority/urgency-pill";

/**
 * Resumen del día (M4-P1-a, sección 34 del master doc): la única
 * pantalla que arma `buildDailySummary()` — el motor existía y estaba
 * probado desde M4, pero sin una vista real que lo consumiera.
 * `/today` ya muestra piezas sueltas de lo mismo (predicción,
 * pendientes, stats); esta pantalla las junta en las tres categorías
 * de procedencia (sección 3): Registrado / Indicado / Estimado, cada
 * una etiquetada y nunca mezclada.
 */
export default function DailySummaryPage() {
  const baby = usePrimaryBaby();
  const items = useTimeline(baby?.id);
  const activeSleep = useActiveSleepSession(baby?.id);
  const sleepPrediction = useSleepPrediction(baby?.id, activeSleep);
  const feedingPrediction = useFeedingPrediction(baby?.id);
  const priorities = usePrioritizedReminders(baby?.id);

  const loading =
    items === undefined || priorities === undefined || sleepPrediction === undefined;

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <Header />
        <div className="bg-surface-muted h-64 animate-pulse rounded-lg motion-reduce:animate-none" />
      </div>
    );
  }

  const stats = computeTodayStats(items);
  const summary = buildDailySummary(
    stats,
    priorities.map((p) => ({
      id: p.id,
      title: p.title,
      dueAt: p.dueAt,
      hasMedicalSource: p.hasMedicalSource,
    })),
    { nextSleep: sleepPrediction, nextFeeding: feedingPrediction ?? null },
  );

  return (
    <div className="flex flex-col gap-5">
      <Header />

      <section className="bg-surface shadow-sammy flex flex-col gap-3 rounded-lg p-4">
        <SectionTitle
          label="Registrado"
          className="bg-teal/15 text-teal"
          description="Lo que ya pasó hoy, según lo que registraste."
        />
        <div className="grid grid-cols-4 gap-2 text-center">
          <StatTile
            label="Sueño"
            value={formatHoursMinutes(summary.registered.sleepMinutes)}
          />
          <StatTile
            label="Alimentaciones"
            value={String(summary.registered.feedingCount)}
          />
          <StatTile label="Pañales" value={String(summary.registered.diaperCount)} />
          <StatTile label="Extracción" value={String(summary.registered.pumpingCount)} />
        </div>
      </section>

      <section className="bg-surface shadow-sammy flex flex-col gap-3 rounded-lg p-4">
        <SectionTitle
          label="Indicado"
          className="bg-amber/15 text-amber"
          description="Pendientes con una indicación médica confirmada detrás."
        />
        {summary.indicated.length === 0 ? (
          <p className="text-text-secondary text-sm">
            No hay indicaciones médicas pendientes hoy.
          </p>
        ) : (
          <ul className="divide-border flex flex-col divide-y">
            {summary.indicated.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                <p className="text-text-primary truncate text-sm font-semibold">
                  {item.title}
                </p>
                <UrgencyPill
                  bucket={
                    priorities.find((p) => p.id === item.id)?.urgencyBucket ?? "upcoming"
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-surface shadow-sammy flex flex-col gap-3 rounded-lg p-4">
        <SectionTitle
          label="Estimado"
          className="bg-purple/15 text-purple"
          description="Predicciones de SAMMY — nunca una indicación médica."
        />
        {summary.estimated.nextSleep ? (
          <p className="text-text-primary text-sm">
            <strong>
              {summary.estimated.nextSleep.kind === "wake_up"
                ? "Despertar estimado"
                : "Siesta estimada"}
            </strong>
            : {formatTimeRange(summary.estimated.nextSleep)} · confianza{" "}
            {Math.round(summary.estimated.nextSleep.confidence * 100)}%
          </p>
        ) : (
          <p className="text-text-secondary text-sm">
            Sin suficientes datos todavía para estimar el próximo sueño.
          </p>
        )}
        {summary.estimated.nextFeeding ? (
          <p className="text-text-primary text-sm">
            <strong>Próxima alimentación estimada</strong>:{" "}
            {new Date(summary.estimated.nextFeeding.windowStart).toLocaleTimeString(
              "es-CO",
              { hour: "2-digit", minute: "2-digit" },
            )}
          </p>
        ) : (
          <p className="text-text-secondary text-sm">
            Sin suficientes datos todavía para estimar la próxima alimentación.
          </p>
        )}
      </section>
    </div>
  );
}

function Header() {
  return (
    <header className="flex items-center gap-3">
      <Link
        href="/today"
        aria-label="Volver"
        className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
      >
        <ArrowLeft className="h-5 w-5" />
      </Link>
      <h1 className="text-text-primary text-xl font-extrabold">Resumen del día</h1>
    </header>
  );
}

function SectionTitle({
  label,
  description,
  className,
}: {
  label: string;
  description: string;
  className: string;
}) {
  return (
    <div>
      <span
        className={`rounded-pill inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold ${className}`}
      >
        {label === "Estimado" ? <Sparkles className="h-3 w-3" /> : null}
        {label}
      </span>
      <p className="text-text-secondary mt-1 text-xs">{description}</p>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface-muted rounded-md px-2 py-3">
      <p className="text-text-primary text-sm font-extrabold">{value}</p>
      <p className="text-text-secondary text-[11px]">{label}</p>
    </div>
  );
}

function formatHoursMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return `${hours}h ${rest}m`;
}

function formatTimeRange(prediction: { windowStart: string; windowEnd: string }): string {
  const opts: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };
  const start = new Date(prediction.windowStart).toLocaleTimeString("es-CO", opts);
  const end = new Date(prediction.windowEnd).toLocaleTimeString("es-CO", opts);
  return `${start} – ${end}`;
}
