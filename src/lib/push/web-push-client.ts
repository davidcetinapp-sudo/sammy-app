import "server-only";
import webpush, { type PushSubscription as WebPushSubscription } from "web-push";

/**
 * Adapter server-only sobre `web-push` (M7-P1-a). Mismo patrón que
 * `src/lib/firebase/admin.ts`: sin las tres variables VAPID en env,
 * `isPushConfigured()` es `false` y nadie intenta enviar nada — no
 * bloquea desarrollo local sin credenciales (docs/PROGRESS.md).
 *
 * `NEXT_PUBLIC_VAPID_PUBLIC_KEY` es pública a propósito (viaja en cada
 * suscripción del navegador, no es un secreto) — el prefijo
 * `NEXT_PUBLIC_` la hace disponible tanto en el cliente
 * (`pushManager.subscribe()`) como aquí server-side (Next.js expone
 * `NEXT_PUBLIC_*` en `process.env` en ambos lados). `VAPID_PRIVATE_KEY`
 * SOLO existe server-side.
 */

let configured: boolean | undefined;

function ensureConfigured(): boolean {
  if (configured !== undefined) return configured;

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;

  if (!publicKey || !privateKey || !subject) {
    configured = false;
    return false;
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  configured = true;
  return true;
}

export function isPushConfigured(): boolean {
  return ensureConfigured();
}

export interface StoredPushSubscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export type WebPushSendResult =
  { ok: true } | { ok: false; expired: boolean; error: string };

/**
 * Envía una notificación push real a una suscripción guardada.
 * `expired: true` significa que el navegador/OS ya invalidó esa
 * suscripción (código 404/410 — el usuario desinstaló, revocó el
 * permiso, o expiró) — quien llama debe borrarla de Firestore en vez
 * de reintentar, así que se distingue explícitamente de un error de
 * red transitorio.
 */
export async function sendWebPush(
  subscription: StoredPushSubscription,
  payload: { title: string; body: string; url?: string },
): Promise<WebPushSendResult> {
  if (!ensureConfigured()) {
    return { ok: false, expired: false, error: "vapid_not_configured" };
  }
  try {
    await webpush.sendNotification(
      subscription as WebPushSubscription,
      JSON.stringify(payload),
    );
    return { ok: true };
  } catch (error) {
    const statusCode = (error as { statusCode?: number } | null)?.statusCode;
    const expired = statusCode === 404 || statusCode === 410;
    const message =
      error instanceof Error ? error.message : "Error desconocido enviando push.";
    return { ok: false, expired, error: message };
  }
}
