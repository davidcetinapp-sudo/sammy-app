/**
 * Dispara una notificación local vía el Service Worker (nunca vía
 * `new Notification()` directo — eso no funciona de forma consistente
 * en móvil; `registration.showNotification()` sí). Silenciosamente no
 * hace nada si no hay permiso o soporte — nunca lanza, nunca bloquea
 * el flujo que la llama (docs/AI_SAFETY.md/RISKS.md: degradar, no
 * romper).
 */
export async function showReminderNotification(
  title: string,
  body?: string,
): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  if (typeof Notification === "undefined" || Notification.permission !== "granted")
    return;

  try {
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification(title, {
      body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-72.png",
      tag: "sammy-reminder",
    });
  } catch (error) {
    console.warn("[sammy] no se pudo mostrar la notificación local", error);
  }
}
