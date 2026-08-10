import { createRepository } from "@/db/repositories/create-repository";
import type { ReminderRecord } from "@/db/schema";

const base = createRepository<ReminderRecord>("reminders", (db) => db.reminders);

export const createReminder = base.create;
export const getReminder = base.get;
export const updateReminder = base.update;
export const removeReminder = base.remove;

export async function listRemindersForBaby(babyId: string): Promise<ReminderRecord[]> {
  const all = await base.list();
  return all.filter((r) => r.babyId === babyId);
}

/**
 * Recordatorios sin completar, ordenados por vencimiento. La
 * clasificación ahora/hoy/próximos/vencidos (sección 31 del master
 * doc) la calcula el motor de prioridades en M4/M7 a partir de esta
 * lista — este repositorio solo persiste, no decide urgencia.
 */
export async function listPendingReminders(babyId: string): Promise<ReminderRecord[]> {
  const all = await listRemindersForBaby(babyId);
  return all.filter((r) => !r.completedAt).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
}
