"use client";

import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "@/hooks/use-online-status";

/**
 * SAMMY funciona sin conexión por diseño — este banner no bloquea
 * nada, solo tranquiliza: confirma que lo que registres se está
 * guardando en este dispositivo (sección 42 del master doc,
 * "offline-first"). Aparece/desaparece solo, sin acción del usuario.
 */
export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="bg-amber/15 text-amber flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold"
    >
      <WifiOff className="h-3.5 w-3.5" />
      Sin conexión — tus cambios se guardan en este dispositivo.
    </div>
  );
}
