import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist } from "serwist";

// Ver docs/OFFLINE_SYNC.md — el service worker cubre el shell de la app y
// assets estáticos. Los datos (eventos, sueño, salud, etc.) NO viven aquí:
// se persisten en IndexedDB vía src/db (Dexie) y se sincronizan mediante
// la cola explícita de src/sync. Mezclar ambas capas sería un antipatrón.

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: defaultCache,
  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

serwist.addEventListeners();

// Notificaciones locales de recordatorios (M7, src/features/notifications/).
// No hay push remoto real todavía (sin VAPID keys/servidor — ADR-011),
// así que no hay listener de `push` aquí: solo enfocar/abrir la app al
// tocar una notificación disparada por `showReminderNotification()`.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const clientsList = await self.clients.matchAll({ type: "window" });
      const existing = clientsList.find((client) => "focus" in client);
      if (existing) {
        await existing.focus();
        return;
      }
      await self.clients.openWindow("/reminders");
    })(),
  );
});
