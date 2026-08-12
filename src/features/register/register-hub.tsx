"use client";

import Link from "next/link";
import Image from "next/image";
import { X } from "lucide-react";
import {
  REGISTER_CATEGORIES,
  type RegisterCategory,
} from "@/features/register/categories";
import {
  recordCategoryUsage,
  useRecentCategories,
} from "@/features/register/use-recent-categories";

// Clases completas y literales (no interpoladas) para que Tailwind las
// detecte en el build — ver src/features/register/categories.ts.
const ACCENT_CLASSES: Record<RegisterCategory["accent"], string> = {
  teal: "bg-teal/10 text-teal",
  amber: "bg-amber/10 text-amber",
  purple: "bg-purple/10 text-purple",
  blue: "bg-blue/10 text-blue",
  green: "bg-green/10 text-green",
  coral: "bg-coral/10 text-coral",
};

/**
 * Registro rápido (sección 11 del master doc). Ruta navegable — no
 * solo un modal — para que el estado sobreviva a un refresh y sea
 * enlazable desde otras pantallas (ej. Salud). "Frecuentes" (M3-P1-b)
 * agrega un atajo arriba con las categorías más usadas en este
 * dispositivo — la cuadrícula completa de abajo nunca desaparece, así
 * que nada queda oculto por la preferencia aprendida.
 */
export function RegisterHub() {
  const recent = useRecentCategories(3);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center justify-between">
        <h1 className="text-text-primary text-xl font-extrabold">
          ¿Qué quieres registrar?
        </h1>
        <Link
          href="/today"
          aria-label="Cerrar"
          className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" />
        </Link>
      </header>

      {recent.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-text-secondary text-sm font-bold">Frecuentes</h2>
          <div className="grid grid-cols-3 gap-3">
            {recent.map((category) => (
              <CategoryTile key={category.slug} category={category} />
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        {recent.length > 0 ? (
          <h2 className="text-text-secondary text-sm font-bold">Todas</h2>
        ) : null}
        <div className="grid grid-cols-3 gap-3">
          {REGISTER_CATEGORIES.map((category) => (
            <CategoryTile key={category.slug} category={category} />
          ))}
        </div>
      </div>
    </div>
  );
}

function CategoryTile({ category }: { category: RegisterCategory }) {
  return (
    <Link
      href={`/register/${category.slug}`}
      onClick={() => recordCategoryUsage(category.slug)}
      className="border-border bg-surface flex flex-col items-center gap-2 rounded-lg border p-3 text-center transition-transform active:scale-95"
    >
      {category.mascot ? (
        <span className="bg-surface-muted flex h-14 w-14 items-center justify-center overflow-hidden rounded-full">
          <Image
            src={category.mascot}
            alt=""
            width={56}
            height={56}
            className="h-full w-full object-cover"
          />
        </span>
      ) : (
        <span
          className={`flex h-11 w-11 items-center justify-center rounded-full ${ACCENT_CLASSES[category.accent]}`}
        >
          <category.icon className="h-5 w-5" />
        </span>
      )}
      <span className="text-text-primary text-xs font-semibold">{category.label}</span>
    </Link>
  );
}
