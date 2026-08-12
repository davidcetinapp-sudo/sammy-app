"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { listUnresolvedConflicts } from "@/db/repositories/conflict-repository";

/** `undefined` mientras carga, `[]` sin conflictos — mismo contrato que el resto de hooks basados en `useLiveQuery` de la app. */
export function useUnresolvedConflicts() {
  return useLiveQuery(() => listUnresolvedConflicts(), []);
}
