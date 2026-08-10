"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, History, Plus, HeartPulse, CircleUserRound } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Navegación inferior de SAMMY (sección 9/8 del master doc): Hoy,
 * Historia, botón central "+" de registro rápido, Salud, Perfil.
 *
 * ADR-006 (docs/DECISIONS.md): los 4 mascotas contextuales extraídas
 * de Notas/1. (sueño/alimentación/salud/recordatorios) no cubren los 5
 * destinos de esta barra ni encajan bien recortadas a tamaño de ícono
 * de navegación — usar iconografía line-art (lucide-react) coloreada
 * con la paleta oficial, en vez de forzar/deformar la mascota o
 * inventar dinosauros nuevos sin referencia.
 */
const NAV_ITEMS = [
  { href: "/today", label: "Hoy", icon: Home, accent: "text-teal" },
  { href: "/history", label: "Historia", icon: History, accent: "text-purple" },
  { href: "/health", label: "Salud", icon: HeartPulse, accent: "text-green" },
  { href: "/profile", label: "Perfil", icon: CircleUserRound, accent: "text-amber" },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal"
      className="border-border bg-surface/95 supports-[backdrop-filter]:bg-surface/80 sticky bottom-0 z-20 border-t pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur"
    >
      <div className="mx-auto flex max-w-lg items-center justify-between px-2 pt-2">
        {NAV_ITEMS.slice(0, 2).map((item) => (
          <NavLink key={item.href} item={item} active={pathname?.startsWith(item.href)} />
        ))}

        <Link
          href="/register"
          aria-label="Registro rápido"
          className="bg-teal shadow-sammy -mt-6 flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white transition-transform active:scale-95"
        >
          <Plus className="h-7 w-7" strokeWidth={2.5} />
        </Link>

        {NAV_ITEMS.slice(2).map((item) => (
          <NavLink key={item.href} item={item} active={pathname?.startsWith(item.href)} />
        ))}
      </div>
    </nav>
  );
}

function NavLink({
  item,
  active,
}: {
  item: (typeof NAV_ITEMS)[number];
  active?: boolean;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className="flex min-w-14 flex-col items-center gap-1 rounded-2xl px-2 py-1.5 text-xs font-semibold"
    >
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-full transition-colors",
          active ? "bg-surface-muted" : "bg-transparent",
        )}
      >
        <Icon
          className={cn("h-5 w-5", active ? item.accent : "text-text-secondary")}
          strokeWidth={active ? 2.5 : 2}
        />
      </span>
      <span className={active ? "text-text-primary" : "text-text-secondary"}>
        {item.label}
      </span>
    </Link>
  );
}
