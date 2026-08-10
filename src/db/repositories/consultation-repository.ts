import { createRepository } from "@/db/repositories/create-repository";
import type { ConsultationRecord } from "@/db/schema";

const base = createRepository<ConsultationRecord>(
  "consultations",
  (db) => db.consultations,
);

export const createConsultation = base.create;
export const getConsultation = base.get;
export const updateConsultation = base.update;
export const removeConsultation = base.remove;

export async function listConsultationsForBaby(
  babyId: string,
): Promise<ConsultationRecord[]> {
  const all = await base.list();
  return all.filter((c) => c.babyId === babyId);
}

export async function getNextConsultation(
  babyId: string,
  now: Date = new Date(),
): Promise<ConsultationRecord | undefined> {
  const upcoming = (await listConsultationsForBaby(babyId)).filter(
    (c) => c.status === "scheduled" && new Date(c.scheduledAt) >= now,
  );
  return upcoming.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))[0];
}
