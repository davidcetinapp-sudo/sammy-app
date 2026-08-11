"use client";

import Image from "next/image";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { listTreatmentsForBaby } from "@/db/repositories/treatment-repository";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { AreaGuard } from "@/features/permissions/area-guard";

/** Tratamientos (sección 22 del master doc). SAMMY nunca calcula ni
 * modifica una dosis — solo conserva lo que el usuario registró. */
export default function TreatmentsPage() {
  return (
    <AreaGuard area="treatments" mode="view">
      <TreatmentsPageContent />
    </AreaGuard>
  );
}

function TreatmentsPageContent() {
  const baby = usePrimaryBaby();
  const treatments = useLiveQuery(
    async () => (baby ? listTreatmentsForBaby(baby.id) : []),
    [baby?.id],
  );

  const sorted = [...(treatments ?? [])].sort((a, b) => {
    const aActive = a.endedAt ? 1 : 0;
    const bActive = b.endedAt ? 1 : 0;
    return aActive - bActive;
  });

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader
        title="Tratamientos"
        addHref="/health/treatments/new"
        addLabel="Nuevo tratamiento"
      />

      {treatments === undefined ? (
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
            Todavía no hay tratamientos registrados.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {sorted.map((t) => (
            <li key={t.id}>
              <Link
                href={`/health/treatments/${t.id}`}
                className="bg-surface shadow-sammy block rounded-lg p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-text-primary font-bold">{t.medicationName}</p>
                  {!t.endedAt ? (
                    <span className="rounded-pill bg-green/15 text-green shrink-0 px-2.5 py-1 text-xs font-bold">
                      Activo
                    </span>
                  ) : (
                    <span className="rounded-pill bg-surface-muted text-text-secondary shrink-0 px-2.5 py-1 text-xs font-bold">
                      Finalizado
                    </span>
                  )}
                </div>
                <p className="text-text-secondary mt-1 text-sm">{t.instructionText}</p>
                <dl className="text-text-secondary mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  {t.doseText ? (
                    <div>
                      <dt className="text-text-primary inline font-semibold">Dosis: </dt>
                      <dd className="inline">{t.doseText}</dd>
                    </div>
                  ) : null}
                  {t.frequencyText ? (
                    <div>
                      <dt className="text-text-primary inline font-semibold">
                        Frecuencia:{" "}
                      </dt>
                      <dd className="inline">{t.frequencyText}</dd>
                    </div>
                  ) : null}
                  {t.durationText ? (
                    <div>
                      <dt className="text-text-primary inline font-semibold">
                        Duración:{" "}
                      </dt>
                      <dd className="inline">{t.durationText}</dd>
                    </div>
                  ) : null}
                </dl>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
