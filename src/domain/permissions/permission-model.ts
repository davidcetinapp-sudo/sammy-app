import type {
  CaregiverRecord,
  CaregiverRole,
  PermissionArea,
  PermissionMap,
} from "@/db/schema";

/**
 * Modelo de permisos (sección 40 del master doc: "CUIDADORES Y
 * ROLES"). Puro y determinístico — nunca decide nada por IA ni por
 * heurística, solo aplica las reglas declaradas ahí:
 *
 * - Owner/Tutor: acceso completo siempre, `permissions` no aplica.
 * - Caregiver: rutina + "registros autorizados" por default; salud es
 *   "acceso opcional" — el dueño lo concede marcando `permissions.health`.
 *   Un área concedida a un caregiver es de lectura Y escritura.
 * - Viewer: "lectura según permisos" — un área concedida a un viewer
 *   es SOLO lectura, nunca escritura, sin importar el flag.
 */

export const PERMISSION_AREAS: PermissionArea[] = [
  "routine",
  "growth",
  "health",
  "documents",
  "treatments",
  "settings",
];

export const ROLE_LABEL: Record<CaregiverRole, string> = {
  owner: "Owner / Tutor",
  caregiver: "Cuidador",
  viewer: "Solo lectura",
};

export const PERMISSION_AREA_LABEL: Record<PermissionArea, string> = {
  routine: "Rutina",
  growth: "Crecimiento",
  health: "Salud",
  documents: "Documentos",
  treatments: "Tratamientos",
  settings: "Configuración",
};

const ALL_GRANTED: PermissionMap = {
  routine: true,
  growth: true,
  health: true,
  documents: true,
  treatments: true,
  settings: true,
};

const ALL_DENIED: PermissionMap = {
  routine: false,
  growth: false,
  health: false,
  documents: false,
  treatments: false,
  settings: false,
};

/**
 * Permisos por defecto al crear una invitación de cada rol — el dueño
 * puede ajustar antes de enviarla. Caregiver arranca con rutina
 * concedida (sección 40: "rutina; registros autorizados" es el caso
 * base); salud/documentos/tratamientos/configuración quedan como
 * "acceso opcional" que el owner debe conceder explícitamente. Viewer
 * arranca sin nada concedido — el owner decide qué puede ver.
 */
export function defaultPermissionsForRole(role: CaregiverRole): PermissionMap {
  if (role === "owner") return { ...ALL_GRANTED };
  if (role === "viewer") return { ...ALL_DENIED };
  return { ...ALL_DENIED, routine: true };
}

export type PermissionMode = "view" | "edit";

/**
 * ¿Puede este cuidador `mode` (ver/editar) el área `area`?
 * `owner` siempre puede todo. Para los demás roles, un área no
 * concedida en `permissions` nunca es accesible ni para ver; un área
 * concedida es de solo lectura para `viewer` y de lectura+escritura
 * para `caregiver`.
 */
export function hasPermission(
  caregiver: Pick<CaregiverRecord, "role" | "permissions">,
  area: PermissionArea,
  mode: PermissionMode,
): boolean {
  if (caregiver.role === "owner") return true;
  const granted = caregiver.permissions[area];
  if (!granted) return false;
  if (mode === "view") return true;
  return caregiver.role === "caregiver";
}
