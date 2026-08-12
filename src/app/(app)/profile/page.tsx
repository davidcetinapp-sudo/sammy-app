"use client";

import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Settings as SettingsIcon, Sparkles, Users } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { useCompanion } from "@/features/companion/use-companion";
import { listCaregiversForFamily } from "@/db/repositories/caregiver-repository";
import { formatAge } from "@/lib/age";

export default function ProfilePage() {
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const caregivers = useLiveQuery(
    async () => (baby ? listCaregiversForFamily(baby.familyId) : []),
    [baby?.familyId],
  );
  const companion = useCompanion(baby?.id, baby?.familyId, session?.uid);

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

      <Link
        href="/companion"
        className="bg-surface shadow-sammy flex items-center gap-4 rounded-lg p-4"
      >
        <Image
          src="/mascots/sammy-main.png"
          alt=""
          width={48}
          height={48}
          className="rounded-2xl"
        />
        <div className="flex-1">
          <h2 className="text-text-primary text-base font-bold">Tu compañero</h2>
          <p className="text-text-secondary mt-0.5 text-sm">
            {companion === undefined ? (
              "Cargando…"
            ) : (
              <>
                Nivel {companion.level.level} · {companion.unlockedAchievements.length}{" "}
                logro{companion.unlockedAchievements.length === 1 ? "" : "s"}
              </>
            )}
          </p>
        </div>
        <Sparkles className="text-amber h-5 w-5 shrink-0" />
      </Link>
    </div>
  );
}
