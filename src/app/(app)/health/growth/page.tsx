"use client";

import { useState } from "react";
import Image from "next/image";
import { useLiveQuery } from "dexie-react-hooks";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { listGrowthMeasurementsForBaby } from "@/db/repositories/growth-repository";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { GrowthChart } from "@/features/health/growth-chart";
import { AreaGuard } from "@/features/permissions/area-guard";
import { cn } from "@/lib/cn";

type Metric = "weightKg" | "lengthCm" | "headCircumferenceCm";

const METRICS: { value: Metric; label: string; unit: string; accent: string }[] = [
  { value: "weightKg", label: "Peso", unit: "kg", accent: "var(--color-green)" },
  { value: "lengthCm", label: "Talla", unit: "cm", accent: "var(--color-blue)" },
  {
    value: "headCircumferenceCm",
    label: "Perímetro cefálico",
    unit: "cm",
    accent: "var(--color-purple)",
  },
];

export default function GrowthPage() {
  return (
    <AreaGuard area="growth" mode="view">
      <GrowthPageContent />
    </AreaGuard>
  );
}

function GrowthPageContent() {
  const baby = usePrimaryBaby();
  const measurements = useLiveQuery(
    async () => (baby ? listGrowthMeasurementsForBaby(baby.id) : []),
    [baby?.id],
  );
  const [metric, setMetric] = useState<Metric>("weightKg");

  const activeMeta = METRICS.find((m) => m.value === metric)!;
  const points = (measurements ?? [])
    .filter((m) => m[metric] !== undefined)
    .map((m) => ({ measuredAt: m.measuredAt, value: m[metric] as number }));

  const latest = measurements?.[measurements.length - 1];

  return (
    <div className="flex flex-col gap-5">
      <HealthSectionHeader
        title="Crecimiento"
        addHref="/health/growth/new"
        addLabel="Registrar medición"
      />

      <div className="flex gap-2">
        {METRICS.map((m) => (
          <button
            key={m.value}
            type="button"
            onClick={() => setMetric(m.value)}
            className={cn(
              "rounded-pill flex-1 px-3 py-1.5 text-xs font-semibold",
              metric === m.value
                ? "bg-teal text-white"
                : "bg-surface-muted text-text-secondary",
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      <section className="bg-surface shadow-sammy rounded-lg p-4">
        {measurements === undefined ? (
          <div
            className="bg-surface-muted h-40 animate-pulse rounded-lg motion-reduce:animate-none"
            aria-busy="true"
          />
        ) : points.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <Image
              src="/mascots/sammy-growth.png"
              alt=""
              width={80}
              height={80}
              className="rounded-2xl"
            />
            <p className="text-text-secondary max-w-xs text-sm">
              Todavía no hay mediciones de {activeMeta.label.toLowerCase()} registradas.
            </p>
          </div>
        ) : (
          <>
            <GrowthChart
              points={points}
              unit={activeMeta.unit}
              accentVar={activeMeta.accent}
            />
            {points.length > 1 ? (
              <p className="text-text-secondary mt-2 text-xs">
                {points.length} mediciones registradas · última{" "}
                {new Date(points[points.length - 1]!.measuredAt).toLocaleDateString(
                  "es-CO",
                )}
              </p>
            ) : null}
          </>
        )}
      </section>

      {latest ? (
        <section className="bg-surface shadow-sammy rounded-lg p-4">
          <h2 className="text-text-primary mb-2 text-sm font-bold">Última medición</h2>
          <dl className="grid grid-cols-3 gap-2 text-center text-sm">
            <div>
              <dt className="text-text-secondary">Peso</dt>
              <dd className="text-text-primary font-bold">
                {latest.weightKg ? `${latest.weightKg} kg` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">Talla</dt>
              <dd className="text-text-primary font-bold">
                {latest.lengthCm ? `${latest.lengthCm} cm` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">P. cefálico</dt>
              <dd className="text-text-primary font-bold">
                {latest.headCircumferenceCm ? `${latest.headCircumferenceCm} cm` : "—"}
              </dd>
            </div>
          </dl>
        </section>
      ) : null}
    </div>
  );
}
