"use client";

import { useState } from "react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { createNoteEvent, removeNoteEvent } from "@/db/repositories/note-repository";
import { QuickLogHeader } from "@/features/register/quick-log-header";
import { SavedConfirmation } from "@/features/register/saved-confirmation";
import { AreaGuard } from "@/features/permissions/area-guard";
import type { NoteEventRecord } from "@/db/schema";

export default function RegisterNotePage() {
  return (
    <AreaGuard area="routine" mode="edit">
      <RegisterNoteForm />
    </AreaGuard>
  );
}

function RegisterNoteForm() {
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [text, setText] = useState("");
  const [lastSaved, setLastSaved] = useState<NoteEventRecord | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [pending, setPending] = useState(false);

  async function save() {
    if (!baby || !session || pending || !text.trim()) return;
    setPending(true);
    try {
      const record = await createNoteEvent(
        {
          familyId: baby.familyId,
          babyId: baby.id,
          text: text.trim(),
          occurredAt: new Date().toISOString(),
        },
        session.uid,
      );
      setLastSaved(record);
      setText("");
    } finally {
      setPending(false);
    }
  }

  async function undo() {
    if (!lastSaved) return;
    setUndoing(true);
    try {
      await removeNoteEvent(lastSaved.id);
      setLastSaved(null);
    } finally {
      setUndoing(false);
    }
  }

  if (lastSaved) {
    return (
      <div className="flex flex-col gap-6">
        <QuickLogHeader title="Nota / Evento" />
        <SavedConfirmation
          message="Nota guardada"
          onUndo={undo}
          onDone={() => setLastSaved(null)}
          undoing={undoing}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <QuickLogHeader title="Nota / Evento" />
      <label className="flex flex-col gap-1.5">
        <span className="text-text-primary text-sm font-semibold">
          ¿Qué quieres anotar?
        </span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          autoFocus
          placeholder="Ej. Primera vez que se rió con las cosquillas"
          className="border-border bg-surface text-text-primary focus:border-teal rounded-md border px-4 py-3 text-base outline-none"
        />
      </label>
      <button
        type="button"
        onClick={save}
        disabled={pending || !text.trim()}
        className="rounded-pill bg-teal shadow-sammy px-6 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        Guardar
      </button>
    </div>
  );
}
