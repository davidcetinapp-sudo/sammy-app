import { createRepository } from "@/db/repositories/create-repository";
import type { NoteEventRecord } from "@/db/schema";

const base = createRepository<NoteEventRecord>("events", (db) => db.events);

export const createNoteEvent = base.create;
export const getNoteEvent = base.get;
export const updateNoteEvent = base.update;
export const removeNoteEvent = base.remove;

export async function listNoteEventsForBaby(babyId: string): Promise<NoteEventRecord[]> {
  const all = await base.list();
  return all.filter((e) => e.babyId === babyId);
}
