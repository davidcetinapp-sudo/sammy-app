"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, X } from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { getTreatment } from "@/db/repositories/treatment-repository";
import {
  createMedicationAdministration,
  listAdministrationsForTreatment,
} from "@/db/repositories/medication-administration-repository";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { AreaGuard } from "@/features/permissions/area-guard";
import { useAreaAccess } from "@/features/permissions/use-area-access";
import { BackfillTimeField } from "@/features/register/backfill-time-field";
import {
  currentTreatmentDay,
  parseDurationDays,
} from "@/domain/treatments/administration-progress";
import { cn } from "@/lib/cn";
import type { MedicationAdministrationRecord } from "@/db/schema";

/**
 * Detalle de tratamiento + registro de administración (M5-P1-a,
 * sección 22 del master doc). SAMMY nunca genera un horario esperado
 * de dosis por su cuenta — cada `MedicationAdministrationRecord` es un
 * log manual de algo que ya ocurrió (tomada u omitida), nunca una
 * predicción. "Día X de Y" es aritmética simple sobre fechas que el
 * propio usuario registró (`startedAt`, `durationText`), no una
 * decisión clínica.
 */
export default function TreatmentDetailPage() {
  return (
    <AreaGuard area="treatments" mode="view">
      <TreatmentDetailContent />
    </AreaGuard>
  );
}

function TreatmentDetailContent() {
  const params = useParams<{ id: string }>();
  const { session } = useAuth();
  const { canEdit } = useAreaAccess("treatments");

  const treatment = useLiveQuery(
    async () => (await getTreatment(params.id)) ?? null,
    [params.id],
  );
  const administrations = useLiveQuery(
    async () => listAdministrationsForTreatment(params.id),
    [params.id],
  );

  const [atOverride, setAtOverride] = useState<string | null>(null);
  const [pending, setPending] = useState<"completed" | "skipped" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function logDose(status: "completed" | "skipped") {
    if (!treatment || !session || pending) return;
    setPending(status);
    setError(null);
    try {
      const at = atOverride ?? new Date().toISOString();
      await createMedicationAdministration(
        {
          familyId: treatment.familyId,
          babyId: treatment.babyId,
          treatmentId: treatment.id,
          scheduledAt: at,
          administeredAt: status === "completed" ? at : undefined,
          status,
        },
        session.uid,
      );
      setAtOverride(null);
    } catch (e) {
      setError("No pudimos registrar la dosis en este dispositivo. Intenta de nuevo.");
      console.error("[sammy] failed to log medication administration", e);
    } finally {
      setPending(null);
    }
  }

  if (treatment === undefined) {
    return (
      <div className="flex flex-col gap-4">
        <HealthSectionHeader title="Tratamiento" backHref="/health/treatments" />
        <div className="bg-surface-muted h-40 animate-pulse rounded-lg motion-reduce:animate-none" />
      </div>
    );
  }

  if (treatment === null) {
    return (
      <div className="flex flex-col gap-4">
        <HealthSectionHeader title="Tratamiento" backHref="/health/treatments" />
        <p className="text-text-secondary py-12 text-center text-sm">
          No encontramos este tratamiento en este dispositivo.
        </p>
      </div>
    );
  }

  const day = treatment.startedAt ? currentTreatmentDay(treatment.startedAt) : null;
  const totalDays = parseDurationDays(treatment.durationText);
  const sorted = [...(administrations ?? [])].sort((a, b) =>
    b.scheduledAt.localeCompare(a.scheduledAt),
  );

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader
        title={treatment.medicationName}
        backHref="/health/treatments"
      />

      <section className="bg-surface shadow-sammy flex flex-col gap-2 rounded-lg p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-text-secondary text-sm">{treatment.instructionText}</p>
          {day !== null ? (
            <span className="rounded-pill bg-teal/15 text-teal shrink-0 px-2.5 py-1 text-xs font-bold">
              Día {day}
              {totalDays ? ` de ${totalDays}` : ""}
            </span>
          ) : null}
        </div>
        <dl className="text-text-secondary flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {treatment.doseText ? (
            <div>
              <dt className="text-text-primary inline font-semibold">Dosis: </dt>
              <dd className="inline">{treatment.doseText}</dd>
            </div>
          ) : null}
          {treatment.frequencyText ? (
            <div>
              <dt className="text-text-primary inline font-semibold">Frecuencia: </dt>
              <dd className="inline">{treatment.frequencyText}</dd>
            </div>
          ) : null}
        </dl>
      </section>

      {!treatment.endedAt && canEdit ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-text-primary text-sm font-bold">Registrar dosis</h2>
          <BackfillTimeField label="Hora" value={atOverride} onChange={setAtOverride} />
          {error ? <p className="text-coral text-sm font-semibold">{error}</p> : null}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => logDose("completed")}
              disabled={pending !== null}
              className="rounded-pill bg-teal shadow-sammy flex flex-1 items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              Tomada
            </button>
            <button
              type="button"
              onClick={() => logDose("skipped")}
              disabled={pending !== null}
              className="border-coral text-coral rounded-pill flex flex-1 items-center justify-center gap-2 border px-4 py-3 text-sm font-bold disabled:opacity-60"
            >
              <X className="h-4 w-4" />
              Omitida
            </button>
          </div>
        </section>
      ) : null}

      <section className="flex flex-col gap-2">
        <h2 className="text-text-primary text-sm font-bold">Historial</h2>
        {administrations === undefined ? (
          <div className="bg-surface-muted h-16 animate-pulse rounded-lg motion-reduce:animate-none" />
        ) : sorted.length === 0 ? (
          <p className="text-text-secondary text-sm">Todavía no hay dosis registradas.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {sorted.map((a) => (
              <AdministrationRow key={a.id} administration={a} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function AdministrationRow({
  administration,
}: {
  administration: MedicationAdministrationRecord;
}) {
  const completed = administration.status === "completed";
  return (
    <li className="bg-surface shadow-sammy flex items-center gap-3 rounded-lg p-3">
      <span
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
          completed ? "bg-teal/15 text-teal" : "bg-coral/15 text-coral",
        )}
      >
        {completed ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-text-primary text-sm font-semibold">
          {completed ? "Dosis tomada" : "Dosis omitida"}
        </p>
        <p className="text-text-secondary text-xs">
          {new Date(administration.scheduledAt).toLocaleString("es-CO", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>
    </li>
  );
}
