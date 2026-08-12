/**
 * `PushManager.subscribe()` exige la clave pública VAPID como
 * `Uint8Array` (no todos los navegadores aceptan el string base64url
 * directo todavía) — conversión estándar recomendada por la
 * especificación Web Push.
 */
export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
