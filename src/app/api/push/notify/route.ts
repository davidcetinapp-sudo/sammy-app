import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { getAdminAuthOrNull, getAdminFirestoreOrNull } from "@/lib/firebase/admin";
import { sendWebPush, isPushConfigured } from "@/lib/push/web-push-client";

/**
 * Envía push remoto real a los OTROS cuidadores de una familia
 * (M7-P1-a — cierra ADR-011). Disparado desde `src/sync/transport.ts`
 * después de un push exitoso de un `ReminderRecord` — best-effort,
 * nunca bloquea ni falla la sincronización si esto falla (ver
 * comentario en transport.ts).
 *
 * Diseño deliberado: esto es "notificar cuando algo cambia" (reactivo,
 * disparado por el cliente que hizo el cambio), NO "revisar
 * periódicamente qué está por vencer" (proactivo, requeriría un cron —
 * Vercel Cron o Cloud Functions programadas, ambos bloqueados en una
 * decisión de hosting/plan que todavía no se tomó, ver
 * docs/PROGRESS.md). Un recordatorio que se vuelve "ahora" sin que
 * nadie haya sincronizado nada nuevo sigue sin generar push remoto —
 * mientras la app esté abierta, `useReminderPushWatcher` lo cubre
 * localmente; con la app cerrada, ese caso queda documentado como
 * gap, no fingido como resuelto.
 */

interface NotifyBody {
  familyId?: unknown;
  title?: unknown;
  body?: unknown;
  url?: unknown;
}

function isValidBody(
  body: NotifyBody,
): body is { familyId: string; title: string; body: string; url?: string } {
  return (
    typeof body.familyId === "string" &&
    typeof body.title === "string" &&
    typeof body.body === "string" &&
    (body.url === undefined || typeof body.url === "string")
  );
}

export async function POST(request: NextRequest) {
  if (!isPushConfigured()) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const auth = getAdminAuthOrNull();
  const db = getAdminFirestoreOrNull();
  if (!auth || !db) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : null;
  if (!token) return NextResponse.json({ error: "missing_token" }, { status: 401 });

  let uid: string;
  try {
    uid = (await auth.verifyIdToken(token)).uid;
  } catch {
    return NextResponse.json({ error: "invalid_token" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as NotifyBody | null;
  if (!body || !isValidBody(body)) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const membership = await db
    .collection("caregivers")
    .doc(`${body.familyId}_${uid}`)
    .get();
  if (!membership.exists) {
    return NextResponse.json({ error: "not_a_member" }, { status: 403 });
  }

  const subscriptions = await db
    .collection("pushSubscriptions")
    .where("familyId", "==", body.familyId)
    .get();

  const results = await Promise.all(
    subscriptions.docs
      // Nunca notificar al propio autor del cambio — ya está viendo su
      // pantalla, acaba de hacer la acción.
      .filter((doc) => doc.get("uid") !== uid)
      .map(async (doc) => {
        const data = doc.data() as {
          endpoint: string;
          keys: { p256dh: string; auth: string };
        };
        const result = await sendWebPush(
          { endpoint: data.endpoint, keys: data.keys },
          { title: body.title, body: body.body, url: body.url },
        );
        if (!result.ok && result.expired) {
          // Suscripción muerta (navegador/OS ya la invalidó) — se borra
          // en vez de reintentar para siempre.
          await doc.ref.delete();
        }
        return result;
      }),
  );

  const sent = results.filter((r) => r.ok).length;
  return NextResponse.json({ ok: true, sent, total: results.length });
}
