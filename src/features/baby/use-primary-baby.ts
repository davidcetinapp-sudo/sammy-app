"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { getDb } from "@/db/client";
import type { BabyRecord } from "@/db/schema";

/**
 * Bebé activo del dispositivo, reactivo a cambios en Dexie (se
 * re-renderiza solo si `babies` cambia — offline-first, sin red).
 * `undefined` mientras carga, `null` si no hay ningún perfil todavía
 * (caso cubierto por la redirección a /onboarding en `src/app/page.tsx`,
 * pero cada pantalla debe poder mostrar su propio empty state si se
 * navega directo por URL).
 */
export function usePrimaryBaby(): BabyRecord | null | undefined {
  return useLiveQuery(async () => {
    const all = await getDb().babies.orderBy("updatedAt").reverse().toArray();
    return all[0] ?? null;
  }, []);
}
