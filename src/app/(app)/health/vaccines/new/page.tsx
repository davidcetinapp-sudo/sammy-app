"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { createVaccination } from "@/db/repositories/vaccination-repository";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { AreaGuard } from "@/features/permissions/area-guard";

export default function NewVaccinePage() {
  return (
    <AreaGuard area="health" mode="edit">
      <NewVaccineForm />
    </AreaGuard>
  );
}

function NewVaccineForm() {
  const router = useRouter();
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [vaccine, setVaccine] = useState("");
  const [dose, setDose] = useState("");
  const [institution, setInstitution] = useState("");
  const [administeredAt, setAdministeredAt] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [pending, setPending] = useState(false);

  async function save() {
    if (!baby || !session || pending || !vaccine.trim()) return;
    setPending(true);
    try {
      await createVaccination(
        {
          familyId: baby.familyId,
          babyId: baby.id,
          vaccine: vaccine.trim(),
          dose: dose.trim() || undefined,
          institution: institution.trim() || undefined,
          administeredAt: new Date(administeredAt).toISOString(),
        },
        session.uid,
      );
      router.push("/health/vaccines");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader title="Nueva vacuna" backHref="/health/vaccines" />

      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Vacuna</span>
        <input
          type="text"
          value={vaccine}
          onChange={(e) => setVaccine(e.target.value)}
          placeholder="Pentavalente"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Dosis</span>
        <input
          type="text"
          value={dose}
          onChange={(e) => setDose(e.target.value)}
          placeholder="1ra dosis"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Institución</span>
        <input
          type="text"
          value={institution}
          onChange={(e) => setInstitution(e.target.value)}
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Fecha</span>
        <input
          type="date"
          value={administeredAt}
          onChange={(e) => setAdministeredAt(e.target.value)}
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>

      <button
        type="button"
        onClick={save}
        disabled={pending || !vaccine.trim()}
        className="rounded-pill bg-teal shadow-sammy px-6 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        Guardar
      </button>
    </div>
  );
}
