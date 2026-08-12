"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Bell, BellOff } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { usePushPermission } from "@/features/notifications/use-push-permission";
import {
  listNotificationPreferences,
  setNotificationPreference,
} from "@/db/repositories/notification-preference-repository";
import { cn } from "@/lib/cn";
import type { ReminderRecord } from "@/db/schema";

const REMINDER_TYPES: ReminderRecord["type"][] = [
  "medication",
  "follow_up",
  "consultation",
  "exam",
  "vaccine",
  "measurement",
  "document",
  "question",
  "routine",
];

const TYPE_LABEL: Record<ReminderRecord["type"], string> = {
  medication: "Medicación",
  follow_up: "Seguimiento / control",
  consultation: "Consultas",
  exam: "Exámenes",
  vaccine: "Vacunas",
  measurement: "Mediciones (peso/talla)",
  document: "Documentos",
  question: "Preguntas para el profesional",
  routine: "Rutina general",
};

/**
 * Preferencias de notificación por tipo (sección 31/57 del master
 * doc). Sin preferencia guardada, todo está habilitado — silenciar es
 * siempre una acción explícita del usuario, nunca un default.
 */
export default function NotificationSettingsPage() {
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const {
    state: pushPermission,
    supported: pushSupported,
    request,
  } = usePushPermission();
  const [requesting, setRequesting] = useState(false);

  const preferences = useLiveQuery(
    async () => (baby ? listNotificationPreferences(baby.id) : []),
    [baby?.id],
  );

  async function toggle(
    type: ReminderRecord["type"],
    field: "inApp" | "push",
    current: boolean,
  ) {
    if (!baby || !session) return;
    await setNotificationPreference(
      baby.familyId,
      baby.id,
      type,
      { [field]: !current },
      session.uid,
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-3">
        <Link
          href="/reminders"
          aria-label="Volver"
          className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-text-primary text-xl font-extrabold">Notificaciones</h1>
      </header>

      <section className="border-border bg-surface flex items-start gap-3 rounded-lg border p-4">
        {pushPermission === "granted" ? (
          <Bell className="text-teal mt-0.5 h-5 w-5 shrink-0" />
        ) : (
          <BellOff className="text-text-secondary mt-0.5 h-5 w-5 shrink-0" />
        )}
        <div className="flex-1">
          <h2 className="text-text-primary text-sm font-bold">
            Notificaciones locales del navegador
          </h2>
          <p className="text-text-secondary mt-0.5 text-xs">
            {!pushSupported
              ? "Este navegador no soporta notificaciones. SAMMY sigue avisando dentro de la app en Recordatorios."
              : pushPermission === "granted"
                ? "Activadas — SAMMY puede avisarte cuando algo entra en “ahora”, incluso con la app en segundo plano."
                : pushPermission === "denied"
                  ? "Bloqueadas desde la configuración del navegador. Actívalas desde ahí si quieres recibir avisos."
                  : "Aún no activadas. Sin esto, los recordatorios solo aparecen dentro de la app."}
          </p>
          {pushSupported && pushPermission === "default" ? (
            <button
              type="button"
              disabled={requesting}
              onClick={async () => {
                setRequesting(true);
                try {
                  await request();
                } finally {
                  setRequesting(false);
                }
              }}
              className="rounded-pill bg-teal mt-2 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              Activar notificaciones
            </button>
          ) : null}
        </div>
      </section>

      <p className="text-text-secondary text-xs">
        Estas son notificaciones locales de este dispositivo, no un servicio de mensajería
        en la nube — no requieren enviar tus datos a ningún servidor externo.
      </p>

      <section className="flex flex-col gap-2">
        <h2 className="text-text-secondary text-sm font-semibold">
          Por tipo de recordatorio
        </h2>
        {preferences === undefined ? (
          <div className="bg-surface-muted h-40 animate-pulse rounded-lg motion-reduce:animate-none" />
        ) : (
          <ul className="flex flex-col gap-2">
            {REMINDER_TYPES.map((type) => {
              const pref = preferences.find((p) => p.type === type);
              const inApp = pref?.inApp ?? true;
              const push = pref?.push ?? true;
              return (
                <li
                  key={type}
                  className="border-border bg-surface flex items-center justify-between gap-3 rounded-lg border p-3"
                >
                  <span className="text-text-primary text-sm font-semibold">
                    {TYPE_LABEL[type]}
                  </span>
                  <div className="flex shrink-0 gap-2">
                    <ToggleChip
                      label="En la app"
                      active={inApp}
                      onClick={() => toggle(type, "inApp", inApp)}
                    />
                    <ToggleChip
                      label="Aviso"
                      active={push}
                      onClick={() => toggle(type, "push", push)}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function ToggleChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-pill px-2.5 py-1 text-xs font-bold",
        active ? "bg-teal text-white" : "bg-surface-muted text-text-secondary",
      )}
    >
      {label}
    </button>
  );
}
