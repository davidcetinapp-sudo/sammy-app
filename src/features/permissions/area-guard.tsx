"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Lock } from "lucide-react";
import { useAreaAccess } from "@/features/permissions/use-area-access";
import {
  PERMISSION_AREA_LABEL,
  type PermissionMode,
} from "@/domain/permissions/permission-model";
import type { PermissionArea } from "@/db/schema";

/**
 * Envoltura de pantalla completa: solo renderiza `children` si el
 * cuidador activo tiene `mode` sobre `area` (M8-P1-a). `mode="view"`
 * para listas/detalle, `mode="edit"` para formularios de creación —
 * un área no concedida deniega ambos; un área concedida a un `viewer`
 * deniega solo `edit` (misma semántica que `hasPermission()`).
 */
export function AreaGuard({
  area,
  mode = "edit",
  children,
}: {
  area: PermissionArea;
  mode?: PermissionMode;
  children: ReactNode;
}) {
  const { loading, canView, canEdit } = useAreaAccess(area);
  const allowed = mode === "edit" ? canEdit : canView;

  if (loading) {
    return (
      <div
        className="bg-surface-muted h-40 animate-pulse rounded-lg motion-reduce:animate-none"
        aria-busy="true"
      />
    );
  }

  if (!allowed) {
    return <NoAreaAccess area={area} mode={mode} />;
  }

  return <>{children}</>;
}

export function NoAreaAccess({
  area,
  mode,
}: {
  area: PermissionArea;
  mode: PermissionMode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <Image
        src="/mascots/sammy-reminders.png"
        alt=""
        width={80}
        height={80}
        className="rounded-2xl"
      />
      <Lock className="text-text-secondary h-6 w-6" />
      <h1 className="text-text-primary text-lg font-extrabold">Sin acceso</h1>
      <p className="text-text-secondary max-w-xs text-sm">
        {mode === "edit"
          ? `No tienes permiso para registrar en ${PERMISSION_AREA_LABEL[area]}. Pídele al Owner de la familia que te lo conceda desde /family.`
          : `No tienes permiso para ver ${PERMISSION_AREA_LABEL[area]}. Pídele al Owner de la familia que te lo conceda desde /family.`}
      </p>
      <Link
        href="/today"
        className="rounded-pill bg-teal mt-2 px-6 py-3 text-sm font-bold text-white"
      >
        Ir a Hoy
      </Link>
    </div>
  );
}
