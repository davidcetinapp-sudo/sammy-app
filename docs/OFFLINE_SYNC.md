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

## Qué NO hace el Service Worker

El precache de Serwist (`src/app/sw.ts`) cubre el shell estático de la
PWA (HTML/JS/CSS/íconos). Los datos de dominio nunca se cachean vía
HTTP cache del service worker — viven en Dexie y siguen el flujo de
arriba. Mezclar ambas capas rompe la trazabilidad de `syncStatus`.
