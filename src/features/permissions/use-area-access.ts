"use client";

import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useCurrentCaregiver } from "@/features/family/use-current-caregiver";
import { hasPermission } from "@/domain/permissions/permission-model";
import type { PermissionArea } from "@/db/schema";

export interface AreaAccess {
  /** `true` mientras se resuelve el bebé/cuidador activo — evita parpadear "sin acceso". */
  loading: boolean;
  canView: boolean;
  canEdit: boolean;
}

/**
 * Enforcement real de `hasPermission()` (M8-P1-a, sección 40 del
 * master doc) para una pantalla concreta. Antes de esto, el modelo de
 * permisos solo se aplicaba en `/family`; un `viewer`/`caregiver` sin
 * el área concedida podía navegar directo a un formulario y guardar
 * igual. Este hook es el punto único que cada pantalla de registro/
 * salud consulta — mismo resultado que verían las reglas de Firestore
 * el día que exista sync real (misma semántica, ver
 * `firebase/firestore.rules`).
 */
export function useAreaAccess(area: PermissionArea): AreaAccess {
  const baby = usePrimaryBaby();
  const caregiver = useCurrentCaregiver(baby?.familyId);

  if (baby === undefined) {
    return { loading: true, canView: false, canEdit: false };
  }
  if (baby === null) {
    return { loading: false, canView: false, canEdit: false };
  }
  // `baby` ya es real, así que `baby.familyId` ya está definido.
  // `useCurrentCaregiver` solo devuelve `null` por su propia guarda
  // interna (`!familyId || !session`) — con un `familyId` real, un
  // `null` aquí es el resultado transitorio de una ejecución previa del
  // hook (antes de que `familyId` pasara de `undefined` al valor real),
  // no una denegación genuina. Tratarlo como "cargando" evita un
  // parpadeo falso de "Sin acceso" justo después de que `baby` resuelve
  // — bug real encontrado por `tests/e2e/offline.spec.ts` en mobile-safari.
  if (caregiver === undefined || caregiver === null) {
    return { loading: true, canView: false, canEdit: false };
  }
  return {
    loading: false,
    canView: hasPermission(caregiver, area, "view"),
    canEdit: hasPermission(caregiver, area, "edit"),
  };
}
