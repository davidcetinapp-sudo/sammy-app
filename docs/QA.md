# SAMMY — QA

## Estrategia de pruebas

- **Unit** (Vitest): motores predictivos, motor de prioridad, parsing,
  fechas/unidades, validación de schemas Zod, lógica de sincronización
  pura.
- **Component** (Testing Library): componentes críticos de UI
  (formularios de registro, tarjetas con procedencia de dato, nav).
- **Integration** (Vitest + fake-indexeddb): repositorios, Dexie,
  proveedor de IA mock, reglas de permisos.
- **E2E** (Playwright): onboarding, registrar/finalizar sueño,
  alimentación, pañal, consulta, documento con IA mock, confirmar
  indicación, crear recordatorio, offline/reconnect, dark mode, cambio
  de cuidador, PDF.
- **Security**: Firebase Emulator + tests de reglas Firestore/Storage
  cuando el proyecto Firebase esté configurado.

## Cómo correr

```bash
npm run test              # unit + component
npm run test:integration  # integración
npm run test:e2e          # Playwright (build + serve en :4173)
npm run quality            # gate completo, ver scripts/quality-gate.mjs
```

## Registro de quality gates

| Fecha      | Commit       | lint | typecheck | test              | integration | e2e | build | Resultado                    |
| ---------- | ------------ | ---- | --------- | ----------------- | ----------- | --- | ----- | ---------------------------- |
| 2026-08-10 | (M0 inicial) | ✅   | ✅        | — (sin tests aún) | —           | —   | ✅    | M0 parcial — ver PROGRESS.md |

Este documento se actualiza cada vez que corre `npm run quality` sobre
una tarea que cierra milestone o antes de un release.

## Cobertura mínima esperada por milestone

- M2 (offline core): repositorios y cola de sync con integration
  tests que cubran los 5 escenarios de `docs/OFFLINE_SYNC.md`.
- M4 (inteligencia local): 100% de branches del motor de predicción y
  del motor de prioridad cubiertos por unit tests (son lógica pura).
- M6 (IA médica): tests adversariales del extractor + flujo de
  confirmación E2E con mock.
- M11 (hardening): E2E completo, reglas de seguridad con emulator,
  auditoría de accesibilidad, QA visual claro/oscuro de cada pantalla.

<!-- quality-gate-run --> 2026-08-10T15:30:49.510Z | FAIL | format:check:fail

<!-- quality-gate-run --> 2026-08-10T15:32:24.290Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | build:ok

<!-- quality-gate-run --> 2026-08-10T15:50:53.065Z | FAIL | format:check:fail

<!-- quality-gate-run --> 2026-08-10T15:52:05.510Z | FAIL | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:fail

<!-- quality-gate-run --> 2026-08-10T15:55:08.126Z | FAIL | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:fail

<!-- quality-gate-run --> 2026-08-10T15:56:59.048Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-10T16:14:30.876Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-10T16:44:14.305Z | FAIL | format:check:fail

<!-- quality-gate-run --> 2026-08-10T16:46:04.759Z | FAIL | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:fail

<!-- quality-gate-run --> 2026-08-10T16:48:48.842Z | FAIL | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:fail

<!-- quality-gate-run --> 2026-08-10T16:51:15.523Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-10T17:07:40.290Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-10T18:19:16.384Z | FAIL | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:fail

<!-- quality-gate-run --> 2026-08-10T18:48:10.873Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-10T19:22:19.041Z | FAIL | format:check:fail

<!-- quality-gate-run --> 2026-08-10T19:26:59.226Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-10T20:14:39.425Z | FAIL | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:fail

<!-- quality-gate-run --> 2026-08-10T20:23:54.088Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-10T20:58:26.314Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-10T23:50:27.683Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-11T00:03:48.039Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-11T01:04:55.251Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-11T01:44:49.992Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-11T17:33:25.897Z | FAIL | format:check:fail

<!-- quality-gate-run --> 2026-08-11T17:38:25.822Z | FAIL | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:fail

<!-- quality-gate-run --> 2026-08-11T17:48:56.021Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-11T20:22:06.603Z | FAIL | format:check:fail

<!-- quality-gate-run --> 2026-08-11T20:25:01.190Z | FAIL | format:check:fail

<!-- quality-gate-run --> 2026-08-11T20:31:23.812Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-11T23:23:39.499Z | FAIL | format:check:fail

<!-- quality-gate-run --> 2026-08-11T23:30:14.659Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-11T23:35:50.605Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-12T00:17:25.257Z | FAIL | format:check:fail

<!-- quality-gate-run --> 2026-08-12T00:23:41.547Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-12T01:09:25.165Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-12T18:39:05.607Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-12T20:29:22.697Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-12T21:33:03.014Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-12T22:13:31.925Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok

<!-- quality-gate-run --> 2026-08-12T22:36:59.925Z | PASS | format:check:ok | lint:ok | typecheck:ok | test:ok | test:integration:ok | test:e2e:ok | build:ok
