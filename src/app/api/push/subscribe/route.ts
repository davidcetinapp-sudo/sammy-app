import "server-only";
import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getAdminAuthOrNull, getAdminFirestoreOrNull } from "@/lib/firebase/admin";

/**
 * Registra/borra la suscripción push (M7-P1-a) de este navegador para
 * un dispositivo. Guarda en `pushSubscriptions` vía Admin SDK — el
 * cliente NUNCA lee/escribe esa colección directo (`firestore.rules`
 * la deniega explícitamente), solo a través de estas rutas, que
 * verifican la identidad con el ID token de Firebase Auth antes de
 * escribir nada.
 *
 * El id del doc es determinístico (`{uid}_{hash(endpoint)}`) — un
 * mismo navegador re-suscribiéndose (ej. el Service Worker rota la
 * suscripción) actualiza en vez de duplicar.
 */

interface SubscriptionBody {
  subscription?: {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };
  familyId?: unknown;
  babyId?: unknown;
}

function isValidSubscription(body: SubscriptionBody): body is {
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
  familyId: string;
  babyId?: string;
} {
  return (
    typeof body.subscription?.endpoint === "string" &&
    typeof body.subscription.keys?.p256dh === "string" &&
    typeof body.subscription.keys?.auth === "string" &&
    typeof body.familyId === "string" &&
    (body.babyId === undefined || typeof body.babyId === "string")
  );
}

function subscriptionDocId(uid: string, endpoint: string): string {
  const hash = createHash("sha256").update(endpoint).digest("hex").slice(0, 24);
  return `${uid}_${hash}`;
}

async function verifyCaller(
  request: NextRequest,
): Promise<{ uid: string } | { error: NextResponse }> {
  const auth = getAdminAuthOrNull();
  if (!auth) {
    return { error: NextResponse.json({ error: "not_configured" }, { status: 503 }) };
  }
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : null;
  if (!token) {
    return { error: NextResponse.json({ error: "missing_token" }, { status: 401 }) };
  }
  try {
    const decoded = await auth.verifyIdToken(token);
    return { uid: decoded.uid };
  } catch {
    return { error: NextResponse.json({ error: "invalid_token" }, { status: 401 }) };
  }
}

async function isFamilyMember(uid: string, familyId: string): Promise<boolean> {
  const db = getAdminFirestoreOrNull();
  if (!db) return false;
  const doc = await db.collection("caregivers").doc(`${familyId}_${uid}`).get();
  return doc.exists;
}

export async function POST(request: NextRequest) {
  const caller = await verifyCaller(request);
  if ("error" in caller) return caller.error;

  const body = (await request.json().catch(() => null)) as SubscriptionBody | null;
  if (!body || !isValidSubscription(body)) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (!(await isFamilyMember(caller.uid, body.familyId))) {
    return NextResponse.json({ error: "not_a_member" }, { status: 403 });
  }

  const db = getAdminFirestoreOrNull()!;
  const docId = subscriptionDocId(caller.uid, body.subscription.endpoint);
  const now = new Date().toISOString();
  await db
    .collection("pushSubscriptions")
    .doc(docId)
    .set(
      {
        uid: caller.uid,
        familyId: body.familyId,
        babyId: body.babyId ?? null,
        endpoint: body.subscription.endpoint,
        keys: body.subscription.keys,
        updatedAt: now,
        createdAt: now,
      },
      { merge: true },
    );

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const caller = await verifyCaller(request);
  if ("error" in caller) return caller.error;

  const body = (await request.json().catch(() => null)) as { endpoint?: unknown } | null;
  if (!body || typeof body.endpoint !== "string") {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const db = getAdminFirestoreOrNull()!;
  const docId = subscriptionDocId(caller.uid, body.endpoint);
  await db.collection("pushSubscriptions").doc(docId).delete();

  return NextResponse.json({ ok: true });
}
