"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Lock } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { useCompanion } from "@/features/companion/use-companion";
import { ACHIEVEMENT_CATALOG } from "@/domain/companion/achievement-catalog";

/**
 * "Tu compañero" (sección 39 del master doc: "ACOMPAÑANTE /
 * GAMIFICACIÓN"). Nivel/XP puramente cosmético, logros permanentes
 * una vez desbloqueados — nunca una racha que se pueda "romper" ni
 * nada relacionado con medicamentos (`useCompanion`,
 * `evaluate-achievements.ts`). No está en la bottom nav a propósito —
 * se llega desde la tarjeta en `/profile`, igual que en
 * `Notas/2./3. INTERFAZ VISUAL` ("Tu compañero" cuelga de Perfil, no
 * es un destino de primer nivel).
 */
export default function CompanionPage() {
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const companion = useCompanion(baby?.id, baby?.familyId, session?.uid);
  const unlockedKeys = new Set(companion?.unlockedAchievements.map((a) => a.key) ?? []);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-3">
        <Link
          href="/profile"
          aria-label="Volver"
          className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-text-primary text-xl font-extrabold">Tu compañero</h1>
      </header>

      <section className="bg-surface shadow-sammy flex flex-col items-center gap-3 rounded-lg p-6 text-center">
        <Image
          src="/mascots/sammy-main.png"
          alt=""
          width={96}
          height={96}
          className="rounded-3xl"
        />
        {baby ? (
          <p className="text-text-secondary text-sm">
            Está contigo desde el{" "}
            {new Date(baby.createdAt).toLocaleDateString("es-CO", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        ) : null}

        {companion === undefined ? (
          <p className="text-text-secondary text-sm">Cargando…</p>
        ) : (
          <div className="flex w-full flex-col gap-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-text-primary font-bold">
                Nivel {companion.level.level}
              </span>
              <span className="text-text-secondary">
                {companion.level.xpIntoLevel} / {companion.level.xpForNextLevel} XP
              </span>
            </div>
            <div className="bg-surface-muted h-2.5 w-full overflow-hidden rounded-full">
              <div
                className="bg-amber h-full rounded-full transition-[width]"
                style={{
                  width: `${(companion.level.xpIntoLevel / companion.level.xpForNextLevel) * 100}%`,
                }}
              />
            </div>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-text-primary text-base font-bold">Logros</h2>
        <div className="grid grid-cols-2 gap-3">
          {ACHIEVEMENT_CATALOG.map((achievement) => {
            const unlocked = unlockedKeys.has(achievement.key);
            return (
              <div
                key={achievement.key}
                className={`flex flex-col items-center gap-1.5 rounded-lg border p-4 text-center ${
                  unlocked
                    ? "border-amber/40 bg-amber/10"
                    : "border-border bg-surface-muted opacity-60"
                }`}
              >
                {unlocked ? (
                  <Image
                    src="/mascots/sammy-celebration.png"
                    alt=""
                    width={40}
                    height={40}
                    className="rounded-xl"
                  />
                ) : (
                  <span className="border-border bg-surface flex h-10 w-10 items-center justify-center rounded-xl border">
                    <Lock className="text-text-secondary h-4 w-4" />
                  </span>
                )}
                <p className="text-text-primary text-xs font-bold">{achievement.label}</p>
                <p className="text-text-secondary text-xs">{achievement.description}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
