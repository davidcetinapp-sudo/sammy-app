"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { createConsultation } from "@/db/repositories/consultation-repository";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { AreaGuard } from "@/features/permissions/area-guard";

export default function NewConsultationPage() {
  return (
    <AreaGuard area="health" mode="edit">
      <NewConsultationForm />
    </AreaGuard>
  );
}

function NewConsultationForm() {
  const router = useRouter();
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [specialty, setSpecialty] = useState("");
  const [professional, setProfessional] = useState("");
  const [center, setCenter] = useState("");
  const [scheduledAt, setScheduledAt] = useState(() => defaultDateTimeLocal());
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);

  async function save() {
    if (!baby || !session || pending || !scheduledAt) return;
    setPending(true);
    try {
      const iso = new Date(scheduledAt).toISOString();
      const isFuture = new Date(scheduledAt).getTime() > Date.now();
      await createConsultation(
        {
          familyId: baby.familyId,
          babyId: baby.id,
          scheduledAt: iso,
          specialty: specialty.trim() || undefined,
          professional: professional.trim() || undefined,
          center: center.trim() || undefined,
          reason: reason.trim() || undefined,
          status: isFuture ? "scheduled" : "completed",
        },
        session.uid,
      );
      router.push("/health/consultations");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader title="Nueva consulta" backHref="/health/consultations" />

      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Especialidad</span>
        <input
          type="text"
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          placeholder="Pediatría"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Profesional</span>
        <input
          type="text"
          value={professional}
          onChange={(e) => setProfessional(e.target.value)}
          placeholder="Dr. Alejandro Torres"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Centro</span>
        <input
          type="text"
          value={center}
          onChange={(e) => setCenter(e.target.value)}
          placeholder="Centro Médico Infantil"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Fecha y hora</span>
        <input
          type="datetime-local"
          value={scheduledAt}
          onChange={(e) => setScheduledAt(e.target.value)}
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">Motivo</span>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={2}
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>

      <button
        type="button"
        onClick={save}
        disabled={pending || !scheduledAt}
        className="rounded-pill bg-teal shadow-sammy px-6 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        Guardar
      </button>
    </div>
  );
}

function defaultDateTimeLocal(): string {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}
