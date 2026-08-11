"use client";

import { useEffect, useState } from "react";
import { Moon, Sunrise } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { useActiveSleepSession } from "@/features/sleep/use-active-sleep-session";
import {
  createSleepSession,
  removeSleepSession,
  updateSleepSession,
} from "@/db/repositories/sleep-repository";
import { QuickLogHeader } from "@/features/register/quick-log-header";
import { SavedConfirmation } from "@/features/register/saved-confirmation";
import { BackfillTimeField } from "@/features/register/backfill-time-field";
import { AreaGuard } from "@/features/permissions/area-guard";
import type { SleepSessionRecord } from "@/db/schema";

export default function RegisterSleepPage() {
  return (
    <AreaGuard area="routine" mode="edit">
      <RegisterSleepForm />
    </AreaGuard>
  );
}

function RegisterSleepForm() {
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const activeSession = useActiveSleepSession(baby?.id);

  const [lastSaved, setLastSaved] = useState<SleepSessionRecord | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [pending, setPending] = useState(false);
  const [startedAtOverride, setStartedAtOverride] = useState<string | null>(null);
  const [endedAtOverride, setEndedAtOverride] = useState<string | null>(null);

  async function startSleep(kind: SleepSessionRecord["kind"]) {
    if (!baby || !session || pending) return;
    setPending(true);
    try {
      const record = await createSleepSession(
        {
          familyId: baby.familyId,
          babyId: baby.id,
          kind,
          startedAt: startedAtOverride ?? new Date().toISOString(),
        },
        session.uid,
      );
      setLastSaved(record);
      setStartedAtOverride(null);
    } finally {
      setPending(false);
    }
  }

  async function endSleep() {
    if (!activeSession || pending) return;
    setPending(true);
    try {
      const record = await updateSleepSession(activeSession.id, {
        endedAt: endedAtOverride ?? new Date().toISOString(),
      });
      setLastSaved(record);
      setEndedAtOverride(null);
    } finally {
      setPending(false);
    }
  }

  async function undoLastSaved() {
    if (!lastSaved) return;
    setUndoing(true);
    try {
      await removeSleepSession(lastSaved.id);
      setLastSaved(null);
    } finally {
      setUndoing(false);
    }
  }

  if (lastSaved) {
    return (
      <div className="flex flex-col gap-6">
        <QuickLogHeader title="Sueño" />
        <SavedConfirmation
          message={lastSaved.endedAt ? "Sueño finalizado" : "Sueño registrado"}
          onUndo={undoLastSaved}
          onDone={() => setLastSaved(null)}
          undoing={undoing}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <QuickLogHeader title="Sueño" />

      {activeSession === undefined || baby === undefined ? (
        <div
          className="bg-surface-muted h-40 animate-pulse rounded-lg motion-reduce:animate-none"
          aria-busy="true"
        />
      ) : activeSession ? (
        <ActiveSleepCard
          session={activeSession}
          onEnd={endSleep}
          pending={pending}
          endedAtOverride={endedAtOverride}
          onEndedAtChange={setEndedAtOverride}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <BackfillTimeField
            label="Hora de inicio"
            value={startedAtOverride}
            onChange={setStartedAtOverride}
          />
          <button
            type="button"
            onClick={() => startSleep("nap")}
            disabled={pending}
            className="border-border bg-surface flex items-center gap-3 rounded-lg border p-4 text-left disabled:opacity-60"
          >
            <Sunrise className="text-amber h-6 w-6" />
            <span>
              <span className="text-text-primary block font-semibold">
                Empezó una siesta
              </span>
              <span className="text-text-secondary block text-sm">
                {startedAtOverride ? "Hora elegida" : "Ahora mismo"}
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => startSleep("night")}
            disabled={pending}
            className="border-border bg-surface flex items-center gap-3 rounded-lg border p-4 text-left disabled:opacity-60"
          >
            <Moon className="text-purple h-6 w-6" />
            <span>
              <span className="text-text-primary block font-semibold">
                Empezó sueño nocturno
              </span>
              <span className="text-text-secondary block text-sm">
                {startedAtOverride ? "Hora elegida" : "Ahora mismo"}
              </span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

function ActiveSleepCard({
  session,
  onEnd,
  pending,
  endedAtOverride,
  onEndedAtChange,
}: {
  session: SleepSessionRecord;
  onEnd: () => void;
  pending: boolean;
  endedAtOverride: string | null;
  onEndedAtChange: (iso: string | null) => void;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, []);

  const elapsedMin = Math.max(
    0,
    Math.round((now - new Date(session.startedAt).getTime()) / 60_000),
  );

  return (
    <div className="bg-surface-muted flex flex-col items-center gap-4 rounded-lg p-6 text-center">
      <Moon className="text-purple h-10 w-10" />
      <div>
        <p className="text-text-primary text-lg font-extrabold">
          {session.kind === "night" ? "Durmiendo (nocturno)" : "Durmiendo (siesta)"}
        </p>
        <p className="text-text-secondary text-sm">
          Desde las{" "}
          {new Date(session.startedAt).toLocaleTimeString("es-CO", {
            hour: "2-digit",
            minute: "2-digit",
          })}{" "}
          · {elapsedMin} min
        </p>
      </div>
      <BackfillTimeField
        label="Hora de fin"
        value={endedAtOverride}
        onChange={onEndedAtChange}
      />
      <button
        type="button"
        onClick={onEnd}
        disabled={pending}
        className="rounded-pill bg-teal shadow-sammy w-full px-6 py-3 text-base font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
      >
        Finalizar sueño
      </button>
    </div>
  );
}
