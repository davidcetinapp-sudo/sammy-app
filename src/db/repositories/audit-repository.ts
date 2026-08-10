import { createRepository } from "@/db/repositories/create-repository";
import type { AuditEventRecord } from "@/db/schema";

const base = createRepository<AuditEventRecord>("auditEvents", (db) => db.auditEvents);

export const getAuditEvent = base.get;

export async function listAuditEventsForFamily(
  familyId: string,
): Promise<AuditEventRecord[]> {
  const all = await base.list();
  return all
    .filter((e) => e.familyId === familyId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/**
 * Único punto de escritura de `auditEvents` (sección 41 del master
 * doc). La tabla existe desde M2 pero no tenía productor real hasta
 * M8 — nunca guarda el documento/contenido completo, solo la
 * referencia (`entityId`) y la acción.
 */
export async function logAuditEvent(
  event: {
    familyId: string;
    action: string;
    entityType: string;
    entityId: string;
  },
  actorId: string,
): Promise<AuditEventRecord> {
  return base.create({ ...event, actorId }, actorId);
}
