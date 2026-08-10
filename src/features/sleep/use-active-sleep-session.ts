"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { getActiveSleepSession } from "@/db/repositories/sleep-repository";
import type { SleepSessionRecord } from "@/db/schema";

/**
 * Sesión de sueño activa del bebé (sin `endedAt`), reactiva.
 *
 * `undefined` = todavía no se resolvió la consulta (loading real).
 * `null` = se resolvió y no hay ninguna sesión activa.
 *
 * dexie-react-hooks no distingue "cargando" de "resuelto a undefined"
 * — si el querier devuelve `undefined`, ambos estados se ven iguales
 * y la UI se queda en loading para siempre en el caso común de "no
 * hay sesión activa". Por eso el querier nunca devuelve `undefined`
 * a propósito: usa `null` para "resuelto, sin datos".
 */
export function useActiveSleepSession(
  babyId: string | undefined,
): SleepSessionRecord | null | undefined {
  return useLiveQuery(async () => {
    if (!babyId) return null;
    return (await getActiveSleepSession(babyId)) ?? null;
  }, [babyId]);
}
