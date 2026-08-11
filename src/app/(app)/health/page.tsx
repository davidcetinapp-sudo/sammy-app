"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Stethoscope,
  FlaskConical,
  Pill,
  Syringe,
  Ruler,
  FolderOpen,
  MessageCircleQuestion,
  FileDown,
} from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { listExamsForBaby } from "@/db/repositories/exam-repository";
import { getNextConsultation } from "@/db/repositories/consultation-repository";
import { listUnansweredQuestions } from "@/db/repositories/question-repository";

const EXPLORE_ITEMS = [
  { href: "/health/consultations", label: "Consultas", icon: Stethoscope },
  { href: "/health/exams", label: "Exámenes", icon: FlaskConical },
  { href: "/health/treatments", label: "Tratamientos", icon: Pill },
  { href: "/health/vaccines", label: "Vacunas", icon: Syringe },
  { href: "/health/growth", label: "Crecimiento", icon: Ruler },
  { href: "/health/documents", label: "Documentos", icon: FolderOpen },
  { href: "/health/reports", label: "Reportes", icon: FileDown },
] as const;

/** Health hub (sección 18 del master doc). */
export default function HealthPage() {
  const baby = usePrimaryBaby();
  const exams = useLiveQuery(
    async () => (baby ? listExamsForBaby(baby.id) : []),
    [baby?.id],
  );
  const nextConsultation = useLiveQuery(
    async () => (baby ? await getNextConsultation(baby.id) : null),
    [baby?.id],
  );
  const unansweredQuestions = useLiveQuery(
    async () => (baby ? listUnansweredQuestions(baby.id) : []),
    [baby?.id],
  );

  const unreviewed = (exams ?? []).filter((e) => e.status === "result_loaded").length;
  const pendingExams = (exams ?? []).filter((e) => e.status !== "reviewed").length;
  const completedExams = (exams ?? []).filter((e) => e.status === "reviewed").length;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-text-primary text-xl font-extrabold">Salud</h1>

      <section className="grid grid-cols-3 gap-3">
        {EXPLORE_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="border-border bg-surface flex flex-col items-center gap-2 rounded-lg border p-3 text-center transition-transform active:scale-95"
          >
            <item.icon className="text-green h-6 w-6" />
            <span className="text-text-primary text-xs font-semibold">{item.label}</span>
          </Link>
        ))}
      </section>

      <Link
        href="/health/questions"
        className="border-border bg-surface flex items-center gap-3 rounded-lg border p-3"
      >
        <MessageCircleQuestion className="text-purple h-6 w-6 shrink-0" />
        <div className="flex-1">
          <p className="text-text-primary text-sm font-semibold">
            Preguntas para el profesional
          </p>
          {unansweredQuestions && unansweredQuestions.length > 0 ? (
            <p className="text-text-secondary text-xs">
              {unansweredQuestions.length} pendiente
              {unansweredQuestions.length === 1 ? "" : "s"}
            </p>
          ) : null}
        </div>
      </Link>

      <section className="bg-surface shadow-sammy rounded-lg p-4">
        <h2 className="text-text-primary mb-3 text-base font-bold">Seguimiento</h2>
        <div className="divide-border flex flex-col divide-y">
          <StatRow
            label="Pendientes"
            value={pendingExams}
            accentClass="bg-amber/15 text-amber"
          />
          <StatRow
            label="Completados"
            value={completedExams}
            accentClass="bg-green/15 text-green"
          />
          <StatRow
            label="Resultados sin revisar"
            value={unreviewed}
            accentClass="bg-coral/15 text-coral"
          />
        </div>
      </section>

      {nextConsultation ? (
        <section className="bg-surface shadow-sammy rounded-lg p-4">
          <p className="text-text-secondary text-sm font-semibold">Próxima consulta</p>
          <p className="text-text-primary text-lg font-bold">
            {nextConsultation.specialty ?? "Consulta"}
          </p>
          <p className="text-text-secondary text-sm">
            {new Date(nextConsultation.scheduledAt).toLocaleString("es-CO", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
          <Link
            href="/health/questions"
            className="rounded-pill bg-purple mt-2 inline-block px-4 py-2 text-sm font-bold text-white"
          >
            Preparar consulta
          </Link>
        </section>
      ) : null}
    </div>
  );
}

function StatRow({
  label,
  value,
  accentClass,
}: {
  label: string;
  value: number;
  accentClass: string;
}) {
  return (
    <div className="flex items-center justify-between py-2.5">
      <span className="text-text-primary text-sm">{label}</span>
      <span className={`rounded-pill px-2.5 py-1 text-xs font-bold ${accentClass}`}>
        {value}
      </span>
    </div>
  );
}
