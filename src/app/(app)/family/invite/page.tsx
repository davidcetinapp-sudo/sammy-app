"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { createInvitation } from "@/db/repositories/invitation-repository";
import { getFamily } from "@/db/repositories/family-repository";
import { logAuditEvent } from "@/db/repositories/audit-repository";
import {
  PERMISSION_AREAS,
  PERMISSION_AREA_LABEL,
  ROLE_LABEL,
  defaultPermissionsForRole,
} from "@/domain/permissions/permission-model";
import { HealthSectionHeader } from "@/features/health/health-section-header";
import { cn } from "@/lib/cn";
import type { CaregiverRole, PermissionMap } from "@/db/schema";

const INVITABLE_ROLES: Extract<CaregiverRole, "caregiver" | "viewer">[] = [
  "caregiver",
  "viewer",
];

export default function InviteCaregiverPage() {
  const router = useRouter();
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const [role, setRole] = useState<CaregiverRole>("caregiver");
  const [permissions, setPermissions] = useState<PermissionMap>(
    defaultPermissionsForRole("caregiver"),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function selectRole(next: CaregiverRole) {
    setRole(next);
    setPermissions(defaultPermissionsForRole(next));
  }

  async function generate() {
    if (!baby || !session || pending) return;
    setPending(true);
    setError(null);
    try {
      const family = await getFamily(baby.familyId);
      const invitation = await createInvitation(
        {
          familyId: baby.familyId,
          familyName: family?.name ?? "tu familia",
          role,
          permissions,
        },
        session.uid,
      );
      await logAuditEvent(
        {
          familyId: baby.familyId,
          action: "invitacion_creada",
          entityType: "invitation",
          entityId: invitation.id,
        },
        session.uid,
      );
      setInviteUrl(`${window.location.origin}/join/${invitation.id}`);
    } catch (e) {
      setError("No pudimos crear la invitación en este dispositivo. Intenta de nuevo.");
      console.error("[sammy] failed to create invitation", e);
    } finally {
      setPending(false);
    }
  }

  async function copyLink() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      // El enlace ya está visible y seleccionable arriba — el usuario
      // puede copiarlo a mano, así que esto no bloquea el flujo.
      setError(
        "No pudimos copiar automáticamente. Selecciona el enlace de arriba y cópialo.",
      );
      console.error("[sammy] failed to copy invite link", e);
    }
  }

  if (inviteUrl) {
    return (
      <div className="flex flex-col gap-4">
        <HealthSectionHeader title="Invitación creada" backHref="/family" />
        <div className="bg-surface shadow-sammy flex flex-col gap-3 rounded-lg p-4">
          <p className="text-text-secondary text-sm">
            Comparte este enlace con quien quieres invitar como{" "}
            <strong>{ROLE_LABEL[role]}</strong>. Solo funciona una vez.
          </p>
          <p className="border-border bg-surface-muted overflow-x-auto rounded-md border p-3 font-mono text-xs break-all">
            {inviteUrl}
          </p>
          <button
            type="button"
            onClick={copyLink}
            className="rounded-pill bg-teal px-4 py-2 text-sm font-bold text-white"
          >
            {copied ? "Copiado ✓" : "Copiar enlace"}
          </button>
          {error ? <p className="text-coral text-sm font-semibold">{error}</p> : null}
        </div>
        <button
          type="button"
          onClick={() => router.push("/family")}
          className="rounded-pill border-border text-text-primary border px-6 py-3 text-base font-bold"
        >
          Volver a Familia
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <HealthSectionHeader title="Invitar cuidador" backHref="/family" />

      <fieldset className="flex flex-col gap-1.5">
        <legend className="text-text-primary text-sm font-semibold">Rol</legend>
        <div className="grid grid-cols-2 gap-2">
          {INVITABLE_ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => selectRole(r)}
              className={cn(
                "rounded-md border px-3 py-2.5 text-left text-sm font-semibold",
                role === r
                  ? "border-teal bg-surface-muted text-text-primary"
                  : "border-border text-text-secondary",
              )}
            >
              {ROLE_LABEL[r]}
            </button>
          ))}
        </div>
        <p className="text-text-secondary text-xs">
          {role === "caregiver"
            ? "Puede ver y editar las áreas que marques abajo."
            : "Solo puede ver las áreas que marques abajo — nunca edita."}
        </p>
      </fieldset>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="text-text-primary text-sm font-semibold">
          Áreas con acceso
        </legend>
        <div className="flex flex-col gap-2">
          {PERMISSION_AREAS.map((area) => (
            <label
              key={area}
              className="border-border bg-surface flex items-center justify-between rounded-md border p-3"
            >
              <span className="text-text-primary text-sm font-semibold">
                {PERMISSION_AREA_LABEL[area]}
              </span>
              <input
                type="checkbox"
                checked={permissions[area]}
                onChange={(e) =>
                  setPermissions((prev) => ({ ...prev, [area]: e.target.checked }))
                }
                className="accent-teal h-4 w-4"
              />
            </label>
          ))}
        </div>
      </fieldset>

      {error ? <p className="text-coral text-sm font-semibold">{error}</p> : null}

      <button
        type="button"
        onClick={generate}
        disabled={pending || !baby}
        className="rounded-pill bg-teal shadow-sammy px-6 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        {pending ? "Generando…" : "Generar invitación"}
      </button>
    </div>
  );
}
