"use client";

import Image from "next/image";
import { useLiveQuery } from "dexie-react-hooks";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { listQuestionsForBaby } from "@/db/repositories/question-repository";
import { HealthSectionHeader } from "@/features/health/health-section-header";

export default function QuestionsPage() {
  const baby = usePrimaryBaby();
  const questions = useLiveQuery(
    async () => (baby ? listQuestionsForBaby(baby.id) : []),
    [baby?.id],
  );

  const pending = (questions ?? []).filter((q) => !q.answeredAt);
  const answered = (questions ?? []).filter((q) => q.answeredAt);

  return (
    <div className="flex flex-col gap-5">
      <HealthSectionHeader
        title="Preguntas"
        addHref="/health/questions/new"
        addLabel="Nueva pregunta"
      />

      {questions === undefined ? (
        <div className="bg-surface-muted h-24 animate-pulse rounded-lg motion-reduce:animate-none" />
      ) : questions.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <Image
            src="/mascots/sammy-reminders.png"
            alt=""
            width={80}
            height={80}
            className="rounded-2xl"
          />
          <p className="text-text-secondary max-w-xs text-sm">
            Guarda aquí lo que quieras preguntarle al profesional en la próxima consulta,
            para no olvidarlo.
          </p>
        </div>
      ) : (
        <>
          {pending.length > 0 ? (
            <section>
              <h2 className="text-text-primary mb-2 text-sm font-bold">
                Pendientes para la próxima consulta
              </h2>
              <ul className="flex flex-col gap-2">
                {pending.map((q) => (
                  <QuestionItem key={q.id} question={q.question} context={q.context} />
                ))}
              </ul>
            </section>
          ) : null}

          {answered.length > 0 ? (
            <section>
              <h2 className="text-text-primary mb-2 text-sm font-bold">Respondidas</h2>
              <ul className="flex flex-col gap-2">
                {answered.map((q) => (
                  <li
                    key={q.id}
                    className="bg-surface shadow-sammy rounded-lg p-3 opacity-70"
                  >
                    <p className="text-text-primary text-sm font-semibold">
                      {q.question}
                    </p>
                    {q.answer ? (
                      <p className="text-text-secondary mt-1 text-sm">{q.answer}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

function QuestionItem({ question, context }: { question: string; context?: string }) {
  return (
    <li className="bg-surface shadow-sammy rounded-lg p-3">
      <p className="text-text-primary text-sm font-semibold">{question}</p>
      {context ? <p className="text-text-secondary mt-1 text-xs">{context}</p> : null}
    </li>
  );
}
