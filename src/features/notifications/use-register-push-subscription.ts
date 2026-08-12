"use client";

import { useEffect, useRef } from "react";
import { usePushPermission } from "./use-push-permission";
import { urlBase64ToUint8Array } from "./vapid";
import { useAuth } from "@/features/auth/auth-context";
import { getFirebaseAuthOrNull } from "@/lib/firebase/client";

/**
 * Registra la suscripción push del navegador contra
 * `/api/push/subscribe` (M7-P1-a) una vez que hay permiso concedido Y
 * sesión real de Firebase Auth (sin backend, no hay a quién avisar —
 * la notificación LOCAL de `useReminderPushWatcher` sigue funcionando
 * igual, esto es aparte). No-op silencioso si `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
 * no está configurada — mismo patrón de "sin credenciales, no rompe
 * nada" que el resto de la app.
 *
 * Solo intenta una vez por sesión de esta pestaña (`registeredRef`) —
 * `pushManager.getSubscription()` ya es idempotente del lado del
 * navegador (reusa la existente en vez de crear una nueva), así que
 * esto es solo para evitar POSTs repetidos innecesarios en cada
 * re-render.
 */
export function useRegisterPushSubscription(
  familyId: string | undefined,
  babyId: string | undefined,
) {
  const { state, supported } = usePushPermission();
  const { session, isFirebaseBacked } = useAuth();
  const registeredRef = useRef(false);

  useEffect(() => {
    if (!supported || state !== "granted") return;
    if (!isFirebaseBacked || !session || session.isLocalOnly) return;
    if (!familyId || registeredRef.current) return;

    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!publicKey) return;

    let cancelled = false;
    (async () => {
      try {
        const registration = await navigator.serviceWorker.ready;
        let subscription = await registration.pushManager.getSubscription();
        if (!subscription) {
          subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            // Cast: Node's global `Uint8Array<ArrayBufferLike>` typing
            // (vía @types/node) no coincide exactamente con el
            // `BufferSource` que pide el lib DOM aquí, aunque en
            // runtime es el mismo Uint8Array real que la Push API
            // espera — mismatch puramente de tipos entre libs, no de
            // comportamiento.
            applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
          });
        }

        const idToken = await getFirebaseAuthOrNull()?.currentUser?.getIdToken();
        if (!idToken || cancelled) return;

        await fetch("/api/push/subscribe", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ subscription: subscription.toJSON(), familyId, babyId }),
        });
        registeredRef.current = true;
      } catch (error) {
        console.error("[sammy] no se pudo registrar la suscripción push", error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [supported, state, isFirebaseBacked, session, familyId, babyId]);
}
