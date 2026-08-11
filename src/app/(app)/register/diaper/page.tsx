"use client";

import { useState } from "react";
import { Droplet, Combine, CircleDot } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import {
  createDiaperEvent,
  removeDiaperEvent,
} from "@/db/repositories/diaper-repository";
import { QuickLogHeader } from "@/features/register/quick-log-header";
import { SavedConfirmation } from "@/features/register/saved-confirmation";
import { AreaGuard } from "@/features/permissions/area-guard";
import type { DiaperEventRecord } from "@/db/schema";

const OPTIONS: {
  type: DiaperEventRecord["type"];
  label: string;
  icon: typeof Droplet;
}[] = [
  { type: "wet", label: "Mojado", icon: Droplet },
  { type: "dirty", label: "Deposición", icon: CircleDot },
  { type: "mixed", label: "Mixto", icon: Combine },
];

export default function RegisterDiaperPage() {
  return (
    <AreaGuard area="routine" mode="edit">
      <RegisterDiaperForm />
    </AreaGuard>
  );
}

function RegisterDiaperForm() {
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [lastSaved, setLastSaved] = useState<DiaperEventRecord | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [pending, setPending] = useState(false);

  async function save(type: DiaperEventRecord["type"]) {
    if (!baby || !session || pending) return;
    setPending(true);
    try {
      const record = await createDiaperEvent(
        {
          familyId: baby.familyId,
          babyId: baby.id,
          type,
          occurredAt: new Date().toISOString(),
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
      await removeDiaperEvent(lastSaved.id);
      setLastSaved(null);
    } finally {
      setUndoing(false);
    }
  }

  if (lastSaved) {
    return (
      <div className="flex flex-col gap-6">
        <QuickLogHeader title="Pañal" />
        <SavedConfirmation
          message="Pañal registrado"
          onUndo={undo}
          onDone={() => setLastSaved(null)}
          undoing={undoing}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <QuickLogHeader title="Pañal" />
      <div className="grid grid-cols-3 gap-3">
        {OPTIONS.map((opt) => (
          <button
            key={opt.type}
            type="button"
            onClick={() => save(opt.type)}
            disabled={pending}
            className="border-border bg-surface flex flex-col items-center gap-2 rounded-lg border p-4 disabled:opacity-60"
          >
            <opt.icon className="text-amber h-6 w-6" />
            <span className="text-text-primary text-sm font-semibold">{opt.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
