"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, GitMerge } from "lucide-react";
import { useUnresolvedConflicts } from "@/features/sync/use-unresolved-conflicts";
import { resolveConflict } from "@/db/repositories/conflict-repository";
import type { SyncConflictRecord } from "@/db/schema";

const TABLE_LABEL: Record<string, string> = {
  sleepSessions: "Sesión de sueño",
  feedingSessions: "Alimentación",
  diaperEvents: "Pañal",
  pumpingSessions: "Extracción",
  events: "Nota",
  growthMeasurements: "Medición de crecimiento",
  consultations: "Consulta",
  medicalInstructions: "Indicación médica",
  treatments: "Tratamiento",
  medicationAdministrations: "Administración de medicamento",
  exams: "Examen",
  vaccinations: "Vacuna",
  symptomEvents: "Síntoma",
  questions: "Pregunta",
  documents: "Documento",
  reminders: "Recordatorio",
  babies: "Perfil del bebé",
  families: "Familia",
  caregivers: "Cuidador",
};

function labelFor(entityTable: string): string {
  return TABLE_LABEL[entityTable] ?? entityTable;
}

// Campos que nunca aportan al usuario en una comparación (metadatos de
// sync, no contenido) — mismo criterio que `BOOKKEEPING_FIELDS` en
// pull-sync.ts, más los identificadores que ya son iguales por diseño.
const HIDDEN_FIELDS = new Set([
  "id",
  "version",
  "createdAt",
  "createdBy",
  "deviceId",
  "syncStatus",
  "updatedAt",
]);

function formatValue(value: unknown): string {
  if (value === undefined) return "(vacío)";
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}

/** Solo los campos donde el contenido realmente difiere entre las dos versiones. */
function diffFields(
  local: Record<string, unknown>,
  remote: Record<string, unknown>,
): { key: string; local: unknown; remote: unknown }[] {
  const keys = new Set([...Object.keys(local), ...Object.keys(remote)]);
  const diffs: { key: string; local: unknown; remote: unknown }[] = [];
  for (const key of keys) {
    if (HIDDEN_FIELDS.has(key)) continue;
    if (JSON.stringify(local[key]) === JSON.stringify(remote[key])) continue;
    diffs.push({ key, local: local[key], remote: remote[key] });
  }
  return diffs;
}

/**
 * Resolución manual de conflictos (docs/OFFLINE_SYNC.md) — cierra el
 * gap documentado desde M8-P1-b: dos dispositivos editando el mismo
 * registro casi al mismo tiempo ya no pierde una versión en silencio.
 * `pull-sync.ts` detecta el conflicto; esta pantalla es donde el
 * usuario decide. No está en la bottom nav — se llega solo desde
 * `ConflictBanner`, y es intencionalmente rara de ver.
 */
export default function SyncConflictsPage() {
  const conflicts = useUnresolvedConflicts();
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  async function resolve(conflict: SyncConflictRecord, choice: "local" | "remote") {
    if (resolvingId) return;
    setResolvingId(conflict.id);
    try {
      await resolveConflict(conflict.id, choice);
    } finally {
      setResolvingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-3">
        <Link
          href="/today"
          aria-label="Volver"
          className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-text-primary text-xl font-extrabold">
          Conflictos de sincronización
        </h1>
      </header>

      {conflicts === undefined ? (
        <div className="bg-surface-muted h-40 animate-pulse rounded-lg motion-reduce:animate-none" />
      ) : conflicts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <CheckCircle2 className="text-teal h-10 w-10" />
          <p className="text-text-secondary max-w-xs text-sm">
            No hay conflictos pendientes. Todo lo que registraron los cuidadores de esta
            familia está sincronizado sin choques.
          </p>
        </div>
      ) : (
        <>
          <p className="text-text-secondary text-sm">
            Estos datos se editaron desde dos dispositivos casi al mismo tiempo. SAMMY
            conservó tu versión sin borrar la otra — elige cuál se queda.
          </p>
          <ul className="flex flex-col gap-4">
            {conflicts.map((conflict) => {
              const diffs = diffFields(conflict.localSnapshot, conflict.remoteSnapshot);
              const busy = resolvingId === conflict.id;
              return (
                <li
                  key={conflict.id}
                  className="border-border bg-surface flex flex-col gap-3 rounded-lg border p-4"
                >
                  <div className="flex items-center gap-2">
                    <GitMerge className="text-amber h-4 w-4 shrink-0" />
                    <span className="text-text-primary text-sm font-bold">
                      {labelFor(conflict.entityTable)}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {diffs.map((diff) => (
                      <div key={diff.key} className="text-xs">
                        <span className="text-text-secondary font-semibold">
                          {diff.key}
                        </span>
                        <div className="mt-0.5 grid grid-cols-2 gap-2">
                          <span className="bg-surface-muted text-text-primary rounded-md px-2 py-1">
                            Tú: {formatValue(diff.local)}
                          </span>
                          <span className="bg-surface-muted text-text-primary rounded-md px-2 py-1">
                            El otro: {formatValue(diff.remote)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-1 flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => resolve(conflict, "local")}
                      className="border-border text-text-primary rounded-pill flex-1 border px-4 py-2 text-sm font-bold disabled:opacity-50"
                    >
                      Usar la mía
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => resolve(conflict, "remote")}
                      className="bg-teal rounded-pill flex-1 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                    >
                      Usar la otra
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
