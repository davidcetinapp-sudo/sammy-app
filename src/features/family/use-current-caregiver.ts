"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useAuth } from "@/features/auth/auth-context";
import { listCaregiversForFamily } from "@/db/repositories/caregiver-repository";
import { defaultPermissionsForRole } from "@/domain/permissions/permission-model";
import type { CaregiverRecord, CaregiverRole, PermissionMap } from "@/db/schema";

export interface EffectiveCaregiver {
  role: CaregiverRole;
  permissions: PermissionMap;
  userId: string;
  /** `null` cuando es el fallback implícito de abajo — no hay registro real todavía. */
  record: CaregiverRecord | null;
}

/**
 * El `CaregiverRecord` efectivo del usuario activo para una familia.
 *
 * Si la familia todavía no tiene NINGÚN `CaregiverRecord` (familias
 * creadas antes de M8, o datos demo — el fixture no declara "quién"
 * los usa), el usuario del dispositivo actual se trata como Owner
 * implícito: es la única persona usando esos datos, así que negarle
 * acceso sería peor que asumir lo obvio. En cuanto exista al menos un
 * `CaregiverRecord` real para la familia, este fallback deja de
 * aplicar — si el usuario activo no está entre ellos, degrada a
 * "viewer sin permisos" (más seguro que asumir owner).
 */
export function useCurrentCaregiver(
  familyId: string | undefined,
): EffectiveCaregiver | null | undefined {
  const { session } = useAuth();
  return useLiveQuery(async () => {
    if (!familyId || !session) return null;
    const all = await listCaregiversForFamily(familyId);

    if (all.length === 0) {
      return {
        role: "owner" as const,
        permissions: defaultPermissionsForRole("owner"),
        userId: session.uid,
        record: null,
      };
    }

    const mine = all.find((c) => c.userId === session.uid);
    if (!mine) {
      return {
        role: "viewer" as const,
        permissions: defaultPermissionsForRole("viewer"),
        userId: session.uid,
        record: null,
      };
    }

    return {
      role: mine.role,
      permissions: mine.permissions,
      userId: mine.userId,
      record: mine,
    };
  }, [familyId, session?.uid]);
}
