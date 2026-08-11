"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { createGrowthMeasurement } from "@/db/repositories/growth-repository";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { AreaGuard } from "@/features/permissions/area-guard";

export default function NewGrowthMeasurementPage() {
  return (
    <AreaGuard area="growth" mode="edit">
      <NewGrowthMeasurementForm />
    </AreaGuard>
  );
}

function NewGrowthMeasurementForm() {
  const router = useRouter();
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [weightKg, setWeightKg] = useState("");
  const [lengthCm, setLengthCm] = useState("");
  const [headCm, setHeadCm] = useState("");
  const [pending, setPending] = useState(false);

  const canSave = Boolean(weightKg || lengthCm || headCm);

  async function save() {
    if (!baby || !session || !canSave || pending) return;
    setPending(true);
    try {
      await createGrowthMeasurement(
        {
          familyId: baby.familyId,
          babyId: baby.id,
          measuredAt: new Date().toISOString(),
          weightKg: weightKg ? Number(weightKg) : undefined,
          lengthCm: lengthCm ? Number(lengthCm) : undefined,
          headCircumferenceCm: headCm ? Number(headCm) : undefined,
          provenance: { kind: "registered" },
        },
        session.uid,
      );
      router.push("/health/growth");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <HealthSectionHeader title="Nueva medición" backHref="/health/growth" />

      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Peso (kg)</span>
        <input
          type="number"
          inputMode="decimal"
          step="0.01"
          value={weightKg}
          onChange={(e) => setWeightKg(e.target.value)}
          placeholder="6.72"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Talla (cm)</span>
        <input
          type="number"
          inputMode="decimal"
          step="0.1"
          value={lengthCm}
          onChange={(e) => setLengthCm(e.target.value)}
          placeholder="62"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">
          Perímetro cefálico (cm)
        </span>
        <input
          type="number"
          inputMode="decimal"
          step="0.1"
          value={headCm}
          onChange={(e) => setHeadCm(e.target.value)}
          placeholder="40"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>

      <p className="text-text-secondary text-xs">
        Se registra con fecha de hoy. La procedencia queda marcada como{" "}
        <span className="text-teal font-semibold">Registrado</span>.
      </p>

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
