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
  navigationPreload: false,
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

/**
 * Navegación real (recarga completa, URL escrita a mano, o la primera
 * carga de una ruta) — M11-P1-a. Investigación larga, ver
 * docs/PROGRESS.md y docs/RISKS.md para el detalle completo; resumen:
 *
 * 1. La regla "pages" del `defaultCache` de @serwist/next matchea por
 *    el header `Content-Type` de la *petición* — un navegador nunca lo
 *    envía en una navegación real, así que esa regla jamás dispara.
 * 2. La cadena NetworkFirst + `fallbacks` de Serwist nunca resolvía
 *    `respondWith()` para peticiones `mode: "navigate"` en este
 *    entorno (confirmado con un `Response` armado a mano en un
 *    listener `fetch` directo, que sí funcionó de forma confiable) —
 *    causa exacta dentro de Serwist no identificada.
 * 3. `/offline` nunca estuvo en el manifest de precache — se agrega a
 *    mano en `install` más abajo.
 * 4. `cache.put()` sin `event.waitUntil()` podía abortarse antes de
 *    terminar.
 *
 * Con esos cuatro corregidos, el fallback a `/offline` (esta pantalla
 * real, no un error crudo del navegador) funciona de forma confiable
 * y verificada por E2E — antes, una recarga sin red producía
 * `net::ERR_FAILED`. GAP CONOCIDO, sin cerrar del todo: servir el
 * documento REAL ya cacheado (en vez de caer al fallback) para una
 * ruta que sí se visitó online sigue siendo intermitente en el
 * entorno de pruebas (Playwright + Chromium en Windows) — confirmado
 * con logging directo dentro del propio Service Worker que la misma
 * clave de caché, verificada como presente desde el contexto de la
 * página segundos antes, a veces no se encuentra dentro del propio
 * manejador `fetch` al recargar sin red. No se identificó la causa
 * exacta pese a varias rondas de instrumentación; documentado como
 * gap conocido en vez de fingir un fix completo — el fallback
 * gracioso ya cubre el caso, así que el usuario nunca ve un error roto.
 *
 * Manejada a mano, sin pasar por las `Route`/`Strategy` de Serwist.
 * Se registra ANTES que `serwist.addEventListeners()` y siempre llama
 * `respondWith()` para cualquier navegación, así que Serwist nunca
 * llega a verla — evita también un segundo `respondWith()` en el
 * mismo evento.
 *
 * Clics en `<Link>` (navegación del lado del cliente, sin
 * `mode: "navigate"`) no pasan por aquí — Next.js los resuelve como
 * fetches de fragmentos RSC, cacheados aparte por `defaultCache`
 * (`pages-rsc`/`pages-rsc-prefetch`), sin tocar este handler.
 */
const NAVIGATION_CACHE = "sammy-navigations";
const OFFLINE_URL = "/offline";

// `/offline` no queda en el manifest de precache que genera
// @serwist/next (confirmado con un dump real de `caches.keys()` — el
// build no lo incluye, a diferencia de los assets estáticos). Se
// precachea a mano en el propio `install`, así que el fallback existe
// desde la primera instalación del Service Worker, sin depender de
// que el usuario haya visitado `/offline` antes.
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await self.caches.open(NAVIGATION_CACHE);
      try {
        await cache.add(OFFLINE_URL);
      } catch {
        // Sin red durante la instalación (poco común, pero no debe
        // tumbar el resto del SW) — el fallback simplemente no estará
        // disponible hasta la próxima instalación con red.
      }
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;

  // Se cachea/busca por el string de la URL (no por el `Request`
  // original) a propósito: Next.js agrega headers de respuesta como
  // `Vary: RSC, Next-Router-State-Tree, ...` a un documento HTML, y la
  // Cache API exige que esos mismos headers coincidan en la petición
  // de búsqueda para considerarlo un match — una recarga real nunca
  // repite los valores exactos de esos headers, así que `cache.match`
  // con el `Request` completo fallaba en silencio aunque la URL fuera
  // idéntica. Un string de URL se normaliza a una petición GET simple
  // sin esos headers, evitando el problema por completo.
  const cacheKey = event.request.url;

  event.respondWith(
    (async () => {
      try {
        const response = await fetch(event.request);
        if (response.ok) {
          // `event.waitUntil` extiende la vida del evento hasta que el
          // `put` termine — sin esto, el navegador puede considerar el
          // fetch "resuelto" en cuanto se devuelve la respuesta y
          // suspender el worker antes de que la escritura a caché
          // llegue a completarse (bug real: funcionaba en una prueba
          // manual con una espera larga, pero no con el timing real
          // de la app).
          const cache = await self.caches.open(NAVIGATION_CACHE);
          event.waitUntil(cache.put(cacheKey, response.clone()));
        }
        return response;
      } catch {
        const cached = await self.caches.match(cacheKey, { ignoreSearch: true });
        if (cached) return cached;
        const offline = await self.caches.match(OFFLINE_URL, { ignoreSearch: true });
        if (offline) return offline;
        return new Response("Sin conexión.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
    })(),
  );
});

serwist.addEventListeners();

// Notificaciones locales de recordatorios (M7, src/features/notifications/)
// Y push remoto real (M7-P1-a, ADR-015) comparten el mismo listener de
// clic de abajo. `push` es el evento que solo existe para el remoto —
// llega con la app cerrada, así que no hay ningún React montado que
// pueda reaccionar; el propio Service Worker arma la notificación
// desde el payload JSON que mandó `src/app/api/push/notify`.
self.addEventListener("push", (event) => {
  let payload: { title?: string; body?: string; url?: string } = {};
  try {
    payload = event.data?.json() ?? {};
  } catch {
    // Payload no-JSON (no debería pasar, notify siempre manda JSON) —
    // mostrar algo genérico en vez de no mostrar nada.
  }
  const title = payload.title ?? "SAMMY";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: payload.body ?? "Tienes una novedad nueva.",
      icon: "/icons/icon-192.png",
      data: { url: payload.url ?? "/reminders" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // Solo la remota (push real) trae `data.url` — la local siempre
  // apuntó a `/reminders` sin necesitarlo, así que ese sigue siendo el
  // default para no cambiar su comportamiento.
  const url =
    (event.notification.data as { url?: string } | undefined)?.url ?? "/reminders";
  event.waitUntil(
    (async () => {
      const clientsList = await self.clients.matchAll({ type: "window" });
      const existing = clientsList.find(
        (client): client is WindowClient => "focus" in client,
      );
      if (existing) {
        await existing.focus();
        if ("navigate" in existing) await existing.navigate(url).catch(() => undefined);
        return;
      }
      await self.clients.openWindow(url);
    })(),
  );
});
