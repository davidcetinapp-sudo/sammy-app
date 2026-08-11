"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import Image from "next/image";
import { useAuth } from "@/features/auth/auth-context";

/**
 * Envoltura de toda la app (M8-P1-b, montada en el layout raíz):
 * cuando Firebase está configurado, `AuthProvider` deja de usar la
 * sesión local-only (ADR-012) y espera una sesión real de Firebase
 * Auth — sin este guard, un usuario que nunca inició sesión se
 * quedaría con `session === null` y cada acción de "crear" fallaría
 * en silencio (`if (!session) return`), incluyendo el onboarding
 * mismo. Si Firebase NO está configurado (la mayoría de los casos —
 * SAMMY funciona 100% local sin esto), este componente no hace nada:
 * `isFirebaseBacked` es `false` y el fallback local-only sigue siendo
 * síncrono, sin este guard de por medio. Excluye `/login` de sí mismo
 * — si no, nunca se podría llegar a la pantalla que resuelve el
 * problema.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { session, status, isFirebaseBacked } = useAuth();
  const onLoginPage = pathname === "/login";

  useEffect(() => {
    if (isFirebaseBacked && status === "ready" && !session && !onLoginPage) {
      router.replace("/login");
    }
  }, [isFirebaseBacked, status, session, onLoginPage, router]);

  if (onLoginPage) return <>{children}</>;

  if (isFirebaseBacked && status === "loading") {
    return (
      <main className="bg-background flex min-h-dvh flex-col items-center justify-center gap-4">
        <Image
          src="/brand/sammy-app-icon-master.png"
          alt="SAMMY"
          width={80}
          height={80}
          priority
          className="animate-pulse rounded-3xl motion-reduce:animate-none"
        />
      </main>
    );
  }

  if (isFirebaseBacked && !session) {
    // A punto de redirigir — evita un parpadeo de contenido protegido.
    return null;
  }

  return <>{children}</>;
}
