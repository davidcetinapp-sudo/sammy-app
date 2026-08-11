"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Pin, SlidersHorizontal } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useCurrentCaregiver } from "@/features/family/use-current-caregiver";
import { usePrioritizedReminders } from "@/features/priority/use-prioritized-reminders";
import { UrgencyPill, URGENCY_LABEL } from "@/features/priority/urgency-pill";
import { updateReminder } from "@/db/repositories/reminder-repository";
import { cn } from "@/lib/cn";
import type { UrgencyBucket } from "@/domain/priority/priority-engine";

// Vencidos y Ahora primero — lo más urgente siempre arriba (sección 32 del master doc).
const BUCKET_ORDER: UrgencyBucket[] = ["overdue", "now", "today", "upcoming"];

/**
 * Centro de Prioridades completo (sección 31/32/57 del master doc):
 * todos los pendientes agrupados por urgencia, con acción de
 * completar. `usePrioritizedReminders` ya excluye los tipos
 * silenciados en `/settings/notifications`.
 */
export default function RemindersPage() {
  const baby = usePrimaryBaby();
  const caregiver = useCurrentCaregiver(baby?.familyId);
  const canPin = caregiver?.role === "owner";
  const priorities = usePrioritizedReminders(baby?.id);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [pinningId, setPinningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function complete(id: string) {
    if (completingId) return;
    setCompletingId(id);
    setError(null);
    try {
      await updateReminder(id, { completedAt: new Date().toISOString() });
    } catch (e) {
      setError(
        "No pudimos completar el recordatorio en este dispositivo. Intenta de nuevo.",
      );
      console.error("[sammy] failed to complete reminder", e);
    } finally {
      setCompletingId(null);
    }
  }

  async function togglePin(id: string, pinned: boolean | undefined) {
    if (pinningId) return;
    setPinningId(id);
    setError(null);
    try {
      await updateReminder(id, { pinned: !pinned });
    } catch (e) {
      setError("No pudimos fijar el recordatorio en este dispositivo. Intenta de nuevo.");
      console.error("[sammy] failed to pin reminder", e);
    } finally {
      setPinningId(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/today"
            aria-label="Volver"
            className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-text-primary text-xl font-extrabold">Recordatorios</h1>
        </div>
        <Link
          href="/settings/notifications"
          aria-label="Preferencias de notificación"
          className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
        >
          <SlidersHorizontal className="h-5 w-5" />
        </Link>
      </header>

      {error ? <p className="text-coral text-sm font-semibold">{error}</p> : null}

      {priorities === undefined ? (
        <div className="bg-surface-muted h-40 animate-pulse rounded-lg motion-reduce:animate-none" />
      ) : priorities.length === 0 ? (
        <p className="text-text-secondary py-12 text-center text-sm">
          No tienes pendientes ahora mismo. Los recordatorios de salud confirmados y las
          tareas organizativas aparecerán aquí.
        </p>
      ) : (
        BUCKET_ORDER.map((bucket) => {
          const items = priorities.filter((p) => p.urgencyBucket === bucket);
          if (items.length === 0) return null;
          return (
            <section key={bucket} className="flex flex-col gap-2">
              <h2 className="text-text-secondary text-sm font-bold">
                {URGENCY_LABEL[bucket]} ({items.length})
              </h2>
              <ul className="flex flex-col gap-2">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="bg-surface shadow-sammy flex items-center gap-3 rounded-lg p-3"
                  >
                    <button
                      type="button"
                      onClick={() => complete(item.id)}
                      disabled={completingId === item.id}
                      aria-label={`Completar ${item.title}`}
                      className="border-border text-text-secondary flex h-7 w-7 shrink-0 items-center justify-center rounded-full border disabled:opacity-50"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-text-primary truncate font-semibold">
                        {item.title}
                      </p>
                      {item.hasMedicalSource ? (
                        <p className="text-amber text-xs">Indicado</p>
                      ) : null}
                    </div>
                    {canPin ? (
                      <button
                        type="button"
                        onClick={() => togglePin(item.id, item.pinned)}
                        disabled={pinningId === item.id}
                        aria-label={
                          item.pinned
                            ? `Dejar de fijar ${item.title}`
                            : `Fijar ${item.title}`
                        }
                        aria-pressed={Boolean(item.pinned)}
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full disabled:opacity-50",
                          item.pinned
                            ? "text-teal"
                            : "text-text-secondary/50 hover:text-text-secondary",
                        )}
                      >
                        <Pin
                          className="h-4 w-4"
                          fill={item.pinned ? "currentColor" : "none"}
                        />
                      </button>
                    ) : null}
                    <UrgencyPill bucket={item.urgencyBucket} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
