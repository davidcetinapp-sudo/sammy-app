import { createRepository } from "@/db/repositories/create-repository";
import type { InvitationRecord } from "@/db/schema";

const base = createRepository<InvitationRecord>("invitations", (db) => db.invitations);

export const createInvitation = base.create;
export const getInvitation = base.get;
export const updateInvitation = base.update;
export const removeInvitation = base.remove;

export async function listInvitationsForFamily(
  familyId: string,
): Promise<InvitationRecord[]> {
  const all = await base.list();
  return all.filter((i) => i.familyId === familyId);
}

export async function listPendingInvitations(
  familyId: string,
): Promise<InvitationRecord[]> {
  const all = await listInvitationsForFamily(familyId);
  return all.filter((i) => !i.usedAt && !isExpired(i));
}

export function isExpired(invitation: InvitationRecord, now: Date = new Date()): boolean {
  return Boolean(invitation.expiresAt) && new Date(invitation.expiresAt!) < now;
}
