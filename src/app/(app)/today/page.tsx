"use client";

import Link from "next/link";
import Image from "next/image";
import { Bell, Menu, Moon, Sparkles, Waves } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useTimeline } from "@/features/history/use-timeline";
import { useActiveSleepSession } from "@/features/sleep/use-active-sleep-session";
import { useSleepPrediction } from "@/features/prediction/use-sleep-prediction";
import { useFeedingPrediction } from "@/features/prediction/use-feeding-prediction";
import { usePrioritizedReminders } from "@/features/priority/use-prioritized-reminders";
import { formatAge, greetingForNow } from "@/lib/age";
import { computeTodayStats } from "@/domain/timeline/today-stats";
import type { TimelineItem } from "@/domain/timeline/types";
import type { PrioritizedItem } from "@/domain/priority/priority-engine";
import { UrgencyPill } from "@/features/priority/urgency-pill";

/**
 * Home / Hoy (sección 10 del master doc). Responde: ¿cómo está el
 * bebé?, ¿qué necesita después?, ¿qué debo recordar? "Próximo" usa el
 * motor de predicción real (M4, `src/domain/prediction/`) — nunca se
 * presenta como indicación médica, siempre etiquetado "Estimado".
 * "Importante hoy" usa el motor de prioridades sobre recordatorios
 * reales.
 */
export default function TodayPage() {
  const baby = usePrimaryBaby();
  const items = useTimeline(baby?.id);
  const activeSleep = useActiveSleepSession(baby?.id);
  const sleepPrediction = useSleepPrediction(baby?.id, activeSleep);
  const feedingPrediction = useFeedingPrediction(baby?.id);
  const priorities = usePrioritizedReminders(baby?.id);
  const urgentReminderCount =
    priorities?.filter((p) => p.urgencyBucket === "now" || p.urgencyBucket === "overdue")
      .length ?? 0;

  if (baby === undefined) {
    return <TodaySkeleton />;
  }

  if (baby === null) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
        <p className="text-text-secondary">
          Todavía no hay un perfil en este dispositivo.
        </p>
        <Link href="/onboarding" className="text-teal font-semibold">
          Crear perfil
        </Link>
      </div>
    );
  }

  const lastFeeding = latestOfKind(items, "feeding");
  const stats = items ? computeTodayStats(items) : undefined;

  return (
    <div className="flex flex-col gap-5 pb-6">
      <header className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Menú"
          className="text-text-secondary flex h-10 w-10 items-center justify-center rounded-full"
        >
          <Menu className="h-6 w-6" />
        </button>
        <Link
          href="/reminders"
          aria-label="Recordatorios"
          className="text-text-secondary relative flex h-10 w-10 items-center justify-center rounded-full"
        >
          <Bell className="h-6 w-6" />
          {urgentReminderCount > 0 ? (
            <span className="bg-coral rounded-pill absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center px-1 text-[10px] font-bold text-white">
              {urgentReminderCount}
            </span>
          ) : null}
        </Link>
      </header>

      <section className="bg-surface shadow-sammy flex items-center gap-4 rounded-lg p-4">
        <div className="flex-1">
          <p className="text-text-secondary text-sm font-semibold">{greetingForNow()}</p>
          <h1 className="text-text-primary text-2xl font-extrabold">{baby.name}</h1>
          {baby.stage === "prenatal" && baby.dueDate ? (
            <p className="text-text-secondary text-sm">
              Fecha probable de parto: {baby.dueDate}
            </p>
          ) : baby.birthDate ? (
            <p className="text-text-secondary text-sm">{formatAge(baby.birthDate)}</p>
          ) : null}
        </div>
        <Image
          src="/mascots/sammy-health.png"
          alt=""
          width={72}
          height={72}
          className="rounded-2xl"
        />
      </section>

      {activeSleep ? (
        <Link
          href="/register/sleep"
          className="bg-surface-muted shadow-sammy flex items-center gap-3 rounded-lg p-4"
        >
          <Moon className="text-purple h-6 w-6 shrink-0" />
          <div className="flex-1">
            <p className="text-text-primary font-semibold">
              {activeSleep.kind === "night"
                ? "Durmiendo (nocturno)"
                : "Durmiendo (siesta)"}
            </p>
            <p className="text-text-secondary text-sm">
              Desde las{" "}
              {new Date(activeSleep.startedAt).toLocaleTimeString("es-CO", {
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              · toca para finalizar
            </p>
          </div>
        </Link>
      ) : sleepPrediction ? (
        <section className="bg-surface shadow-sammy rounded-lg p-4">
          <div className="mb-1 flex items-center justify-between">
            <p className="text-text-secondary text-sm font-semibold">Próximo</p>
            <EstimatedBadge />
          </div>
          <p className="text-text-primary text-lg font-bold">
            {sleepPrediction.kind === "wake_up"
              ? "Despertar estimado"
              : "Siesta estimada"}
            : {formatTimeRange(sleepPrediction.windowStart, sleepPrediction.windowEnd)}
          </p>
          <p className="text-text-secondary text-xs">
            {sleepPrediction.explanation} · confianza{" "}
            {Math.round(sleepPrediction.confidence * 100)}%
          </p>
        </section>
      ) : (
        <EmptySection
          title="Próximo"
          description="Cuando registres varios sueños, SAMMY estimará el próximo evento probable."
          href="/register/sleep"
          cta="Registrar sueño"
        />
      )}

      {lastFeeding ? (
        <section className="bg-surface shadow-sammy rounded-lg p-4">
          <p className="text-text-secondary text-sm font-semibold">Última alimentación</p>
          <p className="text-text-primary text-lg font-bold">
            {relativeTime(lastFeeding.at)}
          </p>
          {feedingPrediction ? (
            <p className="text-text-secondary text-xs">
              Próxima probable:{" "}
              {new Date(feedingPrediction.windowStart).toLocaleTimeString("es-CO", {
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              <span className="text-purple">(Estimado)</span>
            </p>
          ) : null}
          <Link href="/register/feeding" className="text-teal text-sm font-semibold">
            Registrar otra →
          </Link>
        </section>
      ) : (
        <EmptySection
          title="Alimentación"
          description="Todavía no hay registros de alimentación hoy."
          href="/register/feeding"
          cta="Registrar la primera"
        />
      )}

      <ImportantTodaySection priorities={priorities} />

      <section className="bg-surface shadow-sammy rounded-lg p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-text-primary text-base font-bold">Hoy hasta ahora</h2>
          <div className="flex items-center gap-3">
            <Link href="/today/summary" className="text-teal text-sm font-semibold">
              Resumen →
            </Link>
            <Link href="/history" className="text-teal text-sm font-semibold">
              Ver historia →
            </Link>
          </div>
        </div>
        {stats === undefined ? (
          <div
            className="bg-surface-muted h-14 animate-pulse rounded-lg motion-reduce:animate-none"
            aria-busy="true"
          />
        ) : stats.sleepMinutes === 0 &&
          stats.feedingCount === 0 &&
          stats.diaperCount === 0 &&
          stats.pumpingCount === 0 ? (
          <p className="text-text-secondary text-sm">Todavía no hay registros hoy.</p>
        ) : (
          <div className="grid grid-cols-4 gap-2 text-center">
            <StatTile label="Sueño" value={formatHoursMinutes(stats.sleepMinutes)} />
            <StatTile label="Alimentaciones" value={String(stats.feedingCount)} />
            <StatTile label="Pañales" value={String(stats.diaperCount)} />
            <StatTile label="Extracción" value={String(stats.pumpingCount)} />
          </div>
        )}
      </section>

      <Link
        href="/calm"
        className="bg-surface shadow-sammy flex items-center gap-3 rounded-lg p-4"
      >
        <div className="bg-purple/15 flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
          <Waves className="text-purple h-5 w-5" />
        </div>
        <div className="flex-1">
          <p className="text-text-primary text-sm font-bold">Calma</p>
          <p className="text-text-secondary text-xs">
            Ruido blanco, lluvia, océano y más — funciona sin conexión.
          </p>
        </div>
      </Link>
    </div>
  );
}

function ImportantTodaySection({
  priorities,
}: {
  priorities: PrioritizedItem[] | undefined;
}) {
  if (priorities === undefined) {
    return (
      <div
        className="bg-surface-muted h-20 animate-pulse rounded-lg motion-reduce:animate-none"
        aria-busy="true"
      />
    );
  }

  if (priorities.length === 0) {
    return (
      <EmptySection
        title="Importante hoy"
        description="Los pendientes de salud y recordatorios aparecerán aquí en cuanto los agregues."
        href="/health"
        cta="Ir a Salud"
      />
    );
  }

  return (
    <section className="bg-surface shadow-sammy rounded-lg p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-text-primary text-base font-bold">Importante hoy</h2>
        <Link href="/reminders" className="text-teal text-xs font-semibold">
          Ver todos →
        </Link>
      </div>
      <ul className="divide-border flex flex-col divide-y">
        {priorities.slice(0, 4).map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="text-text-primary truncate font-semibold">{item.title}</p>
              {item.hasMedicalSource ? (
                <p className="text-amber text-xs">Indicado</p>
              ) : null}
            </div>
            <UrgencyPill bucket={item.urgencyBucket} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function EstimatedBadge() {
  return (
    <span className="rounded-pill bg-purple/15 text-purple flex items-center gap-1 px-2 py-0.5 text-xs font-bold">
      <Sparkles className="h-3 w-3" /> Estimado
    </span>
  );
}

function formatTimeRange(startIso: string, endIso: string): string {
  const opts: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };
  const start = new Date(startIso).toLocaleTimeString("es-CO", opts);
  const end = new Date(endIso).toLocaleTimeString("es-CO", opts);
  return `${start} – ${end}`;
}

function latestOfKind(
  items: TimelineItem[] | undefined,
  kind: TimelineItem["kind"],
): TimelineItem | undefined {
  return items?.find((item) => item.kind === kind);
}

function relativeTime(iso: string, now: Date = new Date()): string {
  const minutes = Math.max(
    0,
    Math.round((now.getTime() - new Date(iso).getTime()) / 60_000),
  );
  if (minutes < 1) return "Ahora mismo";
  if (minutes < 60) return `Hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `Hace ${hours} h` : `Hace ${hours} h ${rest} min`;
}

function formatHoursMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return `${hours}h ${rest}m`;
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface-muted rounded-md px-2 py-3">
      <p className="text-text-primary text-sm font-extrabold">{value}</p>
      <p className="text-text-secondary text-[11px]">{label}</p>
    </div>
  );
}

function EmptySection({
  title,
  description,
  href,
  cta,
}: {
  title: string;
  description: string;
  href: string;
  cta: string;
}) {
  return (
    <section className="border-border bg-surface flex flex-col gap-2 rounded-lg border border-dashed p-4">
      <h2 className="text-text-primary text-base font-bold">{title}</h2>
      <p className="text-text-secondary text-sm">{description}</p>
      <Link href={href} className="text-teal text-sm font-semibold">
        {cta} →
      </Link>
    </section>
  );
}

function TodaySkeleton() {
  return (
    <div className="flex flex-col gap-5 pb-6" aria-busy="true" aria-label="Cargando">
      <div className="h-10" />
      <div className="bg-surface-muted h-24 animate-pulse rounded-lg motion-reduce:animate-none" />
      <div className="bg-surface-muted h-20 animate-pulse rounded-lg motion-reduce:animate-none" />
      <div className="bg-surface-muted h-20 animate-pulse rounded-lg motion-reduce:animate-none" />
    </div>
  );
}
