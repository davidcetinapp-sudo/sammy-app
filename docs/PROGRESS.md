# SAMMY Progress

> Fuente de verdad del estado del proyecto. Actualizar al terminar
> cada tarea (sección 63/80 del master doc). Leer antes de trabajar.

## Milestone actual

**M4 — Inteligencia local** (M3 cerrado; ver "Terminadas")

## En curso

- [ ] M4-01 — Motor de predicción de sueño (`src/domain/prediction/sleep.ts`): próxima ventana probable + intervalo + confidence, determinístico

## Pendientes P0 (bloquean cierre de M4)

- [ ] M4-02 — Patrones de alimentación (intervalos promedio, próxima alimentación probable)
- [ ] M4-03 — Motor de prioridades (Centro de Prioridades — sección 55 del master doc)
- [ ] M4-04 — Resumen diario basado en reglas determinísticas (sección 34)
- [ ] M4-05 — Conectar predicciones reales a la tarjeta "Próximo" de `/today` (hoy usa el empty state de M3)

## Pendientes P1

- [ ] M3-P1-a — Timestamps editables / registro retroactivo (backfill) en sueño y alimentación — hoy los formularios solo registran "ahora mismo"
- [ ] M3-P1-b — Favoritos/uso frecuente en el registro rápido
- [ ] M5 completo — ver desglose abajo

## Pendientes P2

- [ ] Mascotas contextuales faltantes (crecimiento, celebración, calma, noche) — no inventar estilo nuevo sin más referencia
- [ ] `firestoreTransport` real (`src/sync/transport.ts`) — bloqueado por falta de proyecto Firebase, ver "Bloqueos externos"

## Terminadas

- [x] M0-01 — `git init`, `.gitignore`, commit inicial preservando `Notas/`
- [x] M0-02 — Scaffold Next.js 16 App Router + TypeScript estricto + Tailwind v4 (`src/`, alias `@/*`)
- [x] M0-03 — Estructura de carpetas completa (`docs/`, `public/{brand,mascots,sounds,icons}/`, `src/{app,components,features,lib,db,sync,ai,domain,hooks,stores,styles,test}/`, `scripts/`, `tests/{unit,integration,e2e,security}/`, `firebase/`)
- [x] M0-04 — Assets de marca extraídos de `Notas/1.` sin degradar el original (logo lockup, ícono maestro, 4 mascotas contextuales) + set completo de íconos PWA generado
- [x] M0-05 — Design tokens claro/oscuro muestreados de `Notas/2.`/`Notas/3.` en `src/app/globals.css` (`@theme inline`, Tailwind v4)
- [x] M0-06 — PWA base: `manifest.ts`, `sw.ts` (Serwist), `/offline` fallback, registro de service worker, `next.config.ts` (ADR-001: webpack en vez de Turbopack)
- [x] M0-07 — `tsconfig.json` estricto (+`noUncheckedIndexedAccess`) y `tsconfig.worker.json` para el service worker
- [x] M0-08 — Infra de testing: Vitest (+jsdom+fake-indexeddb+Testing Library), Playwright, Prettier
- [x] M0-DOCS — `CLAUDE.md` y los 11 documentos de `docs/*` (`PRODUCT`, `ARCHITECTURE`, `DESIGN_SYSTEM`, `DATA_MODEL`, `AI_SAFETY`, `SECURITY`, `OFFLINE_SYNC`, `DECISIONS`, `RISKS`, `QA`, `RELEASE_CHECKLIST`, este archivo)
- [x] M0-09 — Reglas Firestore/Storage placeholder deny-by-default (`firebase/firestore.rules`, `firebase/storage.rules`, `firebase/firestore.indexes.json`, `firebase.json`) + adapters `src/lib/firebase/{client,admin,config}.ts` (degradan a null sin credenciales)
- [x] M0-10 — `scripts/quality-gate.mjs` (format:check→lint→typecheck→test→test:integration→build, `--e2e` opcional) y registra el resultado en `docs/QA.md`
- [x] M0-11 — `scripts/stop-gate.mjs` + `scripts/stop-hook.mjs` + Stop hook en `.claude/settings.json` (respeta `stop_hook_active`, probado con pipe-test manual — **el usuario debe abrir `/hooks` una vez o reiniciar** para que el watcher recargue `.claude/settings.json`, creado después de iniciar esta sesión)
- [x] M0-12 — Primer smoke test unit (`tests/unit/firebase-config.test.ts`), integration (`tests/integration/db-client.test.ts`) y E2E (`tests/e2e/smoke.spec.ts`) — 4/4 unit+integration en verde
- [x] M0-13 — Dexie skeleton v1 (`src/db/schema.ts`, `src/db/client.ts`) con tests de integración reales (fake-indexeddb)
- [x] M0-14 — Subagentes (`.claude/agents/*`): product-architect, ui-reviewer, backend-security, offline-sync, ai-safety, test-reviewer
- [x] M0-15 — README.md real (reemplazado el de create-next-app)
- [x] M0-16 — `scripts/seed-demo.mjs` genera fixture demo con "Samuel" (v1: family+baby; se expande en M2)
- [x] Verificación manual: `npm run typecheck`, `npm run lint`, `npm run build` pasan; `npm run dev` sirve `/`, `/manifest.webmanifest`, `/offline` correctamente
- [x] M1-01 — Wordmark "SAMMY" (`src/components/brand/wordmark.tsx`) + bottom nav (`src/components/nav/bottom-nav.tsx`, ADR-006: iconografía line-art en vez de mascotas recortadas)
- [x] M1-02 — Layout `(app)` responsive (mobile-first, `max-w-lg`/`md:max-w-2xl`, safe-area insets)
- [x] M1-03 — Rutas `/today /history /health /profile /register /register/[category] /settings` navegables con estados vacíos honestos (no placeholders de desarrollo)
- [x] M1-04 — Onboarding completo (`src/features/onboarding/onboarding-wizard.tsx`): bienvenida → bebé/etapa → preferencias → privacidad/offline → confirmación, escribe Family+Baby reales en Dexie
- [x] M1-05 — `AuthProvider` (`src/features/auth/auth-context.tsx`): Firebase Auth real si está configurado, o sesión local persistida en `localStorage` sin bloquear el modo demo
- [x] M1-06 — Toggle de tema real (sistema/claro/oscuro) en `/settings` vía `next-themes`, persistente entre recargas
- [x] M1-07 — E2E de shell (`tests/e2e/onboarding-shell.spec.ts`): onboarding completo → `/today` → navegación por los 5 destinos del bottom nav, en chromium y mobile-safari
- [x] M1-08 — Repositorios iniciales `src/db/repositories/{family,baby}-repository.ts` + `src/db/envelope.ts` (ULID, deviceId) — base que M2 extiende a todas las entidades
- [x] Verificación manual en navegador real (Chrome, claude-in-chrome): onboarding → Hoy con "Samuel" → Historia/Salud/Perfil/Registrar → modo oscuro fiel a `Notas/3.` → recarga completa conserva perfil y tema (offline-first confirmado)
- [x] `npm run quality -- --e2e` PASS completo (format, lint, typecheck, unit, integration, E2E ×2 navegadores, build) — 2026-08-10
- [x] M2-01 — Esquema Dexie v2 completo (`src/db/schema.ts`): 19 entidades de dominio + `syncQueue`, migración incremental desde v1
- [x] M2-02 — Fábrica de repositorios (`create-repository.ts`, ADR-007) + 11 repositorios concretos (family, baby, sleep, feeding, diaper, pumping, symptom, growth, consultation, exam, reminder)
- [x] M2-03 — `syncQueue` con backoff exponencial puro (`src/sync/backoff.ts`), idempotencia (delete-on-sync) y tombstones (`deletedAt`, nunca hard-delete) en `src/sync/`
- [x] M2-04 — `useOnlineStatus` (`useSyncExternalStore`) + `SyncManager` dispara `processSyncQueue()` al reconectar; `isSyncAvailable()` evita marcar "failed" cuando simplemente no hay backend
- [x] M2-05 — `scripts/seed-demo.mjs` expandido: sueño, alimentación, pañales, peso, consulta pediátrica, examen (hemograma) y recordatorios para "Samuel"; `src/db/seed/load-demo-fixture.ts` (ADR-008) + botón "Usar datos demo" real en onboarding
- [x] M2-06 — Tests de integración: creación→cola→pending, sync exitoso, error de red con backoff respetado, fallo permanente sin reintento infinito (`sync-queue.test.ts`), CRUD+tombstone+enqueue (`family-repository.test.ts`). Conflicto multi-dispositivo y token expirado quedan documentados como pendientes hasta que exista `firestoreTransport` real (ver Pendientes P2)
- [x] `predev`/`prebuild`/`postinstall` regeneran el fixture demo automáticamente (el JSON generado no se versiona)
- [x] Verificación manual en navegador real: "Usar datos demo" desde onboarding → `/today` muestra "Samuel · 4 meses · Día 122" calculado correctamente desde el fixture
- [x] `npm run quality -- --e2e` PASS completo tras M2 — 2026-08-10
- [x] M3-01 — Today real: banner de sesión de sueño activa + "Última alimentación" + estadísticas reales "Hoy hasta ahora" (sueño/alimentaciones/pañales/extracción), calculadas por `src/domain/timeline/today-stats.ts` (puro, testeado)
- [x] M3-02 — Formularios de registro rápido reales: `/register/{sleep,feeding,diaper,pumping,symptom,note}` (rutas estáticas que ganan sobre el fallback `[category]` — `medication/growth/consultation/exam/vaccine/document` siguen en el placeholder hasta M5/M6)
- [x] M3-03 — Sesión de sueño activa: iniciar siesta/nocturno, tarjeta "Durmiendo — toca para finalizar" en `/today` y `/register/sleep`, timer que se actualiza cada 30s
- [x] M3-04 — Historia/timeline real (`src/domain/timeline/`, puro y testeado): merge de 6 fuentes, agrupado por día local, 7 chips de filtro
- [x] M3-05 — Undo real (no solo prometido): cada formulario muestra confirmación con "Deshacer" que borra el registro recién creado antes de salir. Timestamps editables/backfill quedan pendientes (P1) — hoy los formularios registran "ahora mismo"
- [x] `src/db/schema.ts` v3: tabla `events` (nota/evento genérico) + `note-repository.ts`
- [x] **Bug real encontrado y corregido**: `useLiveQuery` no distingue "cargando" de "resuelto a `undefined`" — cuando el querier podía devolver `undefined` como resultado válido ("sin sesión activa"), la UI se quedaba en el skeleton de carga para siempre. Corregido centralizando la consulta en `src/features/sleep/use-active-sleep-session.ts`, que resuelve a `null` (no `undefined`) cuando no hay sesión. Encontrado navegando la app real en Chrome, no solo por los tests.
- [x] E2E nuevo (`tests/e2e/quick-register.spec.ts`): registrar pañal → aparece en Historia; iniciar/finalizar sueño reflejado en Today e Historia; deshacer elimina el registro
- [x] `playwright.config.ts`: workers limitados a 4 + 1 reintento local (mitiga flakiness de webkit bajo contención de recursos, ver `docs/RISKS.md`)
- [x] Verificación manual en navegador real: registrar sueño (con undo), ver banner activo en Today, finalizar sueño, ver todo reflejado en Historia con filtros funcionando
- [x] `npm run quality -- --e2e` PASS completo tras M3 (12/12 E2E en chromium + mobile-safari) — 2026-08-10

## Bloqueos externos

- **Firebase**: no existe proyecto Firebase configurado. Se implementan
  adapters + mocks; variables requeridas documentadas en `.env.example`
  (`NEXT_PUBLIC_FIREBASE_*`, `FIREBASE_ADMIN_*`). El usuario debe crear
  el proyecto Firebase y proveer las credenciales cuando quiera activar
  backend real. No bloquea el resto del desarrollo.
- **Gemini (`GEMINI_API_KEY`)**: no existe API key. Se implementa el
  provider `mock.ts` funcional para todo el flujo de IA hasta que el
  usuario provea la key. No bloquea M0–M5.
- **Cloud Storage / Vercel / dominio**: decisiones de costo/despliegue
  real quedan para M12 (Release), requieren decisión del usuario.

## Último quality gate

_Aún no se ha corrido `npm run quality` completo (pendiente M0-10 a
M0-13). Verificaciones manuales registradas arriba en "Terminadas"._

---

## Backlog completo por milestone (sección 64 del master doc)

### M1 — Identidad y shell ✅ (cerrado 2026-08-10)

- [x] Componente wordmark "SAMMY" (texto dinámico) + reuso de assets raster
- [x] Bottom nav (Hoy/Historia/+/Salud/Perfil) con iconografía coherente (ADR-006)
- [x] Layouts responsive (mobile-first, tablet/desktop razonable)
- [x] Rutas stub navegables: `/today /history /health /profile /register /settings`
- [x] Onboarding (bienvenida → perfil del bebé/etapa → preferencias → privacidad/offline → confirmación). Cuenta/invitar cuidador quedan simplificados a modo local hasta M8 (Familia) — ver nota de alcance abajo.
- [x] Auth: adapter Firebase + mock local para desarrollo sin credenciales
- [x] Dark/light toggle real en Configuración (sistema/claro/oscuro)

> Nota de alcance M1: el master doc (sección 48) incluye "crear cuenta" e
> "invitar cuidador opcional" como pasos de onboarding. Sin backend
> Firebase configurado, esos pasos no aportan una acción real todavía —
> se documentan como pendientes explícitos de M8 (Familia) en vez de
> simular una función que no existe (sección 88: `BLOCKED_EXTERNAL`).

### M2 — Core offline ✅ (cerrado 2026-08-10)

- [x] Esquema Dexie completo (`src/db/schema.ts`) por entidad de `docs/DATA_MODEL.md`
- [x] Repositorios (`src/db/repositories/*`) que encapsulan Dexie + enqueue de sync
- [x] `syncQueue` con backoff, idempotencia, tombstones (`src/sync/`)
- [x] Manejo de estado de red (online/offline) y reconciliación
- [x] Seed demo con "Samuel" (`scripts/seed-demo.mjs` → fixture JSON cargable en dev)

> Nota de alcance M2: `src/sync/transport.ts` define la interfaz y el
> punto de extensión (`firestoreTransport`), pero no implementa la
> escritura real a Firestore — no hay proyecto Firebase configurado
> (bloqueo externo). El resto del pipeline (cola, backoff, idempotencia,
> reconciliación al reconectar) está completo y probado contra un
> transport simulado; conectar `firestoreTransport` de verdad es
> trabajo de M5+ cuando el usuario provea credenciales.

### M3 — Rutina ✅ (cerrado 2026-08-10)

- [x] Today (saludo, próximo evento, pendientes importantes, resumen del día)
- [x] Registro rápido (`+`) con las 12 categorías de la sección 11 (6 implementadas con formulario real: sueño, alimentación, pañal, extracción, síntoma, nota; 6 en placeholder honesto hasta M5/M6: medicamento, crecimiento, consulta, examen, vacuna, documento)
- [x] Sueño, Alimentación (lactancia/biberón/complementaria), Pañales, Extracción, Síntomas, Notas/eventos
- [x] Historia/timeline agrupada por día con filtros

> Nota de alcance M3: "próximo evento" en Today es honesto sobre lo que
> es (última alimentación real, no una predicción) — el motor
> predictivo real es M4. Los formularios registran "ahora mismo"; el
> backfill con fecha/hora editable queda como P1 explícito, no
> silencioso.

### M4 — Inteligencia local

- [ ] Motor de predicción de sueño (`src/domain/prediction/sleep.ts`) determinístico, con tests
- [ ] Patrones de alimentación
- [ ] Motor de prioridades (Centro de Prioridades)
- [ ] Resumen diario basado en reglas

### M5 — Salud

- [ ] Health hub, Consultas, Exámenes, Tratamientos, Vacunas, Crecimiento, Documentos, Preguntas para el profesional

### M6 — IA médica asistiva

- [ ] `src/ai/*` completo (providers, schemas, prompts, safety) — ver `docs/AI_SAFETY.md`
- [ ] Extracción PDF/imagen con Gemini + validación Zod
- [ ] Flujo de confirmación humana
- [ ] Motor de seguimiento + resumen para consulta

### M7 — Recordatorios

- [ ] Prioridades ahora/hoy/próximos/vencidos, preferencias, in-app + push si disponible

### M8 — Familia

- [ ] Cuidadores, invitaciones, roles, permisos granulares, auditoría

### M9 — Calma

- [ ] Sonidos offline, timer, favoritos, feedback, `CryDetectionProvider` (experimental, feature-flagged)

### M10 — Reportes

- [ ] PDF de resumen de consulta/crecimiento/seguimiento con leyenda Registrado/Indicado/Estimado

### M11 — Hardening

- [ ] Reglas de seguridad + Firebase Emulator tests, a11y, performance, QA visual claro/oscuro completo, offline E2E

### M12 — Release

- [ ] Documentación de env reales, setup Firebase, config Vercel, `RELEASE_CHECKLIST.md` completo, smoke test final
