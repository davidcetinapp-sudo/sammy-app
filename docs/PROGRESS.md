# SAMMY Progress

> Fuente de verdad del estado del proyecto. Actualizar al terminar
> cada tarea (sección 63/80 del master doc). Leer antes de trabajar.

## Milestone actual

**M2 — Core offline** (M1 cerrado; ver "Terminadas")

## En curso

- [ ] M2-01 — Esquema Dexie completo (`src/db/schema.ts`) por entidad de `docs/DATA_MODEL.md`

## Pendientes P0 (bloquean cierre de M2)

- [ ] M2-02 — Repositorios (`src/db/repositories/*`) para todas las entidades de rutina/salud, siguiendo el patrón de `family-repository.ts`/`baby-repository.ts`
- [ ] M2-03 — `syncQueue` con backoff, idempotencia, tombstones (`src/sync/`)
- [ ] M2-04 — Manejo de estado de red (online/offline) y reconciliación
- [ ] M2-05 — Expandir `scripts/seed-demo.mjs` con sueño/alimentación/pañales/peso/consulta/recordatorios (sigue usando "Samuel")

## Pendientes P1

- [ ] M2-06 — Tests de integración de los 5 escenarios de `docs/OFFLINE_SYNC.md` (crear offline→sync, conflicto multi-dispositivo, borrado offline, error de red a mitad de cola, token expirado)
- [ ] M3 completo — ver desglose abajo

## Pendientes P2

- [ ] Mascotas contextuales faltantes (crecimiento, celebración, calma, noche) — no inventar estilo nuevo sin más referencia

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

### M2 — Core offline

- [ ] Esquema Dexie completo (`src/db/schema.ts`) por entidad de `docs/DATA_MODEL.md`
- [ ] Repositorios (`src/db/repositories/*`) que encapsulan Dexie + enqueue de sync
- [ ] `syncQueue` con backoff, idempotencia, tombstones (`src/sync/`)
- [ ] Manejo de estado de red (online/offline) y reconciliación
- [ ] Seed demo con "Samuel" (`scripts/seed-demo.mjs` → fixture JSON cargable en dev)

### M3 — Rutina

- [ ] Today (saludo, próximo evento, pendientes importantes, resumen del día)
- [ ] Registro rápido (`+`) con las 12 categorías de la sección 11
- [ ] Sueño, Alimentación (lactancia/biberón/complementaria), Pañales, Extracción, Síntomas, Notas/eventos
- [ ] Historia/timeline agrupada por día con filtros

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
