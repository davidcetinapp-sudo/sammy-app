# SAMMY — Arquitectura

## Stack

- **Next.js 16** (App Router, TypeScript estricto) — bundler **webpack**
  en `dev`/`build` (ver ADR-001 en `docs/DECISIONS.md`: Turbopack no es
  compatible aún con `@serwist/next`).
- **Tailwind CSS v4** vía `@theme inline` en `src/app/globals.css` — sin
  `tailwind.config.js`, tokens como CSS custom properties (ver
  `docs/DESIGN_SYSTEM.md`).
- **Dexie (IndexedDB)** para persistencia local offline-first.
- **Firebase**: Authentication, Firestore, Cloud Functions/route
  handlers server-side, Storage opcional, Cloud Messaging cuando sea
  viable.
- **Serwist** (sucesor de next-pwa, basado en Workbox) para el service
  worker / precache del shell PWA.
- **Zod** para validación de schemas (especialmente extracción de IA).
- **Vitest** (unit/integration) + **Testing Library** + **Playwright**
  (E2E) + **fake-indexeddb** para tests de Dexie sin navegador.

## Capas (`src/`)

```text
src/app/          rutas (App Router), layouts, metadata, manifest, sw.ts
src/components/   componentes de UI reutilizables y agnósticos de dominio
src/features/     features verticales (sleep, feeding, health, ai, ...)
src/lib/          utilidades transversales (fechas, unidades, cn, etc.)
src/db/           esquema Dexie, repositorios (separan UI de persistencia)
src/sync/         cola de sincronización, resolución de conflictos
src/ai/           providers de IA desacoplados, prompts, schemas, safety
src/domain/       lógica de dominio pura (prediction, priority) — sin IO
src/hooks/        hooks de React reutilizables
src/stores/       estado de cliente (contexto/stores ligeros)
src/styles/       tokens auxiliares si no caben en globals.css
src/test/         setup de test (Vitest)
```

Regla de dependencia: `app/` y `features/` pueden importar de
`components/`, `lib/`, `db/`, `domain/`, `ai/`, `hooks/`, `stores/`.
`domain/` **no** importa de `app/`, `db/` ni de React — es lógica pura
testeable sin IO, para poder correr los motores de predicción/prioridad
como funciones puras con tests unitarios rápidos.

## Renderizado

La app es mayormente interactiva y depende de IndexedDB/estado de
cliente (offline-first), así que la mayoría de rutas bajo `src/app/`
son Client Components. El layout raíz y metadata/manifest se resuelven
en el servidor. Cuando una pantalla no depende de estado de cliente
(ej. `/offline`), se mantiene como Server Component por defecto.

## PWA

- `src/app/manifest.ts` genera `manifest.webmanifest` (Metadata API de
  Next.js) — nombre, ícono, colores de tema, `start_url: /today`.
- `src/app/sw.ts` (compilado a `public/sw.js` por Serwist) precachea el
  shell estático. **No** cachea datos de dominio: esos viven en Dexie
  y se sincronizan vía `src/sync`, nunca vía cache HTTP del SW.
- `/offline` es el fallback de navegación cuando no hay red ni caché
  para el documento pedido.

## Providers desacoplados

Dos zonas del sistema usan el patrón "provider intercambiable" para no
acoplar la app a un proveedor externo concreto:

- `src/ai/providers/` — `mock.ts` (desarrollo/tests) y `gemini.ts`
  (producción), detrás de una interfaz común (`types.ts`). Selección
  automática en `src/ai/ai-service.ts`: intenta Gemini primero y cae
  al mock si el servidor responde "no configurado" (ADR-010) — no hay
  una variable de env que elegir a mano.
- Almacenamiento de archivos — `FileStorageProvider` con
  `LocalFileProvider` (desarrollo) y `FirebaseStorageProvider`
  (producción, requiere Storage/billing habilitado). Si Storage no
  está configurado, la app sigue funcionando con almacenamiento local.

## Despliegue

- Frontend en Vercel. Servicios cloud en Firebase. Variables en
  `.env.local` (nunca commiteadas); plantilla en `.env.example`.
