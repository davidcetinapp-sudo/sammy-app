"use client";

import { useHasMounted } from "@/hooks/use-has-mounted";
import { REGISTER_CATEGORIES, type RegisterCategory } from "./categories";

/**
 * Favoritos/uso frecuente en el registro rápido (M3-P1-b, sección 11
 * del master doc). Puramente una preferencia de UI de este
 * dispositivo — no es una entidad de dominio sincronizable (no lleva
 * `SyncEnvelope`), así que vive en `localStorage`, igual que el tema o
 * `sammy_local_user_id`, no en Dexie.
 */
const STORAGE_KEY = "sammy_register_category_usage";

function readUsage(): Record<string, number> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function recordCategoryUsage(slug: string): void {
  try {
    const usage = readUsage();
    usage[slug] = (usage[slug] ?? 0) + 1;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(usage));
  } catch {
    // localStorage puede fallar (modo privado, cuota) — degradar en
    // silencio: perder el contador de frecuencia no es crítico.
  }
}

/**
 * Las categorías más usadas en este dispositivo, más recientes
 * primero en caso de empate. `useHasMounted()` evita leer
 * `localStorage` durante el render de servidor (mismatch de
 * hidratación) — antes de montar, siempre `[]`.
 */
export function useRecentCategories(limit = 3): RegisterCategory[] {
  const mounted = useHasMounted();
  if (!mounted) return [];

  const usage = readUsage();
  return REGISTER_CATEGORIES.filter((c) => (usage[c.slug] ?? 0) > 0)
    .sort((a, b) => (usage[b.slug] ?? 0) - (usage[a.slug] ?? 0))
    .slice(0, limit);
}
