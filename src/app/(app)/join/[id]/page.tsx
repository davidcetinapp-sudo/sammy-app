"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { CheckCircle2, UserPlus } from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import {
  getInvitation,
  updateInvitation,
  isExpired,
} from "@/db/repositories/invitation-repository";
import {
  createCaregiver,
  getCaregiverForUser,
} from "@/db/repositories/caregiver-repository";
import { logAuditEvent } from "@/db/repositories/audit-repository";
import { processSyncQueue } from "@/sync/process-queue";
import { pullRecordOnce } from "@/sync/pull-sync";
import { ROLE_LABEL } from "@/domain/permissions/permission-model";

/**
 * Redención de invitación (sección 40 del master doc). Dos caminos
 * reales soportados: (a) varios cuidadores compartiendo el mismo
 * dispositivo/navegador ("Dispositivo confiable", sección 46) — la
 * invitación ya está en Dexie porque quien la creó y quien la canjea
 * comparten la misma base local; (b) un dispositivo genuinamente
 * distinto (M8-P1-b, pull-sync) — la invitación no existe en Dexie
 * todavía, así que se trae una sola vez directo de Firestore
 * (`pullRecordOnce`, ver el efecto abajo). `firestore.rules` permite
 * ese `get` puntual a cualquier usuario autenticado que tenga el
 * enlace exacto (no un `list` sin membresía) — quien no tiene el
 * enlace no puede enumerar invitaciones ajenas.
 */
export default function JoinFamilyPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { session, isFirebaseBacked } = useAuth();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [remoteLookupDone, setRemoteLookupDone] = useState(false);

  const invitation = useLiveQuery(
    async () => (await getInvitation(params.id)) ?? null,
    [params.id],
  );

  // Solo tiene sentido intentar Firestore con sesión real de Firebase
  // Auth — sin eso, `firestore.rules` rechazaría la lectura igual.
  const canLookupRemote = isFirebaseBacked && Boolean(session) && !session?.isLocalOnly;

  // Este dispositivo no conoce la invitación localmente — puede ser
  // porque nunca existió, o porque llegó de otro dispositivo (caso
  // real de multi-dispositivo). Se intenta una vez antes de mostrar
  // "no encontrada".
  useEffect(() => {
    if (invitation !== null || remoteLookupDone || !canLookupRemote) return;
    let cancelled = false;
    pullRecordOnce("invitations", params.id)
      .catch((error: unknown) => {
        console.error(
          "[sammy] join: no se pudo buscar la invitación en Firestore",
          error,
        );
        return false;
      })
      .finally(() => {
        if (!cancelled) setRemoteLookupDone(true);
      });
    return () => {
      cancelled = true;
    };
  }, [invitation, remoteLookupDone, canLookupRemote, params.id]);

  const existingMembership = useLiveQuery(
    async () =>
      invitation && session
        ? ((await getCaregiverForUser(invitation.familyId, session.uid)) ?? null)
        : null,
    [invitation?.familyId, session?.uid],
  );

  async function join() {
    if (!invitation || !session || joining) return;
    setJoining(true);
    setError(null);
    try {
      const caregiver = await createCaregiver(
        {
          familyId: invitation.familyId,
          userId: session.uid,
          displayName: displayName.trim() || undefined,
          role: invitation.role,
          permissions: invitation.permissions,
          invitedBy: invitation.createdBy,
          sourceInvitationId: invitation.id,
        },
        session.uid,
      );
      await updateInvitation(invitation.id, {
        usedAt: new Date().toISOString(),
        usedByUserId: session.uid,
      });
      await logAuditEvent(
        {
          familyId: invitation.familyId,
          action: "cuidador_agregado",
          entityType: "caregiver",
          entityId: caregiver.id,
        },
        session.uid,
      );
      if (isFirebaseBacked && !session.isLocalOnly) {
        // Empuja el nuevo CaregiverRecord de inmediato (no esperar el
        // intervalo de 20s de SyncManager) y trae la familia — la
        // membresía recién creada es lo que hace que
        // `firestore.rules` permita leerla. Si algo falla aquí (ej.
        // sin conexión), `SyncManager.bootstrapMissingFamilies` lo
        // reintenta en cada barrido periódico — no bloquea "unirse".
        await processSyncQueue().catch(() => undefined);
        await pullRecordOnce("families", invitation.familyId).catch(() => undefined);
      }
      setJoined(true);
    } catch (e) {
      setError("No pudimos unirte a la familia en este dispositivo. Intenta de nuevo.");
      console.error("[sammy] failed to join family", e);
    } finally {
      setJoining(false);
    }
  }

  if (
    invitation === undefined ||
    (invitation === null && canLookupRemote && !remoteLookupDone)
  ) {
    return (
      <div className="bg-surface-muted h-40 animate-pulse rounded-lg motion-reduce:animate-none" />
    );
  }

  if (invitation === null) {
    return (
      <StatusMessage
        title="Invitación no encontrada"
        text="Este enlace no es válido o venció."
      />
    );
  }

  if (joined) {
    return (
      <StatusMessage
        title="¡Listo!"
        text="Ya eres parte de la familia."
        icon={<CheckCircle2 className="text-teal h-10 w-10" />}
        cta={{ label: "Ir a Hoy", href: "/today", router }}
      />
    );
  }

  if (invitation.usedAt) {
    return (
      <StatusMessage title="Invitación usada" text="Esta invitación ya fue usada." />
    );
  }

  if (isExpired(invitation)) {
    return (
      <StatusMessage
        title="Invitación vencida"
        text="Pide un nuevo enlace a quien te invitó."
      />
    );
  }

  if (existingMembership) {
    return (
      <StatusMessage
        title="Ya eres parte de esta familia"
        text={`Ya tienes acceso como ${ROLE_LABEL[existingMembership.role]}.`}
        icon={<CheckCircle2 className="text-teal h-10 w-10" />}
        cta={{ label: "Ir a Hoy", href: "/today", router }}
      />
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 py-10 text-center">
      <UserPlus className="text-teal h-10 w-10" />
      <h1 className="text-text-primary text-xl font-extrabold">
        Únete a {invitation.familyName || "la familia"}
      </h1>
      <p className="text-text-secondary max-w-xs text-sm">
        Te invitaron como <strong>{ROLE_LABEL[invitation.role]}</strong>. Podrás{" "}
        {invitation.role === "viewer" ? "ver" : "ver y registrar"} las áreas que te
        compartieron.
      </p>
      <label className="flex w-full max-w-xs flex-col gap-1.5 text-left">
        <span className="text-text-primary text-sm font-semibold">
          Tu nombre (opcional)
        </span>
        <input
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Ej. Abuela Rosa"
          className="border-border bg-surface text-text-primary rounded-md border px-4 py-3 text-sm outline-none"
        />
      </label>
      {error ? <p className="text-coral text-sm font-semibold">{error}</p> : null}
      <button
        type="button"
        onClick={join}
        disabled={joining || !session}
        className="rounded-pill bg-teal shadow-sammy w-full max-w-xs px-6 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        {joining ? "Uniendo…" : "Unirme"}
      </button>
    </div>
  );
}

function StatusMessage({
  title,
  text,
  icon,
  cta,
}: {
  title: string;
  text: string;
  icon?: React.ReactNode;
  cta?: { label: string; href: string; router: ReturnType<typeof useRouter> };
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      {icon}
      <h1 className="text-text-primary text-lg font-extrabold">{title}</h1>
      <p className="text-text-secondary max-w-xs text-sm">{text}</p>
      {cta ? (
        <button
          type="button"
          onClick={() => cta.router.push(cta.href)}
          className="rounded-pill bg-teal mt-2 px-6 py-3 text-sm font-bold text-white"
        >
          {cta.label}
        </button>
      ) : null}
    </div>
  );
}
