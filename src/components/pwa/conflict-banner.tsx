"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { useUnresolvedConflicts } from "@/features/sync/use-unresolved-conflicts";

/**
 * Aviso de conflictos de sync sin resolver (docs/OFFLINE_SYNC.md) —
 * mismo lugar/estilo que `OfflineBanner`, pero solo aparece cuando
 * `pull-sync.ts` detectó una edición simultánea real (raro: dos
 * dispositivos cambiando el mismo registro casi al mismo tiempo).
 * Nunca bloquea la app — solo enlaza a la pantalla de resolución.
 */
export function ConflictBanner() {
  const conflicts = useUnresolvedConflicts();
  if (!conflicts || conflicts.length === 0) return null;

  return (
    <Link
      href="/sync/conflicts"
      className="bg-amber/15 text-amber flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold"
    >
      <AlertTriangle className="h-3.5 w-3.5" />
      {conflicts.length === 1
        ? "Un dato se editó desde dos dispositivos — revisar"
        : `${conflicts.length} datos se editaron desde dos dispositivos — revisar`}
    </Link>
  );
}
