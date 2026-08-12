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

**Estado real de implementación (M8-P1-b, verificado con Dexie real
contra un SDK de Firestore mockeado — no queda emulador disponible en
este entorno, ver "Bloqueos externos" en `docs/PROGRESS.md`):**
`src/sync/pull-sync.ts` implementa un last-write-wins por `version`
(el mismo campo de optimistic concurrency que ya usa
`create-repository.ts`), con una protección explícita para no pisar
en silencio un cambio local sin sincronizar: si `syncQueue` tiene una
entrada pendiente para ese id, el snapshot remoto se guarda en un
buffer en memoria (`deferredRemote`) en vez de aplicarse, y se
reintenta después de cada barrido de push
(`reconcileDeferredPulls()`, llamado desde `SyncManager`). Esto cierra
el caso más común (ediciones en dispositivos distintos, sin overlap
real) de forma segura. El caso raro mencionado arriba — dos
dispositivos editando el MISMO evento médico casi al mismo tiempo —
también está cerrado: si el empate de `version` trae contenido
distinto de verdad (no un simple reintento), se registra como
conflicto (`SyncConflictRecord`) y el usuario elige cuál versión
conservar en `/sync/conflicts`, en vez de perder una en silencio.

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
  `localOnlyTransport` (activo sin backend) y `firestoreTransport`
  (**push real, implementado y verificado en vivo contra el proyecto
  Firebase real** — M8-P1-b, ver `docs/PROGRESS.md`).
  `isSyncAvailable()` requiere Firebase configurado Y una sesión de
  Firebase Auth real (no basta con tener las credenciales).
- `src/sync/pull-sync.ts` — la mitad "pull" (Firestore→Dexie):
  listeners `onSnapshot` por colección de dominio filtrados por
  `familyId`, para todas las familias que el dispositivo ya conoce
  localmente; merge por `version`; protección de ediciones locales sin
  sincronizar (ver "Política de conflictos" arriba). Cuando el empate
  de `version` sí representa una edición simultánea real (contenido
  distinto, no un reintento), crea un `SyncConflictRecord`
  (`src/db/repositories/conflict-repository.ts`) en vez de resolverlo
  solo — `ConflictBanner` + `/sync/conflicts` es donde el usuario elige.
  `bootstrapMissingFamilies()` y el fallback de `pullRecordOnce()` en
  `/join/[id]` cierran el caso de un dispositivo genuinamente nuevo
  uniéndose a una familia que todavía no conoce.
- `src/sync/process-queue.ts` — drena la cola respetando backoff;
  no-op mientras `isSyncAvailable()` sea `false` (no marca nada como
  error por falta de backend).
- `src/components/pwa/sync-manager.tsx` + `src/hooks/use-online-status.ts`
  — dispara un barrido de la cola al reconectar Y cada 20s mientras
  esté online (bug real corregido, ver `docs/RISKS.md`); arranca/
  reinicia `pull-sync` cuando cambia la lista local de familias.
- Escenarios de `docs/OFFLINE_SYNC.md` cubiertos por test: crear
  offline→pending en cola (`family-repository.test.ts`), sync exitoso,
  error de red con backoff respetado, fallo permanente sin reintentos
  infinitos (`sync-queue.test.ts`), push real contra Firestore mockeado
  (`firestore-transport.test.ts`), pull real contra Firestore mockeado
  incluyendo la protección de ediciones en vuelo y la detección de
  conflictos reales (`pull-sync.test.ts`), resolución de conflictos
  (`conflict-repository.test.ts`). **Pendiente**: probar las reglas de
  Firestore contra el Emulator real (`tests/security/firestore.rules.test.ts`,
  bloqueado por falta de Java en este entorno).

## Qué NO hace el Service Worker

El precache de Serwist (`src/app/sw.ts`) cubre el shell estático de la
PWA (HTML/JS/CSS/íconos). Los datos de dominio nunca se cachean vía
HTTP cache del service worker — viven en Dexie y siguen el flujo de
arriba. Mezclar ambas capas rompe la trazabilidad de `syncStatus`.
