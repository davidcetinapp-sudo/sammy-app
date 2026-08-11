"use client";

import Image from "next/image";
import { useLiveQuery } from "dexie-react-hooks";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { listVaccinationsForBaby } from "@/db/repositories/vaccination-repository";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { AreaGuard } from "@/features/permissions/area-guard";

export default function VaccinesPage() {
  return (
    <AreaGuard area="health" mode="view">
      <VaccinesPageContent />
    </AreaGuard>
  );
}

function VaccinesPageContent() {
  const baby = usePrimaryBaby();
  const vaccinations = useLiveQuery(
    async () => (baby ? listVaccinationsForBaby(baby.id) : []),
    [baby?.id],
  );

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader
        title="Vacunas"
        addHref="/health/vaccines/new"
        addLabel="Nueva vacuna"
      />

      {vaccinations === undefined ? (
        <div className="bg-surface-muted h-24 animate-pulse rounded-lg motion-reduce:animate-none" />
      ) : vaccinations.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <Image
            src="/mascots/sammy-health.png"
            alt=""
            width={80}
            height={80}
            className="rounded-2xl"
          />
          <p className="text-text-secondary max-w-xs text-sm">
            Todavía no hay vacunas registradas.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {vaccinations.map((v) => (
            <li key={v.id} className="bg-surface shadow-sammy rounded-lg p-4">
              <p className="text-text-primary font-bold">
                {v.vaccine}
                {v.dose ? ` — ${v.dose}` : ""}
              </p>
              <p className="text-text-secondary text-sm">
                {new Date(v.administeredAt).toLocaleDateString("es-CO", {
                  dateStyle: "medium",
                })}
                {v.institution ? ` · ${v.institution}` : ""}
              </p>
              {v.nextDoseDueAt ? (
                <p className="text-amber mt-1 text-xs font-semibold">
                  Próxima dosis:{" "}
                  {new Date(v.nextDoseDueAt).toLocaleDateString("es-CO", {
                    dateStyle: "medium",
                  })}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <p className="text-text-secondary text-center text-xs">
        Los esquemas oficiales de vacunación por país llegan como referencia futura
        (sección 21 del master doc) — hoy el registro es manual.
      </p>
    </div>
  );
}
