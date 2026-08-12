import { createRepository } from "@/db/repositories/create-repository";
import type { NotificationPreferenceRecord, ReminderRecord } from "@/db/schema";

const base = createRepository<NotificationPreferenceRecord>(
  "notificationPreferences",
  (db) => db.notificationPreferences,
);

export const getNotificationPreference = base.get;

export async function listNotificationPreferences(
  babyId: string,
): Promise<NotificationPreferenceRecord[]> {
  const all = await base.list();
  return all.filter((p) => p.babyId === babyId);
}

/**
 * Sin preferencia guardada, un tipo nunca está silenciado — el default
 * seguro es "todo visible" (sección 31 del master doc: nunca esconder
 * un pendiente de salud sin que el usuario lo pida explícitamente).
 */
export async function isTypeMuted(
  babyId: string,
  type: ReminderRecord["type"],
): Promise<boolean> {
  const prefs = await listNotificationPreferences(babyId);
  const pref = prefs.find((p) => p.type === type);
  return pref ? !pref.inApp : false;
}

/**
 * Upsert — nunca crea una segunda preferencia para el mismo babyId+type.
 * Requiere `familyId` (no solo `babyId`): `firestore.rules` valida
 * `isMember(resource.data.familyId)` en esta colección, igual que en
 * el resto de entidades organizativas — sin el campo, cualquier
 * preferencia sincronizada quedaría rechazada para siempre con
 * `permission-denied` (bug real encontrado al diseñar el pull-sync,
 * ver `docs/RISKS.md`).
 */
export async function setNotificationPreference(
  familyId: string,
  babyId: string,
  type: ReminderRecord["type"],
  patch: Partial<Pick<NotificationPreferenceRecord, "inApp" | "push">>,
  actorId: string,
): Promise<NotificationPreferenceRecord> {
  const prefs = await listNotificationPreferences(babyId);
  const existing = prefs.find((p) => p.type === type);
  if (existing) {
    return base.update(existing.id, patch);
  }
  return base.create(
    { familyId, babyId, type, inApp: patch.inApp ?? true, push: patch.push ?? true },
    actorId,
  );
}
