"use client";

import Link from "next/link";
import Image from "next/image";
import { Bell, Menu } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { formatAge, greetingForNow } from "@/lib/age";

/**
 * Home / Hoy (sección 10 del master doc). Responde: ¿cómo está el
 * bebé?, ¿qué necesita después?, ¿qué debo recordar? M3 llena
 * "Próximo" y "Importante hoy" con datos reales de rutina/salud; por
 * ahora esta pantalla ya es funcional end-to-end con el perfil real
 * del dispositivo y estados vacíos honestos (sección 56).
 */
export default function TodayPage() {
  const baby = usePrimaryBaby();

  if (baby === undefined) {
    return <TodaySkeleton />;
  }

  if (baby === null) {
    // No debería ocurrir en navegación normal (la raíz redirige a
    // /onboarding), pero cubre navegación directa por URL/back-forward.
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
        <p className="text-text-secondary">
          Todavía no hay un perfil en este dispositivo.
        </p>
        <Link href="/onboarding" className="text-teal font-semibold">
          Crear perfil
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-6">
      <header className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Menú"
          className="text-text-secondary flex h-10 w-10 items-center justify-center rounded-full"
        >
          <Menu className="h-6 w-6" />
        </button>
        <button
          type="button"
          aria-label="Notificaciones"
          className="text-text-secondary flex h-10 w-10 items-center justify-center rounded-full"
        >
          <Bell className="h-6 w-6" />
        </button>
      </header>

      <section className="bg-surface shadow-sammy flex items-center gap-4 rounded-lg p-4">
        <div className="flex-1">
          <p className="text-text-secondary text-sm font-semibold">{greetingForNow()}</p>
          <h1 className="text-text-primary text-2xl font-extrabold">{baby.name}</h1>
          {baby.stage === "prenatal" && baby.dueDate ? (
            <p className="text-text-secondary text-sm">
              Fecha probable de parto: {baby.dueDate}
            </p>
          ) : baby.birthDate ? (
            <p className="text-text-secondary text-sm">{formatAge(baby.birthDate)}</p>
          ) : null}
        </div>
        <Image
          src="/mascots/sammy-health.png"
          alt=""
          width={72}
          height={72}
          className="rounded-2xl"
        />
      </section>

      <EmptySection
        title="Próximo"
        description="Cuando registres sueño y alimentación, SAMMY estimará el próximo evento probable."
        href="/register"
        cta="Registrar el primero"
      />

      <EmptySection
        title="Importante hoy"
        description="Los pendientes de salud y tratamientos aparecerán aquí en cuanto los agregues."
        href="/health"
        cta="Ir a Salud"
      />

      <EmptySection
        title="Hoy hasta ahora"
        description="Un resumen del día se arma automáticamente con tus registros."
        href="/history"
        cta="Ver historia"
      />
    </div>
  );
}

function EmptySection({
  title,
  description,
  href,
  cta,
}: {
  title: string;
  description: string;
  href: string;
  cta: string;
}) {
  return (
    <section className="border-border bg-surface flex flex-col gap-2 rounded-lg border border-dashed p-4">
      <h2 className="text-text-primary text-base font-bold">{title}</h2>
      <p className="text-text-secondary text-sm">{description}</p>
      <Link href={href} className="text-teal text-sm font-semibold">
        {cta} →
      </Link>
    </section>
  );
}

function TodaySkeleton() {
  return (
    <div className="flex flex-col gap-5 pb-6" aria-busy="true" aria-label="Cargando">
      <div className="h-10" />
      <div className="bg-surface-muted h-24 animate-pulse rounded-lg motion-reduce:animate-none" />
      <div className="bg-surface-muted h-20 animate-pulse rounded-lg motion-reduce:animate-none" />
      <div className="bg-surface-muted h-20 animate-pulse rounded-lg motion-reduce:animate-none" />
    </div>
  );
}
