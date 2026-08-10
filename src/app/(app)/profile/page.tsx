"use client";

import Link from "next/link";
import Image from "next/image";
import { Settings as SettingsIcon } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { formatAge } from "@/lib/age";

export default function ProfilePage() {
  const baby = usePrimaryBaby();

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

      <section className="border-border bg-surface rounded-lg border border-dashed p-4">
        <h2 className="text-text-primary text-base font-bold">Cuidadores</h2>
        <p className="text-text-secondary mt-1 text-sm">
          Invitar cuidadores y gestionar permisos llega en M8 (Familia).
        </p>
      </section>

      <section className="border-border bg-surface rounded-lg border border-dashed p-4">
        <h2 className="text-text-primary text-base font-bold">Logros</h2>
        <p className="text-text-secondary mt-1 text-sm">
          El acompañante y la gamificación cosmética llegan junto con Calma (M9).
        </p>
      </section>
    </div>
  );
}
