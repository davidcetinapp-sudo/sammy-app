"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { createTreatment } from "@/db/repositories/treatment-repository";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { AreaGuard } from "@/features/permissions/area-guard";

/**
 * Registro manual de tratamiento. SAMMY jamás calcula una dosis por
 * peso/edad — este formulario solo transcribe lo que el cuidador
 * escribe (idealmente copiado de una indicación real). La extracción
 * automática desde un documento con IA llega en M6, con el mismo
 * principio: solo texto extraído + confirmación humana, nunca cálculo.
 */
export default function NewTreatmentPage() {
  return (
    <AreaGuard area="treatments" mode="edit">
      <NewTreatmentForm />
    </AreaGuard>
  );
}

function NewTreatmentForm() {
  const router = useRouter();
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [medicationName, setMedicationName] = useState("");
  const [instructionText, setInstructionText] = useState("");
  const [doseText, setDoseText] = useState("");
  const [frequencyText, setFrequencyText] = useState("");
  const [durationText, setDurationText] = useState("");
  const [pending, setPending] = useState(false);

  const canSave = medicationName.trim() && instructionText.trim();

  async function save() {
    if (!baby || !session || !canSave || pending) return;
    setPending(true);
    try {
      await createTreatment(
        {
          familyId: baby.familyId,
          babyId: baby.id,
          medicationName: medicationName.trim(),
          instructionText: instructionText.trim(),
          doseText: doseText.trim() || undefined,
          frequencyText: frequencyText.trim() || undefined,
          durationText: durationText.trim() || undefined,
          startedAt: new Date().toISOString(),
        },
        session.uid,
      );
      router.push("/health/treatments");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader title="Nuevo tratamiento" backHref="/health/treatments" />

      <div className="bg-surface-muted text-text-secondary rounded-md p-3 text-xs">
        Escribe la indicación tal como la dio el profesional. SAMMY nunca calcula ni
        sugiere una dosis.
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Medicamento</span>
        <input
          type="text"
          value={medicationName}
          onChange={(e) => setMedicationName(e.target.value)}
          placeholder="Acetaminofén"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">
          Indicación (texto original)
        </span>
        <textarea
          value={instructionText}
          onChange={(e) => setInstructionText(e.target.value)}
          rows={2}
          placeholder="Según indicación de pediatría del 10/08"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">
          Dosis (como fue indicada)
        </span>
        <input
          type="text"
          value={doseText}
          onChange={(e) => setDoseText(e.target.value)}
          placeholder="2.5 ml"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Frecuencia</span>
        <input
          type="text"
          value={frequencyText}
          onChange={(e) => setFrequencyText(e.target.value)}
          placeholder="Cada 8 horas"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Duración</span>
        <input
          type="text"
          value={durationText}
          onChange={(e) => setDurationText(e.target.value)}
          placeholder="5 días"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>

      <button
        type="button"
        onClick={save}
        disabled={!canSave || pending}
        className="rounded-pill bg-teal shadow-sammy px-6 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        Guardar
      </button>
    </div>
  );
}
