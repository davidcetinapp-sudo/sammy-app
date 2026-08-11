"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { createExam } from "@/db/repositories/exam-repository";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { AreaGuard } from "@/features/permissions/area-guard";

export default function NewExamPage() {
  return (
    <AreaGuard area="health" mode="edit">
      <NewExamForm />
    </AreaGuard>
  );
}

function NewExamForm() {
  const router = useRouter();
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);

  async function save() {
    if (!baby || !session || pending || !name.trim()) return;
    setPending(true);
    try {
      await createExam(
        {
          familyId: baby.familyId,
          babyId: baby.id,
          name: name.trim(),
          status: "requested",
          requestedAt: new Date().toISOString(),
        },
        session.uid,
      );
      router.push("/health/exams");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader title="Nuevo examen" backHref="/health/exams" />

      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Nombre del examen</span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Hemograma"
          autoFocus
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>

      <p className="text-text-secondary text-xs">
        Se crea con estado <span className="font-semibold">Solicitado</span>. Podrás
        avanzarlo (programado → realizado → resultado cargado → revisado) desde la lista.
      </p>

      <button
        type="button"
        onClick={save}
        disabled={pending || !name.trim()}
        className="rounded-pill bg-teal shadow-sammy px-6 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        Guardar
      </button>
    </div>
  );
}
