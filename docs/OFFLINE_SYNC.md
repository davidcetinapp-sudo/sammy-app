# SAMMY — Offline-first y Sincronización

## Qué debe funcionar sin internet

Abrir datos recientes, registrar eventos (iniciar/detener sueño,
alimentación, pañal, síntomas, crecimiento, tratamiento, notas),
recordatorios locales, sonidos descargados, ver historial cacheado.

## Envolvente de sincronización

Ver `docs/DATA_MODEL.md` (`SyncEnvelope`). Cada entidad local tiene
`id` (ULID generado en cliente), `syncStatus`, `version`, `deviceId` y
`deletedAt?` (tombstone — nunca hard-delete antes de reconciliar).

## Cola de sincronización (`src/sync/`)

- `syncQueue` (tabla Dexie local) — cada mutación offline encola una
  operación idempotente (`create`/`update`/`delete`) con su entidad y
  payload.
- Retry con backoff exponencial; una operación fallida no bloquea las
  siguientes de otras entidades.
- Idempotencia: reintentar una operación ya aplicada en el servidor no
  debe duplicar datos (dedupe por `id` + `version`).
- Estado de sincronización visible en UI solo cuando aporta valor (no
  saturar con un badge permanente si todo está sincronizado).
- Reconciliación al reconectar: procesar la cola en orden, luego
  refrescar vistas afectadas.

## Política de conflictos

- **Datos de rutina** (sueño, alimentación, pañal, extracción): merge
  por evento/id — dos dispositivos creando eventos distintos no
  compiten, cada uno tiene su propio id.
- **Edición simultánea del mismo evento**: conservar ambas versiones y
  pedir resolución al usuario cuando el cambio sea sensible (no
  last-write-wins silencioso para nada médico).
- **Indicaciones/tratamientos**: nunca last-write-wins silencioso — el
  historial de versiones se conserva para trazabilidad médica.

## Repositorios

La UI nunca llama a Dexie directamente: pasa por repositorios en
`src/db/repositories/*` que exponen operaciones de dominio (ej.
`sleepRepository.startSession()`), encapsulan el enqueue en
`syncQueue`, y son lo único con acceso a la tabla Dexie subyacente.
Esto mantiene la UI ajena a si un dato es local, pendiente o
sincronizado salvo cuando decide mostrarlo.

## Tests obligatorios (M2/M11)

- Crear offline → reconectar → sincroniza.
- Modificar el mismo evento desde dos dispositivos simulados.
- Borrar offline → tombstone → sincroniza el borrado.
- Error de red a mitad de cola → reintento sin duplicar.
- Token expirado durante sync → re-auth sin perder la cola pendiente.

## Estado de implementación (M2)

- `src/db/schema.ts` — esquema Dexie completo (v1 families/babies, v2
  resto de entidades + `syncQueue`), migraciones incrementales.
- `src/db/repositories/create-repository.ts` — fábrica genérica de
  repositorios (create/get/list/update/remove con tombstone) usada por
  todos los repositorios concretos (`family-`, `baby-`, `sleep-`,
  `feeding-`, `diaper-`, `pumping-`, `symptom-`, `growth-`,
  `consultation-`, `exam-`, `reminder-repository.ts`).
- `src/sync/queue-repository.ts` — CRUD de la tabla `syncQueue`.
- `src/sync/backoff.ts` — backoff exponencial puro (base 2s, techo 5min).
- `src/sync/transport.ts` — interfaz `SyncTransport` +
  `localOnlyTransport` (activo, sin backend) y `firestoreTransport`
  (placeholder — **no implementado todavía**, ver bloqueo externo en
  `docs/PROGRESS.md`). `isSyncAvailable()` es `false` hasta que
  `firestoreTransport` tenga una implementación real.
- `src/sync/process-queue.ts` — drena la cola respetando backoff;
  no-op mientras `isSyncAvailable()` sea `false` (no marca nada como
  error por falta de backend).
- `src/components/pwa/sync-manager.tsx` + `src/hooks/use-online-status.ts`
  — dispara un barrido de la cola al reconectar.
- Escenarios de `docs/OFFLINE_SYNC.md` cubiertos por test: crear
  offline→pending en cola (`family-repository.test.ts`), sync exitoso,
  error de red con backoff respetado, fallo permanente sin reintentos
  infinitos (`sync-queue.test.ts`). **Pendientes hasta que exista
  `firestoreTransport` real**: conflicto multi-dispositivo y token
  expirado — no se pueden probar de verdad contra un transport que no
  habla con ningún backend.

## Qué NO hace el Service Worker

El precache de Serwist (`src/app/sw.ts`) cubre el shell estático de la
PWA (HTML/JS/CSS/íconos). Los datos de dominio nunca se cachean vía
HTTP cache del service worker — viven en Dexie y siguen el flujo de
arriba. Mezclar ambas capas rompe la trazabilidad de `syncStatus`.
