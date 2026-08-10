"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { getPrimaryBaby } from "@/db/repositories/baby-repository";

/**
 * La raíz no renderiza contenido propio: decide entre onboarding y la
 * app principal según si ya existe un perfil de bebé en este
 * dispositivo (IndexedDB — offline-first desde el primer render, sin
 * esperar red ni auth). Client Component porque IndexedDB solo existe
 * en el navegador.
 */
export default function RootPage() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getPrimaryBaby()
      .then((baby) => {
        if (cancelled) return;
        router.replace(baby ? "/today" : "/onboarding");
      })
      .catch((error: unknown) => {
        console.error("[sammy] failed to read local profile", error);
        if (!cancelled) router.replace("/onboarding");
      })
      .finally(() => {
        if (!cancelled) setChecked(true);
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <main className="bg-background flex min-h-dvh flex-col items-center justify-center gap-4">
      <Image
        src="/brand/sammy-app-icon-master.png"
        alt="SAMMY"
        width={96}
        height={96}
        priority
        className="animate-pulse rounded-3xl motion-reduce:animate-none"
      />
      <span className="sr-only">
        {checked ? "Cargando SAMMY…" : "Verificando tu perfil…"}
      </span>
    </main>
  );
}
