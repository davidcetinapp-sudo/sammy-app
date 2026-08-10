"use client";

import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Settings as SettingsIcon, Users } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { listCaregiversForFamily } from "@/db/repositories/caregiver-repository";
import { formatAge } from "@/lib/age";

export default function ProfilePage() {
  const baby = usePrimaryBaby();
  const caregivers = useLiveQuery(
    async () => (baby ? listCaregiversForFamily(baby.familyId) : []),
    [baby?.familyId],
  );

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center justify-between">
        <h1 className="text-text-primary text-xl font-extrabold">Perfil</h1>
        <Link
          href="/settings"
          aria-label="Configuración"
          className="text-text-secondary flex h-10 w-10 items-center justify-center rounded-full"
        >
          <SettingsIcon className="h-5 w-5" />
        </Link>
      </header>

      {baby ? (
        <section className="bg-surface shadow-sammy flex items-center gap-4 rounded-lg p-4">
          <Image
            src="/mascots/sammy-health.png"
            alt=""
            width={64}
            height={64}
            className="rounded-2xl"
          />
          <div>
            <p className="text-text-primary text-lg font-extrabold">{baby.name}</p>
            {baby.birthDate ? (
              <p className="text-text-secondary text-sm">{formatAge(baby.birthDate)}</p>
            ) : (
              <p className="text-text-secondary text-sm">Etapa: {baby.stage}</p>
            )}
          </div>
        </section>
      ) : (
        <p className="text-text-secondary text-sm">Cargando perfil…</p>
      )}

      <Link
        href="/family"
        className="bg-surface shadow-sammy flex items-center justify-between gap-3 rounded-lg p-4"
      >
        <div className="flex items-center gap-3">
          <Users className="text-teal h-5 w-5" />
          <div>
            <h2 className="text-text-primary text-base font-bold">
              Familia y cuidadores
            </h2>
            <p className="text-text-secondary mt-0.5 text-sm">
              {caregivers === undefined
                ? "Cargando…"
                : caregivers.length <= 1
                  ? "Solo tú por ahora — invita a alguien más"
                  : `${caregivers.length} personas con acceso`}
            </p>
          </div>
        </div>
        <ChevronRight className="text-text-secondary h-5 w-5 shrink-0" />
      </Link>

      <section className="border-border bg-surface rounded-lg border border-dashed p-4">
        <h2 className="text-text-primary text-base font-bold">Logros</h2>
        <p className="text-text-secondary mt-1 text-sm">
          El acompañante y la gamificación cosmética llegan junto con Calma (M9).
        </p>
      </section>
    </div>
  );
}
