"use client";

import Image from "next/image";
import { useLiveQuery } from "dexie-react-hooks";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { listConsultationsForBaby } from "@/db/repositories/consultation-repository";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { AreaGuard } from "@/features/permissions/area-guard";
import { cn } from "@/lib/cn";
import type { ConsultationStatus } from "@/db/schema";

const STATUS_LABEL: Record<ConsultationStatus, string> = {
  scheduled: "Programada",
  completed: "Completada",
  cancelled: "Cancelada",
  rescheduled: "Reprogramada",
};

const STATUS_CLASSES: Record<ConsultationStatus, string> = {
  scheduled: "bg-amber/15 text-amber",
  completed: "bg-green/15 text-green",
  cancelled: "bg-coral/15 text-coral",
  rescheduled: "bg-surface-muted text-text-secondary",
};

export default function ConsultationsPage() {
  return (
    <AreaGuard area="health" mode="view">
      <ConsultationsPageContent />
    </AreaGuard>
  );
}

function ConsultationsPageContent() {
  const baby = usePrimaryBaby();
  const consultations = useLiveQuery(
    async () => (baby ? listConsultationsForBaby(baby.id) : []),
    [baby?.id],
  );

  const sorted = [...(consultations ?? [])].sort((a, b) =>
    b.scheduledAt.localeCompare(a.scheduledAt),
  );

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader
        title="Consultas"
        addHref="/health/consultations/new"
        addLabel="Nueva consulta"
      />

      {consultations === undefined ? (
        <div className="bg-surface-muted h-24 animate-pulse rounded-lg motion-reduce:animate-none" />
      ) : sorted.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <Image
            src="/mascots/sammy-health.png"
            alt=""
            width={80}
            height={80}
            className="rounded-2xl"
          />
          <p className="text-text-secondary max-w-xs text-sm">
            Todavía no hay consultas registradas.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {sorted.map((c) => (
            <li key={c.id} className="bg-surface shadow-sammy rounded-lg p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-text-primary font-bold">
                    {c.specialty ?? "Consulta"}
                  </p>
                  {c.professional ? (
                    <p className="text-text-secondary text-sm">{c.professional}</p>
                  ) : null}
                  <p className="text-text-secondary text-sm">
                    {new Date(c.scheduledAt).toLocaleString("es-CO", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
                <span
                  className={cn(
                    "rounded-pill shrink-0 px-2.5 py-1 text-xs font-bold",
                    STATUS_CLASSES[c.status],
                  )}
                >
                  {STATUS_LABEL[c.status]}
                </span>
              </div>
              {c.reason ? (
                <p className="text-text-secondary mt-2 text-sm">
                  <span className="text-text-primary font-semibold">Motivo: </span>
                  {c.reason}
                </p>
              ) : null}
              {c.conclusions ? (
                <p className="text-text-secondary mt-1 text-sm">
                  <span className="text-text-primary font-semibold">Conclusiones: </span>
                  {c.conclusions}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
