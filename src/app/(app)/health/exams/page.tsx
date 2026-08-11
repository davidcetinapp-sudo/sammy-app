"use client";

import Image from "next/image";
import { useLiveQuery } from "dexie-react-hooks";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { listExamsForBaby, updateExam } from "@/db/repositories/exam-repository";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { AreaGuard } from "@/features/permissions/area-guard";
import { useAreaAccess } from "@/features/permissions/use-area-access";
import { cn } from "@/lib/cn";
import type { ExamStatus } from "@/db/schema";

const STATUS_LABEL: Record<ExamStatus, string> = {
  requested: "Solicitado",
  scheduled: "Programado",
  performed: "Realizado",
  result_loaded: "Resultado cargado",
  reviewed: "Revisado",
};

const STATUS_ORDER: ExamStatus[] = [
  "requested",
  "scheduled",
  "performed",
  "result_loaded",
  "reviewed",
];

const STATUS_CLASSES: Record<ExamStatus, string> = {
  requested: "bg-surface-muted text-text-secondary",
  scheduled: "bg-blue/15 text-blue",
  performed: "bg-amber/15 text-amber",
  result_loaded: "bg-coral/15 text-coral",
  reviewed: "bg-green/15 text-green",
};

/** Exámenes: sección 20 del master doc. Alerta visual cuando hay
 * resultado cargado sin revisar — nunca interpreta clínicamente. */
export default function ExamsPage() {
  return (
    <AreaGuard area="health" mode="view">
      <ExamsPageContent />
    </AreaGuard>
  );
}

function ExamsPageContent() {
  const baby = usePrimaryBaby();
  const { canEdit } = useAreaAccess("health");
  const exams = useLiveQuery(
    async () => (baby ? listExamsForBaby(baby.id) : []),
    [baby?.id],
  );

  async function advanceStatus(examId: string, current: ExamStatus) {
    const idx = STATUS_ORDER.indexOf(current);
    const next = STATUS_ORDER[idx + 1];
    if (!next) return;
    await updateExam(examId, {
      status: next,
      ...(next === "reviewed" ? { reviewedAt: new Date().toISOString() } : {}),
    });
  }

  const sorted = [...(exams ?? [])].sort((a, b) => {
    const aUnreviewed = a.status === "result_loaded" ? 0 : 1;
    const bUnreviewed = b.status === "result_loaded" ? 0 : 1;
    return aUnreviewed - bUnreviewed;
  });

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader
        title="Exámenes"
        addHref="/health/exams/new"
        addLabel="Nuevo examen"
      />

      {exams === undefined ? (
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
            Todavía no hay exámenes registrados.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {sorted.map((exam) => (
            <li key={exam.id} className="bg-surface shadow-sammy rounded-lg p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-text-primary font-bold">{exam.name}</p>
                  {exam.status === "result_loaded" ? (
                    <p className="text-coral text-xs font-semibold">
                      Resultado cargado — pendiente de revisión
                    </p>
                  ) : null}
                </div>
                <span
                  className={cn(
                    "rounded-pill shrink-0 px-2.5 py-1 text-xs font-bold",
                    STATUS_CLASSES[exam.status],
                  )}
                >
                  {STATUS_LABEL[exam.status]}
                </span>
              </div>
              {exam.status !== "reviewed" && canEdit ? (
                <button
                  type="button"
                  onClick={() => advanceStatus(exam.id, exam.status)}
                  className="text-teal mt-2 text-sm font-semibold"
                >
                  Marcar como{" "}
                  {STATUS_LABEL[STATUS_ORDER[STATUS_ORDER.indexOf(exam.status) + 1]!]} →
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
