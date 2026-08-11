"use client";

import { useState } from "react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import {
  createPumpingSession,
  removePumpingSession,
} from "@/db/repositories/pumping-repository";
import { QuickLogHeader } from "@/features/register/quick-log-header";
import { SavedConfirmation } from "@/features/register/saved-confirmation";
import { AreaGuard } from "@/features/permissions/area-guard";
import { cn } from "@/lib/cn";
import type { PumpingSessionRecord } from "@/db/schema";

export default function RegisterPumpingPage() {
  return (
    <AreaGuard area="routine" mode="edit">
      <RegisterPumpingForm />
    </AreaGuard>
  );
}

function RegisterPumpingForm() {
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [side, setSide] = useState<PumpingSessionRecord["side"]>("left");
  const [amount, setAmount] = useState("");
  const [lastSaved, setLastSaved] = useState<PumpingSessionRecord | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [pending, setPending] = useState(false);

  async function save() {
    if (!baby || !session || pending) return;
    setPending(true);
    try {
      const now = new Date().toISOString();
      const record = await createPumpingSession(
        {
          familyId: baby.familyId,
          babyId: baby.id,
          side,
          startedAt: now,
          endedAt: now,
          amountMl: amount ? Number(amount) : undefined,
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
      await removePumpingSession(lastSaved.id);
      setLastSaved(null);
    } finally {
      setUndoing(false);
    }
  }

  if (lastSaved) {
    return (
      <div className="flex flex-col gap-6">
        <QuickLogHeader title="Extracción" />
        <SavedConfirmation
          message="Extracción registrada"
          onUndo={undo}
          onDone={() => setLastSaved(null)}
          undoing={undoing}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <QuickLogHeader title="Extracción" />
      <fieldset className="flex gap-2">
        {(["left", "right", "both"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSide(s)}
            className={cn(
              "flex-1 rounded-md border px-3 py-2.5 text-sm font-semibold",
              side === s
                ? "border-teal bg-surface-muted text-text-primary"
                : "border-border text-text-secondary",
            )}
          >
            {s === "left" ? "Izquierda" : s === "right" ? "Derecha" : "Ambos"}
          </button>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">
          Cantidad total (ml)
        </span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="80"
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
