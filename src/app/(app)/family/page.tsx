"use client";

import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, Plus, ShieldCheck, Trash2, UserCircle } from "lucide-react";
import { usePrimaryBaby } from "@/features/baby/use-primary-baby";
import { useAuth } from "@/features/auth/auth-context";
import { useCurrentCaregiver } from "@/features/family/use-current-caregiver";
import {
  listCaregiversForFamily,
  removeCaregiver,
} from "@/db/repositories/caregiver-repository";
import { listPendingInvitations } from "@/db/repositories/invitation-repository";
import { logAuditEvent } from "@/db/repositories/audit-repository";
import { ROLE_LABEL, hasPermission } from "@/domain/permissions/permission-model";
import { cn } from "@/lib/cn";
import type { CaregiverRecord } from "@/db/schema";

/**
 * Familia y cuidadores (sección 40/73 del master doc). Sin
 * `CaregiverRecord`s todavía, `useCurrentCaregiver` trata al usuario
 * del dispositivo como Owner implícito — esta pantalla muestra esa
 * situación honestamente ("Tú (Owner)" sin lista de otros) en vez de
 * fingir una lista vacía de cuidadores reales.
 */
export default function FamilyPage() {
  const baby = usePrimaryBaby();
  const { session } = useAuth();
  const me = useCurrentCaregiver(baby?.familyId);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const caregivers = useLiveQuery(
    async () => (baby ? listCaregiversForFamily(baby.familyId) : []),
    [baby?.familyId],
  );
  const pendingInvitations = useLiveQuery(
    async () => (baby ? listPendingInvitations(baby.familyId) : []),
    [baby?.familyId],
  );

  const canManage =
    me != null && hasPermission(me, "settings", "edit") && me.role === "owner";

  async function revoke(caregiver: CaregiverRecord) {
    if (!session || !baby || removingId) return;
    setRemovingId(caregiver.id);
    setError(null);
    try {
      await removeCaregiver(caregiver.id);
      await logAuditEvent(
        {
          familyId: baby.familyId,
          action: "cuidador_eliminado",
          entityType: "caregiver",
          entityId: caregiver.id,
        },
        session.uid,
      );
    } catch (e) {
      setError("No pudimos revocar el acceso en este dispositivo. Intenta de nuevo.");
      console.error("[sammy] failed to revoke caregiver access", e);
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/profile"
            aria-label="Volver"
            className="text-text-secondary flex h-9 w-9 items-center justify-center rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-text-primary text-xl font-extrabold">Familia</h1>
        </div>
        {canManage ? (
          <Link
            href="/family/invite"
            aria-label="Invitar cuidador"
            className="bg-teal shadow-sammy flex h-9 w-9 items-center justify-center rounded-full text-white"
          >
            <Plus className="h-5 w-5" />
          </Link>
        ) : null}
      </header>

      {error ? <p className="text-coral text-sm font-semibold">{error}</p> : null}

      {!baby || caregivers === undefined || me === undefined ? (
        <div className="bg-surface-muted h-32 animate-pulse rounded-lg motion-reduce:animate-none" />
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {caregivers.length === 0 && me ? (
              <CaregiverRow
                displayName="Tú"
                role={me.role}
                canRevoke={false}
                onRevoke={() => {}}
                pending={false}
              />
            ) : (
              caregivers.map((c) => (
                <CaregiverRow
                  key={c.id}
                  displayName={
                    c.userId === session?.uid
                      ? "Tú"
                      : (c.displayName ?? ROLE_LABEL[c.role])
                  }
                  role={c.role}
                  canRevoke={canManage && c.userId !== session?.uid}
                  onRevoke={() => revoke(c)}
                  pending={removingId === c.id}
                />
              ))
            )}
          </ul>

          {pendingInvitations !== undefined && pendingInvitations.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h2 className="text-text-secondary text-sm font-semibold">
                Invitaciones pendientes
              </h2>
              <ul className="flex flex-col gap-2">
                {pendingInvitations.map((inv) => (
                  <li
                    key={inv.id}
                    className="border-border bg-surface flex items-center justify-between rounded-lg border border-dashed p-3"
                  >
                    <span className="text-text-primary text-sm font-semibold">
                      {ROLE_LABEL[inv.role]}
                    </span>
                    <span className="text-text-secondary text-xs">Sin usar</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <p className="text-text-secondary text-xs">
            Cada cuidador ve y edita solo lo que su rol permite. Los cambios de permisos y
            accesos quedan registrados (sección 41 del master doc).
          </p>
        </>
      )}
    </div>
  );
}

function CaregiverRow({
  displayName,
  role,
  canRevoke,
  onRevoke,
  pending,
}: {
  displayName: string;
  role: CaregiverRecord["role"];
  canRevoke: boolean;
  onRevoke: () => void;
  pending: boolean;
}) {
  return (
    <li className="bg-surface shadow-sammy flex items-center gap-3 rounded-lg p-3">
      <div className="bg-surface-muted flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
        {role === "owner" ? (
          <ShieldCheck className="text-teal h-5 w-5" />
        ) : (
          <UserCircle className="text-text-secondary h-5 w-5" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-text-primary truncate font-semibold">{displayName}</p>
        <p className="text-text-secondary text-xs">{ROLE_LABEL[role]}</p>
      </div>
      {canRevoke ? (
        <button
          type="button"
          onClick={onRevoke}
          disabled={pending}
          aria-label={`Revocar acceso de ${displayName}`}
          className={cn(
            "text-coral flex h-8 w-8 items-center justify-center rounded-full",
            pending && "opacity-50",
          )}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ) : null}
    </li>
  );
}
