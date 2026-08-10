"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { createQuestion } from "@/db/repositories/question-repository";
import { HealthSectionHeader } from "@/features/health/health-section-header";

export default function NewQuestionPage() {
  const router = useRouter();
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [question, setQuestion] = useState("");
  const [context, setContext] = useState("");
  const [pending, setPending] = useState(false);

  async function save() {
    if (!baby || !session || pending || !question.trim()) return;
    setPending(true);
    try {
      await createQuestion(
        {
          familyId: baby.familyId,
          babyId: baby.id,
          question: question.trim(),
          context: context.trim() || undefined,
        },
        session.uid,
      );
      router.push("/health/questions");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader title="Nueva pregunta" backHref="/health/questions" />

      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Pregunta</span>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={3}
          autoFocus
          placeholder="¿Es normal que duerma tan poco de día?"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">
          Contexto (opcional)
        </span>
        <textarea
          value={context}
          onChange={(e) => setContext(e.target.value)}
          rows={2}
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>

      <button
        type="button"
        onClick={save}
        disabled={pending || !question.trim()}
        className="rounded-pill bg-teal shadow-sammy px-6 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        Guardar
      </button>
    </div>
  );
}
