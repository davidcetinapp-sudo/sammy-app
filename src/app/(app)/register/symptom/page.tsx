"use client";

import { useState } from "react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import {
  createSymptomEvent,
  removeSymptomEvent,
} from "@/db/repositories/symptom-repository";
import { QuickLogHeader } from "@/features/register/quick-log-header";
import { SavedConfirmation } from "@/features/register/saved-confirmation";
import { AreaGuard } from "@/features/permissions/area-guard";
import { cn } from "@/lib/cn";
import type { SymptomEventRecord } from "@/db/schema";

const TYPES: { value: SymptomEventRecord["type"]; label: string }[] = [
  { value: "temperature", label: "Temperatura" },
  { value: "cough", label: "Tos" },
  { value: "vomit", label: "Vómito" },
  { value: "congestion", label: "Congestión" },
  { value: "rash", label: "Erupción" },
  { value: "unusual_stool", label: "Deposición inusual" },
  { value: "unusual_crying", label: "Llanto inusual" },
  { value: "accident", label: "Accidente/evento" },
  { value: "other", label: "Otro" },
];

/**
 * Registro de síntomas (sección 17 del master doc). SAMMY nunca
 * diagnostica — solo registra lo observado; para eventos
 * potencialmente urgentes, la app puede sugerir buscar atención
 * profesional, nunca sustituirla.
 */
export default function RegisterSymptomPage() {
  return (
    <AreaGuard area="routine" mode="edit">
      <RegisterSymptomForm />
    </AreaGuard>
  );
}

function RegisterSymptomForm() {
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [type, setType] = useState<SymptomEventRecord["type"]>("temperature");
  const [temperature, setTemperature] = useState("");
  const [notes, setNotes] = useState("");
  const [lastSaved, setLastSaved] = useState<SymptomEventRecord | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [pending, setPending] = useState(false);

  async function save() {
    if (!baby || !session || pending) return;
    setPending(true);
    try {
      const record = await createSymptomEvent(
        {
          familyId: baby.familyId,
          babyId: baby.id,
          type,
          occurredAt: new Date().toISOString(),
          temperatureC:
            type === "temperature" && temperature ? Number(temperature) : undefined,
          notes: notes.trim() || undefined,
        },
        session.uid,
      );
      setLastSaved(record);
    } finally {
      setPending(false);
    }
  }

  async function undo() {
    if (!lastSaved) return;
    setUndoing(true);
    try {
      await removeSymptomEvent(lastSaved.id);
      setLastSaved(null);
    } finally {
      setUndoing(false);
    }
  }

  if (lastSaved) {
    return (
      <div className="flex flex-col gap-6">
        <QuickLogHeader title="Síntoma / Temperatura" />
        <SavedConfirmation
          message="Síntoma registrado"
          onUndo={undo}
          onDone={() => setLastSaved(null)}
          undoing={undoing}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <QuickLogHeader title="Síntoma / Temperatura" />

      <fieldset className="grid grid-cols-2 gap-2">
        {TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setType(t.value)}
            className={cn(
              "rounded-md border px-3 py-2.5 text-left text-sm font-semibold",
              type === t.value
                ? "border-teal bg-surface-muted text-text-primary"
                : "border-border text-text-secondary",
            )}
          >
            {t.label}
          </button>
        ))}
      </fieldset>

      {type === "temperature" ? (
        <label className="flex flex-col gap-1.5">
          <span className="text-text-primary text-sm font-semibold">
            Temperatura (°C)
          </span>
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            value={temperature}
            onChange={(e) => setTemperature(e.target.value)}
            placeholder="37.2"
            className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
          />
        </label>
      ) : null}

      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Notas (opcional)</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>

      <button
        type="button"
        onClick={save}
        disabled={pending}
        className="rounded-pill bg-teal shadow-sammy px-6 py-3 text-base font-bold text-white disabled:opacity-60"
      >
        Guardar
      </button>
    </div>
  );
}
